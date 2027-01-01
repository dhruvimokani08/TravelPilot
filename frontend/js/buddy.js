TPCommon.renderNavbar("trips");
TPCommon.renderFooter();

const tripIdParam = TPCommon.getParam("id") || "";
let trip = null;
let messages = [];

const PROMPTS = [
  "What should I do tomorrow?",
  "Find activities near my hotel.",
  "Can I add another activity?",
  "My budget has changed.",
  "What if it rains tomorrow?",
  "Show me my revised itinerary.",
];

const chatBody = document.getElementById("chatBody");
const promptBar = document.getElementById("promptBar");
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");

promptBar.innerHTML = PROMPTS.map((p) => `<button class="chip" data-p="${p}">${p}</button>`).join("");
promptBar.querySelectorAll("[data-p]").forEach((btn) => {
  btn.onclick = () => send(btn.dataset.p);
});

function renderMessages() {
  chatBody.innerHTML = messages
    .map(
      (m) => `
      <div class="msg-row ${m.role}">
        <div style="max-width:80%;display:grid;gap:6px">
          <div class="msg-bubble">${TPCommon.escapeHtml(m.content).replace(/\*\*/g, "")}</div>
          ${(m.toolsUsed || []).length ? `<div class="chip-row">${m.toolsUsed.map((t) => `<span class="badge" style="font-size:0.65rem;background:rgba(169,221,242,0.45)">🔧 ${TPCommon.escapeHtml(t)}()</span>`).join("")}</div>` : ""}
          ${(m.actions || []).length
            ? `<div class="chip-row">${m.actions
                .map(
                  (a) => `<button class="btn btn-sm ${a.applied ? "btn-mint" : "btn-primary"}" style="${a.applied ? "" : "background:#FFD166"}" ${a.applied ? "disabled" : ""} data-msg="${m.id}" data-act="${a.id}">${a.applied ? "✓ " : "✨ "}${TPCommon.escapeHtml(a.label)}</button>`
                )
                .join("")}</div>`
            : ""}
        </div>
      </div>`
    )
    .join("");

  chatBody.querySelectorAll("[data-act]").forEach((btn) => {
    btn.onclick = () => applyAction(btn.dataset.msg, btn.dataset.act);
  });
  chatBody.scrollTop = chatBody.scrollHeight;
}

async function applyAction(msgId, actId) {
  const msg = messages.find((m) => m.id === msgId);
  const action = msg?.actions?.find((a) => a.id === actId);
  if (!action || action.applied || !trip) return;

  try {
    if (action.toolName === "open_disruptions") {
      window.location.href = `disruptions.html?id=${encodeURIComponent(trip.id)}`;
      return;
    }
    if (action.toolName === "add_activity") {
      const bk = (trip.backupActivities || []).find((b) => b.id === action.payload.attractionId) || (trip.backupActivities || [])[0];
      if (bk) {
        trip.days[0] = TPStore.reflowDay({
          ...trip.days[0],
          activities: [
            ...trip.days[0].activities,
            {
              id: `act-${Date.now()}`, name: bk.name, startTime: "16:00", endTime: "17:15", location: bk.area,
              area: bk.area, category: bk.category, durationMinutes: bk.durationMinutes,
              cost: bk.costPerPerson * (trip.travellers || 2), travelTimeFromPrev: 15, lat: bk.lat, lng: bk.lng,
              indoor: bk.indoor, description: bk.description, status: "scheduled",
            },
          ],
        });
        trip = await TPApi.updateTrip(trip);
      }
    } else if (action.toolName === "update_budget") {
      trip.budget = Number(action.payload.newBudget || trip.budget);
      trip = await TPApi.updateTrip(trip);
    } else if (action.toolName === "swap_for_rain") {
      const prop = await TPApi.resolveDisruption(trip, { type: "heavy-rain", dayNumber: action.payload.dayNumber || 1 });
      trip.days = prop.revisedDays;
      trip = await TPApi.updateTrip(trip);
    } else if (action.toolName === "optimize_schedule") {
      trip.days = trip.days.map((d) => TPStore.reflowDay(d));
      trip = await TPApi.updateTrip(trip);
    }

    action.applied = true;
    await TPApi.saveChat(trip.id, messages);
    renderMessages();
    TPCommon.showToast(`Applied: ${action.label}`);
  } catch (err) {
    TPCommon.showToast(err.message);
  }
}

async function send(text) {
  const clean = String(text || "").trim();
  if (!clean || !trip) return;
  messages.push({ id: `u-${Date.now()}`, role: "user", content: clean });
  chatInput.value = "";
  renderMessages();

  try {
    const reply = await TPApi.chatPilotBuddy(trip, clean);
    messages.push(reply);
    await TPApi.saveChat(trip.id, messages);
    renderMessages();
  } catch (err) {
    TPCommon.showToast(err.message);
  }
}

chatForm.onsubmit = (e) => {
  e.preventDefault();
  send(chatInput.value);
};

(async () => {
  try {
    const user = await TPApi.requireAuth("Please sign in to chat with Pilot Buddy.");
    if (!user) return;
    TPCommon.renderNavbar("trips");
    if (!tripIdParam) {
      const list = await TPApi.listTrips();
      trip = list[0];
    } else {
      trip = await TPApi.getTrip(tripIdParam);
    }
    if (!trip) {
      window.location.href = "trips.html";
      return;
    }
    document.getElementById("backDash").href = `dashboard.html?id=${encodeURIComponent(trip.id)}`;
    document.getElementById("toDisrupt").href = `disruptions.html?id=${encodeURIComponent(trip.id)}`;
    document.getElementById("buddySubtitle").textContent = `Connected to ${trip.title} · ${trip.destinationName}`;

    const saved = await TPApi.getChat(trip.id);
    messages = saved.length
      ? saved
      : [
          {
            id: "welcome",
            role: "assistant",
            content: `Hey ${user.name}! I'm Pilot Buddy, your co-pilot for ${trip.title}. Ask me about tomorrow's stops, nearby places, rainy-day swaps, or your budget!`,
            toolsUsed: ["load_trip_context"],
            actions: [],
          },
        ];
    renderMessages();
  } catch (err) {
    TPCommon.renderBackendError(chatBody, err);
  }
})();
