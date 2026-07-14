"use client";

import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { DashboardData, DistributionItem } from "@/types/dashboard";

export function DashboardPanel({
  title,
  className = "",
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`dashboard-card min-w-0 p-3.5 ${className}`}>
      <h2 className="mb-2.5 text-xs font-semibold text-[#102044]">{title}</h2>
      {children}
    </section>
  );
}

export function EmptyDashboardPanel({
  title,
  className = "",
  height = "min-h-[112px]",
}: {
  title: string;
  className?: string;
  height?: string;
}) {
  return (
    <DashboardPanel title={title} className={className}>
      <div className={`grid place-items-center text-center ${height}`}>
        <p className="text-[11px] text-slate-400">No data available</p>
      </div>
    </DashboardPanel>
  );
}

export function DonutPanel({
  title,
  data,
  totalLabel,
  className = "",
  compact = false,
  centerTotal,
  legendDenominator,
}: {
  title: string;
  data: DistributionItem[];
  totalLabel: string;
  className?: string;
  compact?: boolean;
  centerTotal?: number;
  legendDenominator?: number;
}) {
  const total = centerTotal ?? data.reduce((sum, item) => sum + item.value, 0);
  const denominator = legendDenominator ?? total;

  return (
    <DashboardPanel title={title} className={className}>
      <div className={`grid grid-cols-[minmax(120px,0.95fr)_minmax(110px,1.05fr)] items-center gap-1 ${compact ? "h-[146px]" : "h-[210px]"}`}>
        <div className={`relative min-w-0 ${compact ? "h-[130px]" : "h-[174px]"}`}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="82%" stroke="none">
                {data.map((item) => <Cell key={item.name} fill={item.color} />)}
              </Pie>
              <Tooltip formatter={(value) => Number(value).toLocaleString("en-IN")} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
            <strong className="text-xl tabular-nums text-[#102044]">{total.toLocaleString("en-IN")}</strong>
            <span className="text-[9px] text-slate-500">{totalLabel}</span>
          </div>
        </div>
        <div className="space-y-2.5">
          {data.map((item) => (
            <div key={item.name} className="flex min-w-0 items-center gap-2 text-[10px]">
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="min-w-0 flex-1 truncate text-slate-600">{item.name}</span>
              <strong className="whitespace-nowrap tabular-nums text-[#102044]">
                {item.value.toLocaleString("en-IN")} ({denominator === 0 ? "0" : ((item.value / denominator) * 100).toFixed(1)}%)
              </strong>
            </div>
          ))}
        </div>
      </div>
    </DashboardPanel>
  );
}

const technologyColors = ["#0866e9", "#7c3aed", "#4f9b86", "#3f9b70", "#f59e0b", "#f5a623"];

export function TechnologyConfidencePanel({ data, className = "" }: { data: DashboardData; className?: string }) {
  const totalIncidents = data.kpis.find((metric) => metric.key === "total-incidents")?.value ?? 0;
  const chartData = data.technologies.map((item, index) => ({
    name: item.name,
    value: item.count,
    percentage: item.percentage,
    color: technologyColors[index % technologyColors.length],
  }));

  return (
    <DashboardPanel title="Avg Agent Confidence Score" className={className}>
      <div className="grid h-[154px] grid-cols-[minmax(104px,0.9fr)_minmax(120px,1.1fr)] items-center gap-2">
        <div className="relative h-[132px] min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={chartData} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="84%" stroke="none">
                {chartData.map((item) => <Cell key={item.name} fill={item.color} />)}
              </Pie>
              <Tooltip formatter={(value) => Number(value).toLocaleString("en-IN")} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
            <strong className="text-xl tabular-nums text-[#102044]">{totalIncidents.toLocaleString("en-IN")}</strong>
            <span className="text-[9px] text-slate-500">Total</span>
          </div>
        </div>
        <div className="space-y-1.5">
          {chartData.map((item) => (
            <div key={item.name} className="grid grid-cols-[10px_minmax(48px,1fr)_auto] items-center gap-2 text-[10px]">
              <span className="size-2 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="truncate text-slate-600">{item.name}</span>
              <strong className="whitespace-nowrap tabular-nums text-[#102044]">
                {item.percentage.toFixed(1)}% ({item.value.toLocaleString("en-IN")})
              </strong>
            </div>
          ))}
        </div>
      </div>
    </DashboardPanel>
  );
}

export function ConfidenceGaugePanel({ data, className = "", compact = false }: { data: DashboardData; className?: string; compact?: boolean }) {
  const confidence = data.kpis.find((metric) => metric.key === "agent-confidence")?.value ?? null;
  const chartData = [{ name: "Confidence", value: confidence ?? 0, fill: "#0866e9" }];

  return (
    <DashboardPanel title="Agent Confidence Score" className={className}>
      <div className={`relative ${compact ? "h-[146px]" : "h-[210px]"}`}>
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart innerRadius="68%" outerRadius="92%" data={chartData} startAngle={180} endAngle={0} cy="69%">
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
            <RadialBar dataKey="value" background={{ fill: "#e8edf5" }} cornerRadius={6} />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-x-0 bottom-8 text-center">
          <strong className="block text-3xl font-bold tabular-nums text-[#102044]">
            {confidence === null ? "N/A" : `${confidence}%`}
          </strong>
          <span className="text-[10px] text-slate-500">Average confidence</span>
        </div>
      </div>
    </DashboardPanel>
  );
}

export function StageBarPanel({ data, className = "", compact = false }: { data: DashboardData; className?: string; compact?: boolean }) {
  return (
    <DashboardPanel title="Investigation Stage" className={className}>
      <div className={`min-w-0 ${compact ? "h-[146px]" : "h-[210px]"}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.investigationStages} layout="vertical" margin={{ top: 0, right: 16, left: 10, bottom: 0 }}>
            <CartesianGrid stroke="#e8edf5" strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 9, fill: "#64748b" }} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="name" width={88} tick={{ fontSize: 9, fill: "#475569" }} tickLine={false} axisLine={false} />
            <Tooltip />
            <Bar dataKey="value" radius={[0, 3, 3, 0]}>
              {data.investigationStages.map((item) => <Cell key={item.name} fill={item.color} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </DashboardPanel>
  );
}

export function IncidentTrendPanel({ data, className = "" }: { data: DashboardData; className?: string }) {
  return (
    <DashboardPanel title="Incidents Over Time" className={className}>
      <div className="h-[210px] min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data.incidentsOverTime} margin={{ top: 8, right: 10, left: -22, bottom: 0 }}>
            <CartesianGrid stroke="#e8edf5" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="time" tick={{ fontSize: 9, fill: "#64748b" }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 9, fill: "#64748b" }} tickLine={false} axisLine={false} />
            <Tooltip />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 9 }} />
            <Line type="monotone" dataKey="total" name="Total" stroke="#0866e9" strokeWidth={2.2} dot={{ r: 1.5 }} />
            <Line type="monotone" dataKey="high" name="High" stroke="#ef4444" strokeWidth={1.8} dot={{ r: 1.5 }} />
            <Line type="monotone" dataKey="medium" name="Medium" stroke="#f59e0b" strokeWidth={1.8} dot={{ r: 1.5 }} />
            <Line type="monotone" dataKey="low" name="Low" stroke="#22a35a" strokeWidth={1.8} dot={{ r: 1.5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </DashboardPanel>
  );
}

export function OverviewCharts({ data }: { data: DashboardData }) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-2.5 xl:grid-cols-12">
      <DonutPanel title="Severity Distribution" data={data.severityDistribution} totalLabel="Total" className="xl:col-span-3" compact />
      <DonutPanel title="True Positive vs False Positive" data={data.classificationDistribution} totalLabel="Classified" className="xl:col-span-3" compact />
      <ConfidenceGaugePanel data={data} className="xl:col-span-2" compact />
      <StageBarPanel data={data} className="xl:col-span-4" compact />
    </div>
  );
}

export function IncidentCharts({ data }: { data: DashboardData }) {
  const totalIncidents = data.kpis.find((metric) => metric.key === "total-incidents")?.value ?? undefined;
  const classifiedData = data.classificationDistribution.filter((item) => item.name !== "Unclassified");
  const classifiedTotal = classifiedData.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-2.5 xl:grid-cols-12">
      <IncidentTrendPanel data={data} className="xl:col-span-5" />
      <DonutPanel title="Incidents by Severity" data={data.severityDistribution} totalLabel="Total" className="xl:col-span-3" centerTotal={totalIncidents} />
      <DonutPanel
        title="True Positive vs False Positive"
        data={classifiedData}
        totalLabel="Total"
        className="xl:col-span-4"
        centerTotal={totalIncidents}
        legendDenominator={classifiedTotal}
      />
    </div>
  );
}
