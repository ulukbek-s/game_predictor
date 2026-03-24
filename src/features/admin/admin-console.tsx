"use client";

import * as React from "react";
import { Copy, Loader2, Play, Radar, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import type { EventType } from "@/domain/types";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { settlePredictionsForEvent } from "@/lib/settle-predictions";
import { useLocale } from "@/components/providers/locale-provider";

type Tournament = { id: string; name: string; score_multiplier: number };
type MatchRow = { id: string; home_team: string; away_team: string; tournament_id: string | null };

export function AdminConsole({
  isAdmin,
  currentUserId,
  tournaments,
  matches,
}: {
  isAdmin: boolean;
  /** Shown on Restricted screen so you can run SQL in Supabase without hunting UUID. */
  currentUserId?: string;
  tournaments: Tournament[];
  matches: MatchRow[];
}) {
  const { t } = useLocale();
  const supabase = getBrowserSupabase();
  const [loading, setLoading] = React.useState(false);
  const [aiDemo, setAiDemo] = React.useState(true);

  const [tName, setTName] = React.useState("Spring Ladder");
  const [tSlug, setTSlug] = React.useState("spring-ladder");
  const [tMult, setTMult] = React.useState("1.15");

  const [mTournament, setMTournament] = React.useState<string>(tournaments[0]?.id ?? "__none__");
  const [home, setHome] = React.useState("North FC");
  const [away, setAway] = React.useState("South United");
  const [sport, setSport] = React.useState("football");

  const [pushMatch, setPushMatch] = React.useState(matches[0]?.id ?? "");
  const [eventType, setEventType] = React.useState<EventType>("goal");
  const [eventTime, setEventTime] = React.useState("320000");
  const [homeScore, setHomeScore] = React.useState("1");
  const [awayScore, setAwayScore] = React.useState("1");

  const [detLabel, setDetLabel] = React.useState("AI predicted high action");
  const [detConf, setDetConf] = React.useState("0.81");
  const [detExplain, setDetExplain] = React.useState("Spectator + tempo fusion (simulated).");

  async function createTournament() {
    if (!supabase || !isAdmin) return;
    setLoading(true);
    const starts = new Date();
    const ends = new Date(Date.now() + 1000 * 60 * 60 * 24 * 14);
    const { error } = await supabase.from("tournaments").insert({
      name: tName,
      slug: tSlug,
      description: "Created from operator console",
      sport,
      starts_at: starts.toISOString(),
      ends_at: ends.toISOString(),
      score_multiplier: Number(tMult),
    });
    setLoading(false);
    if (error) {
      toast({ title: "Tournament error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Tournament created" });
  }

  async function createMatch() {
    if (!supabase || !isAdmin) return;
    setLoading(true);
    const { error } = await supabase.from("matches").insert({
      tournament_id: mTournament === "__none__" ? null : mTournament || null,
      home_team: home,
      away_team: away,
      sport,
      status: "live",
      stream_url: "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
      match_clock_ms: 0,
      started_at: new Date().toISOString(),
    });
    setLoading(false);
    if (error) {
      toast({ title: "Match error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Match created" });
  }

  async function pushEvent() {
    if (!supabase || !isAdmin) return;
    setLoading(true);
    const matchId = pushMatch;
    const timeMs = Number(eventTime);
    const { error: evErr } = await supabase.from("match_events").insert({
      match_id: matchId,
      event_type: eventType,
      match_time_ms: timeMs,
      payload: { source: "admin_console" },
    });
    if (evErr) {
      setLoading(false);
      toast({ title: "Event error", description: evErr.message, variant: "destructive" });
      return;
    }

    await supabase
      .from("matches")
      .update({
        match_clock_ms: timeMs,
        home_score: Number(homeScore),
        away_score: Number(awayScore),
      })
      .eq("id", matchId);

    const { data: matchRow } = await supabase
      .from("matches")
      .select("tournament_id")
      .eq("id", matchId)
      .single();
    let mult = 1;
    if (matchRow?.tournament_id) {
      const { data: t } = await supabase
        .from("tournaments")
        .select("score_multiplier")
        .eq("id", matchRow.tournament_id)
        .single();
      mult = t?.score_multiplier ? Number(t.score_multiplier) : 1;
    }

    try {
      const res = await settlePredictionsForEvent({
        supabase,
        matchId,
        eventType,
        actualMatchTimeMs: timeMs,
        tournamentMultiplier: mult,
      });
      toast({
        title: "Event pushed",
        description: `Settled ${res.settled} predictions`,
        variant: "success",
      });
    } catch (e: unknown) {
      toast({
        title: "Settlement issue",
        description: e instanceof Error ? e.message : "Unknown",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  async function pushDetection() {
    if (!supabase || !isAdmin || !aiDemo) return;
    setLoading(true);
    const { error } = await supabase.from("event_detections").insert({
      match_id: pushMatch,
      label: detLabel,
      confidence: Number(detConf),
      match_time_ms: Number(eventTime),
      pipeline_status: "demo_simulated",
      explanation: detExplain,
    });
    setLoading(false);
    if (error) {
      toast({ title: "Detection error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "AI detection injected" });
  }

  const grantAdminSql = currentUserId
    ? `update public.profiles\nset is_admin = true\nwhere id = '${currentUserId}';`
    : `update public.profiles\nset is_admin = true\nwhere id = '<paste-user-uuid-from-auth-users>';\n\n-- Or: Table Editor → public.profiles → your row → is_admin = true`;

  async function copySql() {
    try {
      await navigator.clipboard.writeText(grantAdminSql);
      toast({ title: "Copied", description: "Paste into Supabase SQL Editor and Run." });
    } catch {
      toast({ title: "Copy failed", description: "Select the SQL below manually.", variant: "destructive" });
    }
  }

  if (!isAdmin) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("admin.restricted")}</CardTitle>
          <CardDescription>
            {t("admin.restrictedDesc")}{" "}
            <code className="rounded bg-muted px-1 text-xs">is_admin = true</code> can insert tournaments,
            .
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ol className="list-decimal space-y-2 pl-4 text-sm text-muted-foreground">
            <li>{t("admin.step1")}</li>
            <li>{t("admin.step2")}</li>
            <li>{t("admin.step3")}</li>
          </ol>
          {currentUserId && (
            <p className="text-xs text-muted-foreground">
              {t("admin.profileId")}{" "}
              <code className="break-all rounded bg-muted px-1 py-0.5 text-foreground">{currentUserId}</code>
            </p>
          )}
          <div className="relative rounded-lg border bg-muted/40 p-3 font-mono text-xs leading-relaxed">
            <pre className="overflow-x-auto whitespace-pre-wrap pr-16">{grantAdminSql}</pre>
            <Button type="button" size="sm" variant="secondary" className="absolute right-2 top-2" onClick={copySql}>
              <Copy className="mr-1 h-3 w-3" />
              {t("admin.copySql")}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("admin.alternative")}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="h-4 w-4" />
            {t("admin.createTournament")}
          </CardTitle>
          <CardDescription>{t("admin.createTournamentDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1">
            <Label>{t("admin.name")}</Label>
            <Input value={tName} onChange={(e) => setTName(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Slug</Label>
            <Input value={tSlug} onChange={(e) => setTSlug(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>{t("admin.multiplier")}</Label>
            <Input value={tMult} onChange={(e) => setTMult(e.target.value)} />
          </div>
          <Button onClick={createTournament} disabled={loading || !supabase}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("admin.saveTournament")}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Play className="h-4 w-4" />
            {t("admin.createMatch")}
          </CardTitle>
          <CardDescription>{t("admin.createMatchDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1">
            <Label>{t("admin.tournament")}</Label>
            <Select value={mTournament} onValueChange={setMTournament}>
              <SelectTrigger>
                <SelectValue placeholder={t("admin.optional")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">{t("admin.none")}</SelectItem>
                {tournaments.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label>{t("admin.team1")}</Label>
              <Input value={home} onChange={(e) => setHome(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>{t("admin.team2")}</Label>
              <Input value={away} onChange={(e) => setAway(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1">
            <Label>{t("admin.sport")}</Label>
            <Input value={sport} onChange={(e) => setSport(e.target.value)} />
          </div>
          <Button onClick={createMatch} disabled={loading || !supabase}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("admin.saveMatch")}
          </Button>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>{t("admin.simulateFeed")}</CardTitle>
          <CardDescription>{t("admin.simulateFeedDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>{t("admin.match")}</Label>
              <Select value={pushMatch} onValueChange={setPushMatch}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {matches.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.home_team} vs {m.away_team}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>{t("admin.eventType")}</Label>
              <Select value={eventType} onValueChange={(v) => setEventType(v as EventType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(
                    ["goal", "shot", "danger", "penalty", "foul", "save", "kill", "team_fight", "objective"] as const
                  ).map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label>{t("admin.timeMs")}</Label>
                <Input value={eventTime} onChange={(e) => setEventTime(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{t("admin.score1")}</Label>
                <Input value={homeScore} onChange={(e) => setHomeScore(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{t("admin.score2")}</Label>
                <Input value={awayScore} onChange={(e) => setAwayScore(e.target.value)} />
              </div>
            </div>
            <Button onClick={pushEvent} disabled={loading || !supabase}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("admin.pushEvent")}
            </Button>
          </div>

          <div className="space-y-3 rounded-xl border border-dashed border-violet-500/40 bg-violet-500/5 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-medium">
                <Radar className="h-4 w-4 text-violet-300" />
                {t("admin.aiDemoDetection")}
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>{t("admin.enable")}</span>
                <Switch checked={aiDemo} onCheckedChange={setAiDemo} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>{t("admin.label")}</Label>
              <Input value={detLabel} onChange={(e) => setDetLabel(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>{t("admin.confidence01")}</Label>
              <Input value={detConf} onChange={(e) => setDetConf(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>{t("admin.explanation")}</Label>
              <Input value={detExplain} onChange={(e) => setDetExplain(e.target.value)} />
            </div>
            <Button variant="secondary" onClick={pushDetection} disabled={loading || !supabase || !aiDemo}>
              {t("admin.injectDetection")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>{t("admin.metrics")}</CardTitle>
          <CardDescription>{t("admin.metricsDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3 text-sm">
          <Metric title={t("admin.activeRooms")} value={`${matches.length}`} hint={t("admin.seededMatches")} />
          <Metric title={t("admin.tournaments")} value={`${tournaments.length}`} hint={t("admin.multipliersOn")} />
          <Metric title={t("admin.aiPipeline")} value={aiDemo ? t("admin.demoOn") : t("admin.paused")} hint={t("admin.toggleAbove")} />
        </CardContent>
      </Card>
    </div>
  );
}

function Metric({ title, value, hint }: { title: string; value: string; hint: string }) {
  return (
    <div className="rounded-lg border border-border/60 bg-card/50 p-3">
      <p className="text-xs text-muted-foreground">{title}</p>
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-[11px] text-muted-foreground">{hint}</p>
    </div>
  );
}
