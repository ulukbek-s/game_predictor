"use client";

import { cn } from "@/lib/utils";

export function LiveIndicator({
  status = "live",
  className,
}: {
  status?: "live" | "scheduled" | "offline";
  className?: string;
}) {
  const color =
    status === "live"
      ? "bg-emerald-500 shadow-emerald-500/50"
      : status === "scheduled"
        ? "bg-amber-400 shadow-amber-400/40"
        : "bg-muted-foreground/50";

  return (
    <span className={cn("inline-flex items-center gap-2 text-xs font-medium text-muted-foreground", className)}>
      <span className="relative flex h-2 w-2">
        {status === "live" && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        )}
        <span className={cn("relative inline-flex h-2 w-2 rounded-full", color)} />
      </span>
      {status === "live" ? "LIVE" : status === "scheduled" ? "UPCOMING" : "OFFLINE"}
    </span>
  );
}
