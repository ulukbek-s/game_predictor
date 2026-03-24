"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";

export type TimelineMarker = {
  id: string;
  match_time_ms: number;
  kind: "event" | "ai" | "prediction";
  label: string;
  color?: string;
};

export function EventTimeline({
  clockMs,
  durationMs,
  markers,
  highlightMs,
}: {
  clockMs: number;
  durationMs: number;
  markers: TimelineMarker[];
  highlightMs?: number | null;
}) {
  const { t } = useLocale();
  const progress = Math.min(1, clockMs / Math.max(durationMs, 1));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{t("timeline.title")}</span>
        <span className="tabular-nums">
          {Math.floor(clockMs / 60000)}:{String(Math.floor((clockMs % 60000) / 1000)).padStart(2, "0")}
        </span>
      </div>
      <div className="relative h-3 w-full overflow-hidden rounded-full bg-secondary">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-primary to-accent"
          animate={{ width: `${progress * 100}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
        />
        {markers.map((m) => {
          const left = Math.min(100, (m.match_time_ms / Math.max(durationMs, 1)) * 100);
          return (
            <motion.span
              key={m.id}
              layout
              title={m.label}
              className={cn(
                "absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background shadow-md",
                m.kind === "ai" && "bg-violet-400",
                m.kind === "event" && "bg-emerald-400",
                m.kind === "prediction" && "bg-amber-400"
              )}
              style={{ left: `${left}%` }}
            />
          );
        })}
        {highlightMs != null && (
          <span
            className="pointer-events-none absolute inset-y-0 w-6 -translate-x-1/2 rounded-full bg-primary/25 blur-md"
            style={{ left: `${Math.min(100, (highlightMs / Math.max(durationMs, 1)) * 100)}%` }}
          />
        )}
      </div>
      <div className="flex flex-wrap gap-2 text-[10px] uppercase tracking-wide text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> {t("timeline.feed")}
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-violet-400" /> {t("timeline.aiDemo")}
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-amber-400" /> {t("timeline.you")}
        </span>
      </div>
    </div>
  );
}
