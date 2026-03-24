import { Shield } from "lucide-react";
import { AdminConsole } from "@/features/admin/admin-console";
import { getServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getServerT } from "@/i18n/server";

export default async function AdminPage() {
  const t = await getServerT();
  if (!isSupabaseConfigured()) {
    return <p className="text-sm text-muted-foreground">{t("admin.configure")}</p>;
  }

  const supabase = await getServerSupabase();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();

  const { data: tournaments } = await supabase.from("tournaments").select("id, name, score_multiplier");
  const { data: matches } = await supabase
    .from("matches")
    .select("id, home_team, away_team, tournament_id")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
          <Shield className="h-8 w-8 text-primary" />
          {t("admin.title")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t("admin.subtitle")}
        </p>
      </div>
      <AdminConsole
        isAdmin={Boolean(profile?.is_admin)}
        currentUserId={user.id}
        tournaments={tournaments ?? []}
        matches={matches ?? []}
      />
    </div>
  );
}
