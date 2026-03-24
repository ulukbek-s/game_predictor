import { Trophy } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { LeaderboardClient } from "@/features/leaderboard/leaderboard-client";
import { getServerT } from "@/i18n/server";

export default async function LeaderboardPage() {
  const t = await getServerT();
  if (!isSupabaseConfigured()) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">{t("leaderboard.title")}</h1>
        <Card>
          <CardContent className="pt-6 text-sm text-muted-foreground">{t("leaderboard.configure")}</CardContent>
        </Card>
      </div>
    );
  }

  const supabase = await getServerSupabase();
  if (!supabase) return null;

  const { data: rows } = await supabase
    .from("profiles")
    .select("id, display_name, total_score, streak_current, correct_predictions, settled_predictions")
    .order("total_score", { ascending: false })
    .limit(50);

  const entries =
    rows?.map(
      (
        r: {
          id: string;
          display_name: string;
          total_score: number;
          streak_current: number;
          correct_predictions: number;
          settled_predictions: number;
        },
        i: number
      ) => ({
        user_id: r.id,
        display_name: r.display_name,
        total_points: r.total_score,
        rank: i + 1,
        prev_rank: i + 1,
        accuracy: r.settled_predictions ? r.correct_predictions / r.settled_predictions : 0,
        streak: r.streak_current,
      })
    ) ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
          <Trophy className="h-8 w-8 text-amber-400" />
          {t("leaderboard.title")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("leaderboard.subtitle")}</p>
      </div>
      <Card className="border-primary/15">
        <CardHeader>
          <CardTitle>{t("leaderboard.ladders")}</CardTitle>
          <CardDescription>{t("leaderboard.laddersDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <LeaderboardClient initialEntries={entries} />
        </CardContent>
      </Card>
    </div>
  );
}
