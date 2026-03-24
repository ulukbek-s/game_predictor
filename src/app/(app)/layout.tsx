import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) {
    return <AppShell email={null} userId={null}>
      {children}
    </AppShell>;
  }

  const supabase = await getServerSupabase();
  if (!supabase) {
    return <AppShell email={null} userId={null}>
      {children}
    </AppShell>;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  return (
    <AppShell email={user.email} userId={user.id}>
      {children}
    </AppShell>
  );
}
