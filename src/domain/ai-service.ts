import type { AIInsight, EventType, PlayStyle, RiskLevel } from "./types";

export interface MatchStateForAI {
  match_clock_ms: number;
  home_score: number;
  away_score: number;
  sport: string;
  recent_event_density: number;
  last_event_ms_ago: number;
  intensity: number;
}

function hashSeed(parts: number[]): number {
  let h = 2166136261;
  for (const p of parts) {
    h ^= Math.floor(p) >>> 0;
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pseudoRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

export function detectHighActionWindow(state: MatchStateForAI): {
  active: boolean;
  window_end_ms: number;
  intensity: number;
} {
  const seed = hashSeed([
    state.match_clock_ms / 5000,
    state.recent_event_density * 100,
    state.home_score + state.away_score,
  ]);
  const roll = pseudoRandom(seed);
  const active = roll > 0.35 || state.recent_event_density > 0.4;
  const duration = 6000 + Math.floor(pseudoRandom(seed + 1) * 9000);
  return {
    active,
    window_end_ms: state.match_clock_ms + duration,
    intensity: Math.min(1, state.intensity + roll * 0.35),
  };
}

export function getPredictionHint(state: MatchStateForAI, userStyle: PlayStyle): AIInsight {
  const high = detectHighActionWindow(state);
  const seed = hashSeed([state.match_clock_ms, high.intensity * 1000]);
  const confidence = 0.55 + pseudoRandom(seed) * 0.4;

  let risk: RiskLevel = "medium";
  if (high.active && high.intensity > 0.65) risk = userStyle === "safe" ? "medium" : "high";
  if (!high.active && state.last_event_ms_ago > 25_000) risk = "low";

  const should_predict_now = high.active && confidence > 0.62 && userStyle !== "safe";

  const headline = high.active
    ? "Elevated action probability in the next window"
    : "Tempo cooling — selective timing recommended";

  const explanation = high.active
    ? `Pattern density + score pressure suggest a spike within ~${Math.round((high.window_end_ms - state.match_clock_ms) / 1000)}s.`
    : "Quiet stretch detected; wait for a clearer rhythm shift before committing.";

  return {
    risk,
    confidence: Math.round(confidence * 100) / 100,
    headline,
    explanation,
    should_predict_now,
    window_seconds: Math.max(3, Math.round((high.window_end_ms - state.match_clock_ms) / 1000)),
  };
}

export function detectImportantEvent(
  state: MatchStateForAI,
  preferredTypes: EventType[]
): { type: EventType; confidence: number; label: string } | null {
  const seed = hashSeed([state.match_clock_ms / 2000, preferredTypes.length]);
  if (pseudoRandom(seed) < 0.45) return null;
  const type = preferredTypes[Math.floor(pseudoRandom(seed + 2) * preferredTypes.length)] ?? "danger";
  const confidence = 0.58 + pseudoRandom(seed + 3) * 0.38;
  const label =
    type === "goal"
      ? "Potential goal window"
      : type === "kill"
        ? "Pick / trade window"
        : "High-leverage moment";
  return { type, confidence: Math.round(confidence * 1000) / 1000, label };
}

export function summarizePlayerStyle(stats: {
  accuracy: number;
  avg_error_ms: number;
  play_style: PlayStyle;
  aggressive_ratio: number;
}): string {
  const adj =
    stats.play_style === "aggressive"
      ? "You lean into volatility — tighten timing on late windows."
      : stats.play_style === "safe"
        ? "You protect rating — increase commitment when AI confidence > 0.7."
        : "Balanced profile — alternate between tempo reads and disciplined skips.";

  return `Accuracy ${(stats.accuracy * 100).toFixed(1)}%, avg error ${Math.round(stats.avg_error_ms)}ms. ${adj}`;
}

export function generateCoachAdvice(stats: {
  best_sport: string;
  worst_sport: string;
  streak: number;
}): string {
  return `Double down on ${stats.best_sport} patterns; study ${stats.worst_sport} pacing. ${
    stats.streak >= 3
      ? "Ride the streak with slightly wider tolerance (+0.4s)."
      : "Reset discipline: aim for fewer, higher-conviction calls."
  }`;
}
