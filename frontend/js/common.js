// Shared Navbar, Footer, Toast & Formatting helpers for all HTML pages
(function () {
  function formatINR(amount) {
    const abs = Math.abs(Math.round(amount || 0));
    return `${amount < 0 ? "-" : ""}₹${abs.toLocaleString("en-IN")}`;
  }

  function showToast(message) {
    let el = document.getElementById("tpToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "tpToast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = `✓ ${message}`;
    el.classList.add("show");
    clearTimeout(window.__tpToastTimer);
    window.__tpToastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  function getParam(key) {
    return new URLSearchParams(window.location.search).get(key);
  }

  function daysUntil(dateIso) {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const target = new Date(`${dateIso}T00:00:00`);
    return Math.round((target - now) / 86400000);
  }

  function renderNavbar(active) {
    const host = document.getElementById("siteHeader");
    if (!host) return;
    const user = TPStore.getUser();
    host.className = "navbar";
    host.innerHTML = `
      <div class="nav-inner">
        <a href="index.html" class="logo">
          <span class="logo-icon">✈️</span>
          <span>Travel<span class="accent">Pilot</span></span>
        </a>
        <nav class="nav-links">
          <a href="index.html" class="nav-link ${active === "home" ? "active" : ""}">Home</a>
          <a href="explore.html" class="nav-link ${active === "explore" ? "active" : ""}">Explore</a>
          <a href="trips.html" class="nav-link ${active === "trips" ? "active" : ""}">My Trips</a>
          <a href="index.html#about" class="nav-link">About</a>
        </nav>
        <div class="nav-actions">
          ${
            user
              ? `<span class="user-pill">
                  <span class="user-avatar" style="background:${user.avatarColor || "#FFD166"}">${user.name.slice(0, 2).toUpperCase()}</span>
                  <span>${user.name}</span>
                  <button id="navLogout" style="background:none;border:none;cursor:pointer;font-weight:800;color:#486581" title="Sign out">✕</button>
                </span>`
              : `<a href="auth.html" class="nav-link" style="color:#243B53">Login / Sign Up</a>`
          }
          <a href="create.html" class="btn btn-primary btn-sm">🧭 Plan Trip</a>
        </div>
        <button class="nav-toggle" id="navToggle" aria-label="Menu">☰</button>
      </div>
      <div class="mobile-menu" id="mobileMenu">
        <a href="index.html" class="nav-link">Home</a>
        <a href="explore.html" class="nav-link">Explore Destinations</a>
        <a href="trips.html" class="nav-link">My Trips & Passport</a>
        <a href="auth.html" class="nav-link">${user ? `Account (${user.name})` : "Login / Sign Up"}</a>
        <a href="create.html" class="btn btn-primary" style="margin-top:6px">Plan My Trip ✈️</a>
      </div>
    `;

    const toggle = document.getElementById("navToggle");
    const menu = document.getElementById("mobileMenu");
    if (toggle && menu) {
      toggle.onclick = () => menu.classList.toggle("open");
    }
    const logout = document.getElementById("navLogout");
    if (logout) {
      logout.onclick = () => {
        TPStore.setUser(null);
        renderNavbar(active);
        showToast("Signed out.");
      };
    }
  }

  function renderFooter() {
    const host = document.getElementById("siteFooter");
    if (!host) return;
    host.className = "footer";
    host.innerHTML = `
      <div class="footer-inner">
        <div class="footer-grid">
          <div>
            <div class="logo" style="color:#FFF8EC">
              <span class="logo-icon">✈️</span>
              <span>Travel<span class="accent">Pilot</span></span>
            </div>
            <p style="margin-top:14px;max-width:380px;font-size:0.9rem;opacity:0.8">
              Dream it. Plan it. Explore it. Pure HTML, CSS &amp; JavaScript frontend paired with an intelligent Python (Flask) + Gemini backend.
            </p>
          </div>
          <div>
            <h3>Explore</h3>
            <ul>
              <li><a href="index.html">Home</a></li>
              <li><a href="explore.html">Explore Destinations</a></li>
              <li><a href="create.html">Create Your Trip</a></li>
              <li><a href="trips.html">My Trips &amp; Passport</a></li>
            </ul>
          </div>
          <div>
            <h3>Smart Tools</h3>
            <ul>
              <li><a href="dashboard.html?id=trip-udaipur-demo">Sample Trip Dashboard</a></li>
              <li><a href="disruptions.html?id=trip-udaipur-demo">Disruption Centre</a></li>
              <li><a href="buddy.html?id=trip-udaipur-demo">Pilot Buddy AI</a></li>
              <li><a href="auth.html">Login / Sign Up</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© ${new Date().getFullYear()} TravelPilot. Your adventure, always on track.</span>
          <span>Made with Warm Cream, Sky Blue &amp; smart planning ✨</span>
        </div>
      </div>
    `;
  }

  function destinationCardHtml(d) {
    return `
      <article class="postcard" data-dest-id="${d.id}">
        <div class="postcard-img-wrap">
          <img src="${d.image}" alt="${d.name} — ${d.tagline}" />
          <span class="postcard-rating">⭐ ${d.rating.toFixed(1)}</span>
          <span class="postcard-code">${d.code}</span>
        </div>
        <div class="postcard-body">
          <div class="flex-between">
            <div>
              <h3 style="font-size:1.25rem;font-weight:800">${d.name}</h3>
              <p class="text-sm muted font-bold">${d.tagline}</p>
            </div>
            <span style="width:32px;height:32px;border-radius:50%;background:${d.accentColor};border:2px solid #243B53;display:inline-flex;align-items:center;justify-content:center;font-weight:800">→</span>
          </div>
          <p class="text-xs muted mt-2 font-bold">📍 ${d.state} · 📅 ${d.idealDays} days · ${d.bestSeason}</p>
          <div class="flex-between mt-3" style="padding-top:10px;border-top:1px dashed rgba(36,59,83,0.16);font-size:0.78rem">
            <span class="muted">From <strong style="color:#243B53">${formatINR(d.avgDailyBudget)}</strong>/day</span>
            <strong style="color:#F0715B">View stops →</strong>
          </div>
        </div>
      </article>
    `;
  }

  window.TPCommon = {
    formatINR,
    showToast,
    getParam,
    daysUntil,
    renderNavbar,
    renderFooter,
    destinationCardHtml,
  };
})();
