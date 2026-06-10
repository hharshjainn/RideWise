import { useState, useEffect, useRef, useCallback } from "react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, Cell } from "recharts";

// ─── Design tokens ───────────────────────────────────────────────────────────
const T = {
  bg: "#0A0C10",
  surface: "#111318",
  surfaceHover: "#181C24",
  border: "rgba(255,255,255,0.07)",
  borderMid: "rgba(255,255,255,0.12)",
  text: "#F0F2F7",
  textMuted: "#7A8098",
  textDim: "#4A5068",
  accent: "#4F8EF7",
  accentGlow: "rgba(79,142,247,0.15)",
  green: "#34D399",
  amber: "#FBBF24",
  red: "#F87171",
  purple: "#A78BFA",
  teal: "#2DD4BF",
};

// ─── Provider config ──────────────────────────────────────────────────────────
const PROVIDERS = {
  uber: { name: "Uber", color: "#000", bg: "#1A1A1A", logo: "🚗", tagline: "Always there for you" },
  ola: { name: "Ola", color: "#48BB20", bg: "#0F2010", logo: "🟢", tagline: "Chalo India" },
  rapido: { name: "Rapido", color: "#FFBE00", bg: "#1A1500", logo: "🛵", tagline: "Ride fast, ride smart" },
  namma: { name: "Namma Yatri", color: "#2563EB", bg: "#0A1628", logo: "🚕", tagline: "Apna auto, apna faida" },
  blusmart: { name: "BluSmart", color: "#3BBAFF", bg: "#051525", logo: "⚡", tagline: "Electric. Always." },
  metro: { name: "Metro + Walk", color: "#A78BFA", bg: "#120E1E", logo: "🚇", tagline: "Low cost, eco-friendly" },
};

const RIDE_TYPES = {
  uber: ["Go", "Moto", "Premier", "SUV"],
  ola: ["Mini", "Auto", "Prime", "Lux"],
  rapido: ["Bike", "Auto", "Cab"],
  namma: ["Auto", "Cab"],
  blusmart: ["Go Electric", "Plus Electric"],
  metro: ["Metro + Walk"],
};

// ─── Realistic mock engine ────────────────────────────────────────────────────
function getTimeFactors() {
  const h = new Date().getHours();
  const isPeak = (h >= 8 && h <= 10) || (h >= 17 && h <= 20);
  const isLate = h >= 22 || h <= 5;
  const surgeMultiplier = isPeak ? 1.4 + Math.random() * 0.4 : isLate ? 1.1 + Math.random() * 0.2 : 1.0 + Math.random() * 0.15;
  return { isPeak, isLate, surgeMultiplier };
}

function generateRideOptions(distanceKm) {
  const { isPeak, surgeMultiplier } = getTimeFactors();
  const noise = () => 0.88 + Math.random() * 0.24;

  const basePrices = {
    uber: { go: 12, moto: 7, premier: 18, suv: 28 },
    ola: { mini: 10, auto: 7, prime: 16, lux: 25 },
    rapido: { bike: 5, auto: 7, cab: 11 },
    namma: { auto: 6, cab: 12 },
    blusmart: { go: 13, plus: 19 },
    metro: { base: 3 },
  };

  const opts = [];
  const dist = Math.max(1, distanceKm);

  // Uber
  [["Go", basePrices.uber.go, 0.08], ["Moto", basePrices.uber.moto, 0.06], ["Premier", basePrices.uber.premier, 0.12], ["SUV", basePrices.uber.suv, 0.18]]
    .forEach(([type, base, perKm]) => {
      const raw = (base + dist * perKm * 10) * noise() * (isPeak ? surgeMultiplier : 1);
      opts.push({
        id: `uber_${type.toLowerCase()}`,
        provider: "uber",
        type,
        fare: Math.round(raw),
        etaMin: Math.round(3 + Math.random() * 8),
        surge: isPeak ? parseFloat(surgeMultiplier.toFixed(1)) : 1.0,
        cancellationRate: 0.08 + Math.random() * 0.12,
        comfortScore: type === "SUV" ? 9.2 : type === "Premier" ? 8.1 : type === "Go" ? 7.0 : 6.2,
        reliability: 0.88 + Math.random() * 0.08,
        available: Math.random() > 0.1,
        co2g: Math.round(dist * (type === "Moto" ? 60 : type === "SUV" ? 200 : 140)),
        seats: type === "SUV" ? 6 : type === "Moto" ? 1 : 4,
      });
    });

  // Ola
  [["Mini", basePrices.ola.mini, 0.07], ["Auto", basePrices.ola.auto, 0.05], ["Prime", basePrices.ola.prime, 0.11], ["Lux", basePrices.ola.lux, 0.16]]
    .forEach(([type, base, perKm]) => {
      const raw = (base + dist * perKm * 10) * noise() * (isPeak ? surgeMultiplier * 0.95 : 1);
      opts.push({
        id: `ola_${type.toLowerCase()}`,
        provider: "ola",
        type,
        fare: Math.round(raw),
        etaMin: Math.round(4 + Math.random() * 10),
        surge: isPeak ? parseFloat((surgeMultiplier * 0.95).toFixed(1)) : 1.0,
        cancellationRate: 0.12 + Math.random() * 0.15,
        comfortScore: type === "Lux" ? 8.8 : type === "Prime" ? 7.5 : 6.5,
        reliability: 0.82 + Math.random() * 0.1,
        available: Math.random() > 0.12,
        co2g: Math.round(dist * (type === "Auto" ? 40 : 150)),
        seats: type === "Lux" ? 6 : type === "Auto" ? 3 : 4,
      });
    });

  // Rapido
  [["Bike", basePrices.rapido.bike, 0.04], ["Auto", basePrices.rapido.auto, 0.05], ["Cab", basePrices.rapido.cab, 0.08]]
    .forEach(([type, base, perKm]) => {
      const raw = (base + dist * perKm * 10) * noise();
      opts.push({
        id: `rapido_${type.toLowerCase()}`,
        provider: "rapido",
        type,
        fare: Math.round(raw),
        etaMin: Math.round(2 + Math.random() * 6),
        surge: 1.0,
        cancellationRate: 0.06 + Math.random() * 0.08,
        comfortScore: type === "Cab" ? 6.8 : type === "Auto" ? 5.5 : 4.2,
        reliability: 0.91 + Math.random() * 0.06,
        available: Math.random() > 0.08,
        co2g: Math.round(dist * (type === "Bike" ? 45 : 38)),
        seats: type === "Bike" ? 1 : type === "Auto" ? 3 : 4,
      });
    });

  // Namma Yatri (no surge, driver-owned)
  [["Auto", basePrices.namma.auto, 0.045], ["Cab", basePrices.namma.cab, 0.09]]
    .forEach(([type, base, perKm]) => {
      const raw = (base + dist * perKm * 10) * noise();
      opts.push({
        id: `namma_${type.toLowerCase()}`,
        provider: "namma",
        type,
        fare: Math.round(raw),
        etaMin: Math.round(5 + Math.random() * 12),
        surge: 1.0, // no surge model
        cancellationRate: 0.05 + Math.random() * 0.07,
        comfortScore: type === "Cab" ? 7.0 : 5.8,
        reliability: 0.87 + Math.random() * 0.08,
        available: Math.random() > 0.15,
        co2g: Math.round(dist * 38),
        seats: type === "Auto" ? 3 : 4,
      });
    });

  // BluSmart (EV)
  [["Go Electric", basePrices.blusmart.go, 0.09], ["Plus Electric", basePrices.blusmart.plus, 0.13]]
    .forEach(([type, base, perKm]) => {
      const raw = (base + dist * perKm * 10) * noise() * (isPeak ? 1.1 : 1); // smaller surge for EV
      opts.push({
        id: `blusmart_${type.toLowerCase().replace(" ", "_")}`,
        provider: "blusmart",
        type,
        fare: Math.round(raw),
        etaMin: Math.round(6 + Math.random() * 10),
        surge: isPeak ? 1.1 : 1.0,
        cancellationRate: 0.02 + Math.random() * 0.04, // very low cancellations
        comfortScore: type.includes("Plus") ? 9.0 : 8.2,
        reliability: 0.94 + Math.random() * 0.04,
        available: dist < 30 && Math.random() > 0.2, // limited coverage
        co2g: 0, // EV
        seats: 4,
      });
    });

  // Metro (flat fare)
  if (dist <= 40) {
    const zones = Math.ceil(dist / 5);
    const metroFare = 10 + zones * 5;
    opts.push({
      id: "metro_walk",
      provider: "metro",
      type: "Metro + Walk",
      fare: metroFare,
      etaMin: Math.round(15 + dist * 2.2),
      surge: 1.0,
      cancellationRate: 0,
      comfortScore: 5.5,
      reliability: 0.99,
      available: dist <= 30,
      co2g: 0,
      seats: 999,
      isTransit: true,
    });
  }

  return opts.filter(o => o.available);
}

// ─── Recommendation engine ────────────────────────────────────────────────────
function computeRecommendation(rides, preference = "value") {
  if (!rides.length) return null;
  const maxFare = Math.max(...rides.map(r => r.fare));
  const minFare = Math.min(...rides.map(r => r.fare));
  const maxEta = Math.max(...rides.map(r => r.etaMin));

  const weights = {
    cheapest: { cost: 0.55, speed: 0.1, reliability: 0.2, comfort: 0.15 },
    fastest:  { cost: 0.1, speed: 0.6, reliability: 0.2, comfort: 0.1 },
    comfort:  { cost: 0.1, speed: 0.15, reliability: 0.2, comfort: 0.55 },
    reliable: { cost: 0.15, speed: 0.15, reliability: 0.6, comfort: 0.1 },
    value:    { cost: 0.35, speed: 0.25, reliability: 0.25, comfort: 0.15 },
    eco:      { cost: 0.2, speed: 0.1, reliability: 0.2, comfort: 0.1, eco: 0.4 },
  };

  const w = weights[preference] || weights.value;

  return rides.map(r => {
    const costScore = maxFare === minFare ? 1 : 1 - (r.fare - minFare) / (maxFare - minFare);
    const speedScore = maxEta > 0 ? 1 - r.etaMin / maxEta : 1;
    const reliabilityScore = r.reliability * (1 - r.cancellationRate);
    const comfortScore = r.comfortScore / 10;
    const ecoScore = r.co2g === 0 ? 1 : 1 - Math.min(r.co2g / 2000, 1);
    const surgeBonus = r.surge === 1.0 ? 0.05 : 0;

    const score =
      costScore * w.cost +
      speedScore * w.speed +
      reliabilityScore * w.reliability +
      comfortScore * w.comfort +
      ecoScore * (w.eco || 0) +
      surgeBonus;

    return { ...r, score: parseFloat(score.toFixed(4)) };
  }).sort((a, b) => b.score - a.score);
}

function getBadges(ride, ranked) {
  const badges = [];
  const cheapest = [...ranked].sort((a, b) => a.fare - b.fare)[0];
  const fastest = [...ranked].sort((a, b) => a.etaMin - b.etaMin)[0];
  const bestReliability = [...ranked].sort((a, b) => b.reliability - a.reliability)[0];
  const lowestCancel = [...ranked].sort((a, b) => a.cancellationRate - b.cancellationRate)[0];

  if (ride.id === ranked[0]?.id) badges.push({ label: "Best Overall", color: T.accent });
  if (ride.id === cheapest?.id) badges.push({ label: "Cheapest", color: T.green });
  if (ride.id === fastest?.id) badges.push({ label: "Fastest", color: T.amber });
  if (ride.id === bestReliability?.id && ride.id !== ranked[0]?.id) badges.push({ label: "Most Reliable", color: T.purple });
  if (ride.co2g === 0) badges.push({ label: "Zero Emission", color: T.teal });
  if (ride.id === lowestCancel?.id && !ride.isTransit) badges.push({ label: "Low Cancel Risk", color: "#34D399" });
  if (ride.surge > 1.2) badges.push({ label: `${ride.surge}x Surge`, color: T.red });
  return badges;
}

// ─── Surge Prediction ─────────────────────────────────────────────────────────
function getSurgePrediction() {
  const h = new Date().getHours();
  const mins = new Date().getMinutes();
  const isPeak = (h >= 8 && h <= 10) || (h >= 17 && h <= 20);
  const isNearPeak = (h === 7 && mins >= 30) || (h === 16 && mins >= 30);
  const isPostPeak = (h === 11 && mins <= 30) || (h === 21 && mins <= 30);

  if (isPeak) return { severity: "high", message: "Peak hour — high demand detected", detail: "Prices expected to drop after 20 minutes", icon: "📈" };
  if (isNearPeak) return { severity: "warning", message: "Surge approaching in ~30 min", detail: "Book now to lock in current price", icon: "⚠️" };
  if (isPostPeak) return { severity: "good", message: "Surge cooling down", detail: "Prices likely to drop in 10–15 minutes", icon: "📉" };
  return { severity: "low", message: "Normal pricing active", detail: "Good time to ride — no surge detected", icon: "✅" };
}

// ─── Analytics data ───────────────────────────────────────────────────────────
const ANALYTICS_DATA = {
  monthly: [
    { month: "Nov", uber: 1840, ola: 1520, rapido: 890, namma: 760, blusmart: 1240 },
    { month: "Dec", uber: 2100, ola: 1800, rapido: 1020, namma: 820, blusmart: 1380 },
    { month: "Jan", uber: 1920, ola: 1650, rapido: 940, namma: 910, blusmart: 1490 },
    { month: "Feb", uber: 2240, ola: 1900, rapido: 1100, namma: 980, blusmart: 1610 },
    { month: "Mar", uber: 1980, ola: 1720, rapido: 1050, namma: 870, blusmart: 1540 },
    { month: "Apr", uber: 2180, ola: 1880, rapido: 1180, namma: 940, blusmart: 1680 },
  ],
  providerStats: [
    { provider: "Uber", avgFare: 187, reliability: 88, cancelRate: 14, surgeFreq: 42, comfortScore: 7.8 },
    { provider: "Ola", avgFare: 162, reliability: 83, cancelRate: 18, surgeFreq: 38, comfortScore: 7.1 },
    { provider: "Rapido", avgFare: 89, reliability: 92, cancelRate: 8, surgeFreq: 5, comfortScore: 5.4 },
    { provider: "Namma", avgFare: 78, reliability: 87, cancelRate: 7, surgeFreq: 0, comfortScore: 6.2 },
    { provider: "BluSmart", avgFare: 198, reliability: 96, cancelRate: 3, surgeFreq: 12, comfortScore: 8.9 },
  ],
  savings: { thisMonth: 1840, ytd: 7280, vsUberOnly: 38 },
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,300&family=DM+Mono:wght@400;500&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: ${T.bg}; color: ${T.text}; font-family: 'DM Sans', sans-serif; min-height: 100vh; }
  ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }
  .rw-app { display: flex; flex-direction: column; min-height: 100vh; }
  .rw-nav { display: flex; align-items: center; justify-content: space-between; padding: 0 2rem; height: 60px; border-bottom: 1px solid ${T.border}; background: rgba(10,12,16,0.9); backdrop-filter: blur(20px); position: sticky; top: 0; z-index: 100; }
  .rw-logo { display: flex; align-items: center; gap: 10px; font-size: 18px; font-weight: 600; letter-spacing: -0.5px; }
  .rw-logo-dot { width: 8px; height: 8px; background: ${T.accent}; border-radius: 50%; box-shadow: 0 0 10px ${T.accent}; }
  .rw-nav-tabs { display: flex; gap: 2px; }
  .rw-tab { padding: 6px 14px; border-radius: 8px; font-size: 13px; font-weight: 500; cursor: pointer; color: ${T.textMuted}; border: none; background: none; transition: all 0.15s; }
  .rw-tab:hover { color: ${T.text}; background: rgba(255,255,255,0.05); }
  .rw-tab.active { color: ${T.text}; background: rgba(255,255,255,0.08); }
  .rw-pill { padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 500; }
  .rw-main { padding: 2rem; max-width: 1200px; margin: 0 auto; width: 100%; }
  .rw-hero { text-align: center; margin-bottom: 2.5rem; }
  .rw-hero h1 { font-size: 40px; font-weight: 600; letter-spacing: -1.5px; line-height: 1.1; margin-bottom: 10px; }
  .rw-hero p { font-size: 16px; color: ${T.textMuted}; }
  .rw-search-card { background: ${T.surface}; border: 1px solid ${T.border}; border-radius: 16px; padding: 1.5rem; margin-bottom: 1.5rem; }
  .rw-input-row { display: grid; grid-template-columns: 1fr 1fr auto auto; gap: 10px; align-items: end; }
  .rw-input-group { display: flex; flex-direction: column; gap: 6px; }
  .rw-input-group label { font-size: 11px; font-weight: 500; color: ${T.textMuted}; letter-spacing: 0.5px; text-transform: uppercase; }
  .rw-input { background: rgba(255,255,255,0.05); border: 1px solid ${T.border}; border-radius: 10px; padding: 10px 14px; color: ${T.text}; font-size: 14px; font-family: inherit; outline: none; transition: border 0.15s; width: 100%; }
  .rw-input:focus { border-color: rgba(79,142,247,0.4); background: rgba(79,142,247,0.05); }
  .rw-input::placeholder { color: ${T.textDim}; }
  .rw-btn-primary { background: ${T.accent}; color: white; border: none; border-radius: 10px; padding: 10px 22px; font-size: 14px; font-weight: 600; cursor: pointer; font-family: inherit; transition: all 0.15s; white-space: nowrap; }
  .rw-btn-primary:hover { background: #6B9FF9; transform: translateY(-1px); }
  .rw-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
  .rw-btn-secondary { background: rgba(255,255,255,0.06); color: ${T.text}; border: 1px solid ${T.border}; border-radius: 10px; padding: 10px 16px; font-size: 13px; font-weight: 500; cursor: pointer; font-family: inherit; transition: all 0.15s; }
  .rw-btn-secondary:hover { background: rgba(255,255,255,0.1); }
  .rw-pref-row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 1rem; padding-top: 1rem; border-top: 1px solid ${T.border}; }
  .rw-pref-chip { padding: 6px 14px; border-radius: 20px; font-size: 12px; font-weight: 500; cursor: pointer; border: 1px solid ${T.border}; background: transparent; color: ${T.textMuted}; transition: all 0.15s; font-family: inherit; }
  .rw-pref-chip:hover { border-color: ${T.borderMid}; color: ${T.text}; }
  .rw-pref-chip.active { border-color: ${T.accent}; background: rgba(79,142,247,0.12); color: ${T.accent}; }
  .rw-surge-banner { border-radius: 10px; padding: 12px 16px; margin-bottom: 1.5rem; display: flex; align-items: center; gap: 12px; font-size: 13px; border: 1px solid; }
  .rw-surge-high { background: rgba(248,113,113,0.08); border-color: rgba(248,113,113,0.2); }
  .rw-surge-warning { background: rgba(251,191,36,0.08); border-color: rgba(251,191,36,0.2); }
  .rw-surge-good { background: rgba(52,211,153,0.08); border-color: rgba(52,211,153,0.2); }
  .rw-surge-low { background: rgba(79,142,247,0.06); border-color: rgba(79,142,247,0.12); }
  .rw-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
  .rw-grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }
  .rw-grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; }
  .rw-card { background: ${T.surface}; border: 1px solid ${T.border}; border-radius: 14px; padding: 1.25rem; }
  .rw-card-hover { transition: all 0.2s; cursor: pointer; }
  .rw-card-hover:hover { border-color: ${T.borderMid}; background: ${T.surfaceHover}; transform: translateY(-1px); }
  .rw-ride-card { background: ${T.surface}; border: 1px solid ${T.border}; border-radius: 14px; padding: 1.25rem; transition: all 0.2s; cursor: pointer; position: relative; overflow: hidden; }
  .rw-ride-card:hover { border-color: ${T.borderMid}; transform: translateY(-1px); }
  .rw-ride-card.best { border-color: rgba(79,142,247,0.4); background: rgba(79,142,247,0.04); }
  .rw-ride-card.best::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px; background: ${T.accent}; }
  .rw-provider-logo { width: 36px; height: 36px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 18px; flex-shrink: 0; }
  .rw-fare { font-size: 24px; font-weight: 600; letter-spacing: -0.5px; font-family: 'DM Mono', monospace; }
  .rw-score-bar { height: 3px; border-radius: 2px; background: rgba(255,255,255,0.06); margin-top: 8px; }
  .rw-score-fill { height: 100%; border-radius: 2px; transition: width 0.6s ease; }
  .rw-stat-row { display: flex; justify-content: space-between; align-items: center; padding: 6px 0; border-bottom: 1px solid ${T.border}; font-size: 13px; }
  .rw-stat-row:last-child { border-bottom: none; }
  .rw-badge { padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; display: inline-flex; align-items: center; }
  .rw-metric-card { background: rgba(255,255,255,0.03); border: 1px solid ${T.border}; border-radius: 12px; padding: 1rem 1.25rem; }
  .rw-metric-value { font-size: 28px; font-weight: 600; letter-spacing: -1px; font-family: 'DM Mono', monospace; }
  .rw-metric-label { font-size: 12px; color: ${T.textMuted}; margin-top: 4px; }
  .rw-section-title { font-size: 13px; font-weight: 600; color: ${T.textMuted}; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 1rem; }
  .rw-empty { text-align: center; padding: 4rem 2rem; color: ${T.textMuted}; }
  .rw-empty-icon { font-size: 48px; margin-bottom: 1rem; }
  .rw-spinner { width: 20px; height: 20px; border: 2px solid rgba(255,255,255,0.1); border-top-color: ${T.accent}; border-radius: 50%; animation: spin 0.6s linear infinite; display: inline-block; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .rw-fade-in { animation: fadeIn 0.3s ease; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  .rw-slide-up { animation: slideUp 0.4s ease; }
  @keyframes slideUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
  .rw-loading-bar { height: 2px; background: ${T.border}; border-radius: 1px; overflow: hidden; margin-bottom: 1.5rem; }
  .rw-loading-fill { height: 100%; background: ${T.accent}; border-radius: 1px; animation: loadBar 1.5s ease-in-out infinite; }
  @keyframes loadBar { 0% { width: 0%; margin-left: 0; } 50% { width: 60%; margin-left: 20%; } 100% { width: 0%; margin-left: 100%; } }
  .rw-filter-row { display: flex; gap: 8px; margin-bottom: 1rem; flex-wrap: wrap; align-items: center; }
  .rw-sort-btn { padding: 5px 12px; border-radius: 8px; font-size: 12px; font-weight: 500; cursor: pointer; border: 1px solid ${T.border}; background: transparent; color: ${T.textMuted}; transition: all 0.15s; font-family: inherit; }
  .rw-sort-btn.active { background: rgba(255,255,255,0.08); color: ${T.text}; border-color: ${T.borderMid}; }
  .rw-tooltip { background: #1E2230 !important; border: 1px solid ${T.border} !important; border-radius: 8px !important; font-family: 'DM Sans', sans-serif !important; font-size: 12px !important; }
  .rw-compare-modal { position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(10px); z-index: 200; display: flex; align-items: center; justify-content: center; padding: 2rem; }
  .rw-modal-inner { background: #111318; border: 1px solid ${T.borderMid}; border-radius: 20px; padding: 2rem; max-width: 700px; width: 100%; max-height: 80vh; overflow-y: auto; }
  .rw-progress-ring { transform-origin: center; transition: stroke-dashoffset 0.5s ease; }
  @media (max-width: 768px) {
    .rw-main { padding: 1rem; }
    .rw-input-row { grid-template-columns: 1fr; }
    .rw-grid-2, .rw-grid-3, .rw-grid-4 { grid-template-columns: 1fr; }
    .rw-hero h1 { font-size: 28px; }
  }
`;

// ─── Components ───────────────────────────────────────────────────────────────
function ScoreRing({ score, size = 48, color = T.accent }) {
  const r = (size - 6) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - score);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={3} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={3}
        strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
        transform={`rotate(-90 ${size/2} ${size/2})`} style={{ transition: "stroke-dashoffset 0.6s ease" }} />
      <text x={size/2} y={size/2 + 4} textAnchor="middle" fill={T.text} fontSize={11} fontWeight="600" fontFamily="DM Mono">
        {Math.round(score * 100)}
      </text>
    </svg>
  );
}

function ProviderBadge({ provider }) {
  const p = PROVIDERS[provider];
  return (
    <div className="rw-provider-logo" style={{ background: p.bg }}>
      <span style={{ fontSize: 16 }}>{p.logo}</span>
    </div>
  );
}

function RideCard({ ride, ranked, isSelected, onSelect, index }) {
  const p = PROVIDERS[ride.provider];
  const badges = getBadges(ride, ranked);
  const isBest = index === 0;

  return (
    <div className={`rw-ride-card rw-fade-in ${isBest ? "best" : ""}`}
      style={{ animationDelay: `${index * 0.04}s` }}
      onClick={() => onSelect(ride)}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <ProviderBadge provider={ride.provider} />
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
            <div style={{ fontSize: 12, color: T.textMuted }}>{ride.type}</div>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div className="rw-fare" style={{ color: isBest ? T.accent : T.text }}>
            ₹{ride.fare}
          </div>
          {ride.surge > 1.05 && (
            <div style={{ fontSize: 11, color: T.red, marginTop: 2 }}>
              {ride.surge}x surge
            </div>
          )}
        </div>
      </div>

      {badges.length > 0 && (
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 10 }}>
          {badges.map(b => (
            <span key={b.label} className="rw-badge" style={{ background: `${b.color}18`, color: b.color }}>
              {b.label}
            </span>
          ))}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 10 }}>
        {[
          { label: "ETA", val: `${ride.etaMin} min`, icon: "⏱" },
          { label: "Cancel Risk", val: `${Math.round(ride.cancellationRate * 100)}%`, icon: "❌" },
          { label: "Seats", val: ride.seats === 999 ? "∞" : ride.seats, icon: "💺" },
        ].map(s => (
          <div key={s.label} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 8, padding: "8px 10px" }}>
            <div style={{ fontSize: 11, color: T.textMuted, marginBottom: 2 }}>{s.icon} {s.label}</div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{s.val}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <div style={{ width: 6, height: 6, borderRadius: 3, background: ride.co2g === 0 ? T.teal : ride.co2g < 100 ? T.green : T.amber }} />
          <span style={{ fontSize: 11, color: T.textMuted }}>
            {ride.co2g === 0 ? "Zero emission" : `${ride.co2g}g CO₂`}
          </span>
        </div>
        <ScoreRing score={ride.score || ride.reliability} size={40} color={isBest ? T.accent : T.purple} />
      </div>
    </div>
  );
}

function SurgeBanner({ prediction }) {
  const colorMap = { high: T.red, warning: T.amber, good: T.green, low: T.accent };
  const classMap = { high: "rw-surge-high", warning: "rw-surge-warning", good: "rw-surge-good", low: "rw-surge-low" };
  const c = colorMap[prediction.severity];
  return (
    <div className={`rw-surge-banner ${classMap[prediction.severity]} rw-fade-in`}>
      <span style={{ fontSize: 18 }}>{prediction.icon}</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, color: c, fontSize: 13 }}>{prediction.message}</div>
        <div style={{ color: T.textMuted, fontSize: 12, marginTop: 2 }}>{prediction.detail}</div>
      </div>
      <div style={{ fontSize: 11, color: T.textMuted }}>Live</div>
    </div>
  );
}

function DetailModal({ ride, onClose }) {
  if (!ride) return null;
  const p = PROVIDERS[ride.provider];
  const radarData = [
    { axis: "Value", score: Math.round((1 - ride.fare / 400) * 100) },
    { axis: "Speed", score: Math.round((1 - ride.etaMin / 30) * 100) },
    { axis: "Reliability", score: Math.round(ride.reliability * 100) },
    { axis: "Comfort", score: Math.round(ride.comfortScore * 10) },
    { axis: "Safety", score: Math.round((1 - ride.cancellationRate) * 100) },
    { axis: "Eco", score: ride.co2g === 0 ? 100 : Math.max(0, Math.round((1 - ride.co2g / 2000) * 100)) },
  ];

  return (
    <div className="rw-compare-modal" onClick={onClose}>
      <div className="rw-modal-inner rw-slide-up" onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <ProviderBadge provider={ride.provider} />
            <div>
              <div style={{ fontWeight: 600, fontSize: 18 }}>{p.name} · {ride.type}</div>
              <div style={{ fontSize: 13, color: T.textMuted }}>{p.tagline}</div>
            </div>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.08)", border: "none", color: T.text, borderRadius: 8, width: 32, height: 32, cursor: "pointer", fontSize: 16 }}>✕</button>
        </div>

        <div className="rw-grid-3" style={{ marginBottom: "1.5rem" }}>
          {[
            { label: "Estimated Fare", val: `₹${ride.fare}`, color: T.accent },
            { label: "ETA", val: `${ride.etaMin} min`, color: T.green },
            { label: "Reliability", val: `${Math.round(ride.reliability * 100)}%`, color: T.purple },
          ].map(m => (
            <div key={m.label} className="rw-metric-card">
              <div className="rw-metric-value" style={{ color: m.color }}>{m.val}</div>
              <div className="rw-metric-label">{m.label}</div>
            </div>
          ))}
        </div>

        <div style={{ marginBottom: "1.5rem" }}>
          <div className="rw-section-title">Ride Score Breakdown</div>
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={radarData} cx="50%" cy="50%">
              <PolarGrid stroke="rgba(255,255,255,0.08)" />
              <PolarAngleAxis dataKey="axis" tick={{ fill: T.textMuted, fontSize: 11 }} />
              <Radar name={p.name} dataKey="score" stroke={T.accent} fill={T.accent} fillOpacity={0.15} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div>
          <div className="rw-section-title">Detailed Stats</div>
          {[
            { label: "Surge Multiplier", val: ride.surge === 1.0 ? "No Surge ✓" : `${ride.surge}x`, warn: ride.surge > 1 },
            { label: "Cancellation Rate", val: `${Math.round(ride.cancellationRate * 100)}%`, warn: ride.cancellationRate > 0.1 },
            { label: "Comfort Score", val: `${ride.comfortScore}/10` },
            { label: "Carbon Footprint", val: ride.co2g === 0 ? "Zero Emission 🌱" : `${ride.co2g}g CO₂` },
            { label: "Seats Available", val: ride.seats === 999 ? "Unlimited" : ride.seats },
          ].map(s => (
            <div key={s.label} className="rw-stat-row">
              <span style={{ color: T.textMuted }}>{s.label}</span>
              <span style={{ fontWeight: 500, color: s.warn ? T.amber : T.text }}>{s.val}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main tabs ────────────────────────────────────────────────────────────────
function CompareTab({ rides, loading, preference, onPreferenceChange, onRideSelect }) {
  const [sortBy, setSortBy] = useState("score");
  const [filterProvider, setFilterProvider] = useState("all");
  const [showTransit, setShowTransit] = useState(true);

  const sorted = [...rides].filter(r => {
    if (!showTransit && r.isTransit) return false;
    if (filterProvider !== "all" && r.provider !== filterProvider) return false;
    return true;
  }).sort((a, b) => {
    if (sortBy === "score") return b.score - a.score;
    if (sortBy === "price") return a.fare - b.fare;
    if (sortBy === "eta") return a.etaMin - b.etaMin;
    if (sortBy === "reliability") return b.reliability - a.reliability;
    return 0;
  });

  const surge = getSurgePrediction();

  return (
    <div>
      {rides.length > 0 && <SurgeBanner prediction={surge} />}

      <div className="rw-filter-row">
        <span style={{ fontSize: 12, color: T.textMuted, marginRight: 4 }}>Sort:</span>
        {[["score", "Best Match"], ["price", "Cheapest"], ["eta", "Fastest"], ["reliability", "Most Reliable"]].map(([val, label]) => (
          <button key={val} className={`rw-sort-btn ${sortBy === val ? "active" : ""}`} onClick={() => setSortBy(val)}>{label}</button>
        ))}
        <span style={{ marginLeft: 8, fontSize: 12, color: T.textMuted }}>Filter:</span>
        <button className={`rw-sort-btn ${filterProvider === "all" ? "active" : ""}`} onClick={() => setFilterProvider("all")}>All</button>
        {["uber", "ola", "rapido", "namma", "blusmart"].map(p => (
          <button key={p} className={`rw-sort-btn ${filterProvider === p ? "active" : ""}`} onClick={() => setFilterProvider(p)}>
            {PROVIDERS[p].name}
          </button>
        ))}
      </div>

      {loading && (
        <div>
          <div className="rw-loading-bar"><div className="rw-loading-fill" /></div>
          <div style={{ textAlign: "center", color: T.textMuted, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <span className="rw-spinner" />
            Querying providers…
          </div>
        </div>
      )}

      {!loading && rides.length === 0 && (
        <div className="rw-empty">
          <div className="rw-empty-icon">🗺️</div>
          <div style={{ fontSize: 16, fontWeight: 500, marginBottom: 8 }}>Enter your journey details</div>
          <div style={{ fontSize: 14 }}>Compare rides across Uber, Ola, Rapido, Namma Yatri & more</div>
        </div>
      )}

      {!loading && sorted.length > 0 && (
        <div>
          <div className="rw-grid-4" style={{ marginBottom: "1.5rem" }}>
            {[
              { label: "Options Found", val: rides.length, icon: "🎯" },
              { label: "Cheapest Fare", val: `₹${Math.min(...rides.map(r => r.fare))}`, icon: "💰" },
              { label: "Fastest ETA", val: `${Math.min(...rides.map(r => r.etaMin))} min`, icon: "⚡" },
              { label: "No-Surge Options", val: rides.filter(r => r.surge <= 1.05).length, icon: "✅" },
            ].map(s => (
              <div key={s.label} className="rw-metric-card">
                <div style={{ fontSize: 18, marginBottom: 4 }}>{s.icon}</div>
                <div className="rw-metric-value" style={{ fontSize: 22 }}>{s.val}</div>
                <div className="rw-metric-label">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="rw-grid-2">
            {sorted.map((r, i) => (
              <RideCard key={r.id} ride={r} ranked={sorted} index={i} onSelect={onRideSelect} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AnalyticsTab() {
  const colors = { uber: "#94A3B8", ola: "#34D399", rapido: "#FBBF24", namma: "#60A5FA", blusmart: "#A78BFA" };

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ background: "#1E2230", border: `1px solid ${T.border}`, borderRadius: 8, padding: "10px 14px", fontSize: 12 }}>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>{label}</div>
        {payload.map(p => (
          <div key={p.dataKey} style={{ color: p.color, marginBottom: 2 }}>
            {p.name}: ₹{p.value}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="rw-fade-in">
      <div className="rw-grid-4" style={{ marginBottom: "1.5rem" }}>
        {[
          { label: "Saved This Month", val: `₹${ANALYTICS_DATA.savings.thisMonth}`, sub: "vs Uber-only", color: T.green },
          { label: "Saved This Year", val: `₹${ANALYTICS_DATA.savings.ytd.toLocaleString()}`, sub: "total savings", color: T.accent },
          { label: "Savings Rate", val: `${ANALYTICS_DATA.savings.vsUberOnly}%`, sub: "cheaper than Uber", color: T.purple },
          { label: "Best Provider", val: "Namma Yatri", sub: "avg ₹78/ride", color: T.teal },
        ].map(m => (
          <div key={m.label} className="rw-metric-card">
            <div className="rw-metric-value" style={{ color: m.color, fontSize: 20 }}>{m.val}</div>
            <div className="rw-metric-label">{m.label}</div>
            <div style={{ fontSize: 11, color: T.textDim, marginTop: 2 }}>{m.sub}</div>
          </div>
        ))}
      </div>

      <div className="rw-card" style={{ marginBottom: "1rem" }}>
        <div className="rw-section-title">Monthly Spend by Provider (₹)</div>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={ANALYTICS_DATA.monthly} margin={{ right: 16, top: 8 }}>
            <XAxis dataKey="month" tick={{ fill: T.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: T.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v}`} />
            <Tooltip content={<CustomTooltip />} />
            {Object.entries(colors).map(([key, color]) => (
              <Line key={key} type="monotone" dataKey={key} stroke={color} strokeWidth={2} dot={false}
                name={PROVIDERS[key].name} />
            ))}
          </LineChart>
        </ResponsiveContainer>
        <div style={{ display: "flex", gap: 16, marginTop: 10, flexWrap: "wrap" }}>
          {Object.entries(colors).map(([key, color]) => (
            <div key={key} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: T.textMuted }}>
              <div style={{ width: 12, height: 3, borderRadius: 2, background: color }} />
              {PROVIDERS[key].name}
            </div>
          ))}
        </div>
      </div>

      <div className="rw-grid-2">
        <div className="rw-card">
          <div className="rw-section-title">Provider Comparison</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={ANALYTICS_DATA.providerStats} layout="vertical" margin={{ left: 16 }}>
              <XAxis type="number" tick={{ fill: T.textMuted, fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="provider" tick={{ fill: T.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} width={60} />
              <Tooltip formatter={(v) => [`₹${v}`, "Avg Fare"]} contentStyle={{ background: "#1E2230", border: `1px solid ${T.border}`, borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="avgFare" radius={[0, 4, 4, 0]}>
                {ANALYTICS_DATA.providerStats.map((e, i) => (
                  <Cell key={i} fill={Object.values(colors)[i]} fillOpacity={0.8} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rw-card">
          <div className="rw-section-title">Reliability Scores</div>
          {ANALYTICS_DATA.providerStats.map((p, i) => (
            <div key={p.provider} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: T.textMuted }}>{p.provider}</span>
                <span style={{ fontWeight: 600 }}>{p.reliability}%</span>
              </div>
              <div className="rw-score-bar">
                <div className="rw-score-fill" style={{ width: `${p.reliability}%`, background: Object.values(colors)[i] }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rw-card" style={{ marginTop: "1rem" }}>
        <div className="rw-section-title">Provider Quick Stats</div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                {["Provider", "Avg Fare", "Reliability", "Cancel Rate", "Surge Freq", "Comfort"].map(h => (
                  <th key={h} style={{ textAlign: "left", padding: "8px 12px", color: T.textMuted, fontWeight: 500, fontSize: 11, borderBottom: `1px solid ${T.border}` }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ANALYTICS_DATA.providerStats.map((p, i) => (
                <tr key={p.provider} style={{ borderBottom: `1px solid ${T.border}` }}>
                  <td style={{ padding: "10px 12px", fontWeight: 600 }}>
                    <span style={{ marginRight: 6 }}>{Object.values(PROVIDERS)[i]?.logo}</span>
                    {p.provider}
                  </td>
                  <td style={{ padding: "10px 12px", color: T.accent, fontFamily: "DM Mono" }}>₹{p.avgFare}</td>
                  <td style={{ padding: "10px 12px", color: p.reliability >= 90 ? T.green : T.amber }}>{p.reliability}%</td>
                  <td style={{ padding: "10px 12px", color: p.cancelRate < 10 ? T.green : T.amber }}>{p.cancelRate}%</td>
                  <td style={{ padding: "10px 12px" }}>
                    {p.surgeFreq === 0 ? <span style={{ color: T.green }}>Never</span> : `${p.surgeFreq}%`}
                  </td>
                  <td style={{ padding: "10px 12px" }}>
                    <span style={{ color: p.comfortScore >= 8 ? T.green : p.comfortScore >= 6 ? T.amber : T.textMuted }}>
                      {p.comfortScore}/10
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ArchitectureTab() {
  return (
    <div className="rw-fade-in">
      <div className="rw-grid-2" style={{ marginBottom: "1rem" }}>
        <div className="rw-card">
          <div className="rw-section-title">Backend Architecture</div>
          {[
            { layer: "API Layer", desc: "FastAPI routes with OpenAPI docs, rate limiting, CORS", color: T.accent },
            { layer: "Service Layer", desc: "RideService, RecommendationService, SurgeService", color: T.purple },
            { layer: "Provider Adapters", desc: "UberAdapter, OlaAdapter, RapidoAdapter (mockable)", color: T.teal },
            { layer: "Recommendation Engine", desc: "Weighted scoring, preference profiles, ranking", color: T.green },
            { layer: "Surge Engine", desc: "Time-based heuristics, demand simulation, prediction", color: T.amber },
            { layer: "Data Layer", desc: "PostgreSQL models, Redis caching, async SQLAlchemy", color: T.red },
          ].map(l => (
            <div key={l.layer} style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: `1px solid ${T.border}` }}>
              <div style={{ width: 4, borderRadius: 2, background: l.color, flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{l.layer}</div>
                <div style={{ fontSize: 12, color: T.textMuted }}>{l.desc}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="rw-card">
          <div className="rw-section-title">API Endpoints</div>
          <div style={{ fontFamily: "DM Mono", fontSize: 12 }}>
            {[
              { method: "POST", path: "/api/rides/compare", desc: "Compare rides for a route" },
              { method: "GET", path: "/api/rides/recommend", desc: "Get recommendation" },
              { method: "GET", path: "/api/surge/predict", desc: "Surge prediction" },
              { method: "GET", path: "/api/analytics/stats", desc: "Provider analytics" },
              { method: "GET", path: "/api/providers/health", desc: "Provider status" },
              { method: "POST", path: "/api/trips/save", desc: "Save trip history" },
              { method: "GET", path: "/api/trips/history", desc: "Get trip history" },
              { method: "GET", path: "/api/locations/suggest", desc: "Autocomplete locations" },
            ].map(e => (
              <div key={e.path} style={{ display: "flex", gap: 8, alignItems: "flex-start", padding: "6px 0", borderBottom: `1px solid ${T.border}` }}>
                <span style={{
                  padding: "2px 6px", borderRadius: 4, fontSize: 10, fontWeight: 700,
                  background: e.method === "POST" ? "rgba(79,142,247,0.15)" : "rgba(52,211,153,0.12)",
                  color: e.method === "POST" ? T.accent : T.green, flexShrink: 0
                }}>{e.method}</span>
                <div>
                  <div style={{ color: T.text }}>{e.path}</div>
                  <div style={{ fontSize: 10, color: T.textMuted, fontFamily: "DM Sans" }}>{e.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rw-card" style={{ marginBottom: "1rem" }}>
        <div className="rw-section-title">Recommendation Engine — Scoring Formula</div>
        <div style={{ fontFamily: "DM Mono", fontSize: 13, background: "rgba(0,0,0,0.3)", borderRadius: 10, padding: "1rem", lineHeight: 1.8 }}>
          <div style={{ color: T.textMuted }}>// Weighted scoring system</div>
          <div><span style={{ color: T.purple }}>score</span> = <span style={{ color: T.amber }}>costScore</span> × w.cost</div>
          <div style={{ paddingLeft: 40 }}>+ <span style={{ color: T.green }}>speedScore</span> × w.speed</div>
          <div style={{ paddingLeft: 40 }}>+ <span style={{ color: T.teal }}>reliabilityScore</span> × w.reliability</div>
          <div style={{ paddingLeft: 40 }}>+ <span style={{ color: T.red }}>comfortScore</span> × w.comfort</div>
          <div style={{ paddingLeft: 40 }}>+ <span style={{ color: T.accent }}>ecoScore</span> × w.eco</div>
          <div style={{ paddingLeft: 40 }}>+ <span style={{ color: T.textMuted }}>surgeBonus</span> × 0.05</div>
          <br />
          <div style={{ color: T.textMuted }}>// Preference weight profiles</div>
          {[
            ["cheapest", "{ cost: 0.55, speed: 0.10, reliability: 0.20, comfort: 0.15 }"],
            ["fastest",  "{ cost: 0.10, speed: 0.60, reliability: 0.20, comfort: 0.10 }"],
            ["comfort",  "{ cost: 0.10, speed: 0.15, reliability: 0.20, comfort: 0.55 }"],
            ["reliable", "{ cost: 0.15, speed: 0.15, reliability: 0.60, comfort: 0.10 }"],
            ["value",    "{ cost: 0.35, speed: 0.25, reliability: 0.25, comfort: 0.15 }"],
          ].map(([k, v]) => (
            <div key={k}><span style={{ color: T.accent }}>{k}</span>: {v}</div>
          ))}
        </div>
      </div>

      <div className="rw-grid-2">
        <div className="rw-card">
          <div className="rw-section-title">Tech Stack</div>
          {[
            { group: "Frontend", items: ["React + TypeScript", "Recharts (analytics)", "Mapbox GL JS (maps)"] },
            { group: "Backend", items: ["FastAPI (Python)", "SQLAlchemy + Alembic", "Celery (background jobs)"] },
            { group: "Database", items: ["PostgreSQL (primary)", "Redis (caching + pub/sub)", "PostGIS (geospatial)"] },
            { group: "Infra", items: ["Docker + docker-compose", "Nginx (reverse proxy)", "Render / Railway"] },
          ].map(g => (
            <div key={g.group} style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: T.textMuted, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.5px" }}>{g.group}</div>
              {g.items.map(i => (
                <div key={i} style={{ fontSize: 13, padding: "3px 0", color: T.text }}>· {i}</div>
              ))}
            </div>
          ))}
        </div>

        <div className="rw-card">
          <div className="rw-section-title">Provider Adapter Pattern</div>
          <div style={{ fontFamily: "DM Mono", fontSize: 12, background: "rgba(0,0,0,0.3)", borderRadius: 10, padding: "1rem", lineHeight: 1.7 }}>
            <div style={{ color: T.textMuted }}>class BaseRideAdapter(ABC):</div>
            <div style={{ paddingLeft: 16, color: T.purple }}>@abstractmethod</div>
            <div style={{ paddingLeft: 16 }}><span style={{ color: T.green }}>async def</span> <span style={{ color: T.amber }}>get_quotes</span>(</div>
            <div style={{ paddingLeft: 32, color: T.text }}>origin, destination</div>
            <div style={{ paddingLeft: 16 }}>) → List[RideQuote]:</div>
            <div style={{ paddingLeft: 32, color: T.textMuted }}>...</div>
            <br />
            <div style={{ color: T.textMuted }}>class UberAdapter(BaseRideAdapter):</div>
            <div style={{ paddingLeft: 16, color: T.textMuted }}># Uses Uber Price API</div>
            <div style={{ paddingLeft: 16, color: T.textMuted }}># Falls back to mock if unavailable</div>
            <div style={{ paddingLeft: 16 }}>use_mock = <span style={{ color: T.amber }}>env("UBER_API_KEY")</span> is None</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function RideWise() {
  const [tab, setTab] = useState("compare");
  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [distanceKm, setDistanceKm] = useState(8);
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(false);
  const [preference, setPreference] = useState("value");
  const [selectedRide, setSelectedRide] = useState(null);
  const [searched, setSearched] = useState(false);

  const PREFERENCES = [
    { val: "value", label: "Best Value" },
    { val: "cheapest", label: "Cheapest" },
    { val: "fastest", label: "Fastest" },
    { val: "comfort", label: "Most Comfortable" },
    { val: "reliable", label: "Most Reliable" },
    { val: "eco", label: "Eco-Friendly" },
  ];

  const handleSearch = useCallback(async () => {
    if (!pickup.trim() || !destination.trim()) return;
    setLoading(true);
    setSearched(true);
    setRides([]);

    // Simulate API call latency (realistic: 800–1400ms for aggregating multiple providers)
    await new Promise(r => setTimeout(r, 900 + Math.random() * 500));

    const dist = 4 + Math.random() * 20; // simulate geocoded distance
    setDistanceKm(dist);
    const raw = generateRideOptions(dist);
    const ranked = computeRecommendation(raw, preference);
    setRides(ranked);
    setLoading(false);
  }, [pickup, destination, preference]);

  const handlePreferenceChange = useCallback((pref) => {
    setPreference(pref);
    if (rides.length > 0) {
      const reranked = computeRecommendation(rides, pref);
      setRides(reranked);
    }
  }, [rides]);

  const quickFill = (from, to) => {
    setPickup(from);
    setDestination(to);
  };

  return (
    <>
      <style>{css}</style>
      <div className="rw-app">
        {/* Nav */}
        <nav className="rw-nav">
          <div className="rw-logo">
            <div className="rw-logo-dot" />
            RideWise
          </div>
          <div className="rw-nav-tabs">
            {[["compare", "Compare"], ["analytics", "Analytics"], ["architecture", "Architecture"]].map(([val, label]) => (
              <button key={val} className={`rw-tab ${tab === val ? "active" : ""}`} onClick={() => setTab(val)}>{label}</button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <div style={{ width: 8, height: 8, borderRadius: 4, background: T.green, animation: "ping 2s infinite" }} />
            <span style={{ fontSize: 12, color: T.textMuted }}>Live</span>
          </div>
        </nav>

        <main className="rw-main">
          {tab === "compare" && (
            <>
              <div className="rw-hero">
                <h1>
                  The{" "}
                  <span style={{ background: `linear-gradient(90deg, ${T.accent}, ${T.purple})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                    smartest way
                  </span>
                  {" "}to ride
                </h1>
                <p>Compare, rank & optimize your urban mobility across every provider</p>
              </div>

              <div className="rw-search-card">
                <div className="rw-input-row">
                  <div className="rw-input-group">
                    <label>Pickup Location</label>
                    <input className="rw-input" placeholder="e.g. Koramangala, Bengaluru" value={pickup}
                      onChange={e => setPickup(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && handleSearch()} />
                  </div>
                  <div className="rw-input-group">
                    <label>Destination</label>
                    <input className="rw-input" placeholder="e.g. MG Road, Bengaluru" value={destination}
                      onChange={e => setDestination(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && handleSearch()} />
                  </div>
                  <button className="rw-btn-secondary" onClick={() => { const t = pickup; setPickup(destination); setDestination(t); }}>⇄</button>
                  <button className="rw-btn-primary" onClick={handleSearch} disabled={loading || !pickup || !destination}>
                    {loading ? <span className="rw-spinner" /> : "Find Rides"}
                  </button>
                </div>

                <div className="rw-pref-row">
                  <span style={{ fontSize: 12, color: T.textMuted, marginRight: 4 }}>Optimize for:</span>
                  {PREFERENCES.map(p => (
                    <button key={p.val} className={`rw-pref-chip ${preference === p.val ? "active" : ""}`}
                      onClick={() => handlePreferenceChange(p.val)}>
                      {p.label}
                    </button>
                  ))}
                </div>

                {!searched && (
                  <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: `1px solid ${T.border}` }}>
                    <div style={{ fontSize: 12, color: T.textMuted, marginBottom: 8 }}>Try a sample route:</div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {[
                        ["Koramangala", "Whitefield"],
                        ["Indiranagar", "Electronic City"],
                        ["HSR Layout", "Hebbal"],
                        ["BTM Layout", "Airport"],
                      ].map(([from, to]) => (
                        <button key={from} className="rw-btn-secondary" style={{ fontSize: 12, padding: "5px 12px" }}
                          onClick={() => { quickFill(from, to); }}>
                          {from} → {to}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <CompareTab rides={rides} loading={loading} preference={preference}
                onPreferenceChange={handlePreferenceChange} onRideSelect={setSelectedRide} />
            </>
          )}

          {tab === "analytics" && <AnalyticsTab />}
          {tab === "architecture" && <ArchitectureTab />}
        </main>

        {selectedRide && <DetailModal ride={selectedRide} onClose={() => setSelectedRide(null)} />}

        <footer style={{ textAlign: "center", padding: "2rem", color: T.textDim, fontSize: 12, borderTop: `1px solid ${T.border}` }}>
          RideWise — Urban Mobility Intelligence Platform · Portfolio Prototype · Mock data, real architecture
        </footer>
      </div>
    </>
  );
}
