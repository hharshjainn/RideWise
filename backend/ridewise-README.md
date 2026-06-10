# RideWise 🚀
### The intelligent urban mobility optimization platform

> *"Not just a ride aggregator — an operating system for urban transport decisions."*

RideWise compares, ranks, and intelligently recommends ride options across Uber, Ola, Rapido, Namma Yatri, BluSmart, and public transit in real time. It reduces decision fatigue, surfaces hidden savings, and optimizes your commute based on what actually matters to you.

---

## Why RideWise?

Most commuters open 3–4 apps, compare manually, and still make suboptimal choices. RideWise solves this with:

- **Intelligent ranking** — a weighted scoring engine that learns your preference (cost, speed, comfort, reliability, eco)
- **Surge intelligence** — predicts when prices will drop so you can wait or book now
- **Provider transparency** — shows cancellation risk, comfort score, and CO₂ impact side-by-side
- **Analytics** — monthly savings, provider trends, and cost breakdowns over time

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                     Frontend (React/TS)                  │
│  CompareView  │  AnalyticsDashboard  │  ArchitectureTab  │
└────────────────────────┬────────────────────────────────┘
                         │ HTTPS REST
┌────────────────────────▼────────────────────────────────┐
│                  FastAPI Backend                         │
│  /api/rides  │  /api/surge  │  /api/analytics  │ ...    │
├─────────────────────────────────────────────────────────┤
│                   Service Layer                          │
│    RideService  │  RecommendationService  │  SurgeEngine │
├─────────────────────────────────────────────────────────┤
│              Provider Adapter Layer                      │
│  UberAdapter  │  OlaAdapter  │  RapidoAdapter  │  ...   │
│       ↓ (mock fallback if API key absent)                │
│              MockEngine (realistic simulation)           │
├──────────────┬──────────────────────┬───────────────────┤
│  PostgreSQL  │       Redis          │   Nominatim OSM   │
│  (trips DB)  │  (quote caching)     │  (geocoding)      │
└──────────────┴──────────────────────┴───────────────────┘
```

---

## Tech Stack

| Layer      | Technology                          |
|------------|-------------------------------------|
| Frontend   | React 18, TypeScript, Recharts      |
| Backend    | FastAPI (Python 3.12), async        |
| Database   | PostgreSQL 16, SQLAlchemy 2.0       |
| Cache      | Redis 7 (quote TTL, pub/sub)        |
| Geocoding  | OpenStreetMap Nominatim (free)      |
| Maps       | Mapbox GL JS (free tier)            |
| Container  | Docker + docker-compose             |
| Deploy     | Vercel (FE) + Render/Railway (BE)   |

---

## Recommendation Engine

The core of RideWise is a **weighted multi-dimensional scoring system**:

```
score = costScore     × w.cost
      + speedScore    × w.speed
      + reliabilityScore × w.reliability
      + comfortScore  × w.comfort
      + ecoScore      × w.eco
      + surgeBonus    (0.05 flat if no surge)
```

Each dimension is min-max normalized across the current result set so scores are always relative and comparable. The user's preference profile determines the weights:

| Preference | cost | speed | reliability | comfort | eco |
|-----------|------|-------|------------|---------|-----|
| value     | 0.35 | 0.25  | 0.25       | 0.15    | 0.0 |
| cheapest  | 0.55 | 0.10  | 0.20       | 0.15    | 0.0 |
| fastest   | 0.10 | 0.60  | 0.20       | 0.10    | 0.0 |
| comfort   | 0.10 | 0.15  | 0.20       | 0.55    | 0.0 |
| reliable  | 0.15 | 0.15  | 0.60       | 0.10    | 0.0 |
| eco       | 0.20 | 0.10  | 0.20       | 0.10    | 0.40|

### Extending the Engine

Add a new preference in `recommendation.py`:
```python
PREFERENCE_WEIGHTS[PreferenceMode.my_new_pref] = WeightProfile(
    cost=0.20, speed=0.20, reliability=0.20, comfort=0.20, eco=0.20
)
```

---

## Provider Adapter Pattern

All providers implement a single interface:

```python
class BaseRideAdapter(ABC):
    @abstractmethod
    async def get_quotes(
        self,
        origin: Tuple[float, float],
        destination: Tuple[float, float],
        distance_km: float,
    ) -> List[RideQuote]: ...
```

When an API key is absent, the adapter transparently uses `MockEngine`. When keys are added, only the adapter changes — the service layer is unaffected.

```
UberAdapter → try real API → if fail/absent → MockEngine.generate_quotes(provider=uber)
OlaAdapter  → try real API → if fail/absent → MockEngine.generate_quotes(provider=ola)
```

---

## Mock Data Realism

The mock engine models:

- **Distance-based pricing**: base fare + per-km rate per category
- **Time-of-day surge**: morning peak (7:30–10), evening peak (17–20:30), late night
- **Random jitter**: ±12% fare variation within realistic bounds  
- **Driver availability**: ~8% chance of unavailability per option (simulates real-world supply gaps)
- **Provider profiles**: each provider has distinct cancellation and reliability distributions
- **ETA simulation**: Haversine distance + traffic factor (10–50% overhead) + dispatch wait (2–10 min)

---

## API Reference

| Method | Endpoint                  | Description                         |
|--------|---------------------------|-------------------------------------|
| POST   | `/api/rides/compare`      | Compare & rank rides for a route    |
| GET    | `/api/rides/recommend`    | Get single best recommendation      |
| GET    | `/api/surge/predict`      | Current surge state + prediction    |
| GET    | `/api/analytics/stats`    | Provider performance stats          |
| GET    | `/api/analytics/savings`  | User savings summary                |
| GET    | `/api/providers/health`   | Provider adapter status             |
| GET    | `/api/trips/history`      | Saved trip history                  |
| POST   | `/api/trips/save`         | Save a completed trip               |
| GET    | `/api/locations/suggest`  | Location autocomplete (OSM)         |

Full interactive docs: `http://localhost:8000/docs`

---

## Setup

### Prerequisites
- Docker + docker-compose (recommended)
- Or: Python 3.12, Node 20, PostgreSQL 16, Redis 7

### Quick start with Docker

```bash
git clone https://github.com/yourhandle/ridewise
cd ridewise
cp .env.example .env      # edit if needed
docker-compose up --build
```

Frontend → http://localhost:3000  
Backend API → http://localhost:8000  
API Docs → http://localhost:8000/docs  

### Manual setup

```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload

# Frontend
cd frontend
npm install
npm run dev
```

### Environment variables

```env
# Required
DATABASE_URL=postgresql+asyncpg://ridewise:ridewise@localhost:5432/ridewise
REDIS_URL=redis://localhost:6379/0

# Optional — app runs in mock mode without these
UBER_API_KEY=
OLA_API_KEY=
RAPIDO_API_KEY=
MAPBOX_TOKEN=
```

---

## Deployment

### Frontend → Vercel

```bash
cd frontend
npm run build
npx vercel deploy
```

Set env var: `VITE_API_URL=https://your-backend.onrender.com`

### Backend → Render

1. Create new Web Service on render.com
2. Connect repo, set build command: `pip install -r requirements.txt`
3. Set start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Add PostgreSQL and Redis add-ons
5. Set environment variables

---

## Project Structure

```
ridewise/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app + middleware
│   │   ├── core/
│   │   │   ├── config.py        # Pydantic settings
│   │   │   ├── database.py      # Async SQLAlchemy setup
│   │   │   └── schemas.py       # All Pydantic schemas
│   │   ├── adapters/
│   │   │   ├── base.py          # BaseRideAdapter interface
│   │   │   └── mock_engine.py   # Realistic simulation engine
│   │   ├── engines/
│   │   │   ├── recommendation.py # Weighted scoring engine
│   │   │   └── surge.py         # Surge prediction heuristics
│   │   └── routes/
│   │       ├── rides.py         # Compare + recommend
│   │       ├── analytics.py     # Stats + savings
│   │       ├── surge.py         # Surge endpoint
│   │       ├── providers.py     # Health checks
│   │       ├── trips.py         # Trip history
│   │       └── locations.py     # Autocomplete
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   └── src/
│       ├── App.tsx              # Main RideWise app
│       └── ...
├── docker-compose.yml
└── README.md
```

---

## Scalability Discussion

**How this scales to 100k daily users:**

1. **Caching**: Redis caches ride quotes per (origin, dest, minute) with 60s TTL. The same route in peak hours is served from cache without hitting provider APIs.

2. **Provider fan-out**: `asyncio.gather()` calls all provider adapters in parallel (~100ms total vs sequential ~500ms).

3. **Database**: Trip history uses indexed queries on `(user_id, created_at)`. Read replicas serve analytics queries.

4. **Rate limiting**: Per-IP limits on `/api/rides/compare` (10 req/min) protect provider API quotas.

5. **Queue**: Heavy operations (analytics aggregation, surge model updates) run via Celery workers, not in request path.

---

## Roadmap

- [ ] Real Uber/Ola API integration (pending developer access)
- [ ] BMTC/BEST bus API integration
- [ ] Mapbox live map with driver location simulation
- [ ] User profiles + saved locations
- [ ] Push notifications for surge alerts
- [ ] ML-based surge prediction (replace heuristics with LightGBM model)
- [ ] Carbon footprint tracking + monthly eco-report
- [ ] WhatsApp bot integration

---

## License

MIT — built as a portfolio/prototype project. Not affiliated with any ride provider.
