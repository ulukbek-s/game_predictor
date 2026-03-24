import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/env";
import { Button } from "@/components/ui/button";

export function SetupBanner() {
  if (isSupabaseConfigured()) return null;
  return (
    <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <p className="flex-1">
          Supabase env vars are missing. Copy{" "}
          <code className="rounded bg-black/30 px-1 py-0.5">.env.example</code> to{" "}
          <code className="rounded bg-black/30 px-1 py-0.5">.env.local</code> and add your project URL +
          anon key. Run <code className="rounded bg-black/30 px-1">supabase db push</code> or apply SQL from{" "}
          <code className="rounded bg-black/30 px-1">supabase/migrations</code>.
        </p>
        <Button asChild size="sm" variant="secondary">
          <Link href="https://supabase.com/docs/guides/getting-started">Supabase docs</Link>
        </Button>
      </div>
    </div>
  );
}
