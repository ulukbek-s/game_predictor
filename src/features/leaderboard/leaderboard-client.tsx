"use client";

import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { LeaderboardEntry } from "@/domain/types";
import { useLocale } from "@/components/providers/locale-provider";

function jitterRank(entries: LeaderboardEntry[], mode: "daily" | "weekly" | "season") {
  const factor = mode === "daily" ? 0.08 : mode === "weekly" ? 0.04 : 0;
  return entries.map((e, idx) => {
    const delta = Math.round((Math.sin(idx * 1.7 + mode.length) + 1) * 3 * factor * 10);
    const prev = Math.max(1, e.rank + delta - 1);
    return { ...e, prev_rank: prev };
  });
}

export function LeaderboardClient({ initialEntries }: { initialEntries: LeaderboardEntry[] }) {
  const { t } = useLocale();
  const [tab, setTab] = React.useState<"daily" | "weekly" | "season">("daily");

  const build = (mode: typeof tab) => {
    const base = [...initialEntries].sort((a, b) => b.total_points - a.total_points);
    const ranked = base.map((e, i) => ({ ...e, rank: i + 1 }));
    return jitterRank(ranked, mode).sort((a, b) => a.rank - b.rank);
  };

  const renderList = (mode: typeof tab) => {
    const data = build(mode);
    return (
      <div className="mt-4 space-y-2">
        <AnimatePresence mode="popLayout">
          {data.slice(0, 12).map((e) => {
            const delta = (e.prev_rank ?? e.rank) - e.rank;
            return (
              <motion.div
                key={`${mode}-${e.user_id}`}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/40 px-4 py-3"
              >
                <span className="w-8 text-sm font-semibold text-muted-foreground">#{e.rank}</span>
                <div className="flex-1">
                  <Link href={`/profile/${e.user_id}`} className="font-medium hover:underline">
                    {e.display_name}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {t("leaderboard.accuracy")} {(e.accuracy * 100).toFixed(1)}% · {t("leaderboard.streak")} {e.streak}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="tabular-nums">
                    {e.total_points} {t("leaderboard.points")}
                  </Badge>
                  <span className="flex w-8 justify-center text-muted-foreground">
                    {delta > 0 ? (
                      <ArrowUpRight className="h-4 w-4 text-emerald-400" />
                    ) : delta < 0 ? (
                      <ArrowDownRight className="h-4 w-4 text-rose-400" />
                    ) : (
                      <Minus className="h-4 w-4" />
                    )}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {!data.length && (
          <p className="text-sm text-muted-foreground">{t("leaderboard.empty")}</p>
        )}
      </div>
    );
  };

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
      <TabsList>
        <TabsTrigger value="daily">{t("leaderboard.daily")}</TabsTrigger>
        <TabsTrigger value="weekly">{t("leaderboard.weekly")}</TabsTrigger>
        <TabsTrigger value="season">{t("leaderboard.season")}</TabsTrigger>
      </TabsList>
      <TabsContent value="daily">{renderList("daily")}</TabsContent>
      <TabsContent value="weekly">{renderList("weekly")}</TabsContent>
      <TabsContent value="season">{renderList("season")}</TabsContent>
    </Tabs>
  );
}
