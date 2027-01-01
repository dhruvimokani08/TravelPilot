# TravelPilot ✈️

**Dream it. Plan it. Explore it.**  
*Your adventure, intelligently planned and always on track.*

Clean, separate folders with **pure HTML, CSS, and Vanilla JavaScript** for the frontend and **Python (Flask)** for the backend — **zero Node.js / zero `node_modules/`!**

## Folder Structure

```text
TravelPilot/
├── frontend/                  # Pure HTML, CSS & Vanilla JS website
│   ├── index.html             # Home page
│   ├── explore.html           # Explore destinations
│   ├── create.html            # 6-step trip creator wizard
│   ├── dashboard.html         # Trip dashboard (Itinerary, Map, Budget, Backups, Weather)
│   ├── disruptions.html       # Disruption Management Centre
│   ├── buddy.html             # Pilot Buddy AI assistant
│   ├── trips.html             # My Trips & Digital Travel Passport
│   ├── auth.html              # Login / Sign Up
│   ├── css/styles.css         # Design system & responsive layout
│   ├── js/                    # Modular vanilla JS controllers
│   └── images/                # 8 custom postcard illustrations
├── backend/                   # Python + Flask API server
│   ├── app.py                 # Serves /api/* AND frontend/ static website
│   ├── requirements.txt       # flask, flask-cors, python-dotenv, google-genai
│   ├── .env.example
│   ├── data/destinations.json # Curated destination & backup attractions catalog
│   └── services/              # scheduler.py, budget.py, planner.py, gemini.py
└── database/
    └── schema.sql             # Optional PostgreSQL / Supabase schema
```

## How to Run (Python Backend + Website)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Then open **http://localhost:3000** in your browser.

*(You can also open `frontend/index.html` directly — it still works offline with its built-in client-side fallback!)*

## Optional: Enable Live Gemini AI
1. Copy `backend/.env.example` to `backend/.env`.
2. Add your `GEMINI_API_KEY`.
3. Restart `python app.py`.
