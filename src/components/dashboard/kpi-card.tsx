import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  CircleGauge,
  Clock3,
  FolderClock,
  LockKeyhole,
  ShieldAlert,
  ShieldCheck,
  TimerReset,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import { formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { KpiMetric, MetricTone } from "@/types/dashboard";

const toneClasses: Record<MetricTone, { icon: string; surface: string }> = {
  blue: { icon: "text-blue-600", surface: "bg-blue-50" },
  red: { icon: "text-red-600", surface: "bg-red-50" },
  amber: { icon: "text-amber-600", surface: "bg-amber-50" },
  green: { icon: "text-emerald-600", surface: "bg-emerald-50" },
  purple: { icon: "text-violet-600", surface: "bg-violet-50" },
};

const metricIcons = {
  "total-incidents": ShieldAlert,
  "open-incidents": FolderClock,
  "copilot-analyzed": Bot,
  "in-progress": CircleGauge,
  "closed-incidents": CheckCircle2,
  "high-severity": AlertTriangle,
  "medium-severity": ShieldAlert,
  "low-severity": ShieldCheck,
  "automatically-resolved": CheckCircle2,
  "analyst-resolved": CheckCircle2,
  "awaiting-confirmation": FolderClock,
  "copilot-submitted": ShieldCheck,
  "pending-agent-executions": LockKeyhole,
  mtta: Clock3,
  mttr: TimerReset,
  "agent-confidence": ShieldCheck,
  "agent-failures": AlertTriangle,
};

interface KpiCardProps {
  metric: KpiMetric;
}

export function KpiCard({ metric }: KpiCardProps) {
  const Icon = metricIcons[metric.key as keyof typeof metricIcons] ?? ShieldAlert;
  const TrendIcon = metric.changeDirection === "up" ? TrendingUp : TrendingDown;
  const tone = toneClasses[metric.tone];

  return (
    <article className="dashboard-card flex h-full min-h-[108px] min-w-0 flex-col justify-between p-3">
      <div className="flex min-w-0 items-start gap-3">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", tone.surface, tone.icon)}>
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="min-h-7 text-[11px] font-medium leading-4 text-slate-600">{metric.label}</p>
          <p className="truncate text-[22px] font-bold tabular-nums text-[#102044]">
            {metric.displayValue ?? (metric.value === null ? "N/A" : formatNumber(metric.value))}
          </p>
        </div>
      </div>
      {metric.value !== null && <div
        className={cn(
          "mt-2 flex items-center gap-1 text-[10px] font-semibold",
          metric.changeIsPositive ? "text-emerald-600" : "text-red-600",
        )}
      >
        <TrendIcon className="size-3.5" />
        <span>{metric.changePercent}%</span>
        <span className="font-normal text-slate-500">vs yesterday</span>
      </div>}
    </article>
  );
}
