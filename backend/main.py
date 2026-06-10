"""
RideWise Backend — Local dev entry point
All files are in the same folder (flat layout).
Run with: uvicorn main:app --reload
"""
from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional
import math

# Import your engines (same folder)
from .mock_engine import generate_quotes
from .recommendation import score_quotes, build_recommendation, PreferenceMode

app = FastAPI(
    title="RideWise API",
    description="Intelligent urban mobility aggregation platform",
    version="1.0.0",
    docs_url="/docs",
)

app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Request / Response models ─────────────────────────────────────────────────

class CompareRequest(BaseModel):
    origin_lat:  float = Field(..., example=12.9352)
    origin_lng:  float = Field(..., example=77.6245)
    dest_lat:    float = Field(..., example=12.9719)
    dest_lng:    float = Field(..., example=77.6412)
    origin_name: Optional[str] = None
    dest_name:   Optional[str] = None
    preference:  str = "value"


def haversine(lat1, lng1, lat2, lng2) -> float:
    R = 6371
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlng / 2) ** 2)
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "version": "1.0.0", "mode": "mock"}


@app.post("/api/rides/compare")
def compare_rides(body: CompareRequest):
    distance_km = haversine(body.origin_lat, body.origin_lng, body.dest_lat, body.dest_lng)

    if distance_km < 0.3:
        raise HTTPException(400, "Origin and destination are too close.")
    if distance_km > 80:
        raise HTTPException(400, "Distance exceeds 80 km limit.")

    quotes = generate_quotes(
        origin=(body.origin_lat, body.origin_lng),
        destination=(body.dest_lat, body.dest_lng),
        distance_km=distance_km,
    )

    if not quotes:
        raise HTTPException(503, "No providers available right now.")

    pref = PreferenceMode(body.preference) if body.preference in [p.value for p in PreferenceMode] else PreferenceMode.value
    result = build_recommendation(quotes, round(distance_km, 2), pref)
    return result


@app.get("/api/surge/predict")
def surge_predict():
    from surge import predict_surge   # import lazily in case file is missing
    return predict_surge()


@app.get("/api/analytics/stats")
def analytics_stats():
    return [
        {"provider": "Uber",      "avg_fare": 187, "reliability_pct": 88, "cancel_rate_pct": 14, "surge_freq_pct": 42, "comfort_score": 7.8},
        {"provider": "Ola",       "avg_fare": 162, "reliability_pct": 83, "cancel_rate_pct": 18, "surge_freq_pct": 38, "comfort_score": 7.1},
        {"provider": "Rapido",    "avg_fare": 89,  "reliability_pct": 92, "cancel_rate_pct": 8,  "surge_freq_pct": 5,  "comfort_score": 5.4},
        {"provider": "Namma",     "avg_fare": 78,  "reliability_pct": 87, "cancel_rate_pct": 7,  "surge_freq_pct": 0,  "comfort_score": 6.2},
        {"provider": "BluSmart",  "avg_fare": 198, "reliability_pct": 96, "cancel_rate_pct": 3,  "surge_freq_pct": 12, "comfort_score": 8.9},
    ]


@app.get("/api/locations/suggest")
async def suggest_locations(q: str = Query(..., min_length=2)):
    try:
        import httpx
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                "https://nominatim.openstreetmap.org/search",
                params={"q": q + " India", "format": "json", "limit": 5, "addressdetails": 1},
                headers={"User-Agent": "RideWise/1.0"},
                timeout=3.0,
            )
        data = resp.json()
        return [{"name": r["display_name"], "lat": float(r["lat"]), "lng": float(r["lon"])} for r in data]
    except Exception:
        return []


@app.get("/api/providers/health")
def providers_health():
    from datetime import datetime
    providers = ["uber", "ola", "rapido", "namma", "blusmart", "metro"]
    return [
        {"provider": p, "status": "up", "latency_ms": 40 + i * 15, "using_mock": True, "last_checked": datetime.utcnow().isoformat()}
        for i, p in enumerate(providers)
    ]