import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LiveMatchRoom } from "@/features/live/live-match-room";
import { getServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { PlayStyle } from "@/domain/types";
import { getServerT } from "@/i18n/server";

export default async function LiveMatchPage({ params }: { params: { matchId: string } }) {
  const t = await getServerT();
  if (!isSupabaseConfigured()) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">{t("live.configure")}</p>
      </div>
    );
  }

  const supabase = await getServerSupabase();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: match } = await supabase.from("matches").select("*").eq("id", params.matchId).single();
  if (!match) notFound();

  const { data: events } = await supabase
    .from("match_events")
    .select("*")
    .eq("match_id", params.matchId)
    .order("match_time_ms", { ascending: true });

  const { data: detections } = await supabase
    .from("event_detections")
    .select("*")
    .eq("match_id", params.matchId)
    .order("created_at", { ascending: false });

  const { data: profile } = await supabase.from("profiles").select("play_style").eq("id", user.id).single();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t("live.backDashboard")}
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("live.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("live.subtitle")}</p>
        </div>
      </div>
      <LiveMatchRoom
        userId={user.id}
        playStyle={(profile?.play_style as PlayStyle) ?? "balanced"}
        match={match}
        events={events ?? []}
        detections={detections ?? []}
      />
    </div>
  );
}
