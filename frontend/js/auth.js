TPCommon.renderNavbar("");
TPCommon.renderFooter();

const root = document.getElementById("authRoot");
const nextUrl = TPCommon.getParam("next") || "trips.html";
const reason = TPCommon.getParam("reason") || "";
let mode = TPCommon.getParam("mode") === "signup" ? "signup" : "login";

function safeNext(url) {
  // Prevent external redirects
  if (!url || url.includes("://") || url.startsWith("//")) return "trips.html";
  return url;
}

function render(errorMsg = "") {
  const user = TPStore.getUser();
  if (user) {
    root.innerHTML = `
      <div class="card" style="grid-column:1/-1;text-align:center;padding:48px">
        <div style="width:76px;height:76px;margin:0 auto;border-radius:50%;background:${user.avatarColor || "#FFD166"};border:2px solid #243B53;display:flex;align-items:center;justify-content:center;font-size:1.5rem;font-weight:800">${TPCommon.escapeHtml(user.name.slice(0, 2).toUpperCase())}</div>
        <h1 class="mt-4" style="font-size:2rem">Welcome back, ${TPCommon.escapeHtml(user.name)}!</h1>
        <p class="muted text-sm mt-1">${TPCommon.escapeHtml(user.email)} · ${TPCommon.escapeHtml(user.homeCity || "India")}</p>
        <div class="flex gap-3 mt-6" style="justify-content:center">
          <a href="${safeNext(nextUrl)}" class="btn btn-primary btn-sm">Continue</a>
          <button id="signOutBtn" class="btn btn-secondary btn-sm">Sign Out</button>
        </div>
      </div>
    `;
    document.getElementById("signOutBtn").onclick = async () => {
      await TPApi.logout();
      TPCommon.renderNavbar("");
      render();
    };
    return;
  }

  root.innerHTML = `
    <div class="banner-dark" style="display:flex;flex-direction:column;justify-content:space-between">
      <div>
        <span class="logo-icon">✈️</span>
        <h1 style="font-size:2rem;margin-top:18px">Your own private travel passport.</h1>
        <p class="text-sm mt-3" style="opacity:0.84">
          Every account has its own private trips, budget, completed journeys, passport stamps, and Pilot Buddy chat stored safely in the Python SQLite database.
        </p>
      </div>
      <div class="mt-6" style="background:rgba(255,255,255,0.1);border-radius:16px;padding:14px;font-size:0.78rem">
        <strong style="color:#FFD166">Real Multi-User Auth Enabled</strong>
        <p style="opacity:0.82;margin-top:4px">
          Passwords are salted &amp; hashed with PBKDF2-SHA256. Different email accounts never see each other’s trips.
        </p>
      </div>
    </div>

    <div class="card" style="padding:32px">
      ${reason ? `<div class="card-warm" style="background:#fff3d6;border-color:#FFD166;padding:12px 14px;font-size:0.82rem;font-weight:800;margin-bottom:16px">🔒 ${TPCommon.escapeHtml(reason)}</div>` : ""}
      <div class="chip-row">
        <button class="chip ${mode === "login" ? "active" : ""}" id="tabLogin">Login</button>
        <button class="chip ${mode === "signup" ? "active" : ""}" id="tabSignup">Sign Up</button>
      </div>
      <h2 class="mt-4" style="font-size:1.7rem">${mode === "login" ? "Welcome back!" : "Create your account"}</h2>
      ${errorMsg ? `<div class="card-warm mt-3" style="background:#fff1f1;border-color:#FF927D;color:#991b1b;padding:10px 14px;font-size:0.82rem;font-weight:700">${TPCommon.escapeHtml(errorMsg)}</div>` : ""}
      <form id="authForm" class="mt-4" style="display:grid;gap:12px">
        ${mode === "signup" ? `<div><label class="label">Full Name</label><input id="aName" class="input" required placeholder="e.g. Aarav Patel" /></div>` : ""}
        <div><label class="label">Email</label><input id="aEmail" type="email" class="input" required placeholder="you@example.com" /></div>
        <div><label class="label">Password</label><input id="aPass" type="password" class="input" required minlength="6" placeholder="At least 6 characters" /></div>
        ${mode === "signup" ? `<div><label class="label">Home City</label><input id="aCity" class="input" value="India" placeholder="e.g. Ahmedabad" /></div>` : ""}
        <button type="submit" id="authSubmit" class="btn btn-primary mt-2">${mode === "login" ? "Sign In" : "Create Account"}</button>
      </form>
      <p class="text-xs muted mt-4" style="text-align:center">
        ${mode === "login" ? 'New here? <button id="switchLink" style="background:none;border:none;color:#F0715B;font-weight:800;cursor:pointer;text-decoration:underline">Create an account</button>' : 'Already have an account? <button id="switchLink" style="background:none;border:none;color:#F0715B;font-weight:800;cursor:pointer;text-decoration:underline">Log in</button>'}
      </p>
    </div>
  `;

  document.getElementById("tabLogin").onclick = () => { mode = "login"; render(); };
  document.getElementById("tabSignup").onclick = () => { mode = "signup"; render(); };
  document.getElementById("switchLink").onclick = () => { mode = mode === "login" ? "signup" : "login"; render(); };

  document.getElementById("authForm").onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById("authSubmit");
    const email = document.getElementById("aEmail").value.trim();
    const password = document.getElementById("aPass").value;
    btn.disabled = true;
    btn.textContent = mode === "login" ? "Signing in..." : "Creating account...";

    try {
      if (mode === "login") {
        await TPApi.login(email, password);
      } else {
        const name = document.getElementById("aName").value.trim();
        const city = document.getElementById("aCity").value.trim();
        await TPApi.signup(name, email, password, city);
      }
      window.location.href = safeNext(nextUrl);
    } catch (err) {
      render(err.message || "Authentication failed.");
    }
  };
}

// Verify existing token with backend on page load
TPApi.verifySession()
  .catch(() => null)
  .finally(() => {
    TPCommon.renderNavbar("");
    render();
  });
