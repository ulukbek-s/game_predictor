"use client";

import { motion } from "framer-motion";
import { Activity, Cpu, Radar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { EventDetection } from "@/domain/types";
import { useLocale } from "@/components/providers/locale-provider";

export function AiDetectionPanel({ detections }: { detections: EventDetection[] }) {
  const { t } = useLocale();
  const sorted = [...detections].sort((a, b) => b.match_time_ms - a.match_time_ms).slice(0, 6);

  return (
    <Card className="border-violet-500/30 bg-violet-500/5">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Cpu className="h-4 w-4 text-violet-300" />
            {t("detection.title")}
          </CardTitle>
          <Badge variant="ai">{t("detection.badge")}</Badge>
        </div>
        <CardDescription>
          {t("detection.pipeline")}: <span className="text-foreground">demo_simulated</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-3 rounded-lg border border-violet-500/20 bg-background/40 p-3 text-xs">
          <Radar className="h-4 w-4 text-violet-300" />
          <div className="flex-1 space-y-1">
            <p className="font-medium">{t("detection.fusion")}</p>
            <Progress value={72} className="h-1.5" />
            <p className="text-muted-foreground">{t("detection.latency")}</p>
          </div>
          <Activity className="h-4 w-4 animate-pulse text-emerald-400" />
        </div>
        <div className="space-y-2">
          {sorted.map((d) => (
            <motion.div
              key={d.id}
              initial={{ opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: 0 }}
              className="rounded-lg border border-border/60 bg-card/60 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">{d.label}</p>
                <Badge variant="secondary">{(Number(d.confidence) * 100).toFixed(0)}%</Badge>
              </div>
              <Progress value={Number(d.confidence) * 100} className="mt-2 h-1.5" />
              <p className="mt-2 text-xs text-muted-foreground">{d.explanation}</p>
              <p className="mt-1 text-[10px] text-muted-foreground">
                t={d.match_time_ms}ms · {d.pipeline_status}
              </p>
            </motion.div>
          ))}
          {!sorted.length && (
            <p className="text-sm text-muted-foreground">{t("detection.waiting")}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
