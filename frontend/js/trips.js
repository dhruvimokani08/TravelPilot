TPCommon.renderNavbar("trips");
TPCommon.renderFooter();

let filter = "all";
let trips = [];
const STAMP_COLORS = ["#E05A47", "#2B7A9E", "#3B8F6A", "#C98B1C"];

const filterRow = document.getElementById("tripFilters");
const grid = document.getElementById("tripsGrid");
const passportGrid = document.getElementById("passportGrid");

function render() {
  const completed = trips.filter((t) => t.status === "completed");

  const tabs = [
    ["all", `All Saved (${trips.length})`],
    ["upcoming", `Upcoming (${trips.filter((t) => t.status === "upcoming").length})`],
    ["ongoing", `Ongoing (${trips.filter((t) => t.status === "ongoing").length})`],
    ["completed", `Completed (${completed.length})`],
  ];

  filterRow.innerHTML = tabs
    .map(([id, label]) => `<button class="chip ${filter === id ? "active" : ""}" data-f="${id}">${label}</button>`)
    .join("");
  filterRow.querySelectorAll("[data-f]").forEach((btn) => {
    btn.onclick = () => { filter = btn.dataset.f; render(); };
  });

  const shown = filter === "all" ? trips : trips.filter((t) => t.status === filter);
  if (!shown.length) {
    grid.innerHTML = `
      <div class="card" style="grid-column:1/-1;text-align:center;padding:48px">
        <p style="font-size:2.4rem">🧳</p>
        <h3 class="mt-2">${trips.length === 0 ? "Your travel passport is brand new!" : "No trips in this tab yet"}</h3>
        <p class="muted text-sm mt-1">${trips.length === 0 ? "Only trips saved under your account appear here." : "Try switching tabs or plan a fresh escape."}</p>
        <div class="flex gap-3 mt-4" style="justify-content:center;flex-wrap:wrap">
          <a href="create.html" class="btn btn-primary btn-sm">✨ Plan My First Trip</a>
          ${trips.length === 0 ? `<button id="seedBtn" class="btn btn-secondary btn-sm">Load Sample Udaipur Trip</button>` : ""}
        </div>
      </div>`;
    const seedBtn = document.getElementById("seedBtn");
    if (seedBtn) {
      seedBtn.onclick = async () => {
        seedBtn.disabled = true;
        seedBtn.textContent = "Adding sample trip...";
        try {
          const added = await TPApi.seedDemoTrip();
          trips.unshift(added);
          TPCommon.showToast("Added sample Udaipur trip to your account!");
          render();
        } catch (err) {
          TPCommon.showToast(err.message);
        }
      };
    }
  } else {
    grid.innerHTML = shown
      .map((t) => {
        const b = TPStore.calculateBudget(t);
        const dUntil = TPCommon.daysUntil(t.startDate);
        const badgeColor = t.status === "completed" ? "#A9D9C1" : t.status === "ongoing" ? "#FFD166" : "#A9DDF2";
        return `
        <div class="card" style="padding:0;overflow:hidden;display:flex;flex-direction:column">
          <div style="position:relative;height:165px;overflow:hidden">
            <img src="${t.destinationImage}" alt="${TPCommon.escapeHtml(t.destinationName)}" style="width:100%;height:100%;object-fit:cover" />
            <span class="badge" style="position:absolute;left:12px;top:12px;background:${badgeColor};text-transform:uppercase">${t.status}</span>
            ${t.status === "upcoming" && dUntil >= 0 ? `<span class="badge" style="position:absolute;right:12px;top:12px;background:#fff">${dUntil === 0 ? "Today!" : `${dUntil}d to go`}</span>` : ""}
          </div>
          <div style="padding:18px;display:grid;gap:12px;flex:1">
            <div>
              <div class="flex-between">
                <h2 style="font-size:1.3rem">${TPCommon.escapeHtml(t.title)}</h2>
                <span class="badge">${t.destinationCode}</span>
              </div>
              <p class="text-xs muted font-bold mt-1">📍 ${TPCommon.escapeHtml(t.destinationName)} · 📅 ${t.startDate} (${t.days.length}d) · 👥 ${t.travellers}</p>
            </div>
            <div>
              <div class="flex-between text-xs font-bold" style="margin-bottom:5px">
                <span class="muted">Est. budget</span>
                <span>${TPCommon.formatINR(b.totalSpent)} / ${TPCommon.formatINR(b.totalBudget)}</span>
              </div>
              <div class="progress"><div class="progress-fill" style="width:${Math.min(100, b.percentUsed)}%;background:${b.status === "over" ? "#dc2626" : "#4FA87E"}"></div></div>
            </div>
            <div class="flex gap-2">
              <a href="dashboard.html?id=${encodeURIComponent(t.id)}" class="btn btn-primary btn-sm" style="flex:1">Dashboard</a>
              <a href="disruptions.html?id=${encodeURIComponent(t.id)}" class="btn btn-secondary btn-sm" title="Disruptions">🛡️</a>
              <a href="buddy.html?id=${encodeURIComponent(t.id)}" class="btn btn-sky btn-sm" title="Pilot Buddy">🤖</a>
            </div>
            <div class="flex-between text-xs font-bold" style="padding-top:8px;border-top:1px dashed rgba(36,59,83,0.14)">
              ${
                t.status !== "completed"
                  ? `<button style="background:none;border:none;color:#4FA87E;font-weight:800;cursor:pointer" data-complete="${t.id}">✓ Complete &amp; Stamp</button>`
                  : `<span style="color:#4FA87E">✓ Stamped in Passport</span>`
              }
              <button style="background:none;border:none;color:#486581;font-weight:800;cursor:pointer" data-del="${t.id}">Remove</button>
            </div>
          </div>
        </div>`;
      })
      .join("");

    grid.querySelectorAll("[data-complete]").forEach((btn) => {
      btn.onclick = async () => {
        const target = trips.find((t) => t.id === btn.dataset.complete);
        if (!target) return;
        target.status = "completed";
        try {
          await TPApi.updateTrip(target);
          TPCommon.showToast("Destination stamped in your Digital Passport! 🛂");
          render();
        } catch (err) {
          TPCommon.showToast(err.message);
        }
      };
    });
    grid.querySelectorAll("[data-del]").forEach((btn) => {
      btn.onclick = async () => {
        try {
          await TPApi.deleteTrip(btn.dataset.del);
          trips = trips.filter((t) => t.id !== btn.dataset.del);
          render();
        } catch (err) {
          TPCommon.showToast(err.message);
        }
      };
    });
  }

  document.getElementById("stampCount").textContent = String(completed.length);
  document.getElementById("daysPlannedCount").textContent = String(trips.reduce((s, t) => s + t.days.length, 0));

  const visitedIds = new Set(completed.map((t) => t.destinationId));
  const locked = TPStore.DESTINATIONS.filter((d) => !visitedIds.has(d.id)).slice(0, Math.max(2, 4 - completed.length));

  passportGrid.innerHTML =
    completed
      .map(
        (t, i) => `
      <div class="stamp" style="color:${STAMP_COLORS[i % STAMP_COLORS.length]};transform:rotate(${i % 2 === 0 ? -7 : 7}deg)">
        <span style="font-size:0.55rem;font-weight:800;letter-spacing:0.18em">VISITED</span>
        <strong class="font-display" style="font-size:1.6rem;line-height:1">${t.destinationCode}</strong>
        <span style="font-size:0.75rem">✈️</span>
        <span style="font-size:0.68rem;font-weight:800">${TPCommon.escapeHtml(t.destinationName)}</span>
        <span style="font-size:0.58rem">${t.endDate.slice(0, 7)}</span>
      </div>`
      )
      .join("") +
    locked
      .map(
        (d, i) => `
      <div class="stamp locked" style="color:#243B53;transform:rotate(${i % 2 === 0 ? 5 : -5}deg)">
        <span style="font-size:0.55rem;font-weight:800;letter-spacing:0.18em">DREAM</span>
        <strong class="font-display" style="font-size:1.6rem;line-height:1">${d.code}</strong>
        <span style="font-size:0.75rem">✈️</span>
        <span style="font-size:0.68rem;font-weight:800">${TPCommon.escapeHtml(d.name)}</span>
        <span style="font-size:0.58rem">UNSTAMPED</span>
      </div>`
      )
      .join("");
}

(async () => {
  grid.innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;padding:36px">Loading your private trips...</div>`;
  try {
    const user = await TPApi.requireAuth("Please sign in to view your saved trips.");
    if (!user) return;
    TPCommon.renderNavbar("trips");
    const kicker = document.querySelector(".section-kicker");
    if (kicker) kicker.textContent = `${user.name}'s private journeys`;
    trips = await TPApi.listTrips();
    render();
  } catch (err) {
    TPCommon.renderBackendError(grid, err);
  }
})();
