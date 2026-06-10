"""
RideWise Recommendation Engine — flat layout version
(no app.core.schemas imports — all schemas defined inline here)
"""
from typing import List
from dataclasses import dataclass
from datetime import datetime
from enum import Enum
from pydantic import BaseModel
from typing import Optional


# ── Inline schemas (no DB needed) ─────────────────────────────────────────────

class PreferenceMode(str, Enum):
    value    = "value"
    cheapest = "cheapest"
    fastest  = "fastest"
    comfort  = "comfort"
    reliable = "reliable"
    eco      = "eco"


class RideQuote(BaseModel):
    id:                str
    provider:          str
    ride_type:         str
    fare:              float
    fare_min:          Optional[float] = None
    fare_max:          Optional[float] = None
    currency:          str = "INR"
    eta_min:           int
    surge_multiplier:  float = 1.0
    cancellation_rate: float
    comfort_score:     float
    reliability:       float
    co2_grams:         float
    seats:             int
    score:             Optional[float] = None
    is_transit:        bool = False


class RecommendationResult(BaseModel):
    best_overall:    RideQuote
    cheapest:        RideQuote
    fastest:         RideQuote
    most_reliable:   RideQuote
    all_quotes:      List[RideQuote]
    distance_km:     float
    preference_used: str
    generated_at:    str
    surge_info:      Optional[dict] = None


# ── Weight profiles ───────────────────────────────────────────────────────────

@dataclass
class WeightProfile:
    cost:        float = 0.35
    speed:       float = 0.25
    reliability: float = 0.25
    comfort:     float = 0.15
    eco:         float = 0.00


PREFERENCE_WEIGHTS: dict = {
    PreferenceMode.value:    WeightProfile(cost=0.35, speed=0.25, reliability=0.25, comfort=0.15),
    PreferenceMode.cheapest: WeightProfile(cost=0.55, speed=0.10, reliability=0.20, comfort=0.15),
    PreferenceMode.fastest:  WeightProfile(cost=0.10, speed=0.60, reliability=0.20, comfort=0.10),
    PreferenceMode.comfort:  WeightProfile(cost=0.10, speed=0.15, reliability=0.20, comfort=0.55),
    PreferenceMode.reliable: WeightProfile(cost=0.15, speed=0.15, reliability=0.60, comfort=0.10),
    PreferenceMode.eco:      WeightProfile(cost=0.20, speed=0.10, reliability=0.20, comfort=0.10, eco=0.40),
}


def _normalize(value: float, min_v: float, max_v: float) -> float:
    if max_v == min_v:
        return 1.0
    return (value - min_v) / (max_v - min_v)


def score_quotes(quotes: List[RideQuote], preference: PreferenceMode = PreferenceMode.value) -> List[RideQuote]:
    if not quotes:
        return []

    w = PREFERENCE_WEIGHTS.get(preference, PREFERENCE_WEIGHTS[PreferenceMode.value])

    fares = [q.fare      for q in quotes]
    etas  = [q.eta_min   for q in quotes]
    co2s  = [q.co2_grams for q in quotes]
    min_f, max_f = min(fares), max(fares)
    min_e, max_e = min(etas),  max(etas)
    min_c, max_c = min(co2s),  max(co2s)

    scored = []
    for q in quotes:
        cost_score        = 1 - _normalize(q.fare,      min_f, max_f)
        speed_score       = 1 - _normalize(q.eta_min,   min_e, max_e)
        reliability_score = q.reliability * (1 - q.cancellation_rate)
        comfort_score     = q.comfort_score / 10.0
        eco_score         = 1 - _normalize(q.co2_grams, min_c, max_c)
        surge_bonus       = 0.05 if q.surge_multiplier <= 1.0 else 0.0

        composite = (
            cost_score        * w.cost +
            speed_score       * w.speed +
            reliability_score * w.reliability +
            comfort_score     * w.comfort +
            eco_score         * w.eco +
            surge_bonus
        )
        scored.append(q.model_copy(update={"score": round(composite, 4)}))

    return sorted(scored, key=lambda r: r.score, reverse=True)


def build_recommendation(
    quotes: List[RideQuote],
    distance_km: float,
    preference: PreferenceMode,
    surge_info: dict | None = None,
) -> RecommendationResult:
    ranked = score_quotes(quotes, preference)

    return RecommendationResult(
        best_overall  = ranked[0],
        cheapest      = min(ranked, key=lambda q: q.fare),
        fastest       = min(ranked, key=lambda q: q.eta_min),
        most_reliable = max(ranked, key=lambda q: q.reliability),
        all_quotes    = ranked,
        distance_km   = distance_km,
        preference_used = preference.value,
        generated_at  = datetime.utcnow().isoformat(),
        surge_info    = surge_info,
    )