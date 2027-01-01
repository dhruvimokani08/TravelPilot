// Connects to the Node.js Express backend when running, with safe local JS fallback
(function () {
  const BASE = window.location.protocol === "file:" ? "http://localhost:3000" : "";

  async function postJSON(path, body) {
    const res = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function generateTrip(formInput) {
    try {
      const data = await postJSON("/api/itinerary/generate", formInput);
      if (data.trip) return data.trip;
    } catch {}
    // Local browser fallback
    const days = Math.max(
      1,
      Math.min(7, Math.round((new Date(formInput.endDate) - new Date(formInput.startDate)) / 86400000) + 1)
    );
    return TPStore.buildSeedTrip(
      formInput.destinationId,
      `trip-${Date.now()}`,
      `${(TPStore.DESTINATIONS.find((d) => d.id === formInput.destinationId)?.name || formInput.customDestination || "Custom")} ${days}-Day Escape`,
      14,
      14 + days - 1,
      formInput.travellers,
      formInput.budget,
      "upcoming"
    );
  }

  async function resolveDisruption(trip, scenario) {
    try {
      const data = await postJSON("/api/disruptions/resolve", { trip, scenario });
      if (data.proposal) return data.proposal;
    } catch {}
    // Local browser fallback
    const cloned = JSON.parse(JSON.stringify(trip.days));
    const day = cloned.find((d) => d.dayNumber === Number(scenario.dayNumber)) || cloned[0];
    const backup = (trip.backupActivities || [])[0] || {
      name: "Local Indoor Museum", area: "Old Town", category: "culture", durationMinutes: 75, costPerPerson: 300, lat: trip.lat, lng: trip.lng, indoor: true, description: "Sheltered cultural alternative.",
    };
    const orig = day.activities[0];
    const newCost = backup.costPerPerson * (trip.travellers || 2);
    const replacements = [];
    if (orig) {
      day.activities[0] = {
        ...orig, name: backup.name, location: backup.area, area: backup.area, durationMinutes: backup.durationMinutes,
        cost: newCost, indoor: true, description: backup.description, status: "replaced", replacedFrom: orig.name,
      };
      replacements.push({
        originalName: orig.name, originalTime: `${orig.startTime}–${orig.endTime}`, originalCost: orig.cost,
        reason: scenario.type === "heavy-rain" ? "Heavy rain alert" : "Attraction unavailable",
        replacementName: backup.name, replacementTime: `${orig.startTime}–${orig.endTime}`, replacementCost: newCost,
        travelTimeImpact: "Indoor-safe swap",
      });
    }
    return {
      id: `prop-${Date.now()}`,
      type: scenario.type,
      title: `Recovery Plan for Day ${day.dayNumber}`,
      summary: `Swapped "${orig?.name || "stop"}" with "${backup.name}".`,
      assistantMessage: `No worries! I checked your schedule and swapped in ${backup.name} so your Day ${day.dayNumber} stays smooth.`,
      replacements,
      budgetDelta: orig ? newCost - orig.cost : 0,
      revisedDays: cloned,
      engine: "local",
    };
  }

  async function chatPilotBuddy(trip, message) {
    try {
      const data = await postJSON("/api/pilot-buddy/chat", { trip, message });
      if (data.reply) return data.reply;
    } catch {}
    const q = String(message).toLowerCase();
    const budget = TPStore.calculateBudget(trip);
    const backup = (trip.backupActivities || [])[0];
    let content = `I'm tracking ${trip.title} (${TPCommon.formatINR(budget.remaining)} remaining). Ask about tomorrow's stops, rain backups, or your budget!`;
    const toolsUsed = ["get_trip_context"];
    const actions = [];
    if (q.includes("rain")) {
      toolsUsed.push("check_indoor_alternatives");
      content = `I checked your schedule! If rain arrives, tap below to swap outdoor stops for indoor backups.`;
      actions.push({ id: `a-${Date.now()}`, toolName: "swap_for_rain", label: "Make Day 1 rain-safe", payload: { dayNumber: 1 } });
    } else if (q.includes("budget")) {
      toolsUsed.push("calculate_budget_summary");
      content = `Your ${trip.destinationName} budget is ${TPCommon.formatINR(budget.totalSpent)} / ${TPCommon.formatINR(budget.totalBudget)} (${TPCommon.formatINR(budget.remaining)} remaining).`;
      actions.push({ id: `a-${Date.now()}`, toolName: "update_budget", label: "Trim budget cap 15%", payload: { newBudget: Math.round(trip.budget * 0.85) } });
    } else if (q.includes("add") && backup) {
      content = `How about adding ${backup.name} to Day 1?`;
      actions.push({ id: `a-${Date.now()}`, toolName: "add_activity", label: `Add "${backup.name}"`, payload: { dayNumber: 1, attractionId: backup.id } });
    }
    return { id: `m-${Date.now()}`, role: "assistant", content, toolsUsed, actions, engine: "local" };
  }

  async function fetchWeather(lat, lng) {
    try {
      const r = await fetch(`${BASE}/api/weather?lat=${lat}&lng=${lng}`);
      if (r.ok) return r.json();
    } catch {}
    return {
      source: "fallback",
      days: [
        { date: "Day 1", tempMax: 29, tempMin: 18, condition: "Sunny", icon: "☀️", rainChance: 10 },
        { date: "Day 2", tempMax: 28, tempMin: 17, condition: "Partly cloudy", icon: "⛅", rainChance: 20 },
        { date: "Day 3", tempMax: 26, tempMin: 18, condition: "Light showers", icon: "🌦️", rainChance: 55 },
        { date: "Day 4", tempMax: 29, tempMin: 18, condition: "Sunny", icon: "☀️", rainChance: 5 },
        { date: "Day 5", tempMax: 30, tempMin: 19, condition: "Clear sky", icon: "☀️", rainChance: 5 },
      ],
    };
  }

  window.TPApi = { generateTrip, resolveDisruption, chatPilotBuddy, fetchWeather };
})();
