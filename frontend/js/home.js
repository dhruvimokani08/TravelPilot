TPCommon.renderNavbar("home");
TPCommon.renderFooter();

const trendingGrid = document.getElementById("trendingGrid");
if (trendingGrid) {
  const picks = ["udaipur", "paris", "manali", "tokyo"]
    .map((id) => TPStore.DESTINATIONS.find((d) => d.id === id))
    .filter(Boolean);
  trendingGrid.innerHTML = picks.map(TPCommon.destinationCardHtml).join("");
  trendingGrid.querySelectorAll("[data-dest-id]").forEach((el) => {
    el.onclick = () => {
      window.location.href = `explore.html?highlight=${el.dataset.destId}`;
    };
  });
}

const moodGrid = document.getElementById("moodGrid");
if (moodGrid) {
  moodGrid.innerHTML = TPStore.TRAVEL_MOODS.map(
    (m) => `
      <a href="explore.html?mood=${m.id}" class="card-warm" style="display:flex;align-items:center;gap:14px;padding:16px">
        <span style="width:52px;height:52px;flex-shrink:0;border-radius:16px;background:${m.color};border:2px solid #243B53;display:flex;align-items:center;justify-content:center;font-size:1.5rem">${m.emoji}</span>
        <div>
          <h3 style="font-size:1.1rem;font-weight:800">${m.label}</h3>
          <p class="text-xs muted">${m.subtitle}</p>
        </div>
      </a>
    `
  ).join("");
}
