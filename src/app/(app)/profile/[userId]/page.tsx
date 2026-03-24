import { notFound } from "next/navigation";
import { Award, LineChart, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { generateCoachAdvice, summarizePlayerStyle } from "@/domain/ai-service";
import type { PlayStyle, Prediction } from "@/domain/types";
import { getServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getServerT } from "@/i18n/server";

export default async function ProfilePage({ params }: { params: { userId: string } }) {
  const t = await getServerT();
  if (!isSupabaseConfigured()) {
    return <p className="text-sm text-muted-foreground">{t("profile.configure")}</p>;
  }

  const supabase = await getServerSupabase();
  if (!supabase) return null;

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", params.userId).single();
  if (!profile) notFound();

  const { data: preds } = await supabase
    .from("predictions")
    .select("*")
    .eq("user_id", params.userId)
    .order("created_at", { ascending: false })
    .limit(40);

  const accuracy =
    profile.settled_predictions > 0 ? profile.correct_predictions / profile.settled_predictions : 0;
  const styleSummary = summarizePlayerStyle({
    accuracy,
    avg_error_ms: profile.avg_error_ms ?? 1800,
    play_style: (profile.play_style as PlayStyle) ?? "balanced",
    aggressive_ratio: 0.42,
  });
  const coach = generateCoachAdvice({
    best_sport: profile.interests?.[0] ?? "football",
    worst_sport: "basketball",
    streak: profile.streak_current,
  });

  const heat = Array.from({ length: 12 }).map((_, i) => ({
    id: i,
    v: Math.max(0.15, Math.sin(i / 1.6) * 0.5 + accuracy * 0.6),
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{t("profile.title")}</p>
          <h1 className="text-3xl font-bold tracking-tight">{profile.display_name}</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            {(profile.interests ?? []).map((i: string) => (
              <Badge key={i} variant="secondary">
                {i}
              </Badge>
            ))}
          </div>
        </div>
        <Card className="w-full max-w-xs border-primary/30 bg-primary/5">
          <CardHeader className="pb-2">
            <CardDescription>{t("profile.level")}</CardDescription>
            <CardTitle className="text-4xl">{Math.min(99, 8 + Math.floor(profile.total_score / 250))}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {t("profile.levelDesc")}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("profile.accuracyOverTime")}</CardTitle>
            <CardDescription>{t("profile.heatmapDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="flex gap-1">
            {heat.map((h) => (
              <div
                key={h.id}
                className="h-16 flex-1 rounded-md bg-primary/80"
                style={{ opacity: h.v }}
              />
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("profile.eventTypeAccuracy")}</CardTitle>
            <CardDescription>{t("profile.eventTypeAccuracyDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {(Array.from(new Set((preds ?? []).map((p: Prediction) => p.event_type))) as string[])
              .slice(0, 4)
              .map((t) => {
                const subset = (preds ?? []).filter(
                  (p: Prediction) => p.event_type === t && p.settled_at
                );
                const good = subset.filter((p: Prediction) => (p.points_awarded ?? 0) > 200).length;
                const ratio = subset.length ? good / subset.length : 0;
                return (
                  <div key={t}>
                    <div className="flex justify-between text-xs capitalize">
                      <span>{t}</span>
                      <span>{(ratio * 100).toFixed(0)}%</span>
                    </div>
                    <Progress value={ratio * 100} className="h-1.5" />
                  </div>
                );
              })}
            {!preds?.length && <p className="text-muted-foreground">{t("profile.noPredictions")}</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("profile.reactionPerformance")}</CardTitle>
            <CardDescription>{t("profile.reactionPerformanceDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>{t("profile.avgReaction")} {profile.avg_error_ms ?? "—"} ms</p>
            <p>{t("profile.bestSport")} {profile.interests?.[0] ?? "—"}</p>
            <p>{t("profile.bestStreak")} {profile.streak_best}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4" />
              {t("profile.aiCoach")}
            </CardTitle>
            <CardDescription>{t("profile.aiCoachDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>{styleSummary}</p>
            <Separator />
            <p>{coach}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Award className="h-4 w-4 text-amber-400" />
              {t("profile.achievements")}
            </CardTitle>
            <CardDescription>{t("profile.achievementsDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {profile.streak_best >= 3 && <Badge>{t("profile.hotStreak")}</Badge>}
            {profile.total_score >= 500 && <Badge variant="secondary">{t("profile.pointBreaker")}</Badge>}
            {accuracy >= 0.55 && <Badge variant="outline">{t("profile.sharpshooter")}</Badge>}
            {!profile.streak_best && <span className="text-sm text-muted-foreground">{t("profile.playForBadges")}</span>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LineChart className="h-4 w-4" />
            {t("profile.matchHistory")}
          </CardTitle>
          <CardDescription>{t("profile.matchHistoryDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {(preds ?? []).map((p: Prediction) => (
            <div key={p.id} className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2">
              <div>
                <p className="font-medium capitalize">{p.event_type}</p>
                <p className="text-xs text-muted-foreground">
                  {t("profile.pred")} {p.predicted_match_time_ms}ms
                  {p.settled_at ? ` · ${t("dashboard.err")} ${p.error_ms}ms` : ` · ${t("dashboard.pending")}`}
                </p>
              </div>
              {p.points_awarded != null && <Badge variant="secondary">+{p.points_awarded}</Badge>}
            </div>
          ))}
          {!preds?.length && <p className="text-muted-foreground">{t("profile.historyEmpty")}</p>}
        </CardContent>
      </Card>
    </div>
  );
}
