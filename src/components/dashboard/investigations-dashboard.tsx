"use client";

import type { ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Filter,
  ScanSearch,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { DashboardData, DistributionItem, KpiMetric } from "@/types/dashboard";

const pipelineStages = [
  { name: "Data Collection", icon: Database, color: "#2563eb" },
  { name: "Enrichment", icon: Filter, color: "#7c3aed" },
  { name: "Analysis", icon: ScanSearch, color: "#f97316" },
  { name: "Classification", icon: ShieldCheck, color: "#eab308" },
  { name: "Pending Review", icon: UserCheck, color: "#14b8a6" },
  { name: "Completed", icon: CheckCircle2, color: "#22a35a" },
];

const summaryStages = [
  { label: "Under Investigation", kpi: "open-incidents", color: "#2563eb" },
  { label: "Awaiting Enrichment", stage: "Enrichment", color: "#7c3aed" },
  { label: "Awaiting Classification", stage: "Classification", color: "#f97316" },
  { label: "Pending Review", stage: "Pending Review", color: "#14b8a6" },
  { label: "Awaiting Confirmation", kpi: "awaiting-confirmation", color: "#0866e9" },
  { label: "Completed", kpi: "closed-incidents", color: "#22a35a" },
];

function Panel({ title, className = "", children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <section className={`dashboard-card min-w-0 p-3.5 ${className}`}>
      <h2 className="mb-3 text-xs font-semibold text-[#102044]">{title}</h2>
      {children}
    </section>
  );
}

function EmptyPanel({ title, className = "" }: { title: string; className?: string }) {
  return (
    <Panel title={title} className={className}>
      <div className="grid min-h-[194px] place-items-center text-center">
        <div>
          <p className="text-[11px] font-medium text-slate-400">No data available</p>
        </div>
      </div>
    </Panel>
  );
}

function stageValue(data: DashboardData, stageName: string): number | null {
  if (data.investigationStages.length === 0) return null;
  const normalizedName = stageName.toLowerCase();
  return data.investigationStages
    .filter((item) => item.name.toLowerCase().includes(normalizedName))
    .reduce((sum, item) => sum + item.value, 0);
}

function pipelineStageValue(data: DashboardData, stageName: string): number | null {
  if (stageName === "Completed") {
    return data.kpis.find((metric) => metric.key === "closed-incidents")?.value ?? stageValue(data, stageName);
  }

  return stageValue(data, stageName);
}

function PipelineSummary({ data }: { data: DashboardData }) {
  const values = pipelineStages.map((stage) => pipelineStageValue(data, stage.name));
  const total = values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
  const completed = values[pipelineStages.length - 1] ?? 0;
  const completionPercent = total > 0 ? Math.round((completed / total) * 100) : null;

  return (
    <Panel title="Investigation Pipeline" className="xl:col-span-7">
      <div className="scrollbar-thin overflow-x-auto pb-2">
        <div className="relative grid min-w-[680px] grid-cols-6 gap-3 pt-3">
          <div className="absolute left-[8%] right-[8%] top-8 border-t-2 border-dashed border-slate-300" />
          {pipelineStages.map(({ name, icon: Icon, color }, index) => (
            <div key={name} className="relative z-10 text-center">
              <span className="mx-auto grid size-11 place-items-center rounded-full border-4 border-white text-white shadow-sm" style={{ backgroundColor: color }}>
                <Icon className="size-5" />
              </span>
              <p className="mt-2 text-[11px] font-medium text-slate-600">{name}</p>
              <strong className="mt-2 block text-xl tabular-nums text-[#102044]">{values[index] ?? "N/A"}</strong>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-[#0866e9]" style={{ width: `${completionPercent ?? 0}%` }} />
        </div>
        <strong className="whitespace-nowrap text-xs text-[#102044]">
          {completionPercent === null ? "N/A" : `${completionPercent}% completed`}
        </strong>
      </div>
    </Panel>
  );
}

function InvestigationTrend({ data }: { data: DashboardData }) {
  return (
    <Panel title="Investigation Trend" className="xl:col-span-3">
      <div className="h-[210px] min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data.investigationTrend} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
            <CartesianGrid stroke="#e8edf5" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="time" tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
            <Tooltip />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 10 }} />
            <Line type="monotone" dataKey="received" name="Received" stroke="#0866e9" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="completed" name="Completed" stroke="#22a35a" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="backlog" name="Backlog" stroke="#7c3aed" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

function TimingTrend({ data }: { data: DashboardData }) {
  return (
    <Panel title="MTTA & MTTR Trend" className="xl:col-span-4">
      <div className="h-[210px] min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data.timingTrend} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
            <CartesianGrid stroke="#e8edf5" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="time" tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 10, fill: "#64748b" }} tickLine={false} axisLine={false} />
            <Tooltip />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 10 }} />
            <Line type="monotone" dataKey="mttaMinutes" name="MTTA (minutes)" stroke="#0866e9" strokeWidth={2} connectNulls dot={false} />
            <Line type="monotone" dataKey="mttrHours" name="MTTR (hours)" stroke="#22a35a" strokeWidth={2} connectNulls dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

function ConfidenceDistribution({ items }: { items: DistributionItem[] }) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  return (
    <Panel title="Agent Confidence Score Distribution" className="xl:col-span-3">
      {total === 0 ? (
        <div className="grid h-[210px] place-items-center text-[11px] text-slate-400">No confidence data available</div>
      ) : (
        <div className="grid h-[210px] grid-cols-[1fr_1.15fr] items-center gap-2">
          <div className="relative h-[190px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={items} dataKey="value" innerRadius="58%" outerRadius="82%" stroke="none">
                  {items.map((item) => <Cell key={item.name} fill={item.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
              <strong className="text-2xl tabular-nums text-[#102044]">{total}</strong>
              <span className="text-[10px] text-slate-500">Executions</span>
            </div>
          </div>
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.name} className="flex items-center gap-2 text-xs">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="min-w-0 flex-1 text-slate-600">{item.name}</span>
                <strong className="tabular-nums text-[#102044]">{item.value}</strong>
              </div>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}

function FailurePanel({ metric }: { metric: KpiMetric | undefined }) {
  return (
    <Panel title="Agent Execution Failures" className="xl:col-span-2">
      <div className="flex min-h-[210px] flex-col justify-center">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-lg bg-red-50 text-red-600">
            <AlertTriangle className="size-6" />
          </span>
          <strong className="text-4xl tabular-nums text-[#102044]">{metric?.value ?? "N/A"}</strong>
        </div>
        <p className="mt-4 text-xs text-slate-500">Failed or errored agent executions in the selected range.</p>
      </div>
    </Panel>
  );
}

function StageSeverity({ data }: { data: DashboardData }) {
  const stages = data.stageBySeverity.slice(0, 6);
  const rows = [
    { key: "high" as const, label: "High", color: "bg-red-50 text-red-700" },
    { key: "medium" as const, label: "Medium", color: "bg-amber-50 text-amber-700" },
    { key: "low" as const, label: "Low", color: "bg-emerald-50 text-emerald-700" },
  ];

  return (
    <Panel title="Investigation Stage by Severity" className="xl:col-span-4">
      {stages.length === 0 ? (
        <div className="grid min-h-[220px] place-items-center text-sm text-slate-400">No stage data available</div>
      ) : (
        <div className="scrollbar-thin overflow-x-auto">
          <div className="min-w-[560px]">
            <div className="grid grid-cols-[72px_repeat(6,minmax(70px,1fr))] gap-1 text-center text-[9px] text-slate-500">
              <span />
              {stages.map((item) => <span key={item.stage} className="truncate px-1" title={item.stage}>{item.stage}</span>)}
            </div>
            <div className="mt-2 space-y-1">
              {rows.map((row) => (
                <div key={row.key} className="grid grid-cols-[72px_repeat(6,minmax(70px,1fr))] gap-1 text-center text-xs">
                  <span className="self-center text-left font-medium text-slate-600">{row.label}</span>
                  {stages.map((item) => (
                    <span key={item.stage} className={`rounded px-2 py-4 font-semibold ${row.color}`}>{item[row.key]}</span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}

function InvestigationBacklog({ data }: { data: DashboardData }) {
  const incidents = data.incidents.filter((incident) => incident.status !== "Completed");

  return (
    <section className="dashboard-card min-w-0 overflow-hidden xl:col-span-6">
      <div className="border-b border-slate-200 px-3.5 py-3">
        <h2 className="text-xs font-semibold text-[#102044]">Investigation Backlog</h2>
        <p className="mt-1 text-[10px] text-slate-500">Open incidents moving through the investigation pipeline</p>
      </div>
      <div className="scrollbar-thin overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-[10px]">
          <thead className="bg-slate-50 text-[9px] uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2.5 font-semibold">Incident ID</th>
              <th className="px-3 py-2.5 font-semibold">Title</th>
              <th className="px-3 py-2.5 font-semibold">Stage</th>
              <th className="px-3 py-2.5 font-semibold">Age</th>
              <th className="px-3 py-2.5 font-semibold">Confidence</th>
              <th className="px-3 py-2.5 font-semibold">Owner</th>
            </tr>
          </thead>
          <tbody>
            {incidents.map((incident) => (
              <tr key={incident.id} className="border-t border-slate-100">
                <td className="whitespace-nowrap px-3 py-2.5 font-medium text-slate-600">{incident.incidentId}</td>
                <td className="max-w-[210px] px-3 py-2.5 font-semibold text-[#102044]"><span className="block truncate">{incident.title}</span></td>
                <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">{incident.investigationStage ?? "N/A"}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-slate-500">{incident.age}</td>
                <td className="px-3 py-2.5 text-slate-600">{incident.agentConfidence === null ? "N/A" : `${incident.agentConfidence}%`}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">{incident.owner ?? "N/A"}</td>
              </tr>
            ))}
            {incidents.length === 0 && (
              <tr><td colSpan={6} className="h-40 px-3 text-center text-xs text-slate-400">No investigation backlog is available.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function InvestigationsDashboard({ data }: { data: DashboardData }) {
  const failureMetric = data.kpis.find((metric) => metric.key === "agent-failures");

  return (
    <>
      <section aria-label="Investigation stages" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {summaryStages.map(({ label, stage, kpi, color }) => {
          const value = stage
            ? stageValue(data, stage)
            : data.kpis.find((metric) => metric.key === kpi)?.value ?? null;
          return (
            <article key={label} className="dashboard-card min-h-[108px] p-3">
              <div className="flex items-center gap-3">
                <span className="size-3 rounded-full" style={{ backgroundColor: color }} />
                <p className="text-[11px] font-medium text-slate-600">{label}</p>
              </div>
              <strong className="mt-4 block text-[22px] tabular-nums text-[#102044]">{value ?? "N/A"}</strong>
            </article>
          );
        })}
      </section>

      <div className="grid min-w-0 grid-cols-1 gap-2.5 xl:grid-cols-12">
        <PipelineSummary data={data} />
        <InvestigationTrend data={data} />
        <EmptyPanel title="Top Investigation Insights" className="xl:col-span-2" />
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-2.5 xl:grid-cols-12">
        <TimingTrend data={data} />
        <EmptyPanel title="Investigation by Technology / Category" className="xl:col-span-3" />
        <ConfidenceDistribution items={data.confidenceDistribution} />
        <FailurePanel metric={failureMetric} />
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-2.5 xl:grid-cols-12">
        <InvestigationBacklog data={data} />
        <StageSeverity data={data} />
        <EmptyPanel title="ServiceNow Status Overview" className="xl:col-span-2" />
      </div>
    </>
  );
}
