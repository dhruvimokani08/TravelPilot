// TravelPilot Client Store (localStorage persistence, built-in destinations & pure JS helpers)
(function () {
  const TRIPS_KEY = "tp_html_trips_v1";
  const USER_KEY = "tp_html_user_v1";
  const CHATS_KEY = "tp_html_chats_v1";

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
      transportTips: ["Explore Old City lanes on foot or auto.", "Pre-book sunset boat tickets 30 min early.", "Group City Palace and Jagdish Temple together."],
      attractions: [
        { id: "udr-1", name: "City Palace Complex", area: "Old City", category: "culture", description: "Tour Rajasthan's largest royal palace with mirrored courtyards and Lake Pichola views.", durationMinutes: 150, costPerPerson: 400, lat: 24.5764, lng: 73.6835, indoor: true, bestTime: "morning" },
        { id: "udr-2", name: "Lakeside Mewari Thali Lunch", area: "Hanuman Ghat", category: "food", description: "Dal baati churma and masala chaas on a shaded terrace across from the palace.", durationMinutes: 75, costPerPerson: 550, lat: 24.5784, lng: 73.6778, indoor: true, bestTime: "afternoon" },
        { id: "udr-3", name: "Lake Pichola Sunset Boat Ride", area: "Rameshwar Ghat", category: "relaxation", description: "Glide past Jag Mandir and Lake Palace in golden light.", durationMinutes: 75, costPerPerson: 650, lat: 24.5724, lng: 73.6798, indoor: false, bestTime: "evening" },
        { id: "udr-4", name: "Saheliyon-ki-Bari Gardens", area: "Panchwati", category: "nature", description: "Marble lotus fountains, rain-cooled pavilions, and bougainvillea walkways.", durationMinutes: 60, costPerPerson: 100, lat: 24.6029, lng: 73.6852, indoor: false, bestTime: "morning" },
        { id: "udr-5", name: "Sajjangarh Monsoon Palace", area: "Bansdara Hill", category: "sightseeing", description: "Hilltop white palace overlooking five lakes and Aravalli hills.", durationMinutes: 105, costPerPerson: 350, lat: 24.5926, lng: 73.6382, indoor: false, bestTime: "afternoon" },
        { id: "udr-6", name: "Bagore Ki Haveli Folk Show", area: "Gangaur Ghat", category: "culture", description: "Evening Dharohar folk dance, puppetry, and live Rajasthani music.", durationMinutes: 90, costPerPerson: 250, lat: 24.5801, lng: 73.6812, indoor: true, bestTime: "evening" },
        { id: "udr-7", name: "Jagdish Temple Walk", area: "Jagdish Chowk", category: "culture", description: "17th-century Indo-Aryan carvings rising above the vibrant old bazaar.", durationMinutes: 60, costPerPerson: 0, lat: 24.5798, lng: 73.6839, indoor: false, bestTime: "morning" },
        { id: "udr-8", name: "Fateh Sagar Promenade", area: "Fateh Sagar", category: "relaxation", description: "Breezy lakeside stroll with kulhad coffee and island views.", durationMinutes: 75, costPerPerson: 220, lat: 24.5937, lng: 73.6725, indoor: false, bestTime: "evening" },
      ],
      backupPool: [
        { id: "udr-b1", name: "Crystal Gallery at Fateh Prakash", area: "Palace Precinct", category: "culture", description: "Dazzling indoor collection of rare crystal furniture and royal heirlooms.", durationMinutes: 60, costPerPerson: 350, lat: 24.5758, lng: 73.6831, indoor: true },
        { id: "udr-b2", name: "Vintage & Classic Car Museum", area: "Garden Road", category: "sightseeing", description: "Covered heritage garage housing rare Rolls-Royces and carriages.", durationMinutes: 60, costPerPerson: 400, lat: 24.5742, lng: 73.6924, indoor: true },
        { id: "udr-b3", name: "Miniature Painting Workshop", area: "Lal Ghat", category: "culture", description: "Cozy indoor studio session painting your own lotus postcard.", durationMinutes: 75, costPerPerson: 500, lat: 24.5792, lng: 73.6818, indoor: true },
        { id: "udr-b4", name: "Jheel Ginger Café Courtyard", area: "Gangaur Ghat", category: "food", description: "Sheltered bakery & coffee stop with lake glimpses and lemon cake.", durationMinutes: 60, costPerPerson: 300, lat: 24.5804, lng: 73.6808, indoor: true },
      ],
    },
    {
      id: "manali", name: "Manali", state: "Himachal Pradesh", country: "India", tagline: "Mountains and Memories", code: "MNL",
      categories: ["mountains"], moods: ["mountain-chill", "adventure", "foodie"],
      image: "images/dest-manali.png", accentColor: "#A9D9C1",
      description: "Crisp pine-scented air, snow-dusted Himalayan peaks, riverfront cafés in Old Manali, and winding valley drives.",
      bestSeason: "Mar – Jun, Oct – Jan", idealDays: 3, avgDailyBudget: 4200, rating: 4.8, lat: 32.2432, lng: 77.1892,
      hotelAnchor: { name: "Cedar Pine Chalet", area: "Old Manali", lat: 32.2564, lng: 77.1812 },
      transportTips: ["Start early for Solang Valley to skip midday traffic.", "Carry light layers for crisp mountain evenings."],
      attractions: [
        { id: "mnl-1", name: "Hadimba Devi Cedar Temple", area: "Dhungri Forest", category: "culture", description: "Four-tiered wooden pagoda tucked among towering ancient deodar trees.", durationMinutes: 75, costPerPerson: 0, lat: 32.2484, lng: 77.1809, indoor: false, bestTime: "morning" },
        { id: "mnl-2", name: "Old Manali Riverfront Café Hop", area: "Old Manali", category: "food", description: "Warm trout fry, wood-fired pizza, and apple crumble beside the river.", durationMinutes: 90, costPerPerson: 600, lat: 32.2571, lng: 77.1819, indoor: true, bestTime: "afternoon" },
        { id: "mnl-3", name: "Solang Valley Cable Car", area: "Solang", category: "adventure", description: "Ride the gondola up to panoramic snowfields with optional paragliding.", durationMinutes: 180, costPerPerson: 1100, lat: 32.3161, lng: 77.1574, indoor: false, bestTime: "morning" },
        { id: "mnl-4", name: "Jogini Waterfall Trail", area: "Vashisht", category: "nature", description: "Scenic village trail ending at misty twin Himalayan cascades.", durationMinutes: 120, costPerPerson: 0, lat: 32.2738, lng: 77.1904, indoor: false, bestTime: "morning" },
        { id: "mnl-5", name: "Vashisht Hot Springs", area: "Vashisht", category: "relaxation", description: "Soak in natural geothermal stone baths followed by ginger honey tea.", durationMinutes: 75, costPerPerson: 150, lat: 32.2654, lng: 77.1872, indoor: true, bestTime: "afternoon" },
        { id: "mnl-6", name: "Mall Road Evening Stroll", area: "Central Manali", category: "shopping", description: "Browse Kullu shawls, Tibetan trinkets, and steaming siddu.", durationMinutes: 90, costPerPerson: 400, lat: 32.2396, lng: 77.1887, indoor: false, bestTime: "evening" },
      ],
      backupPool: [
        { id: "mnl-b1", name: "Himachal Culture & Folk Museum", area: "Dhungri", category: "culture", description: "Cozy indoor collection of Himalayan instruments and miniature homes.", durationMinutes: 60, costPerPerson: 100, lat: 32.2498, lng: 77.1801, indoor: true },
        { id: "mnl-b2", name: "Dylan's Toasted & Roasted Coffee", area: "Old Manali", category: "food", description: "Iconic indoor café known for thick cookies and mountain espresso.", durationMinutes: 75, costPerPerson: 350, lat: 32.2562, lng: 77.1815, indoor: true },
      ],
    },
    {
      id: "jaipur", name: "Jaipur", state: "Rajasthan", country: "India", tagline: "Royal Rajasthan", code: "JAI",
      categories: ["historical", "cities"], moods: ["royal", "foodie", "hidden-gems"],
      image: "images/dest-jaipur.png", accentColor: "#FF927D",
      description: "Terracotta pink palaces, hilltop sandstone forts, astronomy courts, and joyful bazaars bursting with block-print colour.",
      bestSeason: "Oct – Mar", idealDays: 3, avgDailyBudget: 4000, rating: 4.8, lat: 26.9124, lng: 75.7873,
      hotelAnchor: { name: "Pink Courtyard Boutique", area: "C-Scheme", lat: 26.9045, lng: 75.8021 },
      transportTips: ["Visit Amber Fort early in the morning.", "Catch golden light at Hawa Mahal before 9 AM."],
      attractions: [
        { id: "jai-1", name: "Amber Fort & Sheesh Mahal", area: "Amer", category: "culture", description: "Hilltop ramparts and glittering Hall of Mirrors.", durationMinutes: 150, costPerPerson: 550, lat: 26.9855, lng: 75.8513, indoor: false, bestTime: "morning" },
        { id: "jai-2", name: "Hawa Mahal & Rooftop Chai", area: "Badi Choupar", category: "sightseeing", description: "953 coral windows viewed from a sunny terrace.", durationMinutes: 75, costPerPerson: 250, lat: 26.9239, lng: 75.8267, indoor: false, bestTime: "morning" },
        { id: "jai-3", name: "Jaipur City Palace", area: "Old City", category: "culture", description: "Pastel blue-and-gold royal courtyards and textile galleries.", durationMinutes: 120, costPerPerson: 500, lat: 26.9258, lng: 75.8237, indoor: true, bestTime: "afternoon" },
        { id: "jai-4", name: "Nahargarh Fort Sunset", area: "Aravalli Ridge", category: "nature", description: "Sweep over the Pink City glowing at twilight.", durationMinutes: 90, costPerPerson: 250, lat: 26.9373, lng: 75.8155, indoor: false, bestTime: "evening" },
        { id: "jai-5", name: "Johari Bazaar Food Trail", area: "Johari Bazaar", category: "food", description: "Pyaaz kachori, kulhad lassi, and bandhani textiles.", durationMinutes: 90, costPerPerson: 450, lat: 26.9181, lng: 75.8256, indoor: false, bestTime: "evening" },
      ],
      backupPool: [
        { id: "jai-b1", name: "Anokhi Hand Printing Museum", area: "Amer", category: "culture", description: "Indoor haveli celebrating woodblock carving and natural dyes.", durationMinutes: 75, costPerPerson: 100, lat: 26.9891, lng: 75.8492, indoor: true },
        { id: "jai-b2", name: "Tapri Central Chai Lounge", area: "C-Scheme", category: "food", description: "Beloved tea room with bun maska and 30+ teas.", durationMinutes: 75, costPerPerson: 350, lat: 26.9061, lng: 75.8035, indoor: true },
      ],
    },
    {
      id: "goa", name: "Goa", state: "Goa", country: "India", tagline: "Sun, Sand and Fun", code: "GOI",
      categories: ["beaches", "cities"], moods: ["beach-vibes", "foodie", "adventure"],
      image: "images/dest-goa.png", accentColor: "#FFD166",
      description: "Golden crescent beaches, pastel Portuguese quarters, coconut-fringed lanes, lively shacks, and coastal sunsets.",
      bestSeason: "Nov – Feb", idealDays: 3, avgDailyBudget: 4800, rating: 4.8, lat: 15.4909, lng: 73.8278,
      hotelAnchor: { name: "Coral Breeze Villa", area: "Anjuna, North Goa", lat: 15.5736, lng: 73.7407 },
      transportTips: ["Rent a scooter for breezy coastal hops.", "Explore Fontainhas in the cool morning shade."],
      attractions: [
        { id: "goa-1", name: "Fontainhas Latin Quarter Walk", area: "Panjim", category: "culture", description: "Wander coral, yellow, and sky-blue Portuguese villas.", durationMinutes: 90, costPerPerson: 150, lat: 15.4988, lng: 73.8312, indoor: false, bestTime: "morning" },
        { id: "goa-2", name: "Fort Aguada Lighthouse", area: "Sinquerim", category: "sightseeing", description: "Coastal fort framing Arabian Sea horizons.", durationMinutes: 75, costPerPerson: 100, lat: 15.4926, lng: 73.7736, indoor: false, bestTime: "afternoon" },
        { id: "goa-3", name: "Anjuna Cliffside Sunset & Dinner", area: "Anjuna", category: "food", description: "Coastal platter and acoustic sunset tunes by the waves.", durationMinutes: 120, costPerPerson: 850, lat: 15.5732, lng: 73.7399, indoor: false, bestTime: "evening" },
        { id: "goa-4", name: "Kayaking at Vagator Cove", area: "Vagator", category: "adventure", description: "Morning paddle past red laterite cliffs.", durationMinutes: 120, costPerPerson: 700, lat: 15.6032, lng: 73.7336, indoor: false, bestTime: "morning" },
        { id: "goa-5", name: "Basilica of Bom Jesus", area: "Old Goa", category: "culture", description: "UNESCO baroque church cooled by stone vaults.", durationMinutes: 75, costPerPerson: 0, lat: 15.5009, lng: 73.9116, indoor: true, bestTime: "afternoon" },
      ],
      backupPool: [
        { id: "goa-b1", name: "Houses of Goa Museum", area: "Salvador do Mundo", category: "culture", description: "Ship-shaped indoor museum of Goan architecture.", durationMinutes: 75, costPerPerson: 150, lat: 15.5349, lng: 73.8442, indoor: true },
        { id: "goa-b2", name: "Artjuna Courtyard Bakery", area: "Anjuna", category: "food", description: "Covered garden café with shakshuka and crafts.", durationMinutes: 90, costPerPerson: 550, lat: 15.5811, lng: 73.7484, indoor: true },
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
        { id: "ker-1", name: "Alleppey Backwater Cruise", area: "Punnamada Lake", category: "relaxation", description: "Drift past emerald paddy fields on a wooden houseboat.", durationMinutes: 180, costPerPerson: 1200, lat: 9.5125, lng: 76.3514, indoor: true, bestTime: "morning" },
        { id: "ker-2", name: "Traditional Sadya Feast", area: "Alleppey Town", category: "food", description: "16+ dishes served with payasam on banana leaf.", durationMinutes: 75, costPerPerson: 450, lat: 9.4932, lng: 76.3321, indoor: true, bestTime: "afternoon" },
        { id: "ker-3", name: "Marari Quiet Beach Sunset", area: "Mararikulam", category: "nature", description: "Untouched golden sands for barefoot sunset walks.", durationMinutes: 90, costPerPerson: 0, lat: 9.6012, lng: 76.2981, indoor: false, bestTime: "evening" },
      ],
      backupPool: [
        { id: "ker-b1", name: "Coir Craft Museum", area: "Alappuzha", category: "culture", description: "Covered museum of coconut-fibre weaving.", durationMinutes: 60, costPerPerson: 100, lat: 9.5204, lng: 76.3291, indoor: true },
        { id: "ker-b2", name: "Malabar Appam Cooking Class", area: "Mullakkal", category: "food", description: "Cook flaky appam & coconut stew indoors.", durationMinutes: 105, costPerPerson: 650, lat: 9.4951, lng: 76.3391, indoor: true },
      ],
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
        { id: "lad-2", name: "Leh Palace & Old Town", area: "Main Bazaar", category: "culture", description: "Nine-storey royal mud-brick fortress.", durationMinutes: 90, costPerPerson: 100, lat: 34.1659, lng: 77.5861, indoor: true, bestTime: "afternoon" },
        { id: "lad-3", name: "Pangong Tso Cobalt Lake Drive", area: "Pangong", category: "nature", description: "Iconic high-altitude lake shifting blues.", durationMinutes: 240, costPerPerson: 1500, lat: 33.7595, lng: 78.6674, indoor: false, bestTime: "morning" },
      ],
      backupPool: [
        { id: "lad-b1", name: "Hall of Fame Museum", area: "Airport Road", category: "culture", description: "Indoor heritage museum in Leh.", durationMinutes: 75, costPerPerson: 100, lat: 34.1422, lng: 77.5471, indoor: true },
        { id: "lad-b2", name: "Tibetan Kitchen & Apricot Pie", area: "Fort Road", category: "food", description: "Warm indoor café for thukpa and pastries.", durationMinutes: 75, costPerPerson: 400, lat: 34.1628, lng: 77.5844, indoor: true },
      ],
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
        { id: "vns-2", name: "Kashi Heritage Food Walk", area: "Godowlia", category: "food", description: "Tamatar chaat and saffron kulhad lassi.", durationMinutes: 90, costPerPerson: 350, lat: 25.3095, lng: 83.0091, indoor: false, bestTime: "afternoon" },
        { id: "vns-3", name: "Evening Ganga Aarti", area: "Dashashwamedh", category: "culture", description: "Lamp choreography and floating marigold diyas.", durationMinutes: 75, costPerPerson: 200, lat: 25.3069, lng: 83.0104, indoor: false, bestTime: "evening" },
      ],
      backupPool: [
        { id: "vns-b1", name: "Banarasi Silk Weaving Studio", area: "Madanpura", category: "shopping", description: "Covered family loom workshop.", durationMinutes: 75, costPerPerson: 0, lat: 25.3012, lng: 83.0056, indoor: true },
        { id: "vns-b2", name: "Bharat Kala Bhavan Museum", area: "BHU Campus", category: "culture", description: "Indoor art museum with miniature paintings.", durationMinutes: 90, costPerPerson: 100, lat: 25.2684, lng: 82.9912, indoor: true },
      ],
    },
  ];

  function addDaysIso(offset) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  }

  function timeToMin(t) {
    const p = String(t || "09:00").split(":");
    return (parseInt(p[0], 10) || 9) * 60 + (parseInt(p[1], 10) || 0);
  }

  function minToTime(m) {
    const c = Math.max(0, Math.min(1435, Math.round(m)));
    return `${String(Math.floor(c / 60)).padStart(2, "0")}:${String(c % 60).padStart(2, "0")}`;
  }

  function buildSeedTrip(destId, id, title, startOff, endOff, travellers, budget, status) {
    const dest = DESTINATIONS.find((d) => d.id === destId) || DESTINATIONS[0];
    const startDate = addDaysIso(startOff);
    const endDate = addDaysIso(endOff);
    const numDays = Math.max(1, endOff - startOff + 1);
    const days = [];
    for (let i = 0; i < numDays; i++) {
      const slice = dest.attractions.slice(i * 2, i * 2 + 2);
      const picks = slice.length ? slice : dest.attractions.slice(0, 2);
      let cursor = 570;
      const activities = picks.map((a, idx) => {
        const start = idx === 0 ? 570 : cursor + 25;
        const end = start + a.durationMinutes;
        cursor = end;
        return {
          id: `${id}-a-${i}-${idx}`,
          name: a.name,
          startTime: minToTime(start),
          endTime: minToTime(end),
          location: a.area,
          area: a.area,
          category: a.category,
          durationMinutes: a.durationMinutes,
          cost: a.costPerPerson * travellers,
          travelTimeFromPrev: idx === 0 ? 0 : 18,
          lat: a.lat,
          lng: a.lng,
          indoor: a.indoor,
          description: a.description,
          status: "scheduled",
        };
      });
      days.push({
        dayNumber: i + 1,
        date: addDaysIso(startOff + i),
        title: `Day ${i + 1} – ${dest.name} Highlights`,
        summary: `Balanced exploration across ${dest.name}.`,
        activities,
      });
    }
    return {
      id,
      title,
      destinationId: dest.id,
      destinationName: dest.name,
      destinationCode: dest.code,
      destinationImage: dest.image,
      country: dest.country,
      lat: dest.lat,
      lng: dest.lng,
      startDate,
      endDate,
      travellers,
      travellerType: travellers === 2 ? "couple" : "friends",
      budget,
      budgetAllocations: {
        accommodation: Math.round(budget * 0.35),
        transportation: Math.round(budget * 0.16),
        food: Math.round(budget * 0.18),
        other: Math.round(budget * 0.08),
      },
      moods: dest.moods.slice(0, 2),
      pace: "balanced",
      status,
      days,
      backupActivities: dest.backupPool,
      transportTips: dest.transportTips,
      hotelAnchor: dest.hotelAnchor,
      changeHistory: [
        { id: `chg-${id}`, timestamp: new Date().toISOString(), type: "generation", title: "Itinerary Generated", summary: `Created ${numDays}-day plan for ${dest.name}.`, budgetDelta: 0 },
      ],
      packingList: [
        { id: "p1", label: "ID proofs & bookings", category: "Documents", packed: true },
        { id: "p2", label: "Charger & power bank", category: "Tech", packed: true },
        { id: "p3", label: "Comfortable walking shoes", category: "Clothing", packed: false },
        { id: "p4", label: "Reusable water bottle", category: "Essentials", packed: false },
        { id: "p5", label: "Compact umbrella", category: "Essentials", packed: false },
      ],
      memories: status === "completed" ? [{ id: "m1", date: endDate, title: "Sunset Acoustic Night", content: "Golden sky over the waves with fresh lime soda.", moodEmoji: "🌴" }] : [],
      engine: "local",
    };
  }

  function getTrips() {
    try {
      const raw = localStorage.getItem(TRIPS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch {}
    const seeded = [
      buildSeedTrip("udaipur", "trip-udaipur-demo", "Royal Udaipur Weekend", 18, 20, 2, 28000, "upcoming"),
      buildSeedTrip("manali", "trip-manali-demo", "Manali Pines & Peaks", -1, 1, 3, 36000, "ongoing"),
      buildSeedTrip("goa", "trip-goa-demo", "Sunny Goa Escape", -45, -43, 4, 42000, "completed"),
    ];
    localStorage.setItem(TRIPS_KEY, JSON.stringify(seeded));
    return seeded;
  }

  function saveTrips(trips) {
    localStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
  }

  function getTrip(id) {
    const trips = getTrips();
    return trips.find((t) => t.id === id) || trips[0];
  }

  function addTrip(trip) {
    const trips = getTrips().filter((t) => t.id !== trip.id);
    trips.unshift(trip);
    saveTrips(trips);
  }

  function updateTrip(id, updater) {
    const trips = getTrips().map((t) => (t.id === id ? updater({ ...t }) : t));
    saveTrips(trips);
    return trips.find((t) => t.id === id);
  }

  function deleteTrip(id) {
    saveTrips(getTrips().filter((t) => t.id !== id));
  }

  function getUser() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY));
    } catch {
      return null;
    }
  }

  function setUser(user) {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  }

  function getChat(tripId) {
    try {
      const all = JSON.parse(localStorage.getItem(CHATS_KEY) || "{}");
      return all[tripId] || [];
    } catch {
      return [];
    }
  }

  function saveChat(tripId, messages) {
    try {
      const all = JSON.parse(localStorage.getItem(CHATS_KEY) || "{}");
      all[tripId] = messages;
      localStorage.setItem(CHATS_KEY, JSON.stringify(all));
    } catch {}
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
      const sorted = [...day.activities].sort((a, b) => timeToMin(a.startTime) - timeToMin(b.startTime));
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
    const activities = day.activities.map((a, idx) => {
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
    getTrips,
    saveTrips,
    getTrip,
    addTrip,
    updateTrip,
    deleteTrip,
    getUser,
    setUser,
    getChat,
    saveChat,
    calculateBudget,
    detectConflicts,
    reflowDay,
    timeToMin,
    minToTime,
    buildSeedTrip,
  };
})();
