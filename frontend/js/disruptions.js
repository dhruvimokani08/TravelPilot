TPCommon.renderNavbar("trips");
TPCommon.renderFooter();

const tripId = TPCommon.getParam("id") || "";
let trip = null;
let currentProposal = null;

const simDay = document.getElementById("simDay");
const simAct = document.getElementById("simActivity");
const delayRange = document.getElementById("delayRange");
const cutRange = document.getElementById("cutRange");
const proposalBox = document.getElementById("proposalBox");
const historyList = document.getElementById("historyList");
const statsRow = document.getElementById("statsRow");
const appliedNotice = document.getElementById("appliedNotice");

delayRange.oninput = (e) => (document.getElementById("delayVal").textContent = `+${e.target.value} min`);
cutRange.oninput = (e) => (document.getElementById("cutVal").textContent = `-${e.target.value}%`);

function renderStatsAndSelectors() {
  const conflicts = TPStore.detectConflicts(trip.days).length;
  statsRow.innerHTML = `
    <div style="background:rgba(255,255,255,0.12);border-radius:16px;padding:12px 18px;text-align:center">
      <div class="font-display" style="font-size:1.6rem;font-weight:800;color:#FFD166">${conflicts}</div>
      <div class="text-xs" style="opacity:0.75">CONFLICTS</div>
    </div>
    <div style="background:rgba(255,255,255,0.12);border-radius:16px;padding:12px 18px;text-align:center">
      <div class="font-display" style="font-size:1.6rem;font-weight:800;color:#A9D9C1">${(trip.backupActivities || []).length}</div>
      <div class="text-xs" style="opacity:0.75">BACKUPS</div>
    </div>
    <div style="background:rgba(255,255,255,0.12);border-radius:16px;padding:12px 18px;text-align:center">
      <div class="font-display" style="font-size:1.6rem;font-weight:800;color:#A9DDF2">${(trip.changeHistory || []).length}</div>
      <div class="text-xs" style="opacity:0.75">REVISIONS</div>
    </div>
  `;

  const prevDay = simDay.value || "1";
  simDay.innerHTML = trip.days
    .map((d) => `<option value="${d.dayNumber}">Day ${d.dayNumber}: ${TPCommon.escapeHtml(d.title)}</option>`)
    .join("");
  simDay.value = trip.days.some((d) => String(d.dayNumber) === prevDay) ? prevDay : String(trip.days[0].dayNumber);
  populateActivities();

  historyList.innerHTML = (trip.changeHistory || [])
    .map(
      (h) => `
      <div class="card-warm flex-between" style="padding:12px 14px">
        <div>
          <strong class="text-sm">${TPCommon.escapeHtml(h.title)}</strong>
          <p class="text-xs muted mt-1">${TPCommon.escapeHtml(h.summary)}</p>
        </div>
        <span class="badge">${h.type}</span>
      </div>`
    )
    .join("");
}

function populateActivities() {
  const day = trip.days.find((d) => String(d.dayNumber) === String(simDay.value)) || trip.days[0];
  simAct.innerHTML = (day.activities || []).map((a) => `<option value="${a.id}">${TPCommon.escapeHtml(a.name)}</option>`).join("");
}
simDay.onchange = populateActivities;

window.runSim = async function (type) {
  if (!trip) return;
  appliedNotice.style.display = "none";
  proposalBox.innerHTML = `<p class="font-bold muted">⏳ Computing best recovery plan...</p>`;
  try {
    const proposal = await TPApi.resolveDisruption(trip, {
      type,
      dayNumber: Number(simDay.value),
      activityId: simAct.value,
      delayMinutes: Number(delayRange.value),
      budgetCutPercent: Number(cutRange.value),
      customNote: document.getElementById("customNote").value.trim(),
    });
    currentProposal = proposal;

    proposalBox.className = "card";
    proposalBox.style.textAlign = "left";
    proposalBox.style.border = "2px solid #243B53";
    proposalBox.innerHTML = `
      <div class="flex-between">
        <div>
          <span class="badge" style="background:#FFD166">Preview Before Applying</span>
          <h2 style="font-size:1.5rem;margin-top:8px">${TPCommon.escapeHtml(proposal.title)}</h2>
        </div>
        <span class="badge" style="background:${proposal.budgetDelta <= 0 ? "#A9D9C1" : "#FF927D"}">
          Budget: ${proposal.budgetDelta > 0 ? "+" : ""}${TPCommon.formatINR(proposal.budgetDelta)}
        </span>
      </div>
      <div class="card-warm mt-4" style="background:rgba(169,221,242,0.22);border-color:#A9DDF2;font-size:0.9rem;font-weight:600">
        “${TPCommon.escapeHtml(proposal.assistantMessage)}”
      </div>
      <table class="diff-table mt-4">
        <tbody>
          ${proposal.replacements
            .map(
              (r) => `
            <tr>
              <td class="orig">
                <strong style="text-decoration:line-through">${TPCommon.escapeHtml(r.originalName)}</strong>
                <div class="text-xs muted mt-1">${r.originalTime} · ${TPCommon.formatINR(r.originalCost)}</div>
                <div class="text-xs" style="color:#b91c1c;margin-top:4px">${TPCommon.escapeHtml(r.reason)}</div>
              </td>
              <td class="arrow">→</td>
              <td class="next">
                <strong>${TPCommon.escapeHtml(r.replacementName)}</strong>
                <div class="text-xs muted mt-1">${r.replacementTime} · ${TPCommon.formatINR(r.replacementCost)}</div>
                <div class="text-xs" style="color:#2f7d59;margin-top:4px">${TPCommon.escapeHtml(r.travelTimeImpact)}</div>
              </td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>
      <div class="flex-between mt-4" style="padding-top:12px;border-top:2px dashed rgba(36,59,83,0.14)">
        <button class="btn btn-secondary btn-sm" id="dismissProp">✕ Dismiss</button>
        <button class="btn btn-primary btn-sm" id="applyProp">✓ Approve &amp; Apply Changes</button>
      </div>
    `;

    document.getElementById("dismissProp").onclick = () => {
      currentProposal = null;
      proposalBox.className = "card-warm";
      proposalBox.style.textAlign = "center";
      proposalBox.style.border = "";
      proposalBox.innerHTML = `<p style="font-size:2rem">🛟</p><p class="muted text-sm mt-2">Proposal dismissed. Pick another scenario anytime.</p>`;
    };

    document.getElementById("applyProp").onclick = async () => {
      trip.days = currentProposal.revisedDays;
      if (currentProposal.newTotalBudget) trip.budget = currentProposal.newTotalBudget;
      trip.changeHistory = [
        {
          id: `chg-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: "disruption",
          title: currentProposal.title,
          summary: currentProposal.summary,
          budgetDelta: currentProposal.budgetDelta,
        },
        ...(trip.changeHistory || []),
      ];
      trip = await TPApi.updateTrip(trip);
      appliedNotice.style.display = "flex";
      appliedNotice.style.background = "#A9D9C1";
      appliedNotice.style.border = "2px solid #243B53";
      appliedNotice.style.justifyContent = "space-between";
      appliedNotice.style.alignItems = "center";
      appliedNotice.innerHTML = `<strong>✓ Applied "${TPCommon.escapeHtml(currentProposal.title)}"!</strong> <a href="dashboard.html?id=${encodeURIComponent(trip.id)}" style="text-decoration:underline;font-weight:800">View updated dashboard →</a>`;
      currentProposal = null;
      renderStatsAndSelectors();
    };
  } catch (err) {
    TPCommon.showToast(err.message);
  }
};

(async () => {
  try {
    const user = await TPApi.requireAuth("Please sign in to access the Disruption Centre.");
    if (!user) return;
    TPCommon.renderNavbar("trips");
    if (!tripId) {
      const list = await TPApi.listTrips();
      trip = list[0];
    } else {
      trip = await TPApi.getTrip(tripId);
    }
    if (!trip) {
      window.location.href = "trips.html";
      return;
    }
    document.getElementById("backToDash").href = `dashboard.html?id=${encodeURIComponent(trip.id)}`;
    document.getElementById("toBuddy").href = `buddy.html?id=${encodeURIComponent(trip.id)}`;
    renderStatsAndSelectors();
  } catch (err) {
    TPCommon.renderBackendError(proposalBox, err);
  }
})();
