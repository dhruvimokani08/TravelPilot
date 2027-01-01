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
    "id": "udaipur",
    "name": "Udaipur",
    "state": "Rajasthan",
    "country": "India",
    "tagline": "The City of Lakes",
    "code": "UDR",
    "categories": [
      "historical",
      "cities"
    ],
    "moods": [
      "royal",
      "foodie",
      "hidden-gems"
    ],
    "image": "images/dest-udaipur.png",
    "accentColor": "#FF927D",
    "description": "Shimmering lakes, marble palaces glowing at sunset, arched rooftop cafés, and winding old-city lanes steeped in Mewar heritage.",
    "bestSeason": "Oct – Mar",
    "idealDays": 3,
    "avgDailyBudget": 4500,
    "rating": 4.9,
    "lat": 24.5854,
    "lng": 73.7125,
    "hotelAnchor": {
      "name": "Lakeview Haveli Stay",
      "area": "Lal Ghat, Old City",
      "lat": 24.5795,
      "lng": 73.6815
    },
    "transportTips": [
      "Old City lanes near Lal Ghat are best explored on foot or auto-rickshaw.",
      "Pre-book sunset boat tickets at Rameshwar Ghat 30 minutes before golden hour.",
      "Use prepaid autos from Udaipur Railway Station or Airport for fair fares."
    ],
    "attractions": [
      {
        "id": "udr-city-palace",
        "name": "City Palace Complex",
        "area": "Old City",
        "category": "culture",
        "description": "Tour Rajasthan's largest royal palace with mirrored courtyards, peacock mosaics, and panoramic Lake Pichola balconies.",
        "durationMinutes": 150,
        "costPerPerson": 400,
        "lat": 24.5764,
        "lng": 73.6835,
        "indoor": true,
        "bestTime": "morning",
        "rating": 4.9
      },
      {
        "id": "udr-pichola-boat",
        "name": "Lake Pichola Sunset Boat Ride",
        "area": "Rameshwar Ghat",
        "category": "relaxation",
        "description": "Glide past Jag Mandir and Lake Palace as warm coral light turns the Aravalli hills gold.",
        "durationMinutes": 75,
        "costPerPerson": 650,
        "lat": 24.5724,
        "lng": 73.6798,
        "indoor": false,
        "bestTime": "evening",
        "rating": 4.9
      },
      {
        "id": "udr-jagdish",
        "name": "Jagdish Temple Walk",
        "area": "Jagdish Chowk",
        "category": "culture",
        "description": "Marvel at 17th-century Indo-Aryan carvings rising dramatically above the bustling old bazaar.",
        "durationMinutes": 60,
        "costPerPerson": 0,
        "lat": 24.5798,
        "lng": 73.6839,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.7
      },
      {
        "id": "udr-ambra-lunch",
        "name": "Lakeside Mewari Thali Lunch",
        "area": "Hanuman Ghat",
        "category": "food",
        "description": "Savor dal baati churma, ker sangri, and masala chaas on a shaded terrace across from City Palace.",
        "durationMinutes": 75,
        "costPerPerson": 550,
        "lat": 24.5784,
        "lng": 73.6778,
        "indoor": true,
        "bestTime": "afternoon",
        "rating": 4.8
      },
      {
        "id": "udr-saheliyon",
        "name": "Saheliyon-ki-Bari Gardens",
        "area": "Panchwati",
        "category": "nature",
        "description": "Stroll through marble lotus fountains, rain-cooled pavilions, and lush bougainvillea walkways.",
        "durationMinutes": 60,
        "costPerPerson": 100,
        "lat": 24.6029,
        "lng": 73.6852,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.6
      },
      {
        "id": "udr-bagore",
        "name": "Bagore Ki Haveli Folk Show",
        "area": "Gangaur Ghat",
        "category": "culture",
        "description": "Experience the beloved Dharohar dance evening with puppetry, ghoomar, and vibrant Rajasthani music.",
        "durationMinutes": 90,
        "costPerPerson": 250,
        "lat": 24.5801,
        "lng": 73.6812,
        "indoor": true,
        "bestTime": "evening",
        "rating": 4.8
      },
      {
        "id": "udr-fateh-sagar",
        "name": "Fateh Sagar Promenade & Coffee",
        "area": "Fateh Sagar",
        "category": "relaxation",
        "description": "Breezy lakeside walk with local kulhad coffee and views of Nehru Park island.",
        "durationMinutes": 75,
        "costPerPerson": 220,
        "lat": 24.5937,
        "lng": 73.6725,
        "indoor": false,
        "bestTime": "evening",
        "rating": 4.7
      },
      {
        "id": "udr-monsoon",
        "name": "Sajjangarh Monsoon Palace",
        "area": "Bansdara Hill",
        "category": "sightseeing",
        "description": "Hilltop white palace overlooking all five lakes and sweeping desert-green horizons.",
        "durationMinutes": 105,
        "costPerPerson": 350,
        "lat": 24.5926,
        "lng": 73.6382,
        "indoor": false,
        "bestTime": "afternoon",
        "rating": 4.7
      }
    ],
    "backupPool": [
      {
        "id": "udr-bk-crystal",
        "name": "Crystal Gallery at Fateh Prakash",
        "area": "City Palace Precinct",
        "category": "culture",
        "description": "Dazzling indoor collection of rare crystal furniture, fountains, and royal heirlooms.",
        "durationMinutes": 60,
        "costPerPerson": 350,
        "lat": 24.5758,
        "lng": 73.6831,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.5
      },
      {
        "id": "udr-bk-vintage",
        "name": "Vintage & Classic Car Museum",
        "area": "Garden Road",
        "category": "sightseeing",
        "description": "Covered heritage garage housing rare Rolls-Royces, Cadillacs, and royal carriages.",
        "durationMinutes": 60,
        "costPerPerson": 400,
        "lat": 24.5742,
        "lng": 73.6924,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.5
      },
      {
        "id": "udr-bk-cooking",
        "name": "Rajasthani Home-Style Cooking Class",
        "area": "Chandpole",
        "category": "food",
        "description": "Hands-on indoor kitchen session crafting masala chai, pakoras, and spicy Mewari curries.",
        "durationMinutes": 120,
        "costPerPerson": 700,
        "lat": 24.5825,
        "lng": 73.6791,
        "indoor": true,
        "bestTime": "afternoon",
        "rating": 4.9
      },
      {
        "id": "udr-bk-pichwai",
        "name": "Miniature Painting Studio Workshop",
        "area": "Lal Ghat",
        "category": "culture",
        "description": "Intimate indoor art session painting your own miniature lotus postcard to take home.",
        "durationMinutes": 75,
        "costPerPerson": 500,
        "lat": 24.5792,
        "lng": 73.6818,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.8
      },
      {
        "id": "udr-bk-cafe",
        "name": "Jheel Ginger Café Courtyard",
        "area": "Gangaur Ghat",
        "category": "food",
        "description": "Warm sheltered bakery & coffee stop with lake glimpses and flaky lemon cake.",
        "durationMinutes": 60,
        "costPerPerson": 300,
        "lat": 24.5804,
        "lng": 73.6808,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.7
      }
    ],
    "region": "india"
  },
  {
    "id": "manali",
    "name": "Manali",
    "state": "Himachal Pradesh",
    "country": "India",
    "tagline": "Mountains and Memories",
    "code": "MNL",
    "categories": [
      "mountains"
    ],
    "moods": [
      "mountain-chill",
      "adventure",
      "foodie"
    ],
    "image": "images/dest-manali.png",
    "accentColor": "#A9D9C1",
    "description": "Crisp pine-scented air, snow-dusted Himalayan peaks, riverfront cafés in Old Manali, and winding valley drives.",
    "bestSeason": "Mar – Jun, Oct – Jan",
    "idealDays": 3,
    "avgDailyBudget": 4200,
    "rating": 4.8,
    "lat": 32.2432,
    "lng": 77.1892,
    "hotelAnchor": {
      "name": "Cedar Pine Chalet",
      "area": "Old Manali",
      "lat": 32.2564,
      "lng": 77.1812
    },
    "transportTips": [
      "Start early for Solang Valley to skip midday mountain traffic.",
      "Carry light layers even in sunny weather—temperatures drop sharply after 5 PM.",
      "Old Manali bridge cafés are easiest to reach on foot from your chalet."
    ],
    "attractions": [
      {
        "id": "mnl-hadimba",
        "name": "Hadimba Devi Cedar Temple",
        "area": "Dhungri Forest",
        "category": "culture",
        "description": "Four-tiered wooden pagoda tucked among towering ancient deodar trees.",
        "durationMinutes": 75,
        "costPerPerson": 0,
        "lat": 32.2484,
        "lng": 77.1809,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.8
      },
      {
        "id": "mnl-old-manali-cafe",
        "name": "Old Manali Riverfront Café Hop",
        "area": "Old Manali",
        "category": "food",
        "description": "Warm trout fry, wood-fired pizza, and fresh apple crumble beside the rushing Manalsu river.",
        "durationMinutes": 90,
        "costPerPerson": 600,
        "lat": 32.2571,
        "lng": 77.1819,
        "indoor": true,
        "bestTime": "afternoon",
        "rating": 4.8
      },
      {
        "id": "mnl-solang",
        "name": "Solang Valley Cable Car & Ridge",
        "area": "Solang",
        "category": "adventure",
        "description": "Ride the gondola up to panoramic snowfields with optional zipline or paragliding.",
        "durationMinutes": 180,
        "costPerPerson": 1100,
        "lat": 32.3161,
        "lng": 77.1574,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.7
      },
      {
        "id": "mnl-jogini",
        "name": "Jogini Waterfall Forest Trail",
        "area": "Vashisht",
        "category": "nature",
        "description": "Scenic village trail ending at misty twin Himalayan cascades.",
        "durationMinutes": 120,
        "costPerPerson": 0,
        "lat": 32.2738,
        "lng": 77.1904,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.8
      },
      {
        "id": "mnl-vashisht",
        "name": "Vashisht Hot Springs & Village",
        "area": "Vashisht",
        "category": "relaxation",
        "description": "Soak in natural geothermal stone baths followed by ginger-lemon honey tea.",
        "durationMinutes": 75,
        "costPerPerson": 150,
        "lat": 32.2654,
        "lng": 77.1872,
        "indoor": true,
        "bestTime": "afternoon",
        "rating": 4.5
      },
      {
        "id": "mnl-mall-road",
        "name": "Mall Road Evening Stroll & Momos",
        "area": "Central Manali",
        "category": "shopping",
        "description": "Browse hand-knitted Kullu shawls, Tibetan trinkets, and steaming siddu.",
        "durationMinutes": 90,
        "costPerPerson": 400,
        "lat": 32.2396,
        "lng": 77.1887,
        "indoor": false,
        "bestTime": "evening",
        "rating": 4.5
      },
      {
        "id": "mnl-naggar",
        "name": "Naggar Castle & Roerich Gallery",
        "area": "Naggar",
        "category": "culture",
        "description": "Historic wood-and-stone hill castle overlooking sweeping Beas River orchards.",
        "durationMinutes": 120,
        "costPerPerson": 250,
        "lat": 32.1157,
        "lng": 77.1753,
        "indoor": true,
        "bestTime": "afternoon",
        "rating": 4.7
      }
    ],
    "backupPool": [
      {
        "id": "mnl-bk-museum",
        "name": "Museum of Himachal Culture & Folk Art",
        "area": "Dhungri",
        "category": "culture",
        "description": "Cozy indoor collection of traditional Himalayan instruments, masks, and miniature homes.",
        "durationMinutes": 60,
        "costPerPerson": 100,
        "lat": 32.2498,
        "lng": 77.1801,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.4
      },
      {
        "id": "mnl-bk-bakery",
        "name": "Dylan's Toasted & Roasted Coffee",
        "area": "Old Manali",
        "category": "food",
        "description": "Iconic cozy indoor café known for thick chocolate cookies and mountain-roasted espresso.",
        "durationMinutes": 75,
        "costPerPerson": 350,
        "lat": 32.2562,
        "lng": 77.1815,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.8
      },
      {
        "id": "mnl-bk-monastery",
        "name": "Himalayan Tibetan Monastery",
        "area": "Mall Road",
        "category": "culture",
        "description": "Peaceful indoor sanctuary with colorful murals and giant golden prayer wheels.",
        "durationMinutes": 50,
        "costPerPerson": 0,
        "lat": 32.2371,
        "lng": 77.1897,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.6
      }
    ],
    "region": "india"
  },
  {
    "id": "jaipur",
    "name": "Jaipur",
    "state": "Rajasthan",
    "country": "India",
    "tagline": "Royal Rajasthan",
    "code": "JAI",
    "categories": [
      "historical",
      "cities"
    ],
    "moods": [
      "royal",
      "foodie",
      "hidden-gems"
    ],
    "image": "images/dest-jaipur.png",
    "accentColor": "#FF927D",
    "description": "Terracotta pink palaces, hilltop sandstone forts, astronomy courts, and joyful bazaars bursting with block-print colour.",
    "bestSeason": "Oct – Mar",
    "idealDays": 3,
    "avgDailyBudget": 4000,
    "rating": 4.8,
    "lat": 26.9124,
    "lng": 75.7873,
    "hotelAnchor": {
      "name": "Pink Courtyard Boutique Stay",
      "area": "C-Scheme",
      "lat": 26.9045,
      "lng": 75.8021
    },
    "transportTips": [
      "Group Amber Fort and Jal Mahal together on the morning northeast loop.",
      "Early light at Hawa Mahal (before 9 AM) gives warm golden shadows without traffic.",
      "Use cabs for longer fort drives and walk between Old City bazaars."
    ],
    "attractions": [
      {
        "id": "jai-amber",
        "name": "Amber Fort & Sheesh Mahal",
        "area": "Amer",
        "category": "culture",
        "description": "Explore grand hilltop ramparts, elephant gates, and the glittering Hall of Mirrors.",
        "durationMinutes": 150,
        "costPerPerson": 550,
        "lat": 26.9855,
        "lng": 75.8513,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.9
      },
      {
        "id": "jai-hawa",
        "name": "Hawa Mahal & Rooftop Chai",
        "area": "Badi Choupar",
        "category": "sightseeing",
        "description": "Admire 953 sculpted coral windows from a sunny terrace with cardamom chai.",
        "durationMinutes": 75,
        "costPerPerson": 250,
        "lat": 26.9239,
        "lng": 75.8267,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.8
      },
      {
        "id": "jai-city-palace",
        "name": "Jaipur City Palace & Peacock Gate",
        "area": "Old City",
        "category": "culture",
        "description": "Step into pastel blue-and-gold royal courtyards, textile galleries, and silver urns.",
        "durationMinutes": 120,
        "costPerPerson": 500,
        "lat": 26.9258,
        "lng": 75.8237,
        "indoor": true,
        "bestTime": "afternoon",
        "rating": 4.8
      },
      {
        "id": "jai-jantar",
        "name": "Jantar Mantar Observatory",
        "area": "Old City",
        "category": "sightseeing",
        "description": "UNESCO architectural playground featuring the world's largest stone sundial.",
        "durationMinutes": 75,
        "costPerPerson": 200,
        "lat": 26.9247,
        "lng": 75.8245,
        "indoor": false,
        "bestTime": "afternoon",
        "rating": 4.7
      },
      {
        "id": "jai-nahargarh",
        "name": "Nahargarh Fort Sunset Lookout",
        "area": "Aravalli Ridge",
        "category": "nature",
        "description": "Sweep over the entire Pink City glowing below at twilight.",
        "durationMinutes": 90,
        "costPerPerson": 250,
        "lat": 26.9373,
        "lng": 75.8155,
        "indoor": false,
        "bestTime": "evening",
        "rating": 4.8
      },
      {
        "id": "jai-bapu",
        "name": "Bapu & Johari Bazaar Food Trail",
        "area": "Johari Bazaar",
        "category": "food",
        "description": "Taste pyaaz kachori, kulhad lassi, and browse juttis and bandhani textiles.",
        "durationMinutes": 90,
        "costPerPerson": 450,
        "lat": 26.9181,
        "lng": 75.8256,
        "indoor": false,
        "bestTime": "evening",
        "rating": 4.8
      }
    ],
    "backupPool": [
      {
        "id": "jai-bk-anokhi",
        "name": "Anokhi Museum of Hand Printing",
        "area": "Amer",
        "category": "culture",
        "description": "Restored indoor haveli celebrating traditional woodblock carving and natural dyes.",
        "durationMinutes": 75,
        "costPerPerson": 100,
        "lat": 26.9891,
        "lng": 75.8492,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.8
      },
      {
        "id": "jai-bk-tapri",
        "name": "Tapri Central Chai Lounge",
        "area": "C-Scheme",
        "category": "food",
        "description": "Beloved contemporary tea room serving tadka maggi, bun maska, and 30+ teas.",
        "durationMinutes": 75,
        "costPerPerson": 350,
        "lat": 26.9061,
        "lng": 75.8035,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.9
      },
      {
        "id": "jai-bk-pottery",
        "name": "Blue Pottery Studio Demo",
        "area": "Civil Lines",
        "category": "shopping",
        "description": "Sheltered craft studio showcasing Jaipur's signature cobalt glazed pottery.",
        "durationMinutes": 60,
        "costPerPerson": 250,
        "lat": 26.9056,
        "lng": 75.7832,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.6
      }
    ],
    "region": "india"
  },
  {
    "id": "goa",
    "name": "Goa",
    "state": "Goa",
    "country": "India",
    "tagline": "Sun, Sand and Fun",
    "code": "GOI",
    "categories": [
      "beaches",
      "cities"
    ],
    "moods": [
      "beach-vibes",
      "foodie",
      "adventure"
    ],
    "image": "images/dest-goa.png",
    "accentColor": "#FFD166",
    "description": "Golden crescent beaches, pastel Portuguese quarters, coconut-fringed lanes, lively shacks, and unhurried coastal sunsets.",
    "bestSeason": "Nov – Feb",
    "idealDays": 3,
    "avgDailyBudget": 4800,
    "rating": 4.8,
    "lat": 15.4909,
    "lng": 73.8278,
    "hotelAnchor": {
      "name": "Coral Breeze Villa",
      "area": "Anjuna, North Goa",
      "lat": 15.5736,
      "lng": 73.7407
    },
    "transportTips": [
      "Renting a scooter or pre-booking coastal cabs keeps North Goa hops quick and breezy.",
      "Visit Fontainhas in Panjim during morning shade before lunch.",
      "Carry reef-safe sunscreen and a dry bag for water sports and boat trips."
    ],
    "attractions": [
      {
        "id": "goa-fontainhas",
        "name": "Fontainhas Latin Quarter Walk",
        "area": "Panjim",
        "category": "culture",
        "description": "Wander cheerful yellow, coral, and sky-blue Portuguese villas and tiny bakeries.",
        "durationMinutes": 90,
        "costPerPerson": 150,
        "lat": 15.4988,
        "lng": 73.8312,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.8
      },
      {
        "id": "goa-aguada",
        "name": "Fort Aguada Lighthouse View",
        "area": "Sinquerim",
        "category": "sightseeing",
        "description": "17th-century coastal fort framing sweeping Arabian Sea horizons.",
        "durationMinutes": 75,
        "costPerPerson": 100,
        "lat": 15.4926,
        "lng": 73.7736,
        "indoor": false,
        "bestTime": "afternoon",
        "rating": 4.6
      },
      {
        "id": "goa-anjuna-sunset",
        "name": "Anjuna Cliffside Sunset & Dinner",
        "area": "Anjuna",
        "category": "food",
        "description": "Grilled coastal platter, fresh lime soda, and acoustic sunset tunes by the waves.",
        "durationMinutes": 120,
        "costPerPerson": 850,
        "lat": 15.5732,
        "lng": 73.7399,
        "indoor": false,
        "bestTime": "evening",
        "rating": 4.8
      },
      {
        "id": "goa-vagator",
        "name": "Kayaking & Calm Swim at Vagator",
        "area": "Vagator",
        "category": "adventure",
        "description": "Morning paddle around red laterite cliffs and quiet sandy coves.",
        "durationMinutes": 120,
        "costPerPerson": 700,
        "lat": 15.6032,
        "lng": 73.7336,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.7
      },
      {
        "id": "goa-basilica",
        "name": "Old Goa Basilica of Bom Jesus",
        "area": "Old Goa",
        "category": "culture",
        "description": "UNESCO baroque church interiors cooled by massive stone vaults.",
        "durationMinutes": 75,
        "costPerPerson": 0,
        "lat": 15.5009,
        "lng": 73.9116,
        "indoor": true,
        "bestTime": "afternoon",
        "rating": 4.7
      },
      {
        "id": "goa-chapora",
        "name": "Chapora Fort Breeze Point",
        "area": "Chapora",
        "category": "sightseeing",
        "description": "Iconic panoramic hilltop looking across two curving palm beaches.",
        "durationMinutes": 60,
        "costPerPerson": 0,
        "lat": 15.6063,
        "lng": 73.7365,
        "indoor": false,
        "bestTime": "evening",
        "rating": 4.6
      }
    ],
    "backupPool": [
      {
        "id": "goa-bk-museum",
        "name": "Houses of Goa Museum",
        "area": "Salvador do Mundo",
        "category": "culture",
        "description": "Quirky ship-shaped indoor museum exploring Goan tropical architecture.",
        "durationMinutes": 75,
        "costPerPerson": 150,
        "lat": 15.5349,
        "lng": 73.8442,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.6
      },
      {
        "id": "goa-bk-cafe",
        "name": "Artjuna Courtyard Bakery & Brunch",
        "area": "Anjuna",
        "category": "food",
        "description": "Covered garden café with shakshuka, smoothie bowls, and boutique craft corners.",
        "durationMinutes": 90,
        "costPerPerson": 550,
        "lat": 15.5811,
        "lng": 73.7484,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.8
      }
    ],
    "region": "india"
  },
  {
    "id": "kerala",
    "name": "Kerala",
    "state": "Kerala",
    "country": "India",
    "tagline": "Emerald Backwaters & Calm",
    "code": "COK",
    "categories": [
      "backwaters",
      "mountains",
      "beaches"
    ],
    "moods": [
      "hidden-gems",
      "foodie",
      "mountain-chill"
    ],
    "image": "images/dest-kerala.png",
    "accentColor": "#A9D9C1",
    "description": "Glassy palm-lined canals, wooden kettuvallam houseboats, spice gardens, and warm Malabar hospitality.",
    "bestSeason": "Sep – Mar",
    "idealDays": 3,
    "avgDailyBudget": 4600,
    "rating": 4.9,
    "lat": 9.4981,
    "lng": 76.3388,
    "hotelAnchor": {
      "name": "Emerald Canal Retreat",
      "area": "Alleppey Backwaters",
      "lat": 9.5015,
      "lng": 76.3422
    },
    "transportTips": [
      "Morning canoe rides explore narrower village canals that big houseboats miss.",
      "Pre-order traditional sadya lunch on banana leaf at least a day prior.",
      "Pack light cottons and a compact umbrella for passing tropical showers."
    ],
    "attractions": [
      {
        "id": "ker-houseboat",
        "name": "Alleppey Backwater Cruise",
        "area": "Punnamada Lake",
        "category": "relaxation",
        "description": "Drift past emerald paddy fields and swaying coconut groves on a thatched wooden boat.",
        "durationMinutes": 180,
        "costPerPerson": 1200,
        "lat": 9.5125,
        "lng": 76.3514,
        "indoor": true,
        "bestTime": "morning",
        "rating": 4.9
      },
      {
        "id": "ker-sadya",
        "name": "Traditional Sadya Feast",
        "area": "Alleppey Town",
        "category": "food",
        "description": "Taste 16+ comforting dishes served with warm payasam on a fresh banana leaf.",
        "durationMinutes": 75,
        "costPerPerson": 450,
        "lat": 9.4932,
        "lng": 76.3321,
        "indoor": true,
        "bestTime": "afternoon",
        "rating": 4.9
      },
      {
        "id": "ker-marari",
        "name": "Marari Quiet Beach Sunset",
        "area": "Mararikulam",
        "category": "nature",
        "description": "Untouched sandy stretch perfect for barefoot walks and glowing pink horizons.",
        "durationMinutes": 90,
        "costPerPerson": 0,
        "lat": 9.6012,
        "lng": 76.2981,
        "indoor": false,
        "bestTime": "evening",
        "rating": 4.8
      },
      {
        "id": "ker-kathakali",
        "name": "Kathakali Performance Theatre",
        "area": "Town Hall",
        "category": "culture",
        "description": "Indoor classical dance-drama featuring dazzling makeup and expressive percussion.",
        "durationMinutes": 90,
        "costPerPerson": 450,
        "lat": 9.4962,
        "lng": 76.3365,
        "indoor": true,
        "bestTime": "evening",
        "rating": 4.7
      }
    ],
    "backupPool": [
      {
        "id": "ker-bk-coir",
        "name": "Coir Craft Museum",
        "area": "Alappuzha",
        "category": "culture",
        "description": "Covered museum celebrating Kerala's coconut-fibre weaving heritage.",
        "durationMinutes": 60,
        "costPerPerson": 100,
        "lat": 9.5204,
        "lng": 76.3291,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.4
      },
      {
        "id": "ker-bk-cooking",
        "name": "Malabar Appam Cooking Class",
        "area": "Mullakkal",
        "category": "food",
        "description": "Learn flaky appam, coconut stew, and filter coffee in a warm courtyard kitchen.",
        "durationMinutes": 105,
        "costPerPerson": 650,
        "lat": 9.4951,
        "lng": 76.3391,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.9
      }
    ],
    "region": "india"
  },
  {
    "id": "ladakh",
    "name": "Ladakh",
    "state": "Ladakh",
    "country": "India",
    "tagline": "High Passes & Cobalt Lakes",
    "code": "IXL",
    "categories": [
      "mountains",
      "spiritual"
    ],
    "moods": [
      "adventure",
      "mountain-chill",
      "hidden-gems"
    ],
    "image": "images/dest-ladakh.png",
    "accentColor": "#A9DDF2",
    "description": "Cobalt glacial lakes, ochre desert valleys, fluttering prayer flags, and crisp high-altitude starlit skies.",
    "bestSeason": "May – Sep",
    "idealDays": 4,
    "avgDailyBudget": 5600,
    "rating": 4.9,
    "lat": 34.1526,
    "lng": 77.5771,
    "hotelAnchor": {
      "name": "Apricot Valley Lodge",
      "area": "Changspa, Leh",
      "lat": 34.1681,
      "lng": 77.5792
    },
    "transportTips": [
      "Reserve Day 1 for gentle acclimatization, warm apricot tea, and short walks.",
      "Carry offline maps and stay hydrated—mobile data fades outside Leh town.",
      "Start Pangong departures early to catch mirror-still turquoise water."
    ],
    "attractions": [
      {
        "id": "lad-shanti",
        "name": "Shanti Stupa Sunrise Walk",
        "area": "Changspa",
        "category": "culture",
        "description": "White hilltop stupa overlooking snow-tipped Zanskar ranges bathed in morning gold.",
        "durationMinutes": 75,
        "costPerPerson": 0,
        "lat": 34.1741,
        "lng": 77.5762,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.9
      },
      {
        "id": "lad-leh-palace",
        "name": "Leh Palace & Old Town Lanes",
        "area": "Main Bazaar",
        "category": "culture",
        "description": "Nine-storey royal mud-brick fortress framing dramatic valley views.",
        "durationMinutes": 90,
        "costPerPerson": 100,
        "lat": 34.1659,
        "lng": 77.5861,
        "indoor": true,
        "bestTime": "afternoon",
        "rating": 4.7
      },
      {
        "id": "lad-pangong",
        "name": "Pangong Tso Cobalt Lake Drive",
        "area": "Pangong",
        "category": "nature",
        "description": "Iconic high-altitude lake shifting between turquoise, sapphire, and emerald.",
        "durationMinutes": 240,
        "costPerPerson": 1500,
        "lat": 33.7595,
        "lng": 78.6674,
        "indoor": false,
        "bestTime": "morning",
        "rating": 5
      },
      {
        "id": "lad-thiksey",
        "name": "Thiksey Monastery Morning Chants",
        "area": "Thiksey",
        "category": "culture",
        "description": "Tiered hilltop monastery glowing in dawn light with serene butter-lamp halls.",
        "durationMinutes": 90,
        "costPerPerson": 100,
        "lat": 34.0566,
        "lng": 77.6671,
        "indoor": true,
        "bestTime": "morning",
        "rating": 4.9
      },
      {
        "id": "lad-thukpa",
        "name": "Ladakhi Thukpa & Sea-Buckthorn Café",
        "area": "Main Bazaar",
        "category": "food",
        "description": "Cozy indoor meal of steaming noodle soup, momos, and tangy berry juice.",
        "durationMinutes": 75,
        "costPerPerson": 450,
        "lat": 34.1642,
        "lng": 77.5835,
        "indoor": true,
        "bestTime": "evening",
        "rating": 4.8
      }
    ],
    "backupPool": [
      {
        "id": "lad-bk-hof",
        "name": "Hall of Fame Heritage Museum",
        "area": "Airport Road",
        "category": "culture",
        "description": "Well-curated indoor museum highlighting Ladakh's geography and mountain culture.",
        "durationMinutes": 75,
        "costPerPerson": 100,
        "lat": 34.1422,
        "lng": 77.5471,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.8
      },
      {
        "id": "lad-bk-bakery",
        "name": "Tibetan Kitchen & Apricot Pie",
        "area": "Fort Road",
        "category": "food",
        "description": "Warm indoor hangout ideal for resting, acclimatizing, and tasting local pastries.",
        "durationMinutes": 75,
        "costPerPerson": 400,
        "lat": 34.1628,
        "lng": 77.5844,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.7
      }
    ],
    "region": "india"
  },
  {
    "id": "varanasi",
    "name": "Varanasi",
    "state": "Uttar Pradesh",
    "country": "India",
    "tagline": "Lanterns, Ghats & Dawn",
    "code": "VNS",
    "categories": [
      "spiritual",
      "historical"
    ],
    "moods": [
      "hidden-gems",
      "foodie",
      "royal"
    ],
    "image": "images/dest-varanasi.png",
    "accentColor": "#FFD166",
    "description": "Golden sunrise rowboats, ancient sandstone ghats, Banarasi silk looms, and glowing marigold evening prayers.",
    "bestSeason": "Oct – Mar",
    "idealDays": 3,
    "avgDailyBudget": 3500,
    "rating": 4.8,
    "lat": 25.3176,
    "lng": 82.9739,
    "hotelAnchor": {
      "name": "Marigold Riverfront Haveli",
      "area": "Assi Ghat",
      "lat": 25.2896,
      "lng": 83.0067
    },
    "transportTips": [
      "Morning boat rides from Assi Ghat offer the calmest sunrise light.",
      "Wear easy slip-on shoes when visiting ghats and historic temples.",
      "Use e-rickshaws between Godowlia and Assi for quick hops."
    ],
    "attractions": [
      {
        "id": "vns-sunrise-boat",
        "name": "Subah-e-Banaras Sunrise Boat Ride",
        "area": "Assi Ghat",
        "category": "relaxation",
        "description": "Drift along 80 timeless riverfront ghats as brass bells welcome dawn.",
        "durationMinutes": 90,
        "costPerPerson": 400,
        "lat": 25.2891,
        "lng": 83.0074,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.9
      },
      {
        "id": "vns-kashi-chaat",
        "name": "Kashi Heritage Food & Lassi Walk",
        "area": "Godowlia",
        "category": "food",
        "description": "Sample tamatar chaat, malaiyo foam, and saffron kulhad lassi in lively lanes.",
        "durationMinutes": 90,
        "costPerPerson": 350,
        "lat": 25.3095,
        "lng": 83.0091,
        "indoor": false,
        "bestTime": "afternoon",
        "rating": 4.8
      },
      {
        "id": "vns-sarnath",
        "name": "Sarnath Stupa & Museum",
        "area": "Sarnath",
        "category": "culture",
        "description": "Tranquil parklands and museum home to Ashoka's iconic Lion Capital.",
        "durationMinutes": 120,
        "costPerPerson": 100,
        "lat": 25.3814,
        "lng": 83.0214,
        "indoor": true,
        "bestTime": "afternoon",
        "rating": 4.7
      },
      {
        "id": "vns-aarti",
        "name": "Dashashwamedh Evening Ganga Aarti",
        "area": "Dashashwamedh Ghat",
        "category": "culture",
        "description": "Watch rhythmic lamp choreography and floating marigold diyas from the river steps.",
        "durationMinutes": 75,
        "costPerPerson": 200,
        "lat": 25.3069,
        "lng": 83.0104,
        "indoor": false,
        "bestTime": "evening",
        "rating": 4.9
      }
    ],
    "backupPool": [
      {
        "id": "vns-bk-silk",
        "name": "Banarasi Handloom Silk Studio",
        "area": "Madanpura",
        "category": "shopping",
        "description": "Visit a covered family loom workshop to see intricate gold-zari motifs woven live.",
        "durationMinutes": 75,
        "costPerPerson": 0,
        "lat": 25.3012,
        "lng": 83.0056,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.8
      },
      {
        "id": "vns-bk-museum",
        "name": "Bharat Kala Bhavan Art Museum",
        "area": "BHU Campus",
        "category": "culture",
        "description": "Leafy campus indoor gallery holding centuries of miniature paintings and sculptures.",
        "durationMinutes": 90,
        "costPerPerson": 100,
        "lat": 25.2684,
        "lng": 82.9912,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.6
      }
    ],
    "region": "india"
  },
  {
    "id": "paris",
    "name": "Paris",
    "state": "Île-de-France",
    "country": "France",
    "region": "international",
    "tagline": "Lights, Art & Cafés",
    "code": "CDG",
    "categories": [
      "cities",
      "historical"
    ],
    "moods": [
      "royal",
      "foodie",
      "hidden-gems"
    ],
    "image": "images/dest-paris.png",
    "accentColor": "#A9DDF2",
    "description": "Iconic iron spires, riverside bookstalls, world-class art galleries, sunlit boulevards, and warm flaky croissants.",
    "bestSeason": "Apr – Jun, Sep – Oct",
    "idealDays": 4,
    "avgDailyBudget": 18000,
    "rating": 4.9,
    "lat": 48.8566,
    "lng": 2.3522,
    "hotelAnchor": {
      "name": "Marais Courtyard Hotel",
      "area": "Le Marais",
      "lat": 48.8576,
      "lng": 2.3586
    },
    "transportTips": [
      "Get a Navigo Easy metro card for fast rides across zones.",
      "Book Louvre & Eiffel Tower time slots online ahead of travel.",
      "Walk along the Seine between Notre-Dame and the Eiffel Tower at dusk."
    ],
    "attractions": [
      {
        "id": "par-1",
        "name": "Eiffel Tower & Trocadéro Lawn",
        "area": "Champ de Mars",
        "category": "sightseeing",
        "description": "Sweep up over Paris rooftops and catch the sparkling light show on the hour.",
        "durationMinutes": 120,
        "costPerPerson": 2800,
        "lat": 48.8584,
        "lng": 2.2945,
        "indoor": false,
        "bestTime": "evening",
        "rating": 4.9
      },
      {
        "id": "par-2",
        "name": "Louvre Museum Highlights",
        "area": "1st Arrondissement",
        "category": "culture",
        "description": "Wander grand marble halls featuring the Mona Lisa and Winged Victory.",
        "durationMinutes": 180,
        "costPerPerson": 2100,
        "lat": 48.8606,
        "lng": 2.3376,
        "indoor": true,
        "bestTime": "morning",
        "rating": 4.9
      },
      {
        "id": "par-3",
        "name": "Seine River Sunset Cruise",
        "area": "Port de la Bourdonnais",
        "category": "relaxation",
        "description": "Glide under golden stone bridges past Notre-Dame and Musée d’Orsay.",
        "durationMinutes": 75,
        "costPerPerson": 1600,
        "lat": 48.8604,
        "lng": 2.2923,
        "indoor": false,
        "bestTime": "evening",
        "rating": 4.8
      },
      {
        "id": "par-4",
        "name": "Montmartre & Sacré-Cœur Walk",
        "area": "Montmartre",
        "category": "culture",
        "description": "Cobblestone artist squares, pastel cafés, and panoramic hilltop views.",
        "durationMinutes": 120,
        "costPerPerson": 400,
        "lat": 48.8867,
        "lng": 2.3431,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.8
      },
      {
        "id": "par-5",
        "name": "Le Marais Bistro & Patisserie Hop",
        "area": "Le Marais",
        "category": "food",
        "description": "Taste warm macarons, onion soup, and espresso on a charming terrace.",
        "durationMinutes": 90,
        "costPerPerson": 2200,
        "lat": 48.8565,
        "lng": 2.3621,
        "indoor": true,
        "bestTime": "afternoon",
        "rating": 4.8
      },
      {
        "id": "par-6",
        "name": "Luxembourg Gardens Stroll",
        "area": "Left Bank",
        "category": "nature",
        "description": "Relax beside chestnut promenades, sailboats, and classical fountains.",
        "durationMinutes": 75,
        "costPerPerson": 0,
        "lat": 48.8462,
        "lng": 2.3371,
        "indoor": false,
        "bestTime": "afternoon",
        "rating": 4.7
      }
    ],
    "backupPool": [
      {
        "id": "par-b1",
        "name": "Musée d’Orsay Impressionists",
        "area": "Left Bank",
        "category": "culture",
        "description": "Sunlit converted railway station showcasing Monet and Van Gogh indoors.",
        "durationMinutes": 120,
        "costPerPerson": 1500,
        "lat": 48.86,
        "lng": 2.3266,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.9
      },
      {
        "id": "par-b2",
        "name": "Galeries Lafayette Dome & Café",
        "area": "Opéra",
        "category": "shopping",
        "description": "Sheltered stained-glass cupola with pastry counters and fashion floors.",
        "durationMinutes": 90,
        "costPerPerson": 800,
        "lat": 48.8738,
        "lng": 2.332,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.7
      },
      {
        "id": "par-b3",
        "name": "Sainte-Chapelle Stained Glass",
        "area": "Île de la Cité",
        "category": "culture",
        "description": "Jewel-box Gothic chapel glowing with towering cobalt and coral windows.",
        "durationMinutes": 60,
        "costPerPerson": 1200,
        "lat": 48.8554,
        "lng": 2.345,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.9
      }
    ]
  },
  {
    "id": "tokyo",
    "name": "Tokyo",
    "state": "Kanto",
    "country": "Japan",
    "region": "international",
    "tagline": "Lanterns, Ramen & Neon",
    "code": "HND",
    "categories": [
      "cities",
      "spiritual"
    ],
    "moods": [
      "foodie",
      "adventure",
      "hidden-gems"
    ],
    "image": "images/dest-tokyo.png",
    "accentColor": "#FF927D",
    "description": "Peaceful cedar shrines beside glittering crossings, steaming late-night ramen bars, sakura parks, and effortless bullet trains.",
    "bestSeason": "Mar – May, Oct – Nov",
    "idealDays": 4,
    "avgDailyBudget": 16500,
    "rating": 4.9,
    "lat": 35.6762,
    "lng": 139.6503,
    "hotelAnchor": {
      "name": "Shinjuku Cedar Inn",
      "area": "Shinjuku",
      "lat": 35.6912,
      "lng": 139.7034
    },
    "transportTips": [
      "Load a digital Suica/Pasmo card for seamless metro and convenience store taps.",
      "Group West Tokyo (Shibuya/Harajuku) and East Tokyo (Asakusa/Ueno) on separate days.",
      "Carry a small coin pouch for temple offerings and capsule machines."
    ],
    "attractions": [
      {
        "id": "tyo-1",
        "name": "Senso-ji Temple & Nakamise Lane",
        "area": "Asakusa",
        "category": "culture",
        "description": "Red paper lanterns, incense courtyards, and warm matcha sweets.",
        "durationMinutes": 90,
        "costPerPerson": 400,
        "lat": 35.7148,
        "lng": 139.7967,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.9
      },
      {
        "id": "tyo-2",
        "name": "Shibuya Crossing & Sky Deck",
        "area": "Shibuya",
        "category": "sightseeing",
        "description": "Watch the iconic scramble intersection and sweep across Mount Fuji silhouettes.",
        "durationMinutes": 120,
        "costPerPerson": 1400,
        "lat": 35.6595,
        "lng": 139.7005,
        "indoor": true,
        "bestTime": "evening",
        "rating": 4.9
      },
      {
        "id": "tyo-3",
        "name": "Tsukiji Outer Market Food Walk",
        "area": "Chuo",
        "category": "food",
        "description": "Sample fresh sushi bites, tamagoyaki, and strawberry daifuku.",
        "durationMinutes": 90,
        "costPerPerson": 1800,
        "lat": 35.6655,
        "lng": 139.7707,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.8
      },
      {
        "id": "tyo-4",
        "name": "Meiji Jingu Forest Shrine",
        "area": "Harajuku",
        "category": "nature",
        "description": "Stroll beneath serene towering evergreens right in the city center.",
        "durationMinutes": 75,
        "costPerPerson": 0,
        "lat": 35.6764,
        "lng": 139.6993,
        "indoor": false,
        "bestTime": "afternoon",
        "rating": 4.8
      },
      {
        "id": "tyo-5",
        "name": "Shinjuku Ramen & Izakaya Alley",
        "area": "Shinjuku",
        "category": "food",
        "description": "Rich steaming broth and crisp gyoza inside glowing lantern lanes.",
        "durationMinutes": 90,
        "costPerPerson": 1500,
        "lat": 35.6938,
        "lng": 139.7034,
        "indoor": true,
        "bestTime": "evening",
        "rating": 4.9
      },
      {
        "id": "tyo-6",
        "name": "Ueno Park & National Museum",
        "area": "Ueno",
        "category": "culture",
        "description": "Leafy pond avenues paired with timeless samurai and woodblock galleries.",
        "durationMinutes": 120,
        "costPerPerson": 600,
        "lat": 35.7188,
        "lng": 139.7765,
        "indoor": true,
        "bestTime": "afternoon",
        "rating": 4.7
      }
    ],
    "backupPool": [
      {
        "id": "tyo-b1",
        "name": "teamLab Planets Digital Art",
        "area": "Toyosu",
        "category": "culture",
        "description": "Immersive indoor light-and-mirror rooms unforgettable on rainy days.",
        "durationMinutes": 90,
        "costPerPerson": 2300,
        "lat": 35.6491,
        "lng": 139.7898,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.9
      },
      {
        "id": "tyo-b2",
        "name": "Akihabara Arcades & Retro Shops",
        "area": "Akihabara",
        "category": "shopping",
        "description": "Multi-storey indoor gaming floors, anime art, and cozy themed cafés.",
        "durationMinutes": 120,
        "costPerPerson": 900,
        "lat": 35.6984,
        "lng": 139.7731,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.7
      }
    ]
  },
  {
    "id": "bali",
    "name": "Bali",
    "state": "Bali",
    "country": "Indonesia",
    "region": "international",
    "tagline": "Terraces, Temples & Waves",
    "code": "DPS",
    "categories": [
      "beaches",
      "mountains",
      "spiritual"
    ],
    "moods": [
      "beach-vibes",
      "hidden-gems",
      "mountain-chill"
    ],
    "image": "images/dest-bali.svg",
    "accentColor": "#A9D9C1",
    "description": "Emerald rice terraces, cliffside sea temples, warm surf breaks, tropical smoothie bowls, and peaceful Balinese hospitality.",
    "bestSeason": "Apr – Oct",
    "idealDays": 4,
    "avgDailyBudget": 8500,
    "rating": 4.9,
    "lat": -8.5069,
    "lng": 115.2625,
    "hotelAnchor": {
      "name": "Ubud Canopy Villa",
      "area": "Ubud",
      "lat": -8.5095,
      "lng": 115.265
    },
    "transportTips": [
      "Hire a private day driver for easy temple-hopping across Ubud and Uluwatu.",
      "Start Tegalalang Rice Terrace by 8 AM for misty golden light and cool air.",
      "Carry a sarong or borrow one politely at temple entrances."
    ],
    "attractions": [
      {
        "id": "bal-1",
        "name": "Tegalalang Rice Terrace Walk",
        "area": "Ubud",
        "category": "nature",
        "description": "Walk sweeping emerald stepped paddies lined with coconut palms.",
        "durationMinutes": 105,
        "costPerPerson": 400,
        "lat": -8.4312,
        "lng": 115.2793,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.8
      },
      {
        "id": "bal-2",
        "name": "Uluwatu Cliff Temple Sunset",
        "area": "Uluwatu",
        "category": "culture",
        "description": "Perch above booming turquoise waves for twilight views and Kecak dance.",
        "durationMinutes": 120,
        "costPerPerson": 900,
        "lat": -8.8291,
        "lng": 115.0849,
        "indoor": false,
        "bestTime": "evening",
        "rating": 4.9
      },
      {
        "id": "bal-3",
        "name": "Seminyak Beach Club & Smoothie Bowl",
        "area": "Seminyak",
        "category": "food",
        "description": "Breezy oceanfront brunch followed by sunny waves and golden sands.",
        "durationMinutes": 120,
        "costPerPerson": 1400,
        "lat": -8.6913,
        "lng": 115.1682,
        "indoor": false,
        "bestTime": "afternoon",
        "rating": 4.8
      },
      {
        "id": "bal-4",
        "name": "Tirta Empul Water Temple",
        "area": "Tampaksiring",
        "category": "culture",
        "description": "Sacred spring-fed stone courtyards nestled in lush highland gardens.",
        "durationMinutes": 90,
        "costPerPerson": 500,
        "lat": -8.4157,
        "lng": 115.3156,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.8
      },
      {
        "id": "bal-5",
        "name": "Ubud Art Market & Courtyard Café",
        "area": "Central Ubud",
        "category": "shopping",
        "description": "Browse handwoven rattan bags, batik fabrics, and warm Balinese coffee.",
        "durationMinutes": 90,
        "costPerPerson": 600,
        "lat": -8.5069,
        "lng": 115.2625,
        "indoor": true,
        "bestTime": "afternoon",
        "rating": 4.6
      }
    ],
    "backupPool": [
      {
        "id": "bal-b1",
        "name": "Balinese Cooking Class & Feast",
        "area": "Ubud",
        "category": "food",
        "description": "Sheltered open-pavilion class crafting satay, sambal, and fragrant curries.",
        "durationMinutes": 150,
        "costPerPerson": 1600,
        "lat": -8.5122,
        "lng": 115.2681,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.9
      },
      {
        "id": "bal-b2",
        "name": "Traditional Balinese Spa Hour",
        "area": "Ubud",
        "category": "relaxation",
        "description": "Cozy indoor herbal massage and warm flower bath during tropical showers.",
        "durationMinutes": 90,
        "costPerPerson": 1300,
        "lat": -8.5081,
        "lng": 115.2602,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.9
      }
    ]
  },
  {
    "id": "dubai",
    "name": "Dubai",
    "state": "Dubai",
    "country": "UAE",
    "region": "international",
    "tagline": "Skylines, Dunes & Sun",
    "code": "DXB",
    "categories": [
      "cities",
      "beaches"
    ],
    "moods": [
      "adventure",
      "foodie",
      "royal"
    ],
    "image": "images/dest-dubai.png",
    "accentColor": "#FFD166",
    "description": "Record-breaking towers, golden desert sunsets, calm turquoise marinas, historic spice souks, and sparkling evening fountains.",
    "bestSeason": "Nov – Mar",
    "idealDays": 4,
    "avgDailyBudget": 15500,
    "rating": 4.8,
    "lat": 25.2048,
    "lng": 55.2708,
    "hotelAnchor": {
      "name": "Marina Glow Suites",
      "area": "Dubai Marina",
      "lat": 25.0805,
      "lng": 55.1403
    },
    "transportTips": [
      "Pick up a Nol Metro card for quick air-conditioned city travel.",
      "Save outdoor desert & promenade walks for late afternoon golden hour.",
      "Book Burj Khalifa sunset slots early as they sell out first."
    ],
    "attractions": [
      {
        "id": "dxb-1",
        "name": "Burj Khalifa & Fountain Show",
        "area": "Downtown Dubai",
        "category": "sightseeing",
        "description": "Panoramic sky-deck views followed by choreographed evening lake fountains.",
        "durationMinutes": 120,
        "costPerPerson": 3600,
        "lat": 25.1972,
        "lng": 55.2744,
        "indoor": true,
        "bestTime": "evening",
        "rating": 4.9
      },
      {
        "id": "dxb-2",
        "name": "Red Dune Desert Safari & Dinner",
        "area": "Lahbab Desert",
        "category": "adventure",
        "description": "Golden sunset dune drive, camel stop, and starlit Arabian BBQ camp.",
        "durationMinutes": 240,
        "costPerPerson": 3200,
        "lat": 24.9964,
        "lng": 55.5653,
        "indoor": false,
        "bestTime": "afternoon",
        "rating": 4.9
      },
      {
        "id": "dxb-3",
        "name": "Old Dubai Abra Boat & Spice Souk",
        "area": "Deira Creek",
        "category": "culture",
        "description": "Cross the creek in a wooden boat to browse saffron, lamps, and old lanes.",
        "durationMinutes": 90,
        "costPerPerson": 400,
        "lat": 25.2684,
        "lng": 55.2974,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.7
      },
      {
        "id": "dxb-4",
        "name": "Dubai Marina Yacht & Promenade",
        "area": "Dubai Marina",
        "category": "relaxation",
        "description": "Stroll the palm-lined waterfront with Arabic coffee and glowing tower views.",
        "durationMinutes": 90,
        "costPerPerson": 1800,
        "lat": 25.0819,
        "lng": 55.1415,
        "indoor": false,
        "bestTime": "evening",
        "rating": 4.8
      },
      {
        "id": "dxb-5",
        "name": "Levantine Brunch & Mezze Table",
        "area": "JBR",
        "category": "food",
        "description": "Warm flatbread, creamy hummus, grilled halloumi, and mint lemonade.",
        "durationMinutes": 90,
        "costPerPerson": 1900,
        "lat": 25.0785,
        "lng": 55.1342,
        "indoor": true,
        "bestTime": "afternoon",
        "rating": 4.7
      }
    ],
    "backupPool": [
      {
        "id": "dxb-b1",
        "name": "Museum of the Future",
        "area": "Trade Centre",
        "category": "culture",
        "description": "Sculptural indoor exhibit exploring space, nature, and future cities.",
        "durationMinutes": 120,
        "costPerPerson": 3300,
        "lat": 25.2192,
        "lng": 55.2819,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.9
      },
      {
        "id": "dxb-b2",
        "name": "Dubai Aquarium & Mall Walk",
        "area": "Downtown Dubai",
        "category": "sightseeing",
        "description": "Air-conditioned underwater tunnel and indoor dining avenues.",
        "durationMinutes": 90,
        "costPerPerson": 2800,
        "lat": 25.1975,
        "lng": 55.2797,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.7
      }
    ]
  },
  {
    "id": "santorini",
    "name": "Santorini",
    "state": "Cyclades",
    "country": "Greece",
    "region": "international",
    "tagline": "Blue Domes & Aegean Sunsets",
    "code": "JTR",
    "categories": [
      "beaches",
      "cities"
    ],
    "moods": [
      "beach-vibes",
      "royal",
      "hidden-gems"
    ],
    "image": "images/dest-santorini.png",
    "accentColor": "#A9DDF2",
    "description": "Sun-bleached cliff villages, cobalt church domes, volcanic black-sand coves, bougainvillea alleys, and golden caldera horizons.",
    "bestSeason": "May – Oct",
    "idealDays": 3,
    "avgDailyBudget": 19000,
    "rating": 4.9,
    "lat": 36.3932,
    "lng": 25.4615,
    "hotelAnchor": {
      "name": "Aegean Terrace Suites",
      "area": "Fira Caldera",
      "lat": 36.4166,
      "lng": 25.4324
    },
    "transportTips": [
      "Start the Fira-to-Oia ridge walk early before midday sun.",
      "Local buses connect Fira affordably to Oia, Kamari, and the port.",
      "Wear grippy sandals for polished marble cliffside steps."
    ],
    "attractions": [
      {
        "id": "san-1",
        "name": "Oia Blue Domes & Sunset Point",
        "area": "Oia",
        "category": "sightseeing",
        "description": "Iconic pastel cliff lanes culminating in glowing coral caldera sunsets.",
        "durationMinutes": 120,
        "costPerPerson": 0,
        "lat": 36.4618,
        "lng": 25.3753,
        "indoor": false,
        "bestTime": "evening",
        "rating": 5.0
      },
      {
        "id": "san-2",
        "name": "Caldera Catamaran Cruise",
        "area": "Ammoudi Bay",
        "category": "relaxation",
        "description": "Sail past volcanic springs with a fresh Greek lunch on deck.",
        "durationMinutes": 210,
        "costPerPerson": 6800,
        "lat": 36.4601,
        "lng": 25.3712,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.9
      },
      {
        "id": "san-3",
        "name": "Fira to Imerovigli Cliff Walk",
        "area": "Imerovigli",
        "category": "nature",
        "description": "Breezy oceanfront trail linking whitewashed arches and viewpoints.",
        "durationMinutes": 90,
        "costPerPerson": 0,
        "lat": 36.4331,
        "lng": 25.4232,
        "indoor": false,
        "bestTime": "morning",
        "rating": 4.9
      },
      {
        "id": "san-4",
        "name": "Seaside Greek Taverna Dinner",
        "area": "Kamari",
        "category": "food",
        "description": "Fresh Greek salad, lemon potatoes, baklava, and sea breeze.",
        "durationMinutes": 90,
        "costPerPerson": 2600,
        "lat": 36.3772,
        "lng": 25.4831,
        "indoor": true,
        "bestTime": "evening",
        "rating": 4.8
      }
    ],
    "backupPool": [
      {
        "id": "san-b1",
        "name": "Akrotiri Prehistoric Ruins (Covered)",
        "area": "Akrotiri",
        "category": "culture",
        "description": "Sheltered archaeological city preserved in ancient volcanic ash.",
        "durationMinutes": 90,
        "costPerPerson": 1200,
        "lat": 36.3516,
        "lng": 25.4036,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.8
      },
      {
        "id": "san-b2",
        "name": "Museum of Prehistoric Thera",
        "area": "Fira",
        "category": "culture",
        "description": "Airy indoor museum displaying vivid bronze-age island frescoes.",
        "durationMinutes": 60,
        "costPerPerson": 600,
        "lat": 36.4165,
        "lng": 25.4328,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.6
      }
    ]
  },
  {
    "id": "swiss-alps",
    "name": "Swiss Alps",
    "state": "Interlaken",
    "country": "Switzerland",
    "region": "international",
    "tagline": "Glaciers, Lakes & Trains",
    "code": "ZRH",
    "categories": [
      "mountains"
    ],
    "moods": [
      "mountain-chill",
      "adventure",
      "hidden-gems"
    ],
    "image": "images/dest-swiss.svg",
    "accentColor": "#A9D9C1",
    "description": "Crisp Alpine peaks, turquoise glacial lakes, red panoramic trains, cozy timber villages, and silky hot chocolate.",
    "bestSeason": "Jun – Sep, Dec – Mar",
    "idealDays": 4,
    "avgDailyBudget": 24000,
    "rating": 5.0,
    "lat": 46.6863,
    "lng": 7.8632,
    "hotelAnchor": {
      "name": "Alpine Meadow Chalet",
      "area": "Interlaken West",
      "lat": 46.6836,
      "lng": 7.8511
    },
    "transportTips": [
      "A Swiss Travel Pass covers scenic trains, lake boats, and buses seamlessly.",
      "Check mountain webcams each morning before riding cable cars up.",
      "Dress in breathable layers—sunny valley floors turn snowy at summit height."
    ],
    "attractions": [
      {
        "id": "swi-1",
        "name": "Jungfraujoch Top of Europe Train",
        "area": "Jungfrau",
        "category": "adventure",
        "description": "Panoramic cogwheel train climb to perpetual glacier viewpoints.",
        "durationMinutes": 240,
        "costPerPerson": 11500,
        "lat": 46.5475,
        "lng": 7.9821,
        "indoor": true,
        "bestTime": "morning",
        "rating": 5.0
      },
      {
        "id": "swi-2",
        "name": "Lake Brienz Turquoise Cruise",
        "area": "Brienz",
        "category": "relaxation",
        "description": "Glide beneath pine cliffs and mirror-clear waterfalls by steamer.",
        "durationMinutes": 90,
        "costPerPerson": 2800,
        "lat": 46.7279,
        "lng": 7.9647,
        "indoor": false,
        "bestTime": "afternoon",
        "rating": 4.9
      },
      {
        "id": "swi-3",
        "name": "Lauterbrunnen Valley Waterfall Walk",
        "area": "Lauterbrunnen",
        "category": "nature",
        "description": "Flat fairytale meadow walk framed by 72 cliffside cascades.",
        "durationMinutes": 120,
        "costPerPerson": 0,
        "lat": 46.5935,
        "lng": 7.9091,
        "indoor": false,
        "bestTime": "morning",
        "rating": 5.0
      },
      {
        "id": "swi-4",
        "name": "Alpine Fondue & Chocolate Café",
        "area": "Interlaken",
        "category": "food",
        "description": "Cozy wooden chalet serving melted Swiss cheese fondue and hot cocoa.",
        "durationMinutes": 90,
        "costPerPerson": 3600,
        "lat": 46.6865,
        "lng": 7.8612,
        "indoor": true,
        "bestTime": "evening",
        "rating": 4.9
      }
    ],
    "backupPool": [
      {
        "id": "swi-b1",
        "name": "Funky Chocolate Workshop",
        "area": "Interlaken",
        "category": "food",
        "description": "Warm hands-on indoor session tempering and decorating Swiss chocolate bars.",
        "durationMinutes": 75,
        "costPerPerson": 4500,
        "lat": 46.6852,
        "lng": 7.8554,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.9
      },
      {
        "id": "swi-b2",
        "name": "St. Beatus Caves & Museum",
        "area": "Lake Thun",
        "category": "culture",
        "description": "Sheltered limestone cave walkways with glowing underground waterfalls.",
        "durationMinutes": 90,
        "costPerPerson": 1900,
        "lat": 46.6844,
        "lng": 7.7824,
        "indoor": true,
        "bestTime": "any",
        "rating": 4.7
      }
    ]
  }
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
