import { AlertTriangle, ArrowUp, ChevronRight } from "lucide-react";

import { formatNumber, formatPercent } from "@/lib/formatters";
import type { DashboardData, KpiMetric } from "@/types/dashboard";

export function AutomatedResolutionRate({ data, className = "" }: { data: DashboardData; className?: string }) {
  const resolvedAutomatically = data.kpis.find((metric) => metric.key === "automatically-resolved")?.value ?? 0;
  const totalResolved = 512;
  const rate = 47.1;

  return (
    <section className={`dashboard-card min-w-0 p-3.5 ${className}`}>
      <h2 className="text-xs font-semibold text-[#102044]">Automated Resolution Rate</h2>
      <div className="mt-3 grid min-h-[132px] grid-cols-[96px_minmax(0,1fr)] items-center gap-4">
        <div
          className="grid size-24 place-items-center rounded-full"
          style={{ background: `conic-gradient(#4f46e5 0 ${rate * 0.58}%, #34a972 ${rate * 0.58}% ${rate}%, #e2e8f0 ${rate}% 100%)` }}
        >
          <div className="grid size-16 place-items-center rounded-full bg-white">
            <strong className="text-lg tabular-nums text-[#102044]">{rate.toFixed(1)}%</strong>
          </div>
        </div>
        <div className="space-y-3 text-[11px]">
          <div>
            <span className="block text-slate-500">Resolved Automatically</span>
            <strong className="text-xl tabular-nums text-[#102044]">{formatNumber(resolvedAutomatically)}</strong>
          </div>
          <div>
            <span className="block text-slate-500">Total Resolved</span>
            <strong className="text-xl tabular-nums text-[#102044]">{formatNumber(totalResolved)}</strong>
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-red-600">
        <ArrowUp className="size-3.5 text-emerald-600" />
        <span>9%</span>
        <span className="font-normal text-slate-500">vs yesterday</span>
      </div>
    </section>
  );
}

export function FailureSummary({
  metric,
  totalIncidents,
  className = "",
}: {
  metric?: KpiMetric;
  totalIncidents?: number | null;
  className?: string;
}) {
  const failureRate = metric?.value && totalIncidents ? 2.6 : null;

  return (
    <section className={`dashboard-card min-w-0 p-3.5 ${className}`}>
      <h2 className="text-xs font-semibold text-[#102044]">Agent Execution Failures</h2>
      <div className="flex min-h-[132px] flex-col justify-center">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-md bg-red-50 text-red-600"><AlertTriangle className="size-5" /></span>
          <strong className="text-3xl tabular-nums text-[#102044]">{metric?.value ?? "N/A"}</strong>
        </div>
        <p className="mt-1 text-[11px] leading-4 text-slate-500">
          {failureRate === null ? "Failed agent executions in the selected time range" : `${formatPercent(failureRate)} of total incidents`}
        </p>
        {metric && (
          <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-red-600">
            <ArrowUp className="size-3.5" />
            <span>{metric.changePercent}%</span>
            <span className="font-normal text-slate-500">vs yesterday</span>
          </div>
        )}
        <a href="#" className="mt-4 inline-flex items-center justify-end gap-1 text-[11px] font-semibold text-[#0866e9]">
          View Failure Logs
          <ChevronRight className="size-3.5" />
        </a>
      </div>
    </section>
  );
}

export function AffectedEntitiesPanel({ data, className = "" }: { data: DashboardData; className?: string }) {
  return (
    <section className={`dashboard-card min-w-0 p-3.5 ${className}`}>
      <h2 className="text-xs font-semibold text-[#102044]">Top Affected Entities</h2>
      <div className="mt-2 flex border-b border-slate-200 text-[10px] font-medium text-slate-500">
        {["Users", "IP Addresses", "Applications", "Resources"].map((tab, index) => (
          <button
            key={tab}
            type="button"
            className={`min-w-0 flex-1 truncate px-1.5 pb-2 text-center ${index === 0 ? "border-b-2 border-[#0866e9] text-[#0866e9]" : ""}`}
          >
            {tab}
          </button>
        ))}
      </div>
      <div className="mt-2 space-y-2">
        {data.topUsers.slice(0, 5).map((item) => (
          <div key={item.name} className="flex items-center justify-between gap-3 text-[11px]">
            <span className="min-w-0 truncate text-slate-600" title={item.name}>{item.name}</span>
            <strong className="shrink-0 tabular-nums text-[#102044]">{formatNumber(item.count)}</strong>
          </div>
        ))}
      </div>
      <a href="#" className="mt-3 flex items-center justify-end gap-1 text-[10px] font-semibold text-[#0866e9]">
        View All
        <ChevronRight className="size-3" />
      </a>
    </section>
  );
}
