// Real Python Flask Backend API Client with Bearer Auth & Per-User SQLite Persistence
(function () {
  const BASE =
    window.location.protocol === "file:" || window.location.port !== "3000"
      ? "http://localhost:3000"
      : "";

  async function request(method, path, body, auth = true) {
    const headers = { "Content-Type": "application/json" };
    if (auth) {
      const token = TPStore.getToken();
      if (token) headers["Authorization"] = `Bearer ${token}`;
    }

    let res;
    try {
      res = await fetch(`${BASE}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new Error(
        "Cannot reach the TravelPilot Python backend. Please start it with: cd backend && python app.py (then open http://localhost:3000)."
      );
    }

    let data = {};
    try {
      data = await res.json();
    } catch {}

    if (res.status === 401 && data.authRequired) {
      TPStore.setSession(null, null);
    }

    if (!res.ok) {
      const err = new Error(data.error || `Request failed (HTTP ${res.status})`);
      err.status = res.status;
      err.authRequired = Boolean(data.authRequired);
      throw err;
    }

    return data;
  }

  async function verifySession() {
    const token = TPStore.getToken();
    if (!token) {
      TPStore.setSession(null, null);
      return null;
    }
    try {
      const data = await request("GET", "/api/auth/me");
      TPStore.setSession(data.user, token);
      return data.user;
    } catch (err) {
      if (err.status === 401) {
        TPStore.setSession(null, null);
        return null;
      }
      throw err;
    }
  }

  async function requireAuth(reason) {
    try {
      const user = await verifySession();
      if (!user) {
        TPStore.redirectToLogin(reason || "Please sign in or log in first to continue.");
        return null;
      }
      return user;
    } catch (err) {
      // Backend unreachable — let caller show friendly message
      throw err;
    }
  }

  async function signup(name, email, password, homeCity) {
    const data = await request("POST", "/api/auth/signup", { name, email, password, homeCity }, false);
    TPStore.setSession(data.user, data.token);
    return data.user;
  }

  async function login(email, password) {
    const data = await request("POST", "/api/auth/login", { email, password }, false);
    TPStore.setSession(data.user, data.token);
    return data.user;
  }

  async function logout() {
    try {
      await request("POST", "/api/auth/logout", {});
    } catch {}
    TPStore.setSession(null, null);
  }

  async function listTrips() {
    const data = await request("GET", "/api/trips");
    return data.trips || [];
  }

  async function getTrip(id) {
    const data = await request("GET", `/api/trips/${encodeURIComponent(id)}`);
    return data.trip;
  }

  async function updateTrip(trip) {
    const data = await request("PUT", `/api/trips/${encodeURIComponent(trip.id)}`, { trip });
    return data.trip;
  }

  async function deleteTrip(id) {
    await request("DELETE", `/api/trips/${encodeURIComponent(id)}`);
  }

  async function seedDemoTrip() {
    const data = await request("POST", "/api/trips/seed-demo", {});
    return data.trip;
  }

  async function getChat(tripId) {
    const data = await request("GET", `/api/trips/${encodeURIComponent(tripId)}/chat`);
    return data.messages || [];
  }

  async function saveChat(tripId, messages) {
    await request("PUT", `/api/trips/${encodeURIComponent(tripId)}/chat`, { messages });
  }

  async function generateTrip(formInput) {
    const data = await request("POST", "/api/itinerary/generate", formInput);
    return data.trip;
  }

  async function resolveDisruption(trip, scenario) {
    const data = await request("POST", "/api/disruptions/resolve", { trip, scenario });
    return data.proposal;
  }

  async function chatPilotBuddy(trip, message) {
    const data = await request("POST", "/api/pilot-buddy/chat", { trip, message });
    return data.reply;
  }

  async function fetchWeather(lat, lng) {
    try {
      return await request("GET", `/api/weather?lat=${lat}&lng=${lng}`, undefined, false);
    } catch {
      return {
        source: "fallback",
        days: [
          { date: "Day 1", tempMax: 29, tempMin: 18, condition: "Sunny", icon: "☀️", rainChance: 10 },
          { date: "Day 2", tempMax: 28, tempMin: 17, condition: "Partly cloudy", icon: "⛅", rainChance: 20 },
          { date: "Day 3", tempMax: 26, tempMin: 18, condition: "Light showers", icon: "🌦️", rainChance: 55 },
          { date: "Day 4", tempMax: 29, tempMin: 18, condition: "Sunny", icon: "☀️", rainChance: 5 },
          { date: "Day 5", tempMax: 30, tempMin: 19, condition: "Clear sky", icon: "☀️", rainChance: 5 },
        ],
      };
    }
  }

  window.TPApi = {
    verifySession,
    requireAuth,
    signup,
    login,
    logout,
    listTrips,
    getTrip,
    updateTrip,
    deleteTrip,
    seedDemoTrip,
    getChat,
    saveChat,
    generateTrip,
    resolveDisruption,
    chatPilotBuddy,
    fetchWeather,
  };
})();
