"""TravelPilot Python + Flask Backend (auth, per-user SQLite persistence, APIs & frontend/)."""

import json
import os
import urllib.request
from datetime import date, timedelta
from functools import wraps
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, g, jsonify, request, send_from_directory
from flask_cors import CORS

from services.budget import calculate_budget_summary, format_inr
from services.database import (
    authenticate_user,
    create_user,
    delete_session,
    delete_trip_for_user,
    get_chat_for_user,
    get_trip_for_user,
    get_user_by_token,
    init_db,
    list_trips_for_user,
    save_chat_for_user,
    save_trip_for_user,
)
from services.gemini import generate_json, generate_text, is_gemini_configured
from services.planner import (
    DESTINATIONS,
    TRAVEL_MOODS,
    chat_buddy,
    generate_local_trip,
    resolve_disruption,
)
from services.scheduler import detect_schedule_conflicts

load_dotenv()
init_db()

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"

app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")
CORS(app, resources={r"/api/*": {"origins": "*"}}, allow_headers=["Content-Type", "Authorization"])


def _extract_token() -> str:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.lower().startswith("bearer "):
        return auth_header[7:].strip()
    return ""


def require_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = _extract_token()
        user = get_user_by_token(token)
        if not user:
            return (
                jsonify(
                    {
                        "error": "Please sign in or log in first to continue.",
                        "authRequired": True,
                    }
                ),
                401,
            )
        g.current_user = user
        g.auth_token = token
        return fn(*args, **kwargs)

    return wrapper


def _map_wmo(code: int) -> tuple[str, str]:
    if code == 0:
        return "Clear sky", "☀️"
    if code <= 3:
        return "Partly cloudy", "⛅"
    if code <= 48:
        return "Misty breeze", "🌫️"
    if code <= 67:
        return "Passing showers", "🌧️"
    if code <= 77:
        return "Snow flurries", "❄️"
    if code <= 82:
        return "Rain showers", "🌦️"
    return "Thunderstorms", "⛈️"


def _fallback_weather(lat: float) -> list[dict]:
    is_mountain = lat > 30
    today = date.today()
    days = []
    for i in range(5):
        days.append(
            {
                "date": (today + timedelta(days=i)).isoformat(),
                "tempMax": (16 + (i % 3)) if is_mountain else (29 + (i % 3)),
                "tempMin": (6 + (i % 2)) if is_mountain else (18 + (i % 2)),
                "condition": "Light showers" if i == 2 else ("Sunny & bright" if i % 2 == 0 else "Soft clouds"),
                "icon": "🌦️" if i == 2 else ("☀️" if i % 2 == 0 else "⛅"),
                "rainChance": 55 if i == 2 else (10 + i * 5),
            }
        )
    return days


# --- Public Routes ---


@app.get("/api/health")
def health():
    return jsonify(
        {
            "ok": True,
            "service": "TravelPilot Python Flask Backend",
            "database": "sqlite",
            "geminiConfigured": is_gemini_configured(),
        }
    )


@app.get("/api/destinations")
def get_destinations():
    return jsonify({"destinations": DESTINATIONS, "moods": TRAVEL_MOODS})


@app.get("/api/weather")
def weather():
    lat = float(request.args.get("lat", "24.5854"))
    lng = float(request.args.get("lng", "73.7125"))
    try:
        url = (
            f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lng}"
            "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max"
            "&timezone=auto&forecast_days=5"
        )
        with urllib.request.urlopen(url, timeout=6) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        daily = data["daily"]
        days = []
        for idx, day_date in enumerate(daily["time"]):
            cond, icon = _map_wmo(int(daily["weather_code"][idx]))
            days.append(
                {
                    "date": day_date,
                    "tempMax": round(daily["temperature_2m_max"][idx]),
                    "tempMin": round(daily["temperature_2m_min"][idx]),
                    "condition": cond,
                    "icon": icon,
                    "rainChance": round(daily["precipitation_probability_max"][idx] or 0),
                }
            )
        return jsonify({"source": "open-meteo", "days": days})
    except Exception:
        return jsonify({"source": "fallback", "days": _fallback_weather(lat)})


# --- Auth Routes ---


@app.post("/api/auth/signup")
def auth_signup():
    body = request.get_json(silent=True) or {}
    user, token, err = create_user(
        name=str(body.get("name", "")),
        email=str(body.get("email", "")),
        password=str(body.get("password", "")),
        home_city=str(body.get("homeCity", "India")),
    )
    if err:
        status = 409 if "already exists" in err else 400
        return jsonify({"error": err}), status
    return jsonify({"user": user, "token": token}), 201


@app.post("/api/auth/login")
def auth_login():
    body = request.get_json(silent=True) or {}
    user, token, err = authenticate_user(
        email=str(body.get("email", "")),
        password=str(body.get("password", "")),
    )
    if err:
        return jsonify({"error": err}), 401
    return jsonify({"user": user, "token": token})


@app.post("/api/auth/logout")
def auth_logout():
    token = _extract_token()
    if token:
        delete_session(token)
    return jsonify({"ok": True})


@app.get("/api/auth/me")
@require_auth
def auth_me():
    return jsonify({"user": g.current_user})


# --- Per-User Trip Routes (Protected) ---


@app.get("/api/trips")
@require_auth
def get_trips():
    trips = list_trips_for_user(g.current_user["id"])
    return jsonify({"trips": trips})


@app.get("/api/trips/<trip_id>")
@require_auth
def get_single_trip(trip_id: str):
    trip = get_trip_for_user(g.current_user["id"], trip_id)
    if not trip:
        return jsonify({"error": "Trip not found for this account."}), 404
    return jsonify({"trip": trip})


@app.post("/api/trips")
@require_auth
def create_trip_record():
    body = request.get_json(silent=True) or {}
    trip = body.get("trip")
    if not trip or not trip.get("id"):
        return jsonify({"error": "Valid trip payload is required."}), 400
    saved = save_trip_for_user(g.current_user["id"], trip)
    return jsonify({"trip": saved}), 201


@app.put("/api/trips/<trip_id>")
@require_auth
def update_trip_record(trip_id: str):
    existing = get_trip_for_user(g.current_user["id"], trip_id)
    if not existing:
        return jsonify({"error": "Trip not found for this account."}), 404
    body = request.get_json(silent=True) or {}
    trip = body.get("trip")
    if not trip:
        return jsonify({"error": "Valid trip payload is required."}), 400
    trip["id"] = trip_id
    saved = save_trip_for_user(g.current_user["id"], trip)
    return jsonify({"trip": saved})


@app.delete("/api/trips/<trip_id>")
@require_auth
def delete_trip_record(trip_id: str):
    deleted = delete_trip_for_user(g.current_user["id"], trip_id)
    if not deleted:
        return jsonify({"error": "Trip not found for this account."}), 404
    return jsonify({"ok": True})


@app.post("/api/trips/seed-demo")
@require_auth
def seed_demo_trip():
    today = date.today()
    sample = generate_local_trip(
        {
            "destinationId": "udaipur",
            "startDate": (today + timedelta(days=18)).isoformat(),
            "endDate": (today + timedelta(days=20)).isoformat(),
            "travellers": 2,
            "travellerType": "couple",
            "budget": 28000,
            "moods": ["royal", "foodie"],
            "pace": "balanced",
        }
    )
    sample["title"] = "Sample Udaipur Escape"
    saved = save_trip_for_user(g.current_user["id"], sample)
    return jsonify({"trip": saved}), 201


@app.get("/api/trips/<trip_id>/chat")
@require_auth
def get_trip_chat(trip_id: str):
    trip = get_trip_for_user(g.current_user["id"], trip_id)
    if not trip:
        return jsonify({"error": "Trip not found for this account."}), 404
    messages = get_chat_for_user(g.current_user["id"], trip_id)
    return jsonify({"messages": messages})


@app.put("/api/trips/<trip_id>/chat")
@require_auth
def save_trip_chat(trip_id: str):
    trip = get_trip_for_user(g.current_user["id"], trip_id)
    if not trip:
        return jsonify({"error": "Trip not found for this account."}), 404
    body = request.get_json(silent=True) or {}
    messages = body.get("messages")
    if not isinstance(messages, list):
        return jsonify({"error": "messages list is required."}), 400
    save_chat_for_user(g.current_user["id"], trip_id, messages)
    return jsonify({"ok": True})


# --- Protected AI / Planning Routes ---


@app.post("/api/itinerary/generate")
@require_auth
def generate_itinerary():
    payload = request.get_json(silent=True) or {}
    base_trip = generate_local_trip(payload)
    final_trip = base_trip

    if is_gemini_configured():
        try:
            schema = {
                "type": "object",
                "properties": {
                    "tripTitle": {"type": "string"},
                    "days": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "dayNumber": {"type": "integer"},
                                "title": {"type": "string"},
                                "summary": {"type": "string"},
                                "activities": {
                                    "type": "array",
                                    "items": {
                                        "type": "object",
                                        "properties": {
                                            "name": {"type": "string"},
                                            "startTime": {"type": "string"},
                                            "endTime": {"type": "string"},
                                            "location": {"type": "string"},
                                            "durationMinutes": {"type": "integer"},
                                            "cost": {"type": "number"},
                                            "category": {"type": "string"},
                                            "indoor": {"type": "boolean"},
                                            "description": {"type": "string"},
                                        },
                                        "required": [
                                            "name",
                                            "startTime",
                                            "endTime",
                                            "location",
                                            "durationMinutes",
                                            "cost",
                                            "category",
                                            "indoor",
                                            "description",
                                        ],
                                    },
                                },
                            },
                            "required": ["dayNumber", "title", "summary", "activities"],
                        },
                    },
                },
                "required": ["tripTitle", "days"],
            }

            prompt = (
                f"Create a conflict-free {len(base_trip['days'])}-day itinerary for "
                f"{base_trip['destinationName']} ({base_trip['travellers']} travellers, "
                f"total budget ₹{base_trip['budget']}, pace: {base_trip['pace']}). "
                "Use 24h HH:MM times and group-total INR costs."
            )
            ai_data = generate_json(prompt, schema)
            final_trip["title"] = ai_data.get("tripTitle") or base_trip["title"]
            final_trip["engine"] = "gemini"

            ai_days = ai_data.get("days") or []
            for d_idx, base_day in enumerate(final_trip["days"]):
                if d_idx >= len(ai_days) or not ai_days[d_idx].get("activities"):
                    continue
                ai_day = ai_days[d_idx]
                base_day["title"] = ai_day.get("title") or base_day["title"]
                base_day["summary"] = ai_day.get("summary") or base_day["summary"]
                new_acts = []
                for a_idx, a in enumerate(ai_day["activities"]):
                    anchor = (
                        base_day["activities"][a_idx]
                        if a_idx < len(base_day["activities"])
                        else base_day["activities"][0]
                    )
                    new_acts.append(
                        {
                            "id": f"act-ai-{d_idx + 1}-{a_idx + 1}",
                            "name": a["name"],
                            "startTime": a["startTime"],
                            "endTime": a["endTime"],
                            "location": a["location"],
                            "area": a["location"],
                            "category": a["category"],
                            "durationMinutes": a["durationMinutes"],
                            "cost": max(0, round(float(a["cost"]))),
                            "travelTimeFromPrev": 10 if a_idx == 0 else 18,
                            "lat": anchor["lat"],
                            "lng": anchor["lng"],
                            "indoor": bool(a["indoor"]),
                            "description": a["description"],
                            "status": "scheduled",
                        }
                    )
                base_day["activities"] = new_acts
        except Exception as exc:
            print(f"Gemini itinerary fallback: {exc}")

    # Persist directly under the signed-in user in SQLite
    saved_trip = save_trip_for_user(g.current_user["id"], final_trip)

    return jsonify(
        {
            "trip": saved_trip,
            "conflicts": detect_schedule_conflicts(saved_trip["days"]),
            "budgetSummary": calculate_budget_summary(saved_trip),
            "engine": saved_trip["engine"],
        }
    )


@app.post("/api/disruptions/resolve")
@require_auth
def resolve_disruption_route():
    body = request.get_json(silent=True) or {}
    trip = body.get("trip")
    scenario = body.get("scenario")
    if not trip or not scenario:
        return jsonify({"error": "trip and scenario are required."}), 400

    # Always verify trip ownership if it exists in DB
    if trip.get("id"):
        owned = get_trip_for_user(g.current_user["id"], trip["id"])
        if not owned:
            return jsonify({"error": "Trip not found for this account."}), 404

    proposal = resolve_disruption(trip, scenario)
    if is_gemini_configured():
        try:
            changes = ", ".join(
                f"{r['originalName']} -> {r['replacementName']} ({r['replacementTime']})"
                for r in proposal["replacements"]
            )
            prompt = (
                f"You are TravelPilot's cheerful disruption recovery assistant. "
                f"Destination: {trip.get('destinationName')}. Changes: {changes}. "
                f"Budget delta: ₹{proposal['budgetDelta']}. Write 2 friendly reassuring sentences."
            )
            text = generate_text(prompt)
            if text:
                proposal["assistantMessage"] = text
                proposal["engine"] = "gemini"
        except Exception as exc:
            print(f"Gemini disruption fallback: {exc}")

    return jsonify({"proposal": proposal})


@app.post("/api/pilot-buddy/chat")
@require_auth
def pilot_buddy_chat():
    body = request.get_json(silent=True) or {}
    trip = body.get("trip")
    message = body.get("message")
    if not trip or not message:
        return jsonify({"error": "trip and message are required."}), 400

    if trip.get("id"):
        owned = get_trip_for_user(g.current_user["id"], trip["id"])
        if not owned:
            return jsonify({"error": "Trip not found for this account."}), 404

    reply = chat_buddy(trip, message)
    if is_gemini_configured():
        try:
            budget = calculate_budget_summary(trip)
            prompt = (
                f"You are Pilot Buddy, a friendly AI assistant connected to {trip.get('title')} "
                f"in {trip.get('destinationName')}. Remaining budget: {format_inr(budget['remaining'])}. "
                f'User asks: "{message}". Reply concisely in 3 sentences using real trip context.'
            )
            text = generate_text(prompt)
            if text:
                reply["content"] = text
                reply["engine"] = "gemini"
        except Exception as exc:
            print(f"Gemini buddy fallback: {exc}")

    return jsonify({"reply": reply})


# --- Serve Static Frontend ---


@app.get("/")
def serve_home():
    return send_from_directory(app.static_folder, "index.html")


if __name__ == "__main__":
    port = int(os.getenv("PORT", "3000"))
    print(f"TravelPilot Python server running at http://localhost:{port}")
    app.run(host="0.0.0.0", port=port, debug=False)
