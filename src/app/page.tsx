"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Brain,
  LineChart,
  Radio,
  Shield,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageToggle } from "@/components/language-toggle";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const fade = {
  initial: { opacity: 0, y: 12 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.45 },
};

export default function LandingPage() {
  const { t } = useLocale();

  return (
    <div className="relative min-h-dvh overflow-hidden bg-gradient-to-b from-background via-background to-secondary/30">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_hsl(var(--primary)/0.12),transparent_50%)]" />
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-4 py-6 sm:px-6">
        <div className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Zap className="h-5 w-5" />
          </span>
          PulsePredict
        </div>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
          <Button variant="ghost" asChild>
            <Link href="/auth">{t("landing.signIn")}</Link>
          </Button>
          <Button asChild className="hidden sm:inline-flex">
            <Link href="/auth">{t("landing.getStarted")}</Link>
          </Button>
        </div>
      </header>

      <section className="relative z-10 mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 lg:pt-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-3xl text-center"
        >
          <Badge variant="ai" className="mb-4">
            <Sparkles className="mr-1 h-3 w-3" />
            {t("landing.badge")}
          </Badge>
          <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            {t("landing.title")}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            {t("landing.subtitle")}
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" asChild className="glow">
              <Link href="/auth">
                {t("landing.startPredicting")} <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/dashboard">{t("landing.viewDashboard")}</Link>
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Requires Supabase credentials in <code className="rounded bg-muted px-1">.env.local</code> for
            auth & live data.
          </p>
        </motion.div>

        <motion.div {...fade} className="mx-auto mt-16 grid max-w-5xl gap-4 sm:grid-cols-3">
          {[
            { icon: Target, t: "Sub-second timing", d: "Score by how close your call lands to the real event." },
            { icon: Trophy, t: "Tournament ladders", d: "Daily / weekly / seasonal boards with rank deltas." },
            { icon: Brain, t: "AI co-pilot", d: "Hints, risk, confidence — plus a simulated CV detection lane." },
          ].map((x) => (
            <Card key={x.t} className="glass border-border/60">
              <CardHeader>
                <x.icon className="mb-2 h-8 w-8 text-primary" />
                <CardTitle className="text-base">{x.t}</CardTitle>
                <CardDescription>{x.d}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </motion.div>
      </section>

      <section className="relative z-10 border-t border-border/60 bg-card/30 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <motion.div {...fade} className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight">How it works</h2>
            <p className="mt-3 text-muted-foreground">
              A tight loop designed for live UX: observe → commit → get scored → climb.
            </p>
          </motion.div>
          <div className="mt-12 grid gap-6 md:grid-cols-4">
            {[
              { step: "01", title: "Enter the room", body: "Follow the mock stream, timeline, and scoreboard." },
              { step: "02", title: "Predict now", body: "Pick an event type and lock your timestamp." },
              { step: "03", title: "Event fires", body: "Ground truth hits the feed; we measure your delta." },
              { step: "04", title: "Points + rank", body: "Streak bonuses & tournament multipliers apply." },
            ].map((s) => (
              <motion.div key={s.step} {...fade}>
                <Card className="h-full">
                  <CardHeader>
                    <Badge variant="secondary">{s.step}</Badge>
                    <CardTitle className="text-lg">{s.title}</CardTitle>
                    <CardDescription>{s.body}</CardDescription>
                  </CardHeader>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative z-10 py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:items-center">
          <motion.div {...fade}>
            <h2 className="text-3xl font-bold tracking-tight">AI features (demo-grade, architected for real ML)</h2>
            <div className="mt-3 text-muted-foreground leading-relaxed">
              The assistant uses deterministic simulation from match tempo — the same service boundaries you’d
              swap for a model later. Auto-detection is explicitly labeled{" "}
              <Badge variant="ai" className="mx-1 align-middle">
                AI Demo / Simulated detection
              </Badge>
              while still feeling like a live CV pipeline.
            </div>
            <ul className="mt-6 space-y-3 text-sm text-muted-foreground">
              <li className="flex gap-2">
                <Radio className="mt-0.5 h-4 w-4 text-primary" />
                Live hints with risk & confidence, tuned to your play style.
              </li>
              <li className="flex gap-2">
                <Activity className="mt-0.5 h-4 w-4 text-primary" />
                High-action windows + timeline highlights for “almost” moments.
              </li>
              <li className="flex gap-2">
                <LineChart className="mt-0.5 h-4 w-4 text-primary" />
                Personal analytics: accuracy curves, reaction heatmap, coach copy.
              </li>
            </ul>
          </motion.div>
          <motion.div {...fade}>
            <Card className="glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-accent" />
                  Trusted-by energy (sample)
                </CardTitle>
                <CardDescription>
                  Synthetic social proof blocks for presentation — no fake brand claims.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {["12.4k live calls / hr", "Sub-2s median UI latency", "6 sports / titles", "Anti-spam scoring"].map(
                  (t) => (
                    <div key={t} className="rounded-lg border border-border/60 bg-background/40 p-3 text-sm">
                      {t}
                    </div>
                  )
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      <section className="relative z-10 border-t border-border/60 py-16">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6">
          <h3 className="text-xl font-semibold">Supported event flavors</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Football, basketball, boxing, CS2, Dota 2, LoL — goal, shot, danger, penalty, foul, save, kill, team
            fight, objective.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {["Football", "Basketball", "CS2", "Dota 2", "LoL", "Boxing"].map((x) => (
              <Badge key={x} variant="secondary">
                {x}
              </Badge>
            ))}
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-border/60 py-10 text-center text-sm text-muted-foreground">
        PulsePredict — prototype for hiring review. Stack: Next.js 14, Supabase, Tailwind, shadcn, Framer Motion.
      </footer>
    </div>
  );
}
