// TravelPilot Client Store — auth token & pure helpers (trips live in the Python SQLite backend per user!)
(function () {
  const TOKEN_KEY = "tp_auth_token";
  const USER_KEY = "tp_auth_user";

  // Immediately clear old shared global keys from earlier demo versions so data never leaks between accounts
  try {
    localStorage.removeItem("tp_html_trips_v1");
    localStorage.removeItem("tp_html_user_v1");
    localStorage.removeItem("tp_html_chats_v1");
  } catch {}

  const TRAVEL_MOODS = [
    { id: "royal", label: "Royal & Heritage", subtitle: "Palaces, forts & timeless craft", color: "#FF927D", emoji: "🏰" },
    { id: "mountain-chill", label: "Mountain Chill", subtitle: "Pine trails, cozy cafés & peaks", color: "#A9DDF2", emoji: "🏔️" },
    { id: "beach-vibes", label: "Beach Vibes", subtitle: "Sunsets, waves & coastal calm", color: "#FFD166", emoji: "🌴" },
    { id: "foodie", label: "Foodie Trail", subtitle: "Street snacks, thalis & rooftop tea", color: "#FF927D", emoji: "🍜" },
    { id: "adventure", label: "Adventure Rush", subtitle: "Hikes, water sports & sky-high passes", color: "#A9D9C1", emoji: "🧭" },
    { id: "hidden-gems", label: "Hidden Gems", subtitle: "Slow lanes, local art & quiet corners", color: "#A9DDF2", emoji: "✨" },
  ];

  const DESTINATIONS = [
    {
      id: "udaipur", name: "Udaipur", state: "Rajasthan", country: "India", tagline: "The City of Lakes", code: "UDR",
      categories: ["historical", "cities"], moods: ["royal", "foodie", "hidden-gems"],
      image: "images/dest-udaipur.png", accentColor: "#FF927D",
      description: "Shimmering lakes, marble palaces glowing at sunset, arched rooftop cafés, and winding old-city lanes steeped in Mewar heritage.",
      bestSeason: "Oct – Mar", idealDays: 3, avgDailyBudget: 4500, rating: 4.9, lat: 24.5854, lng: 73.7125,
      hotelAnchor: { name: "Lakeview Haveli Stay", area: "Lal Ghat, Old City", lat: 24.5795, lng: 73.6815 },
      transportTips: ["Explore Old City lanes on foot or auto.", "Pre-book sunset boat tickets 30 min early."],
      attractions: [
        { id: "udr-1", name: "City Palace Complex", area: "Old City", category: "culture", description: "Tour Rajasthan's largest royal palace with mirrored courtyards and Lake Pichola views.", durationMinutes: 150, costPerPerson: 400, lat: 24.5764, lng: 73.6835, indoor: true, bestTime: "morning" },
        { id: "udr-2", name: "Lakeside Mewari Thali Lunch", area: "Hanuman Ghat", category: "food", description: "Dal baati churma and masala chaas on a shaded terrace across from the palace.", durationMinutes: 75, costPerPerson: 550, lat: 24.5784, lng: 73.6778, indoor: true, bestTime: "afternoon" },
        { id: "udr-3", name: "Lake Pichola Sunset Boat Ride", area: "Rameshwar Ghat", category: "relaxation", description: "Glide past Jag Mandir and Lake Palace in golden light.", durationMinutes: 75, costPerPerson: 650, lat: 24.5724, lng: 73.6798, indoor: false, bestTime: "evening" },
        { id: "udr-4", name: "Saheliyon-ki-Bari Gardens", area: "Panchwati", category: "nature", description: "Marble lotus fountains and bougainvillea walkways.", durationMinutes: 60, costPerPerson: 100, lat: 24.6029, lng: 73.6852, indoor: false, bestTime: "morning" },
        { id: "udr-5", name: "Sajjangarh Monsoon Palace", area: "Bansdara Hill", category: "sightseeing", description: "Hilltop white palace overlooking five lakes.", durationMinutes: 105, costPerPerson: 350, lat: 24.5926, lng: 73.6382, indoor: false, bestTime: "afternoon" },
        { id: "udr-6", name: "Bagore Ki Haveli Folk Show", area: "Gangaur Ghat", category: "culture", description: "Evening Dharohar folk dance and live Rajasthani music.", durationMinutes: 90, costPerPerson: 250, lat: 24.5801, lng: 73.6812, indoor: true, bestTime: "evening" },
      ],
      backupPool: [
        { id: "udr-b1", name: "Crystal Gallery at Fateh Prakash", area: "Palace Precinct", category: "culture", description: "Dazzling indoor collection of crystal furniture and royal heirlooms.", durationMinutes: 60, costPerPerson: 350, lat: 24.5758, lng: 73.6831, indoor: true },
        { id: "udr-b2", name: "Vintage & Classic Car Museum", area: "Garden Road", category: "sightseeing", description: "Covered heritage garage housing rare Rolls-Royces.", durationMinutes: 60, costPerPerson: 400, lat: 24.5742, lng: 73.6924, indoor: true },
      ],
    },
    {
      id: "manali", name: "Manali", state: "Himachal Pradesh", country: "India", tagline: "Mountains and Memories", code: "MNL",
      categories: ["mountains"], moods: ["mountain-chill", "adventure", "foodie"],
      image: "images/dest-manali.png", accentColor: "#A9D9C1",
      description: "Crisp pine-scented air, snow-dusted Himalayan peaks, riverfront cafés in Old Manali, and winding valley drives.",
      bestSeason: "Mar – Jun, Oct – Jan", idealDays: 3, avgDailyBudget: 4200, rating: 4.8, lat: 32.2432, lng: 77.1892,
      hotelAnchor: { name: "Cedar Pine Chalet", area: "Old Manali", lat: 32.2564, lng: 77.1812 },
      transportTips: ["Start early for Solang Valley to skip midday traffic."],
      attractions: [
        { id: "mnl-1", name: "Hadimba Devi Cedar Temple", area: "Dhungri Forest", category: "culture", description: "Wooden pagoda tucked among ancient deodar trees.", durationMinutes: 75, costPerPerson: 0, lat: 32.2484, lng: 77.1809, indoor: false, bestTime: "morning" },
        { id: "mnl-2", name: "Old Manali Riverfront Café Hop", area: "Old Manali", category: "food", description: "Wood-fired pizza and apple crumble beside the river.", durationMinutes: 90, costPerPerson: 600, lat: 32.2571, lng: 77.1819, indoor: true, bestTime: "afternoon" },
        { id: "mnl-3", name: "Solang Valley Cable Car", area: "Solang", category: "adventure", description: "Gondola up to panoramic snowfields.", durationMinutes: 180, costPerPerson: 1100, lat: 32.3161, lng: 77.1574, indoor: false, bestTime: "morning" },
      ],
      backupPool: [
        { id: "mnl-b1", name: "Himachal Culture & Folk Museum", area: "Dhungri", category: "culture", description: "Cozy indoor collection of Himalayan instruments.", durationMinutes: 60, costPerPerson: 100, lat: 32.2498, lng: 77.1801, indoor: true },
      ],
    },
    {
      id: "jaipur", name: "Jaipur", state: "Rajasthan", country: "India", tagline: "Royal Rajasthan", code: "JAI",
      categories: ["historical", "cities"], moods: ["royal", "foodie", "hidden-gems"],
      image: "images/dest-jaipur.png", accentColor: "#FF927D",
      description: "Terracotta pink palaces, hilltop sandstone forts, astronomy courts, and joyful bazaars bursting with block-print colour.",
      bestSeason: "Oct – Mar", idealDays: 3, avgDailyBudget: 4000, rating: 4.8, lat: 26.9124, lng: 75.7873,
      hotelAnchor: { name: "Pink Courtyard Boutique", area: "C-Scheme", lat: 26.9045, lng: 75.8021 },
      transportTips: ["Visit Amber Fort early in the morning."],
      attractions: [
        { id: "jai-1", name: "Amber Fort & Sheesh Mahal", area: "Amer", category: "culture", description: "Hilltop ramparts and glittering Hall of Mirrors.", durationMinutes: 150, costPerPerson: 550, lat: 26.9855, lng: 75.8513, indoor: false, bestTime: "morning" },
        { id: "jai-2", name: "Hawa Mahal & Rooftop Chai", area: "Badi Choupar", category: "sightseeing", description: "953 coral windows viewed from a sunny terrace.", durationMinutes: 75, costPerPerson: 250, lat: 26.9239, lng: 75.8267, indoor: false, bestTime: "morning" },
        { id: "jai-3", name: "Jaipur City Palace", area: "Old City", category: "culture", description: "Pastel blue-and-gold royal courtyards.", durationMinutes: 120, costPerPerson: 500, lat: 26.9258, lng: 75.8237, indoor: true, bestTime: "afternoon" },
      ],
      backupPool: [
        { id: "jai-b1", name: "Tapri Central Chai Lounge", area: "C-Scheme", category: "food", description: "Beloved tea room with bun maska and 30+ teas.", durationMinutes: 75, costPerPerson: 350, lat: 26.9061, lng: 75.8035, indoor: true },
      ],
    },
    {
      id: "goa", name: "Goa", state: "Goa", country: "India", tagline: "Sun, Sand and Fun", code: "GOI",
      categories: ["beaches", "cities"], moods: ["beach-vibes", "foodie", "adventure"],
      image: "images/dest-goa.png", accentColor: "#FFD166",
      description: "Golden crescent beaches, pastel Portuguese quarters, coconut-fringed lanes, lively shacks, and coastal sunsets.",
      bestSeason: "Nov – Feb", idealDays: 3, avgDailyBudget: 4800, rating: 4.8, lat: 15.4909, lng: 73.8278,
      hotelAnchor: { name: "Coral Breeze Villa", area: "Anjuna, North Goa", lat: 15.5736, lng: 73.7407 },
      transportTips: ["Rent a scooter for breezy coastal hops."],
      attractions: [
        { id: "goa-1", name: "Fontainhas Latin Quarter Walk", area: "Panjim", category: "culture", description: "Wander cheerful Portuguese villas.", durationMinutes: 90, costPerPerson: 150, lat: 15.4988, lng: 73.8312, indoor: false, bestTime: "morning" },
        { id: "goa-2", name: "Anjuna Cliffside Sunset & Dinner", area: "Anjuna", category: "food", description: "Coastal platter and acoustic sunset tunes.", durationMinutes: 120, costPerPerson: 850, lat: 15.5732, lng: 73.7399, indoor: false, bestTime: "evening" },
        { id: "goa-3", name: "Kayaking at Vagator Cove", area: "Vagator", category: "adventure", description: "Morning paddle past red laterite cliffs.", durationMinutes: 120, costPerPerson: 700, lat: 15.6032, lng: 73.7336, indoor: false, bestTime: "morning" },
      ],
      backupPool: [
        { id: "goa-b1", name: "Artjuna Courtyard Bakery", area: "Anjuna", category: "food", description: "Covered garden café with shakshuka and crafts.", durationMinutes: 90, costPerPerson: 550, lat: 15.5811, lng: 73.7484, indoor: true },
      ],
    },
    {
      id: "kerala", name: "Kerala", state: "Kerala", country: "India", tagline: "Emerald Backwaters & Calm", code: "COK",
      categories: ["backwaters", "mountains", "beaches"], moods: ["hidden-gems", "foodie", "mountain-chill"],
      image: "images/dest-kerala.png", accentColor: "#A9D9C1",
      description: "Glassy palm-lined canals, wooden kettuvallam houseboats, spice gardens, and warm Malabar hospitality.",
      bestSeason: "Sep – Mar", idealDays: 3, avgDailyBudget: 4600, rating: 4.9, lat: 9.4981, lng: 76.3388,
      hotelAnchor: { name: "Emerald Canal Retreat", area: "Alleppey", lat: 9.5015, lng: 76.3422 },
      transportTips: ["Morning canoes explore quiet village canals."],
      attractions: [
        { id: "ker-1", name: "Alleppey Backwater Cruise", area: "Punnamada Lake", category: "relaxation", description: "Drift past paddy fields on a wooden houseboat.", durationMinutes: 180, costPerPerson: 1200, lat: 9.5125, lng: 76.3514, indoor: true, bestTime: "morning" },
        { id: "ker-2", name: "Traditional Sadya Feast", area: "Alleppey Town", category: "food", description: "16+ dishes served on fresh banana leaf.", durationMinutes: 75, costPerPerson: 450, lat: 9.4932, lng: 76.3321, indoor: true, bestTime: "afternoon" },
      ],
      backupPool: [],
    },
    {
      id: "ladakh", name: "Ladakh", state: "Ladakh", country: "India", tagline: "High Passes & Cobalt Lakes", code: "IXL",
      categories: ["mountains", "spiritual"], moods: ["adventure", "mountain-chill", "hidden-gems"],
      image: "images/dest-ladakh.png", accentColor: "#A9DDF2",
      description: "Cobalt glacial lakes, ochre desert valleys, fluttering prayer flags, and crisp high-altitude starlit skies.",
      bestSeason: "May – Sep", idealDays: 4, avgDailyBudget: 5600, rating: 4.9, lat: 34.1526, lng: 77.5771,
      hotelAnchor: { name: "Apricot Valley Lodge", area: "Changspa, Leh", lat: 34.1681, lng: 77.5792 },
      transportTips: ["Reserve Day 1 for gentle acclimatization."],
      attractions: [
        { id: "lad-1", name: "Shanti Stupa Sunrise Walk", area: "Changspa", category: "culture", description: "White stupa overlooking Zanskar ranges.", durationMinutes: 75, costPerPerson: 0, lat: 34.1741, lng: 77.5762, indoor: false, bestTime: "morning" },
        { id: "lad-2", name: "Pangong Tso Cobalt Lake Drive", area: "Pangong", category: "nature", description: "Iconic high-altitude glacial lake.", durationMinutes: 240, costPerPerson: 1500, lat: 33.7595, lng: 78.6674, indoor: false, bestTime: "morning" },
      ],
      backupPool: [],
    },
    {
      id: "varanasi", name: "Varanasi", state: "Uttar Pradesh", country: "India", tagline: "Lanterns, Ghats & Dawn", code: "VNS",
      categories: ["spiritual", "historical"], moods: ["hidden-gems", "foodie", "royal"],
      image: "images/dest-varanasi.png", accentColor: "#FFD166",
      description: "Golden sunrise rowboats, ancient sandstone ghats, Banarasi silk looms, and glowing marigold evening prayers.",
      bestSeason: "Oct – Mar", idealDays: 3, avgDailyBudget: 3500, rating: 4.8, lat: 25.3176, lng: 82.9739,
      hotelAnchor: { name: "Marigold Riverfront Haveli", area: "Assi Ghat", lat: 25.2896, lng: 83.0067 },
      transportTips: ["Catch sunrise boats early from Assi Ghat."],
      attractions: [
        { id: "vns-1", name: "Subah-e-Banaras Sunrise Boat", area: "Assi Ghat", category: "relaxation", description: "Drift past 80 riverfront ghats at dawn.", durationMinutes: 90, costPerPerson: 400, lat: 25.2891, lng: 83.0074, indoor: false, bestTime: "morning" },
        { id: "vns-2", name: "Evening Ganga Aarti", area: "Dashashwamedh", category: "culture", description: "Lamp choreography and floating marigold diyas.", durationMinutes: 75, costPerPerson: 200, lat: 25.3069, lng: 83.0104, indoor: false, bestTime: "evening" },
      ],
      backupPool: [],
    },
  ];

  function getToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
  }

  function getUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; }
  }

  function setSession(user, token) {
    if (user && token) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  function redirectToLogin(reason) {
    const next = encodeURIComponent(window.location.pathname.split("/").pop() + window.location.search);
    const msg = reason ? `&reason=${encodeURIComponent(reason)}` : "";
    window.location.href = `auth.html?next=${next}${msg}`;
  }

  function timeToMin(t) {
    const p = String(t || "09:00").split(":");
    return (parseInt(p[0], 10) || 9) * 60 + (parseInt(p[1], 10) || 0);
  }

  function minToTime(m) {
    const c = Math.max(0, Math.min(1435, Math.round(m)));
    return `${String(Math.floor(c / 60)).padStart(2, "0")}:${String(c % 60).padStart(2, "0")}`;
  }

  function calculateBudget(trip) {
    const activities = (trip.days || []).reduce(
      (s, d) => s + (d.activities || []).reduce((ds, a) => ds + Number(a.cost || 0), 0),
      0
    );
    const alloc = trip.budgetAllocations || {};
    const accommodation = Math.round(alloc.accommodation || 0);
    const transportation = Math.round(alloc.transportation || 0);
    const food = Math.round(alloc.food || 0);
    const other = Math.round(alloc.other || 0);
    const totalSpent = accommodation + transportation + activities + food + other;
    const remaining = Number(trip.budget || 0) - totalSpent;
    const percentUsed = trip.budget > 0 ? Math.min(140, Math.round((totalSpent / trip.budget) * 100)) : 0;
    return {
      totalBudget: trip.budget,
      accommodation,
      transportation,
      activities,
      food,
      other,
      totalSpent,
      remaining,
      percentUsed,
      perPerson: Math.round(totalSpent / Math.max(1, trip.travellers || 1)),
      perDay: Math.round(totalSpent / Math.max(1, (trip.days || []).length)),
      status: totalSpent > trip.budget ? "over" : percentUsed >= 88 ? "tight" : "healthy",
    };
  }

  function detectConflicts(days) {
    const conflicts = [];
    for (const day of days || []) {
      const sorted = [...(day.activities || [])].sort((a, b) => timeToMin(a.startTime) - timeToMin(b.startTime));
      for (let i = 0; i < sorted.length - 1; i++) {
        const curr = sorted[i];
        const next = sorted[i + 1];
        const gap = timeToMin(next.startTime) - timeToMin(curr.endTime);
        if (gap < 0) {
          conflicts.push({
            dayNumber: day.dayNumber,
            message: `"${curr.name}" overlaps "${next.name}" by ${Math.abs(gap)} min.`,
            suggestion: "Click Auto-Reflow to smooth out the day.",
          });
        }
      }
    }
    return conflicts;
  }

  function reflowDay(day, startMin = 570) {
    let cursor = startMin;
    const activities = (day.activities || []).map((a, idx) => {
      const s = idx === 0 ? startMin : Math.ceil((cursor + 20) / 5) * 5;
      const e = s + (a.durationMinutes || 60);
      cursor = e;
      return { ...a, startTime: minToTime(s), endTime: minToTime(e), travelTimeFromPrev: idx === 0 ? 0 : 18 };
    });
    return { ...day, activities };
  }

  window.TPStore = {
    TRAVEL_MOODS,
    DESTINATIONS,
    getToken,
    getUser,
    setSession,
    redirectToLogin,
    calculateBudget,
    detectConflicts,
    reflowDay,
    timeToMin,
    minToTime,
  };
})();
