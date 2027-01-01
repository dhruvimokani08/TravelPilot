TPCommon.renderNavbar("trips");
TPCommon.renderFooter();

const tripId = TPCommon.getParam("id") || "trip-udaipur-demo";
let trip = TPStore.getTrip(tripId);

document.getElementById("backDash").href = `dashboard.html?id=${trip.id}`;
document.getElementById("toDisrupt").href = `disruptions.html?id=${trip.id}`;
document.getElementById("buddySubtitle").textContent = `Connected to ${trip.title} · ${trip.destinationName}`;

const PROMPTS = [
  "What should I do tomorrow?",
  "Find activities near my hotel.",
  "Can I add another activity?",
  "My budget has changed.",
  "What if it rains tomorrow?",
  "Show me my revised itinerary.",
];

let messages = TPStore.getChat(tripId);
if (!messages.length) {
  messages = [
    {
      id: "welcome",
      role: "assistant",
      content: `Hey! I'm Pilot Buddy, your co-pilot for ${trip.title}. Ask me about tomorrow's stops, nearby places, rainy-day swaps, or your budget!`,
      toolsUsed: ["load_trip_context"],
      actions: [],
    },
  ];
}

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
          <div class="msg-bubble">${m.content.replace(/\*\*/g, "")}</div>
          ${(m.toolsUsed || []).length ? `<div class="chip-row">${m.toolsUsed.map((t) => `<span class="badge" style="font-size:0.65rem;background:rgba(169,221,242,0.45)">🔧 ${t}()</span>`).join("")}</div>` : ""}
          ${(m.actions || []).length
            ? `<div class="chip-row">${m.actions
                .map(
                  (a) => `<button class="btn btn-sm ${a.applied ? "btn-mint" : "btn-primary"}" style="${a.applied ? "" : "background:#FFD166"}" ${a.applied ? "disabled" : ""} data-msg="${m.id}" data-act="${a.id}">${a.applied ? "✓ " : "✨ "}${a.label}</button>`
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
  trip = TPStore.getTrip(tripId);
  const msg = messages.find((m) => m.id === msgId);
  const action = msg?.actions?.find((a) => a.id === actId);
  if (!action || action.applied) return;

  if (action.toolName === "open_disruptions") {
    window.location.href = `disruptions.html?id=${trip.id}`;
    return;
  }
  if (action.toolName === "add_activity") {
    const bk = trip.backupActivities.find((b) => b.id === action.payload.attractionId) || trip.backupActivities[0];
    if (bk) {
      TPStore.updateTrip(trip.id, (prev) => {
        prev.days[0] = TPStore.reflowDay({
          ...prev.days[0],
          activities: [
            ...prev.days[0].activities,
            {
              id: `act-${Date.now()}`, name: bk.name, startTime: "16:00", endTime: "17:15", location: bk.area,
              area: bk.area, category: bk.category, durationMinutes: bk.durationMinutes,
              cost: bk.costPerPerson * (prev.travellers || 2), travelTimeFromPrev: 15, lat: bk.lat, lng: bk.lng,
              indoor: bk.indoor, description: bk.description, status: "scheduled",
            },
          ],
        });
        return prev;
      });
    }
  } else if (action.toolName === "update_budget") {
    TPStore.updateTrip(trip.id, (prev) => ({ ...prev, budget: Number(action.payload.newBudget || prev.budget) }));
  } else if (action.toolName === "swap_for_rain") {
    const prop = await TPApi.resolveDisruption(trip, { type: "heavy-rain", dayNumber: action.payload.dayNumber || 1 });
    TPStore.updateTrip(trip.id, (prev) => ({ ...prev, days: prop.revisedDays }));
  } else if (action.toolName === "optimize_schedule") {
    TPStore.updateTrip(trip.id, (prev) => ({ ...prev, days: prev.days.map((d) => TPStore.reflowDay(d)) }));
  }

  action.applied = true;
  TPStore.saveChat(tripId, messages);
  renderMessages();
  TPCommon.showToast(`Applied: ${action.label}`);
}

async function send(text) {
  const clean = String(text || "").trim();
  if (!clean) return;
  trip = TPStore.getTrip(tripId);
  messages.push({ id: `u-${Date.now()}`, role: "user", content: clean });
  chatInput.value = "";
  renderMessages();

  const reply = await TPApi.chatPilotBuddy(trip, clean);
  messages.push(reply);
  TPStore.saveChat(tripId, messages);
  renderMessages();
}

chatForm.onsubmit = (e) => {
  e.preventDefault();
  send(chatInput.value);
};

renderMessages();
