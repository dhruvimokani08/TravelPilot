TPCommon.renderNavbar("");
TPCommon.renderFooter();

const STEPS = [
  { id: 1, label: "Destination", emoji: "📍" },
  { id: 2, label: "Dates", emoji: "📅" },
  { id: 3, label: "Travellers", emoji: "🧳" },
  { id: 4, label: "Budget", emoji: "💰" },
  { id: 5, label: "Personality", emoji: "✨" },
  { id: 6, label: "Preferences", emoji: "⚙️" },
];

const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

let step = 1;
let regionFilter = "all";
const form = {
  destinationId: TPCommon.getParam("destination") || "udaipur",
  customDestination: "",
  startDate: addDays(14),
  endDate: addDays(16),
  travellers: 2,
  travellerType: "couple",
  budget: 30000,
  moods: ["royal", "foodie"],
  interests: ["Culture & Forts", "Local Food"],
  transportation: "cab",
  accommodation: "boutique",
  pace: "balanced",
};

const stepContent = document.getElementById("stepContent");
const stepPills = document.getElementById("stepPills");
const wizardBar = document.getElementById("wizardBar");
const wizardPlane = document.getElementById("wizardPlane");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");

function renderProgress() {
  const pct = step === 7 ? 100 : Math.max(8, Math.round(((step - 1) / 6) * 100));
  wizardBar.style.width = `${pct}%`;
  wizardPlane.style.left = `${Math.min(96, Math.max(6, pct))}%`;
  stepPills.innerHTML = STEPS.map(
    (s) => `<button class="chip ${step === s.id ? "active" : ""}" style="${step > s.id ? "background:#A9D9C1;color:#243B53" : ""}" data-s="${s.id}">${step > s.id ? "✓" : s.emoji} ${s.label}</button>`
  ).join("");
  stepPills.querySelectorAll("[data-s]").forEach((b) => {
    b.onclick = () => { step = Number(b.dataset.s); render(); };
  });
}

function render() {
  renderProgress();
  prevBtn.disabled = step === 1;
  nextBtn.style.display = step === 7 ? "none" : "inline-flex";
  nextBtn.textContent = step === 6 ? "Review Plan →" : "Next Step →";

  const selectedDest = TPStore.DESTINATIONS.find((d) => d.id === form.destinationId);
  const days = Math.max(1, Math.min(7, Math.round((new Date(form.endDate) - new Date(form.startDate)) / 86400000) + 1));

  if (step === 1) {
    const destList = TPStore.DESTINATIONS.filter(
      (d) => regionFilter === "all" || (d.region || (d.country === "India" ? "india" : "international")) === regionFilter
    );
    stepContent.innerHTML = `
      <div class="flex-between">
        <div>
          <h2 style="font-size:1.85rem">1. Where are you going?</h2>
          <p class="muted text-sm mt-1">Choose from India or international postcard destinations, or enter your own.</p>
        </div>
        <div class="chip-row">
          <button class="chip ${regionFilter === "all" ? "active" : ""}" data-rf="all">All (13)</button>
          <button class="chip ${regionFilter === "india" ? "active" : ""}" data-rf="india">🇮🇳 India</button>
          <button class="chip ${regionFilter === "international" ? "active" : ""}" data-rf="international">🌍 International</button>
        </div>
      </div>
      <div class="grid grid-4 mt-4" style="gap:12px">
        ${destList.map(
          (d) => `
          <div class="postcard" data-pick="${d.id}" style="padding:8px;${form.destinationId === d.id && !form.customDestination ? "border:3px solid #243B53;box-shadow:0 0 0 4px rgba(255,209,102,0.7)" : ""}">
            <div class="postcard-img-wrap">
              <img src="${d.image}" alt="${d.name}" />
              <span class="postcard-code" style="font-size:0.65rem">${d.country === "India" ? "IN" : d.country.slice(0, 2).toUpperCase()}</span>
            </div>
            <strong style="margin-top:8px;font-size:0.95rem">${d.name}</strong>
            <span class="text-xs muted">${d.country === "India" ? d.tagline : d.country}</span>
          </div>`
        ).join("")}
      </div>
      <input id="customDest" class="input mt-4" value="${TPCommon.escapeHtml(form.customDestination)}" placeholder="Or type another destination anywhere in the world (e.g. Rome, Singapore, Rishikesh)..." />
    `;
    stepContent.querySelectorAll("[data-rf]").forEach((el) => {
      el.onclick = () => { regionFilter = el.dataset.rf; render(); };
    });
    stepContent.querySelectorAll("[data-pick]").forEach((el) => {
      el.onclick = () => {
        form.destinationId = el.dataset.pick;
        form.customDestination = "";
        const picked = TPStore.DESTINATIONS.find((x) => x.id === el.dataset.pick);
        if (picked && picked.country !== "India" && form.budget < 65000) {
          form.budget = Math.max(85000, picked.avgDailyBudget * days);
        }
        render();
      };
    });
    document.getElementById("customDest").oninput = (e) => {
      form.customDestination = e.target.value;
      if (e.target.value) form.destinationId = e.target.value;
    };
  } else if (step === 2) {
    stepContent.innerHTML = `
      <h2 style="font-size:1.85rem">2. When are you flying?</h2>
      <p class="muted text-sm mt-1">Pick departure and return dates — we'll power your trip countdown automatically!</p>
      <div class="grid grid-2 mt-6">
        <div class="card-warm"><label class="label">Departure Date</label><input id="startD" type="date" class="input" value="${form.startDate}" /></div>
        <div class="card-warm"><label class="label">Return Date</label><input id="endD" type="date" class="input" min="${form.startDate}" value="${form.endDate}" /></div>
      </div>
      <div class="badge mt-4" style="background:#A9DDF2;font-size:0.88rem;padding:8px 16px">✨ That’s a ${days}-day ${TPCommon.escapeHtml(form.customDestination || selectedDest?.name)} adventure!</div>
    `;
    document.getElementById("startD").onchange = (e) => {
      form.startDate = e.target.value;
      if (form.endDate < form.startDate) form.endDate = form.startDate;
      render();
    };
    document.getElementById("endD").onchange = (e) => { form.endDate = e.target.value; render(); };
  } else if (step === 3) {
    stepContent.innerHTML = `
      <h2 style="font-size:1.85rem">3. Who’s joining the crew?</h2>
      <p class="muted text-sm mt-1">Activity and meal costs adjust automatically for your group size.</p>
      <div class="card-warm mt-6" style="display:flex;align-items:center;justify-content:center;gap:28px;padding:34px">
        <button id="decT" class="btn btn-secondary" style="width:48px;height:48px;padding:0;font-size:1.4rem">−</button>
        <div style="text-align:center;min-width:100px">
          <div class="font-display" style="font-size:3rem;font-weight:800;line-height:1">${form.travellers}</div>
          <div class="text-xs font-bold muted">${form.travellers === 1 ? "TRAVELLER" : "TRAVELLERS"}</div>
        </div>
        <button id="incT" class="btn btn-primary" style="width:48px;height:48px;padding:0;font-size:1.4rem">+</button>
      </div>
      <div class="grid grid-4 mt-4" style="gap:10px">
        ${[["solo", "🎒 Solo"], ["couple", "💑 Couple"], ["family", "👨‍👩‍👧 Family"], ["friends", "🎉 Friends"]]
          .map(([id, label]) => `<button class="chip ${form.travellerType === id ? "active" : ""}" style="padding:14px;border-radius:16px" data-tt="${id}">${label}</button>`)
          .join("")}
      </div>
    `;
    document.getElementById("decT").onclick = () => { form.travellers = Math.max(1, form.travellers - 1); render(); };
    document.getElementById("incT").onclick = () => { form.travellers = Math.min(12, form.travellers + 1); render(); };
    stepContent.querySelectorAll("[data-tt]").forEach((b) => {
      b.onclick = () => { form.travellerType = b.dataset.tt; render(); };
    });
  } else if (step === 4) {
    stepContent.innerHTML = `
      <h2 style="font-size:1.85rem">4. What’s your total trip budget?</h2>
      <p class="muted text-sm mt-1">Cover stays, transport, food, and activities for all ${form.travellers} traveller(s).</p>
      <div class="card-warm mt-6" style="padding:32px;text-align:center">
        <div id="budDisplay" class="font-display" style="font-size:3rem;font-weight:800">${TPCommon.formatINR(form.budget)}</div>
        <p class="text-xs muted font-bold mt-1">~${TPCommon.formatINR(form.budget / form.travellers)} / person · ~${TPCommon.formatINR(form.budget / days)} / day</p>
        <input id="budRange" type="range" min="10000" max="350000" step="5000" value="${Math.min(350000, form.budget)}" style="width:100%;margin-top:20px;accent-color:#FF927D" />
        <div class="chip-row mt-4" style="justify-content:center">
          ${[25000, 45000, 85000, 150000, 250000].map((v) => `<button class="chip ${form.budget === v ? "active" : ""}" data-bv="${v}">${TPCommon.formatINR(v)}</button>`).join("")}
        </div>
      </div>
    `;
    document.getElementById("budRange").oninput = (e) => {
      form.budget = Number(e.target.value);
      document.getElementById("budDisplay").textContent = TPCommon.formatINR(form.budget);
    };
    stepContent.querySelectorAll("[data-bv]").forEach((b) => {
      b.onclick = () => { form.budget = Number(b.dataset.bv); render(); };
    });
  } else if (step === 5) {
    stepContent.innerHTML = `
      <h2 style="font-size:1.85rem">5. Pick your travel personality</h2>
      <p class="muted text-sm mt-1">Tap the moods that excite you most!</p>
      <div class="grid grid-3 mt-4" style="gap:12px">
        ${TPStore.TRAVEL_MOODS.map(
          (m) => `<button class="chip ${form.moods.includes(m.id) ? "active" : ""}" style="padding:14px;border-radius:16px;text-align:left;display:flex;align-items:center;gap:10px" data-m="${m.id}"><span style="font-size:1.3rem">${m.emoji}</span><span>${m.label}</span></button>`
        ).join("")}
      </div>
    `;
    stepContent.querySelectorAll("[data-m]").forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.m;
        form.moods = form.moods.includes(id) ? form.moods.filter((x) => x !== id) : [...form.moods, id];
        render();
      };
    });
  } else if (step === 6) {
    stepContent.innerHTML = `
      <h2 style="font-size:1.85rem">6. Preferences &amp; Comfort</h2>
      <div style="display:grid;gap:18px;margin-top:18px">
        <div><label class="label">Transportation</label><div class="chip-row">${[["cab", "🚕 Cab"], ["public", "🚌 Transit"], ["scooter", "🛵 Scooter"], ["walk-mix", "👟 Walk + Hop"]].map(([k, l]) => `<button class="chip ${form.transportation === k ? "active" : ""}" data-tr="${k}">${l}</button>`).join("")}</div></div>
        <div><label class="label">Accommodation</label><div class="chip-row">${[["budget", "🛏 Budget"], ["homestay", "🏡 Homestay"], ["boutique", "🏩 Boutique"], ["luxury", "✨ Luxury"]].map(([k, l]) => `<button class="chip ${form.accommodation === k ? "active" : ""}" data-ac="${k}">${l}</button>`).join("")}</div></div>
        <div><label class="label">Pace</label><div class="chip-row">${[["relaxed", "☕ Relaxed"], ["balanced", "⚖️ Balanced"], ["packed", "⚡ Packed"]].map(([k, l]) => `<button class="chip ${form.pace === k ? "active" : ""}" data-pa="${k}">${l}</button>`).join("")}</div></div>
      </div>
    `;
    stepContent.querySelectorAll("[data-tr]").forEach((b) => (b.onclick = () => { form.transportation = b.dataset.tr; render(); }));
    stepContent.querySelectorAll("[data-ac]").forEach((b) => (b.onclick = () => { form.accommodation = b.dataset.ac; render(); }));
    stepContent.querySelectorAll("[data-pa]").forEach((b) => (b.onclick = () => { form.pace = b.dataset.pa; render(); }));
  } else {
    stepContent.innerHTML = `
      <div style="text-align:center;padding:12px 0">
        <div style="width:76px;height:76px;margin:0 auto;border-radius:50%;background:#FFD166;border:2px solid #243B53;display:flex;align-items:center;justify-content:center;font-size:2.2rem">✈️</div>
        <h2 style="font-size:2rem;margin-top:16px">Your adventure is ready to be planned!</h2>
        <p class="muted text-sm mt-1">This trip will be saved privately to <strong>${TPCommon.escapeHtml(TPStore.getUser()?.email || "your account")}</strong>.</p>
        <div class="card-warm grid grid-2 mt-6" style="max-width:520px;margin-left:auto;margin-right:auto;text-align:left;border-style:dashed">
          <div><span class="label">Destination</span><strong>${TPCommon.escapeHtml(form.customDestination || selectedDest?.name)}</strong></div>
          <div><span class="label">Duration</span><strong>${days} Days (${form.startDate})</strong></div>
          <div><span class="label">Crew</span><strong>${form.travellers} · ${form.travellerType}</strong></div>
          <div><span class="label">Budget</span><strong>${TPCommon.formatINR(form.budget)}</strong></div>
        </div>
        <div id="genError" style="color:#991b1b;font-size:0.84rem;font-weight:700;margin-top:14px"></div>
        <button id="genBtn" class="btn btn-primary mt-4" style="padding:14px 32px;font-size:1rem">✨ Generate My Itinerary</button>
      </div>
    `;
    document.getElementById("genBtn").onclick = async () => {
      const btn = document.getElementById("genBtn");
      const errBox = document.getElementById("genError");
      btn.disabled = true;
      btn.textContent = "⏳ Building your smart itinerary...";
      errBox.textContent = "";
      try {
        const trip = await TPApi.generateTrip(form);
        window.location.href = `dashboard.html?id=${encodeURIComponent(trip.id)}`;
      } catch (err) {
        if (err.authRequired) {
          TPStore.redirectToLogin("Please sign in or log in to create a trip.");
          return;
        }
        errBox.textContent = err.message || "Could not create trip.";
        btn.disabled = false;
        btn.textContent = "✨ Generate My Itinerary";
      }
    };
  }
}

prevBtn.onclick = () => { step = Math.max(1, step - 1); render(); };
nextBtn.onclick = () => { step = Math.min(7, step + 1); render(); };

(async () => {
  stepContent.innerHTML = `<p class="muted font-bold" style="text-align:center;padding:60px 0">Checking your TravelPilot session...</p>`;
  prevBtn.style.display = "none";
  nextBtn.style.display = "none";
  try {
    const user = await TPApi.requireAuth("Please sign in or log in first to create a trip.");
    if (!user) return;
    TPCommon.renderNavbar("");
    prevBtn.style.display = "inline-flex";
    nextBtn.style.display = "inline-flex";
    render();
  } catch (err) {
    TPCommon.renderBackendError(stepContent, err);
  }
})();
