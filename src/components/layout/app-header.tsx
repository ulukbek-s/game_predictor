"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { LiveIndicator } from "@/components/layout/live-indicator";
import { NotificationsBell } from "@/features/notifications/notifications-bell";
import { useLocale } from "@/components/providers/locale-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/use-toast";

const links = [
  { href: "/dashboard", key: "header.dashboard" as const },
  { href: "/tournaments", key: "header.tournaments" as const },
  { href: "/leaderboard", key: "header.leaderboard" as const },
  { href: "/admin", key: "header.admin" as const },
];

export function AppHeader({ email, userId }: { email?: string | null; userId?: string | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLocale();
  const onLive = pathname?.startsWith("/live/");

  async function onSignOut() {
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({ title: "Logout error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Signed out", variant: "success" });
    router.push("/auth");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Zap className="h-5 w-5" />
          </span>
          <span className="hidden sm:inline">PulsePredict</span>
        </Link>

        <nav className="ml-auto hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href}>
              <Button
                variant="ghost"
                size="sm"
                className={cn(pathname === l.href || pathname?.startsWith(l.href + "/") ? "bg-muted" : "")}
              >
                {t(l.key)}
              </Button>
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 md:ml-0">
          {onLive && (
            <div className="hidden sm:block">
              <LiveIndicator status="live" />
            </div>
          )}
          {userId && <NotificationsBell userId={userId} />}
          <LanguageToggle />
          <ThemeToggle />
          {userId && (
            <Button variant="outline" size="sm" className="hidden md:inline-flex" onClick={onSignOut}>
              <LogOut className="h-4 w-4" />
              {t("header.exit")}
            </Button>
          )}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px]">
              <SheetHeader>
                <SheetTitle>{t("header.menu")}</SheetTitle>
              </SheetHeader>
              <div className="mt-6 flex flex-col gap-2">
                {links.map((l) => (
                  <Link key={l.href} href={l.href}>
                    <Button variant="ghost" className="w-full justify-start">
                      {t(l.key)}
                    </Button>
                  </Link>
                ))}
                <Link href="/auth">
                  <Button variant="secondary" className="w-full">
                    {email ? t("header.account") : t("header.signIn")}
                  </Button>
                </Link>
                {userId && (
                  <Button variant="outline" className="w-full justify-start" onClick={onSignOut}>
                    <LogOut className="h-4 w-4" />
                    {t("header.exit")}
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
