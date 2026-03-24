"use client";

import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLocale } from "@/components/providers/locale-provider";

type Tournament = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sport: string | null;
  score_multiplier: number;
};

type MatchRow = {
  id: string;
  home_team: string;
  away_team: string;
  sport: string;
  status: string;
  tournament_id: string | null;
};

export function TournamentsClient({
  tournaments,
  matches,
}: {
  tournaments: Tournament[];
  matches: MatchRow[];
}) {
  const { t } = useLocale();
  const [q, setQ] = React.useState("");
  const [sport, setSport] = React.useState<string>("all");

  const filtered = tournaments.filter((t) => {
    const okQ =
      !q ||
      t.name.toLowerCase().includes(q.toLowerCase()) ||
      t.slug.toLowerCase().includes(q.toLowerCase());
    const okS = sport === "all" || (t.sport ?? "").toLowerCase() === sport.toLowerCase();
    return okQ && okS;
  });

  if (tournaments.length === 0) {
    return (
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle>{t("tournaments.emptyTitle")}</CardTitle>
          <CardDescription>
            {t("tournaments.emptyDesc")}{" "}
            <code className="rounded bg-muted px-1">public.tournaments</code>.{" "}
            {t("tournaments.emptyDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>
            <strong className="text-foreground">{t("tournaments.fix")}</strong>
          </p>
          <p>
            {t("tournaments.fix2")}{" "}
            <Link href="/admin" className="text-primary underline">Admin</Link>{" "}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input placeholder={t("tournaments.search")} value={q} onChange={(e) => setQ(e.target.value)} />
          <Select value={sport} onValueChange={setSport}>
            <SelectTrigger className="sm:w-[200px]">
              <SelectValue placeholder={t("tournaments.sport")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("tournaments.allSports")}</SelectItem>
              <SelectItem value="football">{t("tournaments.football")}</SelectItem>
              <SelectItem value="cs2">CS2</SelectItem>
              <SelectItem value="mixed">{t("tournaments.mixed")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <AnimatePresence mode="popLayout">
          {filtered.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
            >
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle>{t.name}</CardTitle>
                    <Badge variant="outline">×{Number(t.score_multiplier).toFixed(2)}</Badge>
                    {t.sport && <Badge variant="secondary">{t.sport}</Badge>}
                  </div>
                  <CardDescription>{t.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {matches
                    .filter((m) => m.tournament_id === t.id)
                    .map((m) => (
                      <Link
                        key={m.id}
                        href={`/live/${m.id}`}
                        className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2 text-sm hover:border-primary/40"
                      >
                        <span>
                          {m.home_team} vs {m.away_team}
                        </span>
                        <Badge variant={m.status === "live" ? "default" : "secondary"}>{m.status}</Badge>
                      </Link>
                    ))}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <Card className="h-fit border-dashed">
        <CardHeader>
          <CardTitle className="text-base">{t("tournaments.filtersTitle")}</CardTitle>
          <CardDescription>{t("tournaments.filtersDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground space-y-2">
          <p>{t("tournaments.filtersHint")}</p>
        </CardContent>
      </Card>
    </div>
  );
}
