"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import type { EventType } from "@/domain/types";
import { useLocale } from "@/components/providers/locale-provider";

const EVENT_TYPES: { value: EventType; label: string }[] = [
  { value: "goal", label: "Goal" },
  { value: "shot", label: "Shot" },
  { value: "danger", label: "Danger moment" },
  { value: "penalty", label: "Penalty" },
  { value: "foul", label: "Foul" },
  { value: "save", label: "Save" },
  { value: "kill", label: "Kill" },
  { value: "team_fight", label: "Team fight" },
  { value: "objective", label: "Objective" },
];

export function PredictionModal({
  open,
  onOpenChange,
  clockMs,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  clockMs: number;
  onSubmit: (eventType: EventType) => Promise<void>;
}) {
  const { t } = useLocale();
  const [type, setType] = React.useState<EventType>("danger");
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit() {
    setLoading(true);
    try {
      await onSubmit(type);
      toast({
        title: t("prediction.locked"),
        description: `${t("prediction.lockedDesc")} ${type} @ ${clockMs}ms.`,
        variant: "success",
      });
      onOpenChange(false);
    } catch (e: unknown) {
      toast({
        title: t("prediction.saveFail"),
        description: e instanceof Error ? e.message : t("prediction.unknown"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("prediction.title")}</DialogTitle>
          <DialogDescription>
            {t("prediction.desc")} ({clockMs}ms)
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>{t("prediction.eventType")}</Label>
            <Select value={type} onValueChange={(v) => setType(v as EventType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EVENT_TYPES.map((e) => (
                  <SelectItem key={e.value} value={e.value}>
                    {e.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("prediction.cancel")}
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("prediction.lock")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
