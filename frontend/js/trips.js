TPCommon.renderNavbar("trips");
TPCommon.renderFooter();

let filter = "all";
const STAMP_COLORS = ["#E05A47", "#2B7A9E", "#3B8F6A", "#C98B1C"];

const filterRow = document.getElementById("tripFilters");
const grid = document.getElementById("tripsGrid");
const passportGrid = document.getElementById("passportGrid");

function render() {
  const trips = TPStore.getTrips();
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
    grid.innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;padding:42px"><h3>No trips here yet</h3><a href="create.html" class="btn btn-primary btn-sm mt-3">Create Your First Trip</a></div>`;
  } else {
    grid.innerHTML = shown
      .map((t) => {
        const b = TPStore.calculateBudget(t);
        const dUntil = TPCommon.daysUntil(t.startDate);
        const badgeColor = t.status === "completed" ? "#A9D9C1" : t.status === "ongoing" ? "#FFD166" : "#A9DDF2";
        return `
        <div class="card" style="padding:0;overflow:hidden;display:flex;flex-direction:column">
          <div style="position:relative;height:165px;overflow:hidden">
            <img src="${t.destinationImage}" alt="${t.destinationName}" style="width:100%;height:100%;object-fit:cover" />
            <span class="badge" style="position:absolute;left:12px;top:12px;background:${badgeColor};text-transform:uppercase">${t.status}</span>
            ${t.status === "upcoming" && dUntil >= 0 ? `<span class="badge" style="position:absolute;right:12px;top:12px;background:#fff">${dUntil === 0 ? "Today!" : `${dUntil}d to go`}</span>` : ""}
          </div>
          <div style="padding:18px;display:grid;gap:12px;flex:1">
            <div>
              <div class="flex-between">
                <h2 style="font-size:1.3rem">${t.title}</h2>
                <span class="badge">${t.destinationCode}</span>
              </div>
              <p class="text-xs muted font-bold mt-1">📍 ${t.destinationName} · 📅 ${t.startDate} (${t.days.length}d) · 👥 ${t.travellers}</p>
            </div>
            <div>
              <div class="flex-between text-xs font-bold" style="margin-bottom:5px">
                <span class="muted">Est. budget</span>
                <span>${TPCommon.formatINR(b.totalSpent)} / ${TPCommon.formatINR(b.totalBudget)}</span>
              </div>
              <div class="progress"><div class="progress-fill" style="width:${Math.min(100, b.percentUsed)}%;background:${b.status === "over" ? "#dc2626" : "#4FA87E"}"></div></div>
            </div>
            <div class="flex gap-2">
              <a href="dashboard.html?id=${t.id}" class="btn btn-primary btn-sm" style="flex:1">Dashboard</a>
              <a href="disruptions.html?id=${t.id}" class="btn btn-secondary btn-sm" title="Disruptions">🛡️</a>
              <a href="buddy.html?id=${t.id}" class="btn btn-sky btn-sm" title="Pilot Buddy">🤖</a>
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
      btn.onclick = () => {
        TPStore.updateTrip(btn.dataset.complete, (prev) => ({ ...prev, status: "completed" }));
        TPCommon.showToast("Destination stamped in your Digital Passport! 🛂");
        render();
      };
    });
    grid.querySelectorAll("[data-del]").forEach((btn) => {
      btn.onclick = () => {
        TPStore.deleteTrip(btn.dataset.del);
        render();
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
        <span style="font-size:0.68rem;font-weight:800">${t.destinationName}</span>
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
        <span style="font-size:0.68rem;font-weight:800">${d.name}</span>
        <span style="font-size:0.58rem">UNSTAMPED</span>
      </div>`
      )
      .join("");
}

render();
