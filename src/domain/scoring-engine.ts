import type { ScoringResult } from "./types";

export interface ScoringInput {
  predicted_ms: number;
  actual_ms: number;
  tournament_multiplier?: number;
  streak_after_settle?: number;
  recent_predictions_window_ms?: number;
  recent_prediction_count?: number;
}

const EXACT_MS = 400;
const GREAT_MS = 1200;
const GOOD_MS = 3500;
const PARTIAL_MS = 8000;

/**
 * Game-like but fair scoring: exponential decay after tight windows,
 * streak bonus, tournament multiplier, light anti-spam penalty.
 */
export function scorePrediction(input: ScoringInput): ScoringResult {
  const mult = input.tournament_multiplier ?? 1;
  const err = Math.abs(input.predicted_ms - input.actual_ms);

  let base = 0;
  let tier: ScoringResult["tier"] = "miss";

  if (err <= EXACT_MS) {
    base = 1000;
    tier = "exact";
  } else if (err <= GREAT_MS) {
    base = 800 - Math.round((err - EXACT_MS) * 0.15);
    tier = "great";
  } else if (err <= GOOD_MS) {
    base = 520 - Math.round((err - GREAT_MS) * 0.08);
    tier = "good";
  } else if (err <= PARTIAL_MS) {
    base = 220 - Math.round((err - GOOD_MS) * 0.02);
    tier = "partial";
  } else {
    base = Math.max(0, 40 - Math.round((err - PARTIAL_MS) * 0.002));
    tier = "miss";
  }

  const streak = input.streak_after_settle ?? 0;
  const streakBonus = Math.min(250, streak * 25);

  let spamPenalty = 0;
  const window = input.recent_predictions_window_ms ?? 30_000;
  const count = input.recent_prediction_count ?? 0;
  if (count >= 4 && window < 45_000) {
    spamPenalty = Math.min(350, (count - 3) * 80);
  }

  const raw = base + streakBonus - spamPenalty;
  const points = Math.max(0, Math.round(raw * mult));

  return {
    points,
    error_ms: err,
    tier,
    breakdown: `err=${err}ms tier=${tier} base=${base} streak+${streakBonus} spam-${spamPenalty} ×${mult}`,
  };
}

export function isCorrectEnough(result: ScoringResult): boolean {
  return result.tier !== "miss" || result.points >= 120;
}
