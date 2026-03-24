import type { SupabaseClient } from "@supabase/supabase-js";
import { scorePrediction, isCorrectEnough } from "@/domain/scoring-engine";
import type { EventType } from "@/domain/types";

export async function settlePredictionsForEvent(params: {
  supabase: SupabaseClient;
  matchId: string;
  eventType: EventType | string;
  actualMatchTimeMs: number;
  tournamentMultiplier?: number;
}): Promise<{ settled: number }> {
  const { supabase, matchId, eventType, actualMatchTimeMs, tournamentMultiplier = 1 } = params;

  const { data: preds, error } = await supabase
    .from("predictions")
    .select("id, user_id, predicted_match_time_ms, created_at")
    .eq("match_id", matchId)
    .eq("event_type", eventType)
    .is("settled_at", null);

  if (error) throw error;
  if (!preds?.length) return { settled: 0 };

  for (const p of preds) {
    const { data: profile } = await supabase
      .from("profiles")
      .select(
        "streak_current, streak_best, total_score, predictions_count, settled_predictions, correct_predictions, avg_error_ms"
      )
      .eq("id", p.user_id)
      .single();

    const { count: recentCount } = await supabase
      .from("predictions")
      .select("*", { count: "exact", head: true })
      .eq("user_id", p.user_id)
      .eq("match_id", matchId)
      .gte("created_at", new Date(Date.now() - 30_000).toISOString());

    const streakBase = profile?.streak_current ?? 0;

    const scoring = scorePrediction({
      predicted_ms: p.predicted_match_time_ms,
      actual_ms: actualMatchTimeMs,
      tournament_multiplier: tournamentMultiplier,
      streak_after_settle: streakBase,
      recent_prediction_count: recentCount ?? 0,
      recent_predictions_window_ms: 30_000,
    });

    const correct = isCorrectEnough(scoring);
    const newStreak = correct ? streakBase + 1 : 0;
    const newBest = Math.max(profile?.streak_best ?? 0, newStreak);
    const settledPreds = (profile?.settled_predictions ?? 0) + 1;
    const correctPreds = (profile?.correct_predictions ?? 0) + (correct ? 1 : 0);
    const prevAvg = profile?.avg_error_ms ?? scoring.error_ms;
    const newAvg = Math.round(prevAvg * 0.85 + scoring.error_ms * 0.15);

    await supabase
      .from("predictions")
      .update({
        settled_at: new Date().toISOString(),
        actual_match_time_ms: actualMatchTimeMs,
        error_ms: scoring.error_ms,
        points_awarded: scoring.points,
      })
      .eq("id", p.id);

    await supabase
      .from("profiles")
      .update({
        total_score: (profile?.total_score ?? 0) + scoring.points,
        streak_current: newStreak,
        streak_best: newBest,
        settled_predictions: settledPreds,
        correct_predictions: correctPreds,
        avg_error_ms: newAvg,
      })
      .eq("id", p.user_id);

    await supabase.from("notifications").insert({
      user_id: p.user_id,
      type: "prediction_result",
      title: correct ? "Nice timing" : "Prediction graded",
      body: `Your prediction was ${(scoring.error_ms / 1000).toFixed(2)}s from the event. +${scoring.points} pts.`,
      metadata: { prediction_id: p.id, tier: scoring.tier },
    });
  }

  return { settled: preds.length };
}
