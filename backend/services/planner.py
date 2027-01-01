"""Deterministic trip planner, disruption solver, and Pilot Buddy tool engine."""

import copy
import json
import math
import random
import string
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any

from services.budget import calculate_budget_summary, format_inr
from services.scheduler import (
    detect_schedule_conflicts,
    estimate_travel_minutes,
    minutes_to_time,
    reflow_day_timeline,
    time_to_minutes,
)

DATA_FILE = Path(__file__).resolve().parent.parent / "data" / "destinations.json"
with DATA_FILE.open("r", encoding="utf-8") as _f:
    _CATALOG = json.load(_f)

DESTINATIONS: list[dict[str, Any]] = _CATALOG["DESTINATIONS"]
TRAVEL_MOODS: list[dict[str, Any]] = _CATALOG["TRAVEL_MOODS"]

DAY_TITLES = {
    "udaipur": [
        "Royal Udaipur & Lakeside Charm",
        "Gardens, Hills & Hidden Bazaars",
        "Crafted Corners & Sunset Farewell",
    ],
    "manali": [
        "Cedar Forests & Old Manali Vibes",
        "Solang Peaks & Alpine Adventures",
        "Waterfalls, Castles & Cozy Cafés",
    ],
    "jaipur": [
        "Forts, Palaces & Pink Horizons",
        "Astronomy Courts & Colour Walks",
        "Bazaars, Art & Sunset Views",
    ],
    "goa": [
        "Pastel Quarters & Coastal Breeze",
        "Coves, Kayaking & Cliff Sunsets",
        "Heritage Forts & Beach Shacks",
    ],
    "kerala": [
        "Emerald Canals & Houseboat Drift",
        "Village Waterways & Spice Feasts",
        "Quiet Sands & Cultural Evening",
    ],
    "ladakh": [
        "Gentle Acclimatization & Stupa Dawn",
        "Monastery Chants & Leh Old Town",
        "Pangong Cobalt Lake Expedition",
    ],
    "varanasi": [
        "Dawn Boats & Sacred River Lanes",
        "Sarnath Heritage & Chaat Trails",
        "Silk Looms & Glowing Aarti",
    ],
    "paris": [
        "Icons of the Seine & Eiffel Glow",
        "Masterpieces, Gardens & Le Marais",
        "Montmartre Art & Cozy Cafés",
        "Hidden Courtyards & Patisseries",
    ],
    "tokyo": [
        "Old Asakusa & Lantern Alleys",
        "Shibuya Skyline & Forest Shrines",
        "Markets, Museums & Ramen Nights",
        "Digital Art & Arcade Finds",
    ],
    "bali": [
        "Emerald Terraces & Ubud Calm",
        "Water Temples & Artisan Markets",
        "Clifftops, Waves & Sunset Kecak",
        "Slow Villas & Tropical Flavours",
    ],
    "dubai": [
        "Old Creek Souks & Downtown Glow",
        "Golden Dunes & Starlit Safari",
        "Marina Promenade & Coastal Brunch",
        "Future Exhibits & Leisurely Shopping",
    ],
    "santorini": [
        "Caldera Walks & Oia Sunset Magic",
        "Turquoise Sailing & Volcanic Bays",
        "Cliffside Villages & Greek Feasts",
    ],
    "swiss-alps": [
        "Top of Europe & Glacier Peaks",
        "Lauterbrunnen Waterfalls & Chalets",
        "Lake Brienz Cruise & Chocolate",
        "Scenic Rails & Alpine Meadows",
    ],
}


def _make_id(prefix: str) -> str:
    suffix = "".join(random.choices(string.ascii_lowercase + string.digits, k=7))
    return f"{prefix}-{suffix}"


def _get_destination(dest_id: str) -> dict[str, Any] | None:
    key = str(dest_id or "").strip().lower()
    for d in DESTINATIONS:
        if d["id"] == key or d["name"].lower() == key:
            return d
    return None


def _fallback_destination(name: str) -> dict[str, Any]:
    clean = str(name or "Surprise Getaway").strip()
    slug = "".join(c if c.isalnum() else "-" for c in clean.lower()).strip("-") or "custom"
    code = "".join(c for c in clean if c.isalpha())[:3].upper() or "TRV"
    return {
        "id": slug,
        "name": clean,
        "state": "Curated Route",
        "country": "India",
        "tagline": "Custom AI Adventure",
        "code": code,
        "categories": ["cities"],
        "moods": ["hidden-gems", "foodie"],
        "image": "images/hero-travel.png",
        "accentColor": "#A9DDF2",
        "description": f"A custom-crafted TravelPilot itinerary for {clean}.",
        "bestSeason": "Year-round",
        "idealDays": 3,
        "avgDailyBudget": 4500,
        "rating": 4.7,
        "lat": 26.9124,
        "lng": 75.7873,
        "hotelAnchor": {"name": f"{clean} Central Stay", "area": "City Centre", "lat": 26.9124, "lng": 75.7873},
        "transportTips": ["Group nearby stops on the same day to cut commute time.", "Keep small gaps open for local cafés."],
        "attractions": [
            {"id": "c1", "name": f"{clean} Heritage Walk", "area": "Old Quarter", "category": "culture", "description": f"Explore iconic lanes and stories of {clean}.", "durationMinutes": 120, "costPerPerson": 250, "lat": 26.918, "lng": 75.792, "indoor": False, "bestTime": "morning"},
            {"id": "c2", "name": f"Local Flavours Lunch in {clean}", "area": "Market Square", "category": "food", "description": "Sample beloved regional dishes.", "durationMinutes": 75, "costPerPerson": 500, "lat": 26.914, "lng": 75.785, "indoor": True, "bestTime": "afternoon"},
            {"id": "c3", "name": f"{clean} Museum & Art Gallery", "area": "Arts District", "category": "culture", "description": "Curated indoor stories and regional crafts.", "durationMinutes": 90, "costPerPerson": 200, "lat": 26.909, "lng": 75.795, "indoor": True, "bestTime": "afternoon"},
            {"id": "c4", "name": f"{clean} Sunset Lookout", "area": "Scenic Ridge", "category": "nature", "description": "Catch golden-hour views across the skyline.", "durationMinutes": 75, "costPerPerson": 150, "lat": 26.922, "lng": 75.778, "indoor": False, "bestTime": "evening"},
        ],
        "backupPool": [
            {"id": "cb1", "name": f"{clean} Cozy Coffee Room", "area": "City Centre", "category": "food", "description": "Sheltered specialty coffee spot with warm baked treats.", "durationMinutes": 60, "costPerPerson": 300, "lat": 26.913, "lng": 75.786, "indoor": True, "bestTime": "any"},
            {"id": "cb2", "name": f"{clean} Craft Workshop", "area": "Arts Lane", "category": "culture", "description": "Hands-on indoor studio session with local artisans.", "durationMinutes": 90, "costPerPerson": 550, "lat": 26.911, "lng": 75.791, "indoor": True, "bestTime": "any"},
        ],
    }


def _packing_list(categories: list[str], country: str = "India") -> list[dict[str, Any]]:
    items = [
        {"id": _make_id("pk"), "label": "Government ID & tickets", "category": "Documents", "packed": True},
        {"id": _make_id("pk"), "label": "Phone charger & power bank", "category": "Tech", "packed": True},
        {"id": _make_id("pk"), "label": "Reusable water bottle", "category": "Essentials", "packed": False},
        {"id": _make_id("pk"), "label": "Comfortable walking shoes", "category": "Clothing", "packed": True},
        {"id": _make_id("pk"), "label": "Sunscreen & basic meds", "category": "Essentials", "packed": False},
        {"id": _make_id("pk"), "label": "Compact umbrella", "category": "Essentials", "packed": False},
    ]
    if country.lower() != "india":
        items.insert(0, {"id": _make_id("pk"), "label": "Passport & visa documents", "category": "Documents", "packed": False})
        items.append({"id": _make_id("pk"), "label": "Universal travel adapter", "category": "Tech", "packed": False})
        items.append({"id": _make_id("pk"), "label": "Travel insurance copy", "category": "Documents", "packed": False})
    if "mountains" in categories:
        items.append({"id": _make_id("pk"), "label": "Warm fleece & windcheater", "category": "Clothing", "packed": False})
    if "beaches" in categories or "backwaters" in categories:
        items.append({"id": _make_id("pk"), "label": "Swimwear & light cotton layers", "category": "Clothing", "packed": False})
    return items


def generate_local_trip(form: dict[str, Any]) -> dict[str, Any]:
    dest = _get_destination(form.get("destinationId", "")) or _fallback_destination(
        form.get("customDestination") or form.get("destinationId") or "Surprise Getaway"
    )

    today = date.today()
    start_str = form.get("startDate") or (today + timedelta(days=14)).isoformat()
    end_str = form.get("endDate") or (today + timedelta(days=16)).isoformat()
    start_dt = date.fromisoformat(start_str)
    end_dt = date.fromisoformat(end_str)
    num_days = max(1, min(7, (end_dt - start_dt).days + 1))

    travellers = max(1, int(form.get("travellers", 2)))
    pace = form.get("pace", "balanced")
    per_day = 2 if pace == "relaxed" else 4 if pace == "packed" else 3
    titles = DAY_TITLES.get(dest["id"], [])

    pool = list(dest["attractions"]) + list(dest["backupPool"])
    used: set[str] = set()
    days = []

    for d in range(num_days):
        slot_order = (
            ["morning", "evening"]
            if per_day == 2
            else ["morning", "afternoon", "evening"]
            if per_day == 3
            else ["morning", "afternoon", "afternoon", "evening"]
        )
        cursor = 570
        prev_loc = dest["hotelAnchor"]
        activities = []

        for s, slot in enumerate(slot_order):
            cand = next(
                (a for a in pool if a["id"] not in used and a.get("bestTime") == slot),
                None,
            ) or next((a for a in pool if a["id"] not in used), None)
            if cand is None:
                cand = dest["attractions"][(d * per_day + s) % len(dest["attractions"])]
            else:
                used.add(cand["id"])

            travel = estimate_travel_minutes(prev_loc, cand)
            start_min = 570 if s == 0 else math.ceil((cursor + max(15, travel)) / 5) * 5
            end_min = start_min + int(cand["durationMinutes"])
            cursor = end_min

            activities.append(
                {
                    "id": _make_id("act"),
                    "name": cand["name"],
                    "startTime": minutes_to_time(start_min),
                    "endTime": minutes_to_time(end_min),
                    "location": cand["area"],
                    "area": cand["area"],
                    "category": cand["category"],
                    "durationMinutes": cand["durationMinutes"],
                    "cost": int(cand["costPerPerson"]) * travellers,
                    "travelTimeFromPrev": 10 if s == 0 else travel,
                    "lat": cand["lat"],
                    "lng": cand["lng"],
                    "indoor": bool(cand["indoor"]),
                    "description": cand["description"],
                    "status": "scheduled",
                }
            )
            prev_loc = cand

        cats = list(dict.fromkeys(a["category"] for a in activities))
        days.append(
            {
                "dayNumber": d + 1,
                "date": (start_dt + timedelta(days=d)).isoformat(),
                "title": titles[d] if d < len(titles) else f"Day {d + 1} in {dest['name']}",
                "summary": f"A {pace}-paced day blending {', '.join(cats)}.",
                "activities": activities,
            }
        )

    budget = max(5000, int(form.get("budget", 30000)))
    accomm = form.get("accommodation", "boutique")
    trans = form.get("transportation", "cab")
    accomm_ratio = 0.42 if accomm == "luxury" else 0.35 if accomm == "boutique" else 0.28
    trans_ratio = 0.18 if trans == "cab" else 0.12

    today_iso = today.isoformat()
    status = (
        "completed"
        if end_str < today_iso
        else "ongoing"
        if start_str <= today_iso <= end_str
        else "upcoming"
    )
    now = datetime.utcnow().isoformat() + "Z"

    return {
        "id": _make_id("trip"),
        "title": f"{dest['name']} {num_days}-Day Escape",
        "destinationId": dest["id"],
        "destinationName": dest["name"],
        "destinationCode": dest["code"],
        "destinationImage": dest["image"],
        "country": dest["country"],
        "lat": dest["lat"],
        "lng": dest["lng"],
        "startDate": start_str,
        "endDate": end_str,
        "travellers": travellers,
        "travellerType": form.get("travellerType", "couple"),
        "budget": budget,
        "budgetAllocations": {
            "accommodation": round(budget * accomm_ratio),
            "transportation": round(budget * trans_ratio),
            "food": round(budget * 0.18),
            "other": round(budget * 0.08),
        },
        "moods": form.get("moods") or dest["moods"][:2],
        "interests": form.get("interests") or [],
        "transportation": trans,
        "accommodation": accomm,
        "pace": pace,
        "status": status,
        "days": days,
        "backupActivities": dest["backupPool"],
        "transportTips": dest["transportTips"],
        "hotelAnchor": dest["hotelAnchor"],
        "changeHistory": [
            {
                "id": _make_id("chg"),
                "timestamp": now,
                "type": "generation",
                "title": "AI Itinerary Generated",
                "summary": f"Built a {num_days}-day {pace} itinerary for {travellers} traveller(s) in {dest['name']}.",
                "budgetDelta": 0,
            }
        ],
        "packingList": _packing_list(dest.get("categories", []), dest.get("country", "India")),
        "memories": [],
        "engine": "local",
        "createdAt": now,
        "updatedAt": now,
    }


def resolve_disruption(trip: dict[str, Any], scenario: dict[str, Any]) -> dict[str, Any]:
    dest = _get_destination(trip.get("destinationId", "")) or DESTINATIONS[0]
    pool = (
        list(trip.get("backupActivities", []))
        + list(dest.get("backupPool", []))
        + list(dest.get("attractions", []))
    )
    scheduled = {
        a["name"].lower()
        for d in trip.get("days", [])
        for a in d.get("activities", [])
    }
    travellers = max(1, int(trip.get("travellers", 1)))

    def pick_replacement(prefer_indoor: bool = False, cheaper_than: float | None = None):
        unused = [b for b in pool if b["name"].lower() not in scheduled]
        candidates = unused or pool
        for b in candidates:
            if prefer_indoor and not b.get("indoor"):
                continue
            if cheaper_than is not None and b["costPerPerson"] * travellers > cheaper_than:
                continue
            return b
        if prefer_indoor:
            for b in candidates:
                if b.get("indoor"):
                    return b
        return candidates[0]

    revised_days = copy.deepcopy(trip.get("days", []))
    target_day_num = int(scenario.get("dayNumber", 1))
    target_day = next(
        (d for d in revised_days if d["dayNumber"] == target_day_num),
        revised_days[0],
    )
    conflicts_before = len(detect_schedule_conflicts(trip.get("days", [])))
    replacements = []
    budget_delta = 0
    new_total_budget = None
    title = "Disruption Recovery Plan"
    summary = ""
    assistant_msg = ""
    s_type = scenario.get("type", "attraction-closed")

    if s_type == "heavy-rain":
        title = f"Rain-Safe Plan for Day {target_day['dayNumber']}"
        outdoors = [a for a in target_day["activities"] if not a.get("indoor")]
        if not outdoors:
            assistant_msg = f"Good news! Day {target_day['dayNumber']} is already completely indoor and rain-safe."
            summary = "No outdoor stops needed replacement."
        else:
            for act in outdoors:
                rep = pick_replacement(prefer_indoor=True)
                scheduled.add(rep["name"].lower())
                new_cost = int(rep["costPerPerson"]) * travellers
                budget_delta += new_cost - int(act.get("cost", 0))
                idx = next(i for i, x in enumerate(target_day["activities"]) if x["id"] == act["id"])
                target_day["activities"][idx] = {
                    **act,
                    "name": rep["name"],
                    "location": rep["area"],
                    "area": rep["area"],
                    "category": rep["category"],
                    "durationMinutes": rep["durationMinutes"],
                    "cost": new_cost,
                    "lat": rep["lat"],
                    "lng": rep["lng"],
                    "indoor": True,
                    "description": rep["description"],
                    "status": "replaced",
                    "replacedFrom": act["name"],
                }
                replacements.append(
                    {
                        "originalName": act["name"],
                        "originalTime": f"{act['startTime']}–{act['endTime']}",
                        "originalCost": act["cost"],
                        "reason": "Heavy rain forecast — outdoor stop exposed",
                        "replacementName": rep["name"],
                        "replacementTime": f"{act['startTime']}–{minutes_to_time(time_to_minutes(act['startTime']) + rep['durationMinutes'])}",
                        "replacementCost": new_cost,
                        "travelTimeImpact": "Indoor-safe alternative",
                    }
                )
            target_day["activities"] = reflow_day_timeline(target_day)["activities"]
            assistant_msg = f"Rain is rolling in on Day {target_day['dayNumber']}! I swapped {len(replacements)} outdoor stop(s) for cozy indoor backups and refreshed your travel times."
            summary = f"Swapped {len(replacements)} outdoor stops to indoor backups."

    elif s_type == "transport-delay":
        delay = int(scenario.get("delayMinutes", 120))
        title = f"Delay Recovery (+{delay} min on Day {target_day['dayNumber']})"
        first_start = time_to_minutes(target_day["activities"][0]["startTime"]) if target_day["activities"] else 570
        reflowed = reflow_day_timeline(target_day, min(780, first_start + delay))
        for orig, nxt in zip(target_day["activities"], reflowed["activities"]):
            if nxt["startTime"] != orig["startTime"]:
                shift = time_to_minutes(nxt["startTime"]) - time_to_minutes(orig["startTime"])
                replacements.append(
                    {
                        "originalName": orig["name"],
                        "originalTime": f"{orig['startTime']}–{orig['endTime']}",
                        "originalCost": orig["cost"],
                        "reason": f"Shifted after +{delay} min transport delay",
                        "replacementName": orig["name"],
                        "replacementTime": f"{nxt['startTime']}–{nxt['endTime']}",
                        "replacementCost": orig["cost"],
                        "travelTimeImpact": f"+{shift} min shift",
                    }
                )
        target_day["activities"] = reflowed["activities"]
        assistant_msg = f"No stress about the {delay}-minute delay! I shifted Day {target_day['dayNumber']} cleanly with zero overlapping stops."
        summary = f"Rescheduled {len(replacements)} stops after a {delay}-min delay."

    elif s_type == "budget-cut":
        pct = int(scenario.get("budgetCutPercent", 20))
        new_total_budget = max(5000, round(float(trip.get("budget", 30000)) * (1 - pct / 100)))
        title = f"Budget-Friendly Rebalance (-{pct}%)"
        priciest = max(target_day["activities"], key=lambda a: a.get("cost", 0), default=None)
        if priciest and priciest.get("cost", 0) > 0:
            rep = pick_replacement(prefer_indoor=False, cheaper_than=max(0, priciest["cost"] - 200))
            new_cost = int(rep["costPerPerson"]) * travellers
            budget_delta = new_cost - int(priciest["cost"])
            idx = next(i for i, x in enumerate(target_day["activities"]) if x["id"] == priciest["id"])
            target_day["activities"][idx] = {
                **priciest,
                "name": rep["name"],
                "location": rep["area"],
                "area": rep["area"],
                "category": rep["category"],
                "durationMinutes": rep["durationMinutes"],
                "cost": new_cost,
                "lat": rep["lat"],
                "lng": rep["lng"],
                "indoor": bool(rep["indoor"]),
                "description": rep["description"],
                "status": "replaced",
                "replacedFrom": priciest["name"],
            }
            replacements.append(
                {
                    "originalName": priciest["name"],
                    "originalTime": f"{priciest['startTime']}–{priciest['endTime']}",
                    "originalCost": priciest["cost"],
                    "reason": f"Highest-cost stop after {pct}% budget cut",
                    "replacementName": rep["name"],
                    "replacementTime": f"{priciest['startTime']}–{minutes_to_time(time_to_minutes(priciest['startTime']) + rep['durationMinutes'])}",
                    "replacementCost": new_cost,
                    "travelTimeImpact": "Budget saver · similar area",
                }
            )
        target_day["activities"] = reflow_day_timeline(target_day)["activities"]
        assistant_msg = f"Done! I trimmed your target budget to {format_inr(new_total_budget)} and swapped your priciest Day {target_day['dayNumber']} stop for a lower-cost gem."
        summary = f"Trimmed cap to {format_inr(new_total_budget)} and swapped 1 activity."

    else:
        act_id = scenario.get("activityId")
        act = next(
            (a for a in target_day["activities"] if a["id"] == act_id),
            target_day["activities"][0] if target_day["activities"] else None,
        )
        if act:
            title = f"Replacement for {act['name']}"
            rep = pick_replacement(prefer_indoor=False)
            new_cost = int(rep["costPerPerson"]) * travellers
            budget_delta = new_cost - int(act.get("cost", 0))
            idx = next(i for i, x in enumerate(target_day["activities"]) if x["id"] == act["id"])
            target_day["activities"][idx] = {
                **act,
                "name": rep["name"],
                "location": rep["area"],
                "area": rep["area"],
                "category": rep["category"],
                "durationMinutes": rep["durationMinutes"],
                "cost": new_cost,
                "lat": rep["lat"],
                "lng": rep["lng"],
                "indoor": bool(rep["indoor"]),
                "description": rep["description"],
                "status": "replaced",
                "replacedFrom": act["name"],
            }
            reflowed = reflow_day_timeline(target_day)
            target_day["activities"] = reflowed["activities"]
            updated = target_day["activities"][idx]
            replacements.append(
                {
                    "originalName": act["name"],
                    "originalTime": f"{act['startTime']}–{act['endTime']}",
                    "originalCost": act["cost"],
                    "reason": scenario.get("customNote") or "Planned attraction unavailable / closed",
                    "replacementName": rep["name"],
                    "replacementTime": f"{updated['startTime']}–{updated['endTime']}",
                    "replacementCost": new_cost,
                    "travelTimeImpact": f"{updated['travelTimeFromPrev']} min from previous stop",
                }
            )
            assistant_msg = f"Oops! One of your planned stops ({act['name']}) is unavailable. I checked your schedule and found {rep['name']} that fits your remaining time!"
            summary = f'Replaced "{act["name"]}" with "{rep["name"]}" on Day {target_day["dayNumber"]}.'

    return {
        "id": _make_id("prop"),
        "type": s_type,
        "title": title,
        "summary": summary,
        "assistantMessage": assistant_msg,
        "replacements": replacements,
        "budgetDelta": budget_delta,
        "newTotalBudget": new_total_budget,
        "conflictsResolved": max(0, conflicts_before - len(detect_schedule_conflicts(revised_days))),
        "revisedDays": revised_days,
        "engine": "local",
    }


def chat_buddy(trip: dict[str, Any], message: str) -> dict[str, Any]:
    q = str(message or "").lower()
    budget = calculate_budget_summary(trip)
    conflicts = detect_schedule_conflicts(trip.get("days", []))
    days = trip.get("days", [])
    day1 = days[0]
    day2 = days[1] if len(days) > 1 else day1
    backups = trip.get("backupActivities", [])
    first_backup = backups[0] if backups else None
    travellers = max(1, int(trip.get("travellers", 1)))
    tools_used: list[str] = []
    actions: list[dict[str, Any]] = []

    if "rain" in q or "weather" in q:
        tools_used.extend(["check_indoor_alternatives", "scan_day_schedule"])
        outdoors = [a for a in day2["activities"] if not a.get("indoor")]
        if outdoors:
            names = ", ".join(o["name"] for o in outdoors)
            content = f"I checked Day {day2['dayNumber']} ({day2['title']}) and spotted {len(outdoors)} outdoor stop(s): {names}. Tap below to swap them for cozy indoor backups!"
            actions.append(
                {
                    "id": _make_id("actn"),
                    "toolName": "swap_for_rain",
                    "label": f"Make Day {day2['dayNumber']} rain-safe",
                    "payload": {"dayNumber": day2["dayNumber"]},
                }
            )
        else:
            content = f"Good news! Day {day2['dayNumber']} is already completely indoor and rain-safe."
    elif "budget" in q or "cost" in q or "money" in q:
        tools_used.append("calculate_budget_summary")
        content = (
            f"Live {trip['destinationName']} budget snapshot:\n"
            f"• Total budget: {format_inr(budget['totalBudget'])}\n"
            f"• Estimated spend: {format_inr(budget['totalSpent'])} ({budget['percentUsed']}%)\n"
            f"• Remaining: {format_inr(budget['remaining'])} ({format_inr(budget['perPerson'])}/person)"
        )
        actions.append(
            {
                "id": _make_id("actn"),
                "toolName": "update_budget",
                "label": "Trim budget cap by 15%",
                "payload": {"newBudget": round(float(trip["budget"]) * 0.85)},
            }
        )
        actions.append(
            {
                "id": _make_id("actn"),
                "toolName": "open_disruptions",
                "label": "Open Disruption Centre",
                "payload": {},
            }
        )
    elif "hotel" in q or "near" in q:
        tools_used.append("search_nearby_attractions")
        anchor = trip.get("hotelAnchor", {"name": "your stay", "area": trip["destinationName"]})
        lines = "\n".join(
            f"• {b['name']} ({b['durationMinutes']} min · {format_inr(b['costPerPerson'] * travellers)})"
            for b in backups[:2]
        )
        content = f"Near {anchor['name']} ({anchor['area']}), check out:\n{lines}"
        if first_backup:
            actions.append(
                {
                    "id": _make_id("actn"),
                    "toolName": "add_activity",
                    "label": f'Add "{first_backup["name"]}" to Day {day1["dayNumber"]}',
                    "payload": {"dayNumber": day1["dayNumber"], "attractionId": first_backup["id"]},
                }
            )
    elif "add" in q or "another" in q:
        tools_used.extend(["suggest_backup_activity", "check_schedule_conflicts"])
        if first_backup:
            content = f"How about adding {first_backup['name']} ({first_backup['durationMinutes']} min · {format_inr(first_backup['costPerPerson'] * travellers)} total)? Click below and I'll auto-adjust travel gaps on Day {day2['dayNumber']}."
            actions.append(
                {
                    "id": _make_id("actn"),
                    "toolName": "add_activity",
                    "label": f'Add "{first_backup["name"]}" to Day {day2["dayNumber"]}',
                    "payload": {"dayNumber": day2["dayNumber"], "attractionId": first_backup["id"]},
                }
            )
        else:
            content = "You've already added all curated backups! Add a custom stop from the Dashboard anytime."
    elif "revised" in q or "conflict" in q or "history" in q:
        tools_used.extend(["detect_schedule_conflicts", "get_change_history"])
        last = (trip.get("changeHistory") or [None])[0]
        last_txt = f"{last['title']} — {last['summary']}" if last else "Original itinerary."
        content = f"Your itinerary has {len(conflicts)} active conflict(s).\nLatest change: {last_txt}"
        if conflicts:
            actions.append(
                {
                    "id": _make_id("actn"),
                    "toolName": "optimize_schedule",
                    "label": "Auto-reflow all days",
                    "payload": {},
                }
            )
    elif "tomorrow" in q or "what should" in q:
        tools_used.append("get_day_itinerary")
        lines = "\n".join(
            f"• {a['startTime']}–{a['endTime']} — {a['name']} ({a['location']})"
            for a in day2["activities"]
        )
        content = f"Day {day2['dayNumber']}: {day2['title']} ({day2['date']})\n{lines}"
    else:
        tools_used.append("get_trip_context")
        content = f"I'm tracking {trip['title']} ({len(days)} days, {travellers} travellers, {format_inr(budget['remaining'])} left). Ask me about tomorrow's stops, nearby places, rain backups, or budget changes!"

    return {
        "id": _make_id("msg"),
        "role": "assistant",
        "content": content,
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "toolsUsed": tools_used,
        "actions": actions,
        "engine": "local",
    }
