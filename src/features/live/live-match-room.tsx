"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crosshair, Radio, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/use-toast";
import { detectImportantEvent, getPredictionHint } from "@/domain/ai-service";
import type { EventType, MatchRoom, MatchEvent, EventDetection, PlayStyle } from "@/domain/types";
import { EventTimeline, type TimelineMarker } from "@/features/live/event-timeline";
import { AiDetectionPanel } from "@/features/live/ai-detection-panel";
import { PredictionModal } from "@/features/live/prediction-modal";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useLiveUiStore } from "@/stores/use-live-ui-store";
import { useLocale } from "@/components/providers/locale-provider";

export function LiveMatchRoom({
  userId,
  playStyle,
  match: initialMatch,
  events: initialEvents,
  detections: initialDetections,
}: {
  userId: string;
  playStyle: PlayStyle;
  match: MatchRoom;
  events: MatchEvent[];
  detections: EventDetection[];
}) {
  const { t } = useLocale();
  const supabase = React.useMemo(() => getBrowserSupabase(), []);
  const [match, setMatch] = React.useState(initialMatch);
  const [events, setEvents] = React.useState(initialEvents);
  const [detections, setDetections] = React.useState(initialDetections);
  const [clock, setClock] = React.useState(initialMatch.match_clock_ms);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [pendingHighlight, setPendingHighlight] = React.useState<number | null>(null);
  const [lastPredMs, setLastPredMs] = React.useState<number | null>(null);
  const assistantCollapsed = useLiveUiStore((s) => s.assistantCollapsed);
  const toggleAssistant = useLiveUiStore((s) => s.toggleAssistant);

  React.useEffect(() => {
    setMatch(initialMatch);
    setClock(initialMatch.match_clock_ms);
  }, [initialMatch]);

  React.useEffect(() => {
    const id = setInterval(() => setClock((c) => c + 1000), 1000);
    return () => clearInterval(id);
  }, []);

  React.useEffect(() => {
    if (!supabase) return;
    const channel = supabase
      .channel(`room-${match.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "matches", filter: `id=eq.${match.id}` },
        (payload: { new: Record<string, unknown> }) => {
          const row = payload.new as unknown as MatchRoom;
          setMatch(row);
          setClock(row.match_clock_ms);
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "match_events", filter: `match_id=eq.${match.id}` },
        (payload: { new: Record<string, unknown> }) => {
          const ev = payload.new as unknown as MatchEvent;
          setEvents((prev) => [...prev, ev].sort((a, b) => a.match_time_ms - b.match_time_ms));
          toast({ title: "Live event", description: `${ev.event_type} @ ${ev.match_time_ms}ms` });
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "event_detections", filter: `match_id=eq.${match.id}` },
        (payload: { new: Record<string, unknown> }) => {
          const d = payload.new as unknown as EventDetection;
          setDetections((prev) => [d, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, match.id]);

  React.useEffect(() => {
    if (lastPredMs == null) return;
    const delta = Math.abs(clock - lastPredMs);
    if (delta < 2500) setPendingHighlight(lastPredMs);
    else setPendingHighlight(null);
  }, [clock, lastPredMs]);

  const durationMs = Math.max(clock + 120_000, 600_000);

  const markers: TimelineMarker[] = [
    ...events.map((e) => ({
      id: e.id,
      match_time_ms: e.match_time_ms,
      kind: "event" as const,
      label: e.event_type,
    })),
    ...detections.map((d) => ({
      id: d.id,
      match_time_ms: d.match_time_ms,
      kind: "ai" as const,
      label: d.label,
    })),
    ...(lastPredMs != null
      ? [
          {
            id: "you",
            match_time_ms: lastPredMs,
            kind: "prediction" as const,
            label: "Your call",
          },
        ]
      : []),
  ];

  const aiState = {
    match_clock_ms: clock,
    home_score: match.home_score,
    away_score: match.away_score,
    sport: match.sport,
    recent_event_density: Math.min(1, events.length / 8),
    last_event_ms_ago: 5000,
    intensity: Math.min(1, detections.length / 5 + 0.35),
  };

  const hint = getPredictionHint(aiState, playStyle);
  const important = detectImportantEvent(aiState, ["goal", "kill", "danger", "objective"]);

  async function submitPrediction(eventType: EventType) {
    if (!supabase) throw new Error("Supabase client unavailable");
    const { error } = await supabase.from("predictions").insert({
      user_id: userId,
      match_id: match.id,
      event_type: eventType,
      predicted_match_time_ms: clock,
    });
    if (error) throw error;

    const { data: prof } = await supabase.from("profiles").select("predictions_count").eq("id", userId).single();
    await supabase
      .from("profiles")
      .update({ predictions_count: (prof?.predictions_count ?? 0) + 1 })
      .eq("id", userId);

    setLastPredMs(clock);
  }

  if (!supabase) {
    return (
      <Card>
        <CardContent className="pt-6 text-sm text-muted-foreground">
          Supabase browser client unavailable. Check environment variables.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
      <div className="space-y-4">
        <Card className="overflow-hidden border-border/60">
          <div className="relative aspect-video w-full bg-black">
            {match.stream_url ? (
              <video
                key={match.stream_url}
                className="h-full w-full object-cover"
                src={match.stream_url}
                controls
                playsInline
                muted
                loop
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                {t("live.noStream")}
              </div>
            )}
            <div className="absolute left-3 top-3 flex items-center gap-2">
              <Badge variant="secondary" className="backdrop-blur">
                {match.sport}
              </Badge>
              <Badge className="bg-emerald-600/90 text-white">LIVE</Badge>
            </div>
          </div>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>
                {match.home_team} vs {match.away_team}
              </CardTitle>
              <CardDescription>Mock player · Realtime feed + scoring hooks</CardDescription>
            </div>
            <div className="text-right text-sm">
              <p className="text-2xl font-bold tabular-nums">
                {match.home_score} : {match.away_score}
              </p>
              <p className="text-xs text-muted-foreground">{t("live.scoreboard")}</p>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <EventTimeline
              clockMs={clock}
              durationMs={durationMs}
              markers={markers}
              highlightMs={pendingHighlight}
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button size="lg" className="gap-2" onClick={() => setModalOpen(true)}>
                <Crosshair className="h-4 w-4" />
                {t("live.predictNow")}
              </Button>
              <AnimatePresence>
                {pendingHighlight != null && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-xs font-medium text-primary"
                  >
                    {t("live.closePrediction")}
                  </motion.span>
                )}
              </AnimatePresence>
              <Badge variant="outline" className="tabular-nums">
                {t("live.eventsLogged")}: {events.length}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-primary" />
                {t("live.aiAssistant")}
              </CardTitle>
              <CardDescription>{t("live.aiAssistantDesc")}</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={toggleAssistant}>
              {assistantCollapsed ? t("live.expand") : t("live.compact")}
            </Button>
          </CardHeader>
          <CardContent
            className={
              assistantCollapsed ? "hidden" : "grid gap-4 md:grid-cols-2"
            }
          >
            <div className="space-y-2 rounded-lg border border-border/60 bg-card/50 p-3 text-sm">
              <div className="flex flex-wrap gap-2">
                <Badge variant={hint.risk === "high" ? "destructive" : "secondary"}>{t("dashboard.risk")} {hint.risk}</Badge>
                <Badge variant="outline">{t("dashboard.confidence")} {(hint.confidence * 100).toFixed(0)}%</Badge>
              </div>
              <p className="font-medium">{hint.headline}</p>
              <p className="text-muted-foreground">{hint.explanation}</p>
              <Separator />
              <p className="text-xs text-muted-foreground">
                {t("live.suggestNow")}{" "}
                <span className="text-foreground">{hint.should_predict_now ? t("live.yes") : t("live.hold")}</span> · {t("live.window")} ~{" "}
                {hint.window_seconds}s
              </p>
            </div>
            <div className="space-y-2 rounded-lg border border-border/60 bg-card/50 p-3 text-sm">
              <div className="flex items-center gap-2 font-medium">
                <Radio className="h-4 w-4 text-violet-300" />
                {t("live.importantScan")}
              </div>
              {important ? (
                <p>
                  {important.label} · {(important.confidence * 100).toFixed(0)}% on{" "}
                  <span className="capitalize">{important.type}</span>
                </p>
              ) : (
                <p className="text-muted-foreground">{t("live.noHighConfidence")}</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <AiDetectionPanel detections={detections} />
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("live.recentFeed")}</CardTitle>
            <CardDescription>{t("live.recentFeedDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="max-h-[320px] space-y-2 overflow-auto pr-1 text-sm">
            {events
              .slice()
              .reverse()
              .map((e) => (
                <div key={e.id} className="rounded-lg border border-border/50 px-3 py-2">
                  <div className="flex justify-between gap-2">
                    <span className="font-medium capitalize">{e.event_type}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">{e.match_time_ms}ms</span>
                  </div>
                </div>
              ))}
            {!events.length && <p className="text-muted-foreground">{t("live.noEvents")}</p>}
          </CardContent>
        </Card>
      </div>

      <PredictionModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        clockMs={clock}
        onSubmit={submitPrediction}
      />
    </div>
  );
}
