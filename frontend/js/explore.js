TPCommon.renderNavbar("explore");
TPCommon.renderFooter();

const CATEGORIES = [
  { id: "all", label: "🌍 All Places" },
  { id: "beaches", label: "🏖️ Beaches" },
  { id: "mountains", label: "🏔️ Mountains" },
  { id: "historical", label: "🏰 Historical" },
  { id: "cities", label: "🏙️ Cities" },
  { id: "backwaters", label: "🛶 Backwaters" },
  { id: "spiritual", label: "🪔 Spiritual" },
];

let state = {
  query: "",
  region: TPCommon.getParam("region") || "all",
  category: "all",
  mood: TPCommon.getParam("mood") || "all",
};

const searchInput = document.getElementById("searchInput");
const categoryChips = document.getElementById("categoryChips");
const moodChips = document.getElementById("moodChips");
const destGrid = document.getElementById("destGrid");
const modal = document.getElementById("destModal");
const modalContent = document.getElementById("modalContent");

function renderChips() {
  const regions = [
    ["all", "🗺️ All Regions"],
    ["india", "🇮🇳 India"],
    ["international", "🌍 International"],
  ];
  categoryChips.innerHTML =
    regions
      .map(([id, label]) => `<button class="chip ${state.region === id ? "active" : ""}" style="${state.region === id ? "background:#A9DDF2" : ""}" data-reg="${id}">${label}</button>`)
      .join("") +
    `<span style="width:1px;height:24px;background:rgba(36,59,83,0.16);margin:auto 4px"></span>` +
    CATEGORIES.map(
      (c) => `<button class="chip ${state.category === c.id ? "active" : ""}" data-cat="${c.id}">${c.label}</button>`
    ).join("");
  categoryChips.querySelectorAll("[data-reg]").forEach((btn) => {
    btn.onclick = () => { state.region = btn.dataset.reg; renderChips(); renderGrid(); };
  });
  categoryChips.querySelectorAll("[data-cat]").forEach((btn) => {
    btn.onclick = () => { state.category = btn.dataset.cat; renderChips(); renderGrid(); };
  });

  moodChips.innerHTML =
    `<span class="label" style="margin:auto 6px auto 0">Mood:</span>` +
    `<button class="chip ${state.mood === "all" ? "active" : ""}" data-mood="all">Any</button>` +
    TPStore.TRAVEL_MOODS.map(
      (m) => `<button class="chip ${state.mood === m.id ? "active" : ""}" data-mood="${m.id}">${m.emoji} ${m.label}</button>`
    ).join("");
  moodChips.querySelectorAll("[data-mood]").forEach((btn) => {
    btn.onclick = () => { state.mood = btn.dataset.mood; renderChips(); renderGrid(); };
  });
}

function renderGrid() {
  const q = state.query.trim().toLowerCase();
  const list = TPStore.DESTINATIONS.filter((d) => {
    const matchQ =
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.state.toLowerCase().includes(q) ||
      d.country.toLowerCase().includes(q) ||
      d.tagline.toLowerCase().includes(q);
    const matchR = state.region === "all" || (d.region || (d.country === "India" ? "india" : "international")) === state.region;
    const matchC = state.category === "all" || d.categories.includes(state.category);
    const matchM = state.mood === "all" || d.moods.includes(state.mood);
    return matchQ && matchR && matchC && matchM;
  });

  if (!list.length) {
    destGrid.innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;padding:48px"><h3>No matching destinations</h3><p class="muted text-sm mt-1">Try clearing filters or enter a custom destination in Create Trip.</p></div>`;
    return;
  }

  destGrid.innerHTML = list.map(TPCommon.destinationCardHtml).join("");
  destGrid.querySelectorAll("[data-dest-id]").forEach((card) => {
    card.onclick = () => openModal(card.dataset.destId);
  });
}

function openModal(id) {
  const d = TPStore.DESTINATIONS.find((x) => x.id === id);
  if (!d) return;
  modalContent.innerHTML = `
    <div style="position:relative;height:240px;overflow:hidden;border-radius:26px 26px 0 0">
      <img src="${d.image}" alt="${d.name}" style="width:100%;height:100%;object-fit:cover" />
      <div style="position:absolute;inset:0;background:linear-gradient(to top,rgba(36,59,83,0.85),transparent)"></div>
      <div style="position:absolute;bottom:18px;left:22px;right:22px;color:#FFF8EC">
        <span class="badge" style="background:#FFD166">⭐ ${d.rating} · ${d.code}</span>
        <h2 style="font-size:2rem;margin-top:6px">${d.name} — ${d.tagline}</h2>
        <p class="text-xs" style="opacity:0.9">📍 ${d.state} · 📅 Best: ${d.bestSeason} · ~${TPCommon.formatINR(d.avgDailyBudget)}/day</p>
      </div>
    </div>
    <div style="padding:24px;display:grid;gap:18px">
      <p class="muted text-sm">${d.description}</p>
      <div>
        <h3 style="font-size:1.25rem;margin-bottom:10px">Popular Attractions</h3>
        <div class="grid grid-2" style="gap:12px">
          ${d.attractions
            .map(
              (a, i) => `
            <div class="card" style="padding:14px">
              <div class="flex-between">
                <strong style="font-size:0.95rem">${a.name}</strong>
                <span class="badge" style="font-size:0.65rem">${a.indoor ? "☔ Indoor" : "Outdoor"}</span>
              </div>
              <p class="text-xs muted mt-1">${a.description}</p>
              <div class="flex-between mt-3">
                <span class="text-xs font-bold muted">${a.durationMinutes}m · ${a.costPerPerson ? TPCommon.formatINR(a.costPerPerson) : "Free"}</span>
                <button class="btn btn-sky btn-sm" style="padding:4px 10px;font-size:0.7rem" data-add-idx="${i}">+ Add to Trip</button>
              </div>
            </div>`
            )
            .join("")}
        </div>
      </div>
      <div class="flex-between" style="padding-top:12px;border-top:2px dashed rgba(36,59,83,0.14)">
        <button class="btn btn-secondary btn-sm" onclick="document.getElementById('destModal').classList.remove('open')">Close</button>
        <a href="create.html?destination=${d.id}" class="btn btn-primary btn-sm">Plan My ${d.name} Trip ✈️</a>
      </div>
    </div>
  `;

  modalContent.querySelectorAll("[data-add-idx]").forEach((btn) => {
    btn.onclick = async () => {
      const user = await TPApi.requireAuth("Please sign in to add attractions to your trip.");
      if (!user) return;
      try {
        const trips = await TPApi.listTrips();
        const target = trips.find((t) => t.destinationId === d.id && t.status !== "completed") || trips[0];
        if (!target) {
          TPCommon.showToast("Create a trip first to add stops!");
          window.location.href = `create.html?destination=${d.id}`;
          return;
        }
        const att = d.attractions[Number(btn.dataset.addIdx)];
        target.days[0].activities.push({
          id: `act-${Date.now()}`,
          name: att.name,
          startTime: "16:00",
          endTime: "17:15",
          location: att.area,
          area: att.area,
          category: att.category,
          durationMinutes: att.durationMinutes,
          cost: att.costPerPerson * (target.travellers || 2),
          travelTimeFromPrev: 15,
          lat: att.lat,
          lng: att.lng,
          indoor: att.indoor,
          description: att.description,
          status: "scheduled",
        });
        await TPApi.updateTrip(target);
        TPCommon.showToast(`Added "${att.name}" to ${target.title}!`);
      } catch (err) {
        TPCommon.showToast(err.message || "Could not add stop.");
      }
    };
  });

  modal.classList.add("open");
}

searchInput.oninput = (e) => { state.query = e.target.value; renderGrid(); };
document.getElementById("modalClose").onclick = () => modal.classList.remove("open");
modal.onclick = (e) => { if (e.target === modal) modal.classList.remove("open"); };

renderChips();
renderGrid();

const highlight = TPCommon.getParam("highlight");
if (highlight) openModal(highlight);
