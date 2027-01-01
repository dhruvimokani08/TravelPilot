"""Schedule conflict detection, travel time estimates, and timeline reflow."""

import math
from typing import Any


def time_to_minutes(hhmm: str) -> int:
    try:
        parts = str(hhmm or "09:00").split(":")
        h = int(parts[0])
        m = int(parts[1])
        return h * 60 + m
    except (ValueError, IndexError):
        return 540


def minutes_to_time(total_minutes: float) -> str:
    clamped = max(0, min(23 * 60 + 55, round(total_minutes)))
    h = clamped // 60
    m = clamped % 60
    return f"{h:02d}:{m:02d}"


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lng = math.radians(lng2 - lng1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lng / 2) ** 2
    )
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def estimate_travel_minutes(origin: dict[str, Any], dest: dict[str, Any]) -> int:
    km = haversine_km(
        float(origin.get("lat", 0)),
        float(origin.get("lng", 0)),
        float(dest.get("lat", 0)),
        float(dest.get("lng", 0)),
    )
    if km < 0.25:
        return 5
    return max(5, min(120, round((km / 22.0) * 60 + 5)))


def detect_schedule_conflicts(days: list[dict[str, Any]]) -> list[dict[str, Any]]:
    conflicts: list[dict[str, Any]] = []
    for day in days or []:
        activities = sorted(
            day.get("activities", []),
            key=lambda a: time_to_minutes(a.get("startTime", "09:00")),
        )
        for i, curr in enumerate(activities):
            if curr.get("status") == "unavailable":
                conflicts.append(
                    {
                        "id": f"unavail-{curr['id']}",
                        "dayNumber": day["dayNumber"],
                        "type": "unavailable",
                        "severity": "high",
                        "activityIds": [curr["id"]],
                        "message": f'"{curr["name"]}" is marked unavailable.',
                        "suggestion": "Swap in a nearby backup inside Disruption Centre.",
                    }
                )

            if i < len(activities) - 1:
                nxt = activities[i + 1]
                gap = time_to_minutes(nxt["startTime"]) - time_to_minutes(curr["endTime"])
                needed = estimate_travel_minutes(curr, nxt)
                if gap < 0:
                    conflicts.append(
                        {
                            "id": f"overlap-{curr['id']}-{nxt['id']}",
                            "dayNumber": day["dayNumber"],
                            "type": "overlap",
                            "severity": "high",
                            "activityIds": [curr["id"], nxt["id"]],
                            "message": f'"{curr["name"]}" overlaps "{nxt["name"]}" by {abs(gap)} min.',
                            "suggestion": "Auto-reflow the day to remove the overlap.",
                        }
                    )
                elif gap < max(5, needed - 5):
                    conflicts.append(
                        {
                            "id": f"buffer-{curr['id']}-{nxt['id']}",
                            "dayNumber": day["dayNumber"],
                            "type": "tight-buffer",
                            "severity": "medium",
                            "activityIds": [curr["id"], nxt["id"]],
                            "message": f'Only {gap} min between "{curr["name"]}" and "{nxt["name"]}" (~{needed} min travel).',
                            "suggestion": "Add a short travel buffer or auto-reflow.",
                        }
                    )
    return conflicts


def reflow_day_timeline(day: dict[str, Any], start_hour_minutes: int = 570) -> dict[str, Any]:
    cursor = start_hour_minutes
    prev: dict[str, Any] | None = None
    updated_activities = []

    for act in day.get("activities", []):
        travel = estimate_travel_minutes(prev, act) if prev else 10
        start = (
            math.ceil((cursor + max(10, travel)) / 5) * 5
            if prev
            else start_hour_minutes
        )
        end = start + int(act.get("durationMinutes", 60))
        cursor = end
        item = {
            **act,
            "startTime": minutes_to_time(start),
            "endTime": minutes_to_time(end),
            "travelTimeFromPrev": travel if prev else 0,
        }
        prev = item
        updated_activities.append(item)

    return {**day, "activities": updated_activities}
