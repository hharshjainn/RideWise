"""
Realistic ride data simulation engine.

This module provides the logic for generating convincing, dynamic ride quotes
when real provider APIs are unavailable. It models:
  - Distance-based pricing with per-km rates
  - Time-of-day surge multipliers
  - Random jitter within realistic bounds
  - Category-based pricing tiers
  - Provider-specific cancellation and reliability profiles

Designed so real API responses slot in with minimal changes.
"""
import random
import math
from datetime import datetime
from enum import Enum
from typing import Tuple, List, Optional

from pydantic import BaseModel


class Provider(str, Enum):
    uber = "uber"
    ola = "ola"
    rapido = "rapido"
    namma = "namma"
    blusmart = "blusmart"
    metro = "metro"


class RideQuote(BaseModel):
    id: str
    provider: Provider
    ride_type: str
    fare: float
    fare_min: Optional[float] = None
    fare_max: Optional[float] = None
    currency: str = "INR"
    eta_min: int
    surge_multiplier: float = 1.0
    cancellation_rate: float
    comfort_score: float
    reliability: float
    co2_grams: float
    seats: int
    is_transit: bool = False
    score: Optional[float] = None


# ── Pricing model ─────────────────────────────────────────────────────────────

PRICING = {
    Provider.uber: [
        {"type": "Go",      "base": 40,  "per_km": 12, "comfort": 7.0, "seats": 4},
        {"type": "Moto",    "base": 20,  "per_km": 6,  "comfort": 4.2, "seats": 1},
        {"type": "Premier", "base": 65,  "per_km": 18, "comfort": 8.1, "seats": 4},
        {"type": "SUV",     "base": 100, "per_km": 24, "comfort": 9.2, "seats": 6},
    ],
    Provider.ola: [
        {"type": "Mini",  "base": 35,  "per_km": 10, "comfort": 6.5, "seats": 4},
        {"type": "Auto",  "base": 22,  "per_km": 6,  "comfort": 4.8, "seats": 3},
        {"type": "Prime", "base": 58,  "per_km": 16, "comfort": 7.5, "seats": 4},
        {"type": "Lux",   "base": 90,  "per_km": 22, "comfort": 8.8, "seats": 6},
    ],
    Provider.rapido: [
        {"type": "Bike",  "base": 15,  "per_km": 5,  "comfort": 4.2, "seats": 1},
        {"type": "Auto",  "base": 22,  "per_km": 5,  "comfort": 5.5, "seats": 3},
        {"type": "Cab",   "base": 38,  "per_km": 9,  "comfort": 6.8, "seats": 4},
    ],
    Provider.namma: [
        {"type": "Auto",  "base": 20,  "per_km": 5,  "comfort": 5.8, "seats": 3},
        {"type": "Cab",   "base": 40,  "per_km": 10, "comfort": 7.0, "seats": 4},
    ],
    Provider.blusmart: [
        {"type": "Go Electric",   "base": 45,  "per_km": 13, "comfort": 8.2, "seats": 4},
        {"type": "Plus Electric", "base": 70,  "per_km": 18, "comfort": 9.0, "seats": 4},
    ],
}

# Provider-level reliability profiles
PROVIDER_PROFILES = {
    Provider.uber:     {"cancel_base": 0.10, "cancel_var": 0.08, "reliability_base": 0.88, "surge_applies": True},
    Provider.ola:      {"cancel_base": 0.14, "cancel_var": 0.10, "reliability_base": 0.83, "surge_applies": True},
    Provider.rapido:   {"cancel_base": 0.06, "cancel_var": 0.06, "reliability_base": 0.91, "surge_applies": False},
    Provider.namma:    {"cancel_base": 0.05, "cancel_var": 0.05, "reliability_base": 0.87, "surge_applies": False},
    Provider.blusmart: {"cancel_base": 0.02, "cancel_var": 0.03, "reliability_base": 0.95, "surge_applies": True},
}

CO2_PER_KM = {
    "Moto": 55, "Bike": 45, "Auto": 38, "Mini": 130, "Go": 140,
    "Cab": 140, "Premier": 150, "Prime": 148, "SUV": 200, "Lux": 195,
    "Go Electric": 0, "Plus Electric": 0,
}


def get_time_factors() -> dict:
    """Compute surge and availability factors from current time."""
    now = datetime.now()
    h, m = now.hour, now.minute
    frac = h + m / 60

    is_morning_peak = 7.5 <= frac <= 10.0
    is_evening_peak = 17.0 <= frac <= 20.5
    is_late_night   = frac >= 22.5 or frac <= 5.0
    is_weekend      = now.weekday() >= 5

    if is_morning_peak or is_evening_peak:
        base_surge = 1.3 + random.uniform(0, 0.5)
    elif is_late_night:
        base_surge = 1.1 + random.uniform(0, 0.25)
    elif is_weekend:
        base_surge = 1.05 + random.uniform(0, 0.2)
    else:
        base_surge = 1.0 + random.uniform(0, 0.1)

    return {
        "is_peak": is_morning_peak or is_evening_peak,
        "is_late_night": is_late_night,
        "is_weekend": is_weekend,
        "base_surge": round(base_surge, 1),
    }


def eta_for_distance(distance_km: float, speed_kmh: float = 25) -> int:
    """Estimate ETA in minutes with realistic traffic variation."""
    base = (distance_km / speed_kmh) * 60
    traffic_factor = 1 + random.uniform(0.1, 0.5)  # 10–50% traffic overhead
    wait_min = random.uniform(2, 10)                # driver dispatch wait
    return max(2, int(base * traffic_factor + wait_min))


def generate_quotes(
    origin: Tuple[float, float],
    destination: Tuple[float, float],
    distance_km: float,
    providers: List[Provider] | None = None,
) -> List[RideQuote]:
    """Generate realistic ride quotes for all requested providers."""
    target_providers = providers or list(PRICING.keys())
    factors = get_time_factors()
    quotes = []

    for provider in target_providers:
        if provider == Provider.metro:
            quotes.extend(_generate_metro_quotes(distance_km))
            continue

        if provider not in PRICING:
            continue

        profile = PROVIDER_PROFILES[provider]
        surge = factors["base_surge"] if profile["surge_applies"] else 1.0
        # Each provider has slightly different surge headroom
        surge = round(surge * random.uniform(0.9, 1.1), 1) if surge > 1 else 1.0

        for tier in PRICING[provider]:
            # Skip availability for some options at random (simulates driver unavailability)
            if random.random() < 0.08:
                continue

            jitter = random.uniform(0.88, 1.15)
            raw_fare = (tier["base"] + distance_km * tier["per_km"]) * jitter * surge
            fare = round(raw_fare, 0)

            cancel_rate = min(0.5, profile["cancel_base"] + random.uniform(0, profile["cancel_var"]))
            reliability = min(1.0, profile["reliability_base"] + random.uniform(0, 0.07))
            eta = eta_for_distance(distance_km)

            quotes.append(RideQuote(
                id=f"{provider.value}_{tier['type'].lower().replace(' ', '_')}",
                provider=provider,
                ride_type=tier["type"],
                fare=fare,
                fare_min=round(fare * 0.92),
                fare_max=round(fare * 1.08),
                currency="INR",
                eta_min=eta,
                surge_multiplier=surge,
                cancellation_rate=round(cancel_rate, 3),
                comfort_score=tier["comfort"],
                reliability=round(reliability, 3),
                co2_grams=CO2_PER_KM.get(tier["type"], 140) * distance_km,
                seats=tier.get("seats", 4),
                is_transit=False,
            ))

    return quotes


def _generate_metro_quotes(distance_km: float) -> List[RideQuote]:
    """Generate metro/public transit quotes."""
    if distance_km > 35:
        return []  # metro not feasible for very long distances
    zones = math.ceil(distance_km / 5)
    fare = 10 + zones * 5
    # Metro ETA includes walking + waiting time
    eta = int(12 + distance_km * 2.8 + random.uniform(2, 8))
    return [RideQuote(
        id="metro_combined",
        provider=Provider.metro,
        ride_type="Metro + Walk",
        fare=float(fare),
        currency="INR",
        eta_min=eta,
        surge_multiplier=1.0,
        cancellation_rate=0.0,
        comfort_score=5.5,
        reliability=0.99,
        co2_grams=0.0,
        seats=999,
        is_transit=True,
    )]
