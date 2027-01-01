"""Multi-category trip budget calculation helpers."""

from typing import Any


def calculate_budget_summary(trip: dict[str, Any]) -> dict[str, Any]:
    activities_cost = sum(
        0 if act.get("status") == "unavailable" else float(act.get("cost", 0))
        for day in trip.get("days", [])
        for act in day.get("activities", [])
    )

    alloc = trip.get("budgetAllocations") or {}
    accommodation = round(float(alloc.get("accommodation", 0)))
    transportation = round(float(alloc.get("transportation", 0)))
    food = round(float(alloc.get("food", 0)))
    other = round(float(alloc.get("other", 0)))
    activities = round(activities_cost)

    total_budget = float(trip.get("budget", 0))
    total_spent = accommodation + transportation + activities + food + other
    remaining = total_budget - total_spent
    percent_used = (
        min(140, round((total_spent / total_budget) * 100)) if total_budget > 0 else 0
    )
    days_count = max(1, len(trip.get("days", [])))
    travellers = max(1, int(trip.get("travellers", 1)))

    if total_spent > total_budget:
        status = "over"
    elif percent_used >= 88:
        status = "tight"
    else:
        status = "healthy"

    return {
        "totalBudget": total_budget,
        "accommodation": accommodation,
        "transportation": transportation,
        "activities": activities,
        "food": food,
        "other": other,
        "totalSpent": total_spent,
        "remaining": remaining,
        "percentUsed": percent_used,
        "perPerson": round(total_spent / travellers),
        "perDay": round(total_spent / days_count),
        "status": status,
    }


def format_inr(amount: float) -> str:
    abs_val = abs(round(amount or 0))
    sign = "-" if amount < 0 else ""
    return f"{sign}₹{abs_val:,}"
