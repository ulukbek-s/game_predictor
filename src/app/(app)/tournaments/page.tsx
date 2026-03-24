import Link from "next/link";
import { Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { TournamentsClient } from "@/features/tournaments/tournaments-client";
import { getServerT } from "@/i18n/server";

export default async function TournamentsPage() {
  const t = await getServerT();
  if (!isSupabaseConfigured()) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">{t("tournaments.title")}</h1>
        <Card>
          <CardContent className="pt-6 text-sm text-muted-foreground">{t("tournaments.configure")}</CardContent>
        </Card>
      </div>
    );
  }

  const supabase = await getServerSupabase();
  if (!supabase) return null;

  const { data: tournaments } = await supabase.from("tournaments").select("*").order("starts_at", { ascending: false });

  const { data: matches } = await supabase
    .from("matches")
    .select("id, home_team, away_team, sport, status, tournament_id")
    .order("created_at", { ascending: false })
    .limit(40);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t("tournaments.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("tournaments.subtitle")}</p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/dashboard">
            <Filter className="mr-2 h-4 w-4" />
            {t("live.backDashboard")}
          </Link>
        </Button>
      </div>

      <TournamentsClient tournaments={tournaments ?? []} matches={matches ?? []} />
    </div>
  );
}
