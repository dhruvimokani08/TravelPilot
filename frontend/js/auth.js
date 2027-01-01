TPCommon.renderNavbar("");
TPCommon.renderFooter();

const root = document.getElementById("authRoot");
let mode = "login";

function render() {
  const user = TPStore.getUser();
  if (user) {
    root.innerHTML = `
      <div class="card" style="grid-column:1/-1;text-align:center;padding:48px">
        <div style="width:76px;height:76px;margin:0 auto;border-radius:50%;background:${user.avatarColor || "#FFD166"};border:2px solid #243B53;display:flex;align-items:center;justify-content:center;font-size:1.5rem;font-weight:800">${user.name.slice(0, 2).toUpperCase()}</div>
        <h1 class="mt-4" style="font-size:2rem">Welcome back, ${user.name}!</h1>
        <p class="muted text-sm mt-1">${user.email}</p>
        <div class="flex gap-3 mt-6" style="justify-content:center">
          <a href="trips.html" class="btn btn-primary btn-sm">Open My Trips</a>
          <button id="signOutBtn" class="btn btn-secondary btn-sm">Sign Out</button>
        </div>
      </div>
    `;
    document.getElementById("signOutBtn").onclick = () => {
      TPStore.setUser(null);
      TPCommon.renderNavbar("");
      render();
    };
    return;
  }

  root.innerHTML = `
    <div class="banner-dark" style="display:flex;flex-direction:column;justify-content:space-between">
      <div>
        <span class="logo-icon">✈️</span>
        <h1 style="font-size:2rem;margin-top:18px">Your passport to smarter trips.</h1>
        <p class="text-sm mt-3" style="opacity:0.82">Save AI itineraries, manage packing checklists, and collect stamps in your Digital Travel Passport.</p>
      </div>
      <div class="mt-6" style="background:rgba(255,255,255,0.1);border-radius:16px;padding:14px;font-size:0.78rem">
        <strong style="color:#FFD166">Local Account Ready</strong>
        <p style="opacity:0.8;margin-top:4px">Stored cleanly in your browser until you connect Supabase in <code>database/schema.sql</code>.</p>
      </div>
    </div>

    <div class="card" style="padding:32px">
      <div class="chip-row">
        <button class="chip ${mode === "login" ? "active" : ""}" id="tabLogin">Login</button>
        <button class="chip ${mode === "signup" ? "active" : ""}" id="tabSignup">Sign Up</button>
      </div>
      <h2 class="mt-4" style="font-size:1.7rem">${mode === "login" ? "Welcome back!" : "Create your passport"}</h2>
      <form id="authForm" class="mt-4" style="display:grid;gap:12px">
        ${mode === "signup" ? `<div><label class="label">Full Name</label><input id="aName" class="input" required placeholder="e.g. Aarav Patel" /></div>` : ""}
        <div><label class="label">Email</label><input id="aEmail" type="email" class="input" required placeholder="you@example.com" /></div>
        <div><label class="label">Password</label><input id="aPass" type="password" class="input" required minlength="6" placeholder="••••••" /></div>
        <button type="submit" class="btn btn-primary mt-2">${mode === "login" ? "Sign In" : "Create Account"}</button>
      </form>
      <button id="demoLogin" class="btn btn-secondary btn-sm mt-3" style="width:100%">Continue Instantly with Demo Profile</button>
    </div>
  `;

  document.getElementById("tabLogin").onclick = () => { mode = "login"; render(); };
  document.getElementById("tabSignup").onclick = () => { mode = "signup"; render(); };
  document.getElementById("authForm").onsubmit = (e) => {
    e.preventDefault();
    const email = document.getElementById("aEmail").value.trim();
    const nameEl = document.getElementById("aName");
    const name = nameEl ? nameEl.value.trim() : email.split("@")[0];
    TPStore.setUser({ name: name || "Explorer", email, avatarColor: "#FF927D" });
    window.location.href = "trips.html";
  };
  document.getElementById("demoLogin").onclick = () => {
    TPStore.setUser({ name: "Dhruvi Explorer", email: "dhruvi@travelpilot.app", avatarColor: "#A9D9C1" });
    window.location.href = "trips.html";
  };
}

render();
