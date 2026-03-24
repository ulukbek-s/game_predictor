import Link from "next/link";
import { ArrowRight, Flame, Radar, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { generateCoachAdvice, getPredictionHint, type MatchStateForAI } from "@/domain/ai-service";
import type { MatchRoom, PlayStyle, Prediction, Tournament } from "@/domain/types";
import { getServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { LiveIndicator } from "@/components/layout/live-indicator";
import { getServerT } from "@/i18n/server";

export default async function DashboardPage() {
  const t = await getServerT();
  if (!isSupabaseConfigured()) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">{t("dashboard.title")}</h1>
        <Card>
          <CardHeader>
            <CardTitle>{t("dashboard.connectSupabase")}</CardTitle>
            <CardDescription>{t("dashboard.connectSupabaseDesc")}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const supabase = await getServerSupabase();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();

  /* Live + scheduled so Admin-created matches show; avoid nested select (can fail if FK hint/embed breaks). */
  const { data: liveMatches, error: matchesErr } = await supabase
    .from("matches")
    .select("*")
    .in("status", ["live", "scheduled"])
    .order("started_at", { ascending: false })
    .limit(12);

  if (process.env.NODE_ENV === "development" && matchesErr) {
    console.error("[dashboard] matches query:", matchesErr.message);
  }

  const { data: tournaments, error: tournamentsErr } = await supabase
    .from("tournaments")
    .select("*")
    .order("starts_at", { ascending: false })
    .limit(8);

  if (process.env.NODE_ENV === "development" && tournamentsErr) {
    console.error("[dashboard] tournaments query:", tournamentsErr.message);
  }

  const { data: recentPreds } = await supabase
    .from("predictions")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(6);

  const accuracy =
    profile && profile.settled_predictions > 0
      ? profile.correct_predictions / profile.settled_predictions
      : 0;

  const winRate =
    profile && profile.settled_predictions > 0
      ? Math.min(1, profile.correct_predictions / Math.max(1, profile.settled_predictions))
      : 0;

  const matchState: MatchStateForAI = {
    match_clock_ms: liveMatches?.[0]?.match_clock_ms ?? 0,
    home_score: liveMatches?.[0]?.home_score ?? 0,
    away_score: liveMatches?.[0]?.away_score ?? 0,
    sport: liveMatches?.[0]?.sport ?? "football",
    recent_event_density: 0.55,
    last_event_ms_ago: 8000,
    intensity: 0.62,
  };

  const hint = getPredictionHint(matchState, (profile?.play_style as PlayStyle) ?? "balanced");
  const coach = generateCoachAdvice({
    best_sport: profile?.interests?.[0] ?? "football",
    worst_sport: "basketball",
    streak: profile?.streak_current ?? 0,
  });

  return (
    <div className="space-y-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{t("dashboard.welcomeBack")}</p>
          <h1 className="text-3xl font-bold tracking-tight">
            {profile?.display_name ?? "Player"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("dashboard.subtitle")}
          </p>
        </div>
        <Button asChild>
          <Link href={`/profile/${user.id}`}>
            {t("dashboard.viewProfile")} <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{t("dashboard.totalScore")}</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{profile?.total_score ?? 0}</CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={Math.min(100, (profile?.total_score ?? 0) / 50)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{t("dashboard.accuracy")}</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{(accuracy * 100).toFixed(1)}%</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {t("dashboard.settledPredictions")}: {profile?.settled_predictions ?? 0}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{t("dashboard.winRate")}</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{(winRate * 100).toFixed(0)}%</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-2 text-sm text-muted-foreground">
            <Flame className="h-4 w-4 text-orange-400" />
            {t("dashboard.streak")} {profile?.streak_current ?? 0} · {t("dashboard.best")} {profile?.streak_best ?? 0}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{t("dashboard.avgError")}</CardDescription>
            <CardTitle className="text-3xl tabular-nums">
              {profile?.avg_error_ms != null ? `${profile.avg_error_ms}ms` : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">{t("dashboard.lowerSharper")}</CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>{t("dashboard.matches")}</CardTitle>
              <CardDescription>{t("dashboard.matchesDesc")}</CardDescription>
            </div>
            <LiveIndicator status="live" />
          </CardHeader>
          <CardContent className="grid gap-3">
            {liveMatches?.length ? (
              liveMatches.map((m: MatchRoom) => (
                <Link
                  key={m.id}
                  href={`/live/${m.id}`}
                  className="flex flex-col gap-1 rounded-xl border border-border/60 bg-card/50 p-4 transition hover:border-primary/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">
                      {m.home_team} vs {m.away_team}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge variant={m.status === "live" ? "default" : "secondary"}>
                        {m.status === "live" ? "LIVE" : t("dashboard.scheduled")}
                      </Badge>
                      <Badge variant="outline">{m.sport}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("dashboard.score")} {m.home_score}–{m.away_score} · {t("dashboard.clock")} {Math.floor(m.match_clock_ms / 60000)}:
                    {String(Math.floor((m.match_clock_ms % 60000) / 1000)).padStart(2, "0")}
                  </p>
                </Link>
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                <p className="font-medium text-foreground">{t("dashboard.noMatches")}</p>
                <ol className="mt-2 list-decimal space-y-1 pl-4">
                  <li>
                    {t("dashboard.seedHint")}
                  </li>
                  <li>
                    {t("dashboard.adminHint")}
                  </li>
                </ol>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Radar className="h-4 w-4" />
              {t("dashboard.aiTip")}
            </CardTitle>
            <CardDescription>{t("dashboard.aiTipDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="font-medium">{hint.headline}</p>
            <p className="text-muted-foreground">{hint.explanation}</p>
            <div className="flex flex-wrap gap-2">
              <Badge variant={hint.risk === "high" ? "destructive" : "secondary"}>{t("dashboard.risk")}: {hint.risk}</Badge>
              <Badge variant="outline">{t("dashboard.confidence")} {(hint.confidence * 100).toFixed(0)}%</Badge>
              {hint.should_predict_now && <Badge>{t("dashboard.commitWindow")}</Badge>}
            </div>
            <Separator />
            <p className="text-xs text-muted-foreground">{coach}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("dashboard.currentTournaments")}</CardTitle>
            <CardDescription>{t("dashboard.currentTournamentsDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {tournaments?.length ? (
              tournaments.map((t: Tournament) => (
                <div key={t.id} className="rounded-lg border border-border/60 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{t.name}</span>
                    <Badge variant="outline">×{Number(t.score_multiplier).toFixed(2)}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{t.description}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                {t("dashboard.noTournaments")}
              </p>
            )}
            <Button variant="outline" asChild className="w-full">
              <Link href="/tournaments">{t("dashboard.browseTournaments")}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              {t("dashboard.recentPredictions")}
            </CardTitle>
            <CardDescription>{t("dashboard.recentPredictionsDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentPreds?.length ? (
              recentPreds.map((p: Prediction) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2 text-sm">
                  <div>
                    <p className="font-medium capitalize">{p.event_type}</p>
                    <p className="text-xs text-muted-foreground">
                      {t("dashboard.predAt")} {p.predicted_match_time_ms}ms
                      {p.settled_at ? ` · ${t("dashboard.err")} ${p.error_ms}ms` : ` · ${t("dashboard.pending")}`}
                    </p>
                  </div>
                  {p.points_awarded != null && (
                    <Badge variant="secondary">+{p.points_awarded}</Badge>
                  )}
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">{t("dashboard.firstCall")}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
