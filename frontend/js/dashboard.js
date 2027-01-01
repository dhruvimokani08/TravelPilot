TPCommon.renderNavbar("trips");
TPCommon.renderFooter();

const tripIdParam = TPCommon.getParam("id") || "";
let trip = null;
let activeTab = "itinerary";
let activeDay = 1;
let mapInstance = null;
let weatherData = { source: "loading", days: [] };

const banner = document.getElementById("tripBanner");
const dashTabs = document.getElementById("dashTabs");
const dashBody = document.getElementById("dashBody");
const engineBadge = document.getElementById("engineBadge");
const addModal = document.getElementById("addActModal");

async function saveAndRefresh(msg) {
  trip = await TPApi.updateTrip(trip);
  renderBanner();
  renderTabs();
  renderBody();
  if (msg) TPCommon.showToast(msg);
}

function renderBanner() {
  const b = TPStore.calculateBudget(trip);
  const conflicts = TPStore.detectConflicts(trip.days).length;
  const dUntil = TPCommon.daysUntil(trip.startDate);
  engineBadge.textContent = trip.engine === "gemini" ? "✨ Planned with Gemini AI" : "✨ Smart Local Engine";

  banner.innerHTML = `
    <img src="${trip.destinationImage}" alt="${TPCommon.escapeHtml(trip.destinationName)}" class="banner-bg" />
    <div class="banner-inner flex-between">
      <div>
        <div class="chip-row">
          <span class="badge" style="background:#FFD166;text-transform:uppercase">${trip.status}</span>
          ${trip.status === "upcoming" && dUntil >= 0 ? `<span class="badge" style="background:#A9D9C1">⏳ ${dUntil === 0 ? "Today!" : `${dUntil}d to go`}</span>` : ""}
          ${conflicts ? `<a href="disruptions.html?id=${encodeURIComponent(trip.id)}" class="badge" style="background:#FF927D">⚠ ${conflicts} conflict(s)</a>` : `<span class="badge" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.3)">✓ Schedule healthy</span>`}
        </div>
        <h1 style="font-size:2.4rem;margin-top:10px">${TPCommon.escapeHtml(trip.title)}</h1>
        <p class="text-sm mt-2" style="opacity:0.9">
          📍 ${TPCommon.escapeHtml(trip.destinationName)} · 📅 ${trip.startDate} → ${trip.endDate} (${trip.days.length}d) · 💰 ${TPCommon.formatINR(b.totalSpent)} / ${TPCommon.formatINR(b.totalBudget)}
        </p>
      </div>
      <div class="flex gap-2" style="flex-wrap:wrap">
        <a href="disruptions.html?id=${encodeURIComponent(trip.id)}" class="btn btn-primary btn-sm">🛡️ Disruption Centre</a>
        <a href="buddy.html?id=${encodeURIComponent(trip.id)}" class="btn btn-sky btn-sm">🤖 Pilot Buddy</a>
      </div>
    </div>
  `;
}

function renderTabs() {
  const tabs = [
    ["itinerary", "📅 Daily Itinerary"],
    ["map", "🗺️ Interactive Map"],
    ["budget", "💰 Budget Overview"],
    ["backups", `🛟 Backups (${(trip.backupActivities || []).length})`],
    ["info", "🌤️ Weather & Info"],
  ];
  dashTabs.innerHTML = tabs
    .map(([id, label]) => `<button class="chip ${activeTab === id ? "active" : ""}" data-tab="${id}">${label}</button>`)
    .join("");
  dashTabs.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.onclick = () => { activeTab = btn.dataset.tab; renderTabs(); renderBody(); };
  });
}

function mountLeaflet(containerId, dayFilter) {
  setTimeout(() => {
    const el = document.getElementById(containerId);
    if (!el || typeof L === "undefined") return;
    if (mapInstance) {
      mapInstance.remove();
      mapInstance = null;
    }
    mapInstance = L.map(el).setView([trip.lat, trip.lng], 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(mapInstance);

    const daysToDraw = dayFilter === "all" ? trip.days : trip.days.filter((d) => d.dayNumber === dayFilter);
    const colors = ["#FF927D", "#3B9BC2", "#52A87E", "#E6A92E"];
    const allBounds = [];

    daysToDraw.forEach((day) => {
      const color = colors[(day.dayNumber - 1) % colors.length];
      const lineCoords = [];
      (day.activities || []).forEach((act, idx) => {
        const ll = [act.lat, act.lng];
        lineCoords.push(ll);
        allBounds.push(ll);
        const icon = L.divIcon({
          className: "",
          html: `<div style="width:28px;height:28px;border-radius:50%;background:${color};border:2px solid #243B53;color:#243B53;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center">${idx + 1}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        L.marker(ll, { icon })
          .addTo(mapInstance)
          .bindPopup(`<strong>${TPCommon.escapeHtml(act.name)}</strong><br>${act.startTime}–${act.endTime} · ${TPCommon.formatINR(act.cost)}`);
      });
      if (lineCoords.length > 1) {
        L.polyline(lineCoords, { color, weight: 4, dashArray: "6 8" }).addTo(mapInstance);
      }
    });

    if (allBounds.length) mapInstance.fitBounds(allBounds, { padding: [36, 36], maxZoom: 14 });
  }, 40);
}

function renderBody() {
  const b = TPStore.calculateBudget(trip);
  const currentDay = trip.days.find((d) => d.dayNumber === activeDay) || trip.days[0];
  const dayConflicts = TPStore.detectConflicts(trip.days).filter((c) => c.dayNumber === currentDay.dayNumber);

  if (activeTab === "itinerary") {
    dashBody.innerHTML = `
      <div class="grid dash-layout" style="grid-template-columns:1.35fr 1fr;align-items:start">
        <div style="display:grid;gap:14px">
          <div class="flex-between">
            <div class="chip-row">
              ${trip.days.map((d) => `<button class="chip ${activeDay === d.dayNumber ? "active" : ""}" data-day="${d.dayNumber}">Day ${d.dayNumber}</button>`).join("")}
            </div>
            <div class="flex gap-2" style="flex-wrap:wrap">
              <button class="btn btn-secondary btn-sm" id="surpriseBtn">🎲 Surprise Me</button>
              <button class="btn btn-secondary btn-sm" id="reflowBtn">⏱ Auto-Reflow</button>
              <button class="btn btn-primary btn-sm" id="openAddBtn">+ Add Stop</button>
            </div>
          </div>

          <div class="card-warm">
            <span class="label" style="color:#F0715B">Day ${currentDay.dayNumber} · ${currentDay.date}</span>
            <h2 style="font-size:1.55rem">${TPCommon.escapeHtml(currentDay.title)}</h2>
            <p class="text-xs muted mt-1">${TPCommon.escapeHtml(currentDay.summary)}</p>
          </div>

          ${dayConflicts
            .map(
              (c) => `<div class="card" style="background:#fff1f1;border-color:#FF927D;padding:12px 16px;font-size:0.82rem"><strong>⚠ ${TPCommon.escapeHtml(c.message)}</strong> <span class="muted">${TPCommon.escapeHtml(c.suggestion)}</span></div>`
            )
            .join("")}

          ${(currentDay.activities || [])
            .map(
              (act, idx) => `
            <div class="card" style="padding:18px">
              ${idx > 0 ? `<span class="badge" style="background:rgba(169,221,242,0.35);margin-bottom:8px">🧭 ~${act.travelTimeFromPrev} min travel</span>` : ""}
              <div class="flex-between" style="align-items:flex-start">
                <div class="flex gap-3" style="align-items:flex-start">
                  <span style="width:32px;height:32px;flex-shrink:0;border-radius:50%;background:#FFD166;border:2px solid #243B53;display:flex;align-items:center;justify-content:center;font-weight:800">${idx + 1}</span>
                  <div>
                    <h3 style="font-size:1.15rem">${TPCommon.escapeHtml(act.name)}</h3>
                    <p class="text-xs muted font-bold mt-1">${act.startTime}–${act.endTime} · 📍 ${TPCommon.escapeHtml(act.location)}</p>
                    <p class="text-sm muted mt-2">${TPCommon.escapeHtml(act.description)}</p>
                  </div>
                </div>
                <span class="badge">${act.indoor ? "☔ Indoor" : "Outdoor"}</span>
              </div>
              <div class="flex-between mt-3" style="padding-top:10px;border-top:1px dashed rgba(36,59,83,0.14)">
                <div class="flex gap-3" style="align-items:center;font-size:0.8rem;font-weight:800">
                  <span>⏱ ${act.durationMinutes}m</span>
                  <span>${act.cost ? TPCommon.formatINR(act.cost) : "Free"}</span>
                  <input type="time" value="${act.startTime}" data-time-id="${act.id}" class="input" style="padding:4px 8px;width:auto;font-size:0.75rem" />
                </div>
                <div class="flex gap-2">
                  <button class="chip" style="padding:4px 9px" data-up="${idx}" ${idx === 0 ? "disabled" : ""}>↑</button>
                  <button class="chip" style="padding:4px 9px" data-dn="${idx}" ${idx === currentDay.activities.length - 1 ? "disabled" : ""}>↓</button>
                  <button class="chip" style="padding:4px 9px;color:#dc2626" data-del="${act.id}">✕</button>
                </div>
              </div>
            </div>`
            )
            .join("")}
        </div>

        <div style="display:grid;gap:14px;position:sticky;top:90px">
          <div class="card">
            <div class="flex-between" style="margin-bottom:10px">
              <h3>Day ${currentDay.dayNumber} Route Map</h3>
              <button class="text-xs font-bold" style="background:none;border:none;color:#F0715B;cursor:pointer" id="expandMapBtn">Expand →</button>
            </div>
            <div id="tripMap" style="height:340px"></div>
          </div>
          <div class="card-warm flex-between">
            <div>
              <span class="label">Remaining Estimate</span>
              <div class="font-display" style="font-size:1.7rem;font-weight:800;color:${b.remaining < 0 ? "#dc2626" : "#243B53"}">${TPCommon.formatINR(b.remaining)}</div>
            </div>
            <button class="btn btn-secondary btn-sm" id="jumpBudget">Budget</button>
          </div>
        </div>
      </div>
    `;

    dashBody.querySelectorAll("[data-day]").forEach((btn) => {
      btn.onclick = () => { activeDay = Number(btn.dataset.day); renderBody(); };
    });
    dashBody.querySelectorAll("[data-up]").forEach((btn) => (btn.onclick = () => moveAct(Number(btn.dataset.up), -1)));
    dashBody.querySelectorAll("[data-dn]").forEach((btn) => (btn.onclick = () => moveAct(Number(btn.dataset.dn), 1)));
    dashBody.querySelectorAll("[data-del]").forEach((btn) => {
      btn.onclick = async () => {
        trip.days = trip.days.map((d) =>
          d.dayNumber === activeDay ? { ...d, activities: d.activities.filter((a) => a.id !== btn.dataset.del) } : d
        );
        await saveAndRefresh("Activity removed.");
      };
    });
    dashBody.querySelectorAll("[data-time-id]").forEach((inp) => {
      inp.onchange = async () => {
        trip.days = trip.days.map((d) =>
          d.dayNumber === activeDay
            ? {
                ...d,
                activities: d.activities.map((a) =>
                  a.id === inp.dataset.timeId
                    ? { ...a, startTime: inp.value, endTime: TPStore.minToTime(TPStore.timeToMin(inp.value) + a.durationMinutes) }
                    : a
                ),
              }
            : d
        );
        await saveAndRefresh();
      };
    });
    document.getElementById("reflowBtn").onclick = async () => {
      trip.days = trip.days.map((d) => (d.dayNumber === activeDay ? TPStore.reflowDay(d) : d));
      await saveAndRefresh(`Day ${activeDay} timeline smoothed!`);
    };
    document.getElementById("surpriseBtn").onclick = () => {
      const pool = trip.backupActivities || [];
      if (!pool.length) return;
      addBackup(pool[Math.floor(Math.random() * pool.length)].id);
    };
    document.getElementById("openAddBtn").onclick = () => addModal.classList.add("open");
    document.getElementById("expandMapBtn").onclick = () => { activeTab = "map"; renderTabs(); renderBody(); };
    document.getElementById("jumpBudget").onclick = () => { activeTab = "budget"; renderTabs(); renderBody(); };

    mountLeaflet("tripMap", activeDay);
  } else if (activeTab === "map") {
    dashBody.innerHTML = `
      <div class="card">
        <div class="flex-between" style="margin-bottom:14px">
          <div><h2 style="font-size:1.5rem">Interactive Destination Map</h2><p class="text-xs muted">Click any numbered pin to inspect timing &amp; cost.</p></div>
          <div class="chip-row">
            <button class="chip ${activeDay === 0 ? "active" : ""}" data-md="0">All Days</button>
            ${trip.days.map((d) => `<button class="chip ${activeDay === d.dayNumber ? "active" : ""}" data-md="${d.dayNumber}">Day ${d.dayNumber}</button>`).join("")}
          </div>
        </div>
        <div id="tripMapFull" style="height:500px"></div>
      </div>
    `;
    dashBody.querySelectorAll("[data-md]").forEach((btn) => {
      btn.onclick = () => { activeDay = Number(btn.dataset.md); renderBody(); };
    });
    mountLeaflet("tripMapFull", activeDay === 0 ? "all" : activeDay);
  } else if (activeTab === "budget") {
    const cats = [
      ["accommodation", "Accommodation", b.accommodation, "#FF927D", true],
      ["transportation", "Transportation", b.transportation, "#A9DDF2", true],
      ["activities", "Activities (Auto-summed)", b.activities, "#FFD166", false],
      ["food", "Food & Cafés", b.food, "#A9D9C1", true],
      ["other", "Other Expenses", b.other, "#C3B6F2", true],
    ];
    dashBody.innerHTML = `
      <div class="grid dash-layout" style="grid-template-columns:1fr 1.35fr;align-items:start">
        <div class="card" style="display:grid;gap:16px">
          <h2 style="font-size:1.5rem">Budget Overview</h2>
          <div class="card-warm">
            <div class="flex-between">
              <div><span class="label">Estimated Spend</span><div class="font-display" style="font-size:1.9rem;font-weight:800">${TPCommon.formatINR(b.totalSpent)}</div></div>
              <div style="text-align:right"><span class="label">Remaining</span><div class="font-display" style="font-size:1.6rem;font-weight:800;color:${b.remaining < 0 ? "#dc2626" : "#4FA87E"}">${TPCommon.formatINR(b.remaining)}</div></div>
            </div>
            <div class="progress mt-3"><div class="progress-fill" style="width:${Math.min(100, b.percentUsed)}%;background:${b.status === "over" ? "#dc2626" : b.status === "tight" ? "#FFD166" : "#4FA87E"}"></div></div>
            <p class="text-xs muted mt-2 font-bold">${b.percentUsed}% used · ${TPCommon.formatINR(b.perPerson)}/person · ${TPCommon.formatINR(b.perDay)}/day</p>
          </div>
          <div>
            <label class="label">Adjust Total Budget Cap (₹)</label>
            <input id="budCapInput" type="number" step="1000" class="input" value="${trip.budget}" />
          </div>
        </div>

        <div class="card" style="display:grid;gap:14px">
          <h3 style="font-size:1.3rem">Category Breakdown</h3>
          ${cats
            .map(([k, label, val, color, edit]) => {
              const pct = b.totalSpent > 0 ? Math.round((val / b.totalSpent) * 100) : 0;
              return `
              <div>
                <div class="flex-between" style="margin-bottom:6px">
                  <strong class="text-sm">${label} <span class="muted text-xs">(${pct}%)</span></strong>
                  ${edit ? `<input type="number" step="500" value="${val}" data-cat="${k}" class="input" style="width:120px;padding:6px 10px;text-align:right" />` : `<strong>${TPCommon.formatINR(val)}</strong>`}
                </div>
                <div class="progress"><div class="progress-fill" style="width:${Math.max(4, pct)}%;background:${color}"></div></div>
              </div>`;
            })
            .join("")}
        </div>
      </div>
    `;
    document.getElementById("budCapInput").onchange = async (e) => {
      trip.budget = Math.max(2000, Number(e.target.value) || 0);
      await saveAndRefresh("Budget cap updated!");
    };
    dashBody.querySelectorAll("[data-cat]").forEach((inp) => {
      inp.onchange = async () => {
        trip.budgetAllocations = { ...trip.budgetAllocations, [inp.dataset.cat]: Math.max(0, Number(inp.value) || 0) };
        await saveAndRefresh();
      };
    });
  } else if (activeTab === "backups") {
    dashBody.innerHTML = `
      <div class="grid grid-3">
        ${(trip.backupActivities || [])
          .map(
            (bk) => `
          <div class="card" style="display:flex;flex-direction:column;justify-content:space-between">
            <div>
              <div class="flex-between">
                <h3 style="font-size:1.1rem">${TPCommon.escapeHtml(bk.name)}</h3>
                <span class="badge" style="background:rgba(169,217,193,0.5)">${bk.indoor ? "☔ Indoor" : "Outdoor"}</span>
              </div>
              <p class="text-xs muted font-bold mt-1">${TPCommon.escapeHtml(bk.area)} · ${bk.durationMinutes}m · ${TPCommon.formatINR(bk.costPerPerson * (trip.travellers || 1))}</p>
              <p class="text-sm muted mt-2">${TPCommon.escapeHtml(bk.description)}</p>
            </div>
            <button class="btn btn-secondary btn-sm mt-4" data-addbk="${bk.id}">+ Add to Day ${activeDay || 1}</button>
          </div>`
          )
          .join("")}
      </div>
    `;
    dashBody.querySelectorAll("[data-addbk]").forEach((btn) => {
      btn.onclick = () => addBackup(btn.dataset.addbk);
    });
  } else if (activeTab === "info") {
    const packed = (trip.packingList || []).filter((i) => i.packed).length;
    dashBody.innerHTML = `
      <div class="grid dash-layout" style="grid-template-columns:1.3fr 1fr;align-items:start">
        <div style="display:grid;gap:18px">
          <div class="card">
            <div class="flex-between" style="margin-bottom:12px">
              <h3>🌤️ 5-Day Forecast</h3>
              <span class="badge">${weatherData.source === "open-meteo" ? "Live Open-Meteo" : "Estimate"}</span>
            </div>
            <div class="grid grid-5" style="gap:10px">
              ${weatherData.days
                .map(
                  (w) => `
                <div class="card-warm" style="padding:12px;text-align:center">
                  <div class="text-xs font-bold muted">${TPCommon.escapeHtml(String(w.date).slice(5))}</div>
                  <div style="font-size:1.8rem;margin:4px 0">${w.icon}</div>
                  <strong>${w.tempMax}°/${w.tempMin}°</strong>
                  <div class="text-xs muted">${TPCommon.escapeHtml(w.condition)}</div>
                  <div class="text-xs font-bold" style="color:#3B9BC2">💧 ${w.rainChance}%</div>
                </div>`
                )
                .join("")}
            </div>
          </div>

          <div class="card">
            <h3 style="margin-bottom:10px">📓 Trip Memory Journal</h3>
            <div style="display:grid;gap:8px">
              ${(trip.memories || []).map((m) => `<div class="card-warm" style="padding:12px"><strong>${m.moodEmoji} ${TPCommon.escapeHtml(m.title)}</strong><p class="text-xs muted mt-1">${TPCommon.escapeHtml(m.content)}</p></div>`).join("") || `<p class="text-xs muted">No memories saved yet.</p>`}
            </div>
            <form id="memForm" class="flex gap-2 mt-3" style="flex-wrap:wrap">
              <input id="memTitle" class="input" style="flex:1;min-width:140px" placeholder="Memory title" />
              <input id="memBody" class="input" style="flex:1.5;min-width:160px" placeholder="Quick note..." />
              <button class="btn btn-primary btn-sm" type="submit">Save</button>
            </form>
          </div>
        </div>

        <div class="card">
          <div class="flex-between" style="margin-bottom:10px">
            <h3>🧳 Packing Checklist</h3>
            <span class="text-xs font-bold" style="color:#4FA87E">${packed}/${(trip.packingList || []).length} packed</span>
          </div>
          <div style="display:grid;gap:8px">
            ${(trip.packingList || [])
              .map(
                (p) => `
              <label class="card-warm" style="padding:10px 12px;display:flex;align-items:center;gap:10px;cursor:pointer">
                <input type="checkbox" ${p.packed ? "checked" : ""} data-pk="${p.id}" />
                <span class="text-sm font-bold" style="flex:1;${p.packed ? "text-decoration:line-through;opacity:0.55" : ""}">${TPCommon.escapeHtml(p.label)}</span>
                <span class="text-xs muted">${TPCommon.escapeHtml(p.category)}</span>
              </label>`
              )
              .join("")}
          </div>
          <form id="packForm" class="flex gap-2 mt-3">
            <input id="packInp" class="input" placeholder="Add packing item..." />
            <button class="btn btn-secondary btn-sm" type="submit">Add</button>
          </form>
        </div>
      </div>
    `;

    dashBody.querySelectorAll("[data-pk]").forEach((chk) => {
      chk.onchange = async () => {
        trip.packingList = trip.packingList.map((i) => (i.id === chk.dataset.pk ? { ...i, packed: !i.packed } : i));
        await saveAndRefresh();
      };
    });
    document.getElementById("packForm").onsubmit = async (e) => {
      e.preventDefault();
      const val = document.getElementById("packInp").value.trim();
      if (!val) return;
      trip.packingList = [...(trip.packingList || []), { id: `pk-${Date.now()}`, label: val, category: "Essentials", packed: false }];
      await saveAndRefresh();
    };
    document.getElementById("memForm").onsubmit = async (e) => {
      e.preventDefault();
      const title = document.getElementById("memTitle").value.trim();
      const content = document.getElementById("memBody").value.trim();
      if (!title) return;
      trip.memories = [{ id: `mem-${Date.now()}`, date: new Date().toISOString().slice(0, 10), title, content, moodEmoji: "✨" }, ...(trip.memories || [])];
      await saveAndRefresh("Saved trip memory!");
    };
  }
}

async function moveAct(idx, dir) {
  trip.days = trip.days.map((d) => {
    if (d.dayNumber !== activeDay) return d;
    const arr = [...d.activities];
    const t = idx + dir;
    if (t < 0 || t >= arr.length) return d;
    [arr[idx], arr[t]] = [arr[t], arr[idx]];
    return TPStore.reflowDay({ ...d, activities: arr });
  });
  await saveAndRefresh("Rescheduled & refreshed travel times!");
}

async function addBackup(bkId) {
  const bk = (trip.backupActivities || []).find((x) => x.id === bkId);
  if (!bk) return;
  const targetDayNum = activeDay || 1;
  trip.days = trip.days.map((d) =>
    d.dayNumber === targetDayNum
      ? TPStore.reflowDay({
          ...d,
          activities: [
            ...d.activities,
            {
              id: `act-${Date.now()}`, name: bk.name, startTime: "16:00", endTime: "17:15", location: bk.area,
              area: bk.area, category: bk.category, durationMinutes: bk.durationMinutes,
              cost: bk.costPerPerson * (trip.travellers || 2), travelTimeFromPrev: 15, lat: bk.lat, lng: bk.lng,
              indoor: bk.indoor, description: bk.description, status: "scheduled",
            },
          ],
        })
      : d
  );
  activeTab = "itinerary";
  await saveAndRefresh(`Added "${bk.name}" to Day ${targetDayNum}!`);
}

document.getElementById("closeAddAct").onclick = () => addModal.classList.remove("open");
addModal.onclick = (e) => { if (e.target === addModal) addModal.classList.remove("open"); };
document.getElementById("addActForm").onsubmit = async (e) => {
  e.preventDefault();
  const start = document.getElementById("actTime").value || "15:00";
  const dur = Number(document.getElementById("actDuration").value || 60);
  const newAct = {
    id: `act-${Date.now()}`,
    name: document.getElementById("actName").value.trim(),
    location: document.getElementById("actLocation").value.trim() || trip.destinationName,
    area: document.getElementById("actLocation").value.trim() || trip.destinationName,
    startTime: start,
    endTime: TPStore.minToTime(TPStore.timeToMin(start) + dur),
    durationMinutes: dur,
    cost: Number(document.getElementById("actCost").value || 0),
    category: document.getElementById("actCategory").value,
    indoor: document.getElementById("actIndoor").checked,
    description: "Custom stop added to your itinerary.",
    travelTimeFromPrev: 15,
    lat: trip.lat + (Math.random() - 0.5) * 0.02,
    lng: trip.lng + (Math.random() - 0.5) * 0.02,
    status: "scheduled",
  };
  trip.days = trip.days.map((d) => (d.dayNumber === activeDay ? { ...d, activities: [...d.activities, newAct] } : d));
  addModal.classList.remove("open");
  e.target.reset();
  await saveAndRefresh(`Added "${newAct.name}"!`);
};

(async () => {
  dashBody.innerHTML = `<div class="card" style="text-align:center;padding:42px">Loading your trip dashboard...</div>`;
  try {
    const user = await TPApi.requireAuth("Please sign in to view your trip dashboard.");
    if (!user) return;
    TPCommon.renderNavbar("trips");

    if (tripIdParam) {
      try {
        trip = await TPApi.getTrip(tripIdParam);
      } catch (err) {
        if (err.status === 404) {
          dashBody.innerHTML = `
            <div class="card" style="text-align:center;padding:48px">
              <p style="font-size:2.4rem">🔒</p>
              <h2 class="mt-2">Trip not found in your account</h2>
              <p class="muted text-sm mt-1">This trip either belongs to a different account or was removed.</p>
              <a href="trips.html" class="btn btn-primary btn-sm mt-4">Go to My Trips</a>
            </div>`;
          return;
        }
        throw err;
      }
    } else {
      const list = await TPApi.listTrips();
      trip = list[0];
      if (!trip) {
        window.location.href = "trips.html";
        return;
      }
    }

    TPApi.fetchWeather(trip.lat, trip.lng).then((res) => {
      weatherData = res;
      if (activeTab === "info") renderBody();
    });

    renderBanner();
    renderTabs();
    renderBody();
  } catch (err) {
    TPCommon.renderBackendError(dashBody, err);
  }
})();
