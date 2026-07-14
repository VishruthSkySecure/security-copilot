"use client";

import { AppWindow, Network, UsersRound } from "lucide-react";

import { EmptyDashboardPanel, OverviewCharts } from "@/components/dashboard/dashboard-charts";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { IncidentTable } from "@/components/dashboard/incident-table";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { FailureSummary } from "@/components/dashboard/summary-panels";
import { RankingCard, TechnologyCard } from "@/components/dashboard/top-entities";
import type { DashboardData, KpiMetric } from "@/types/dashboard";

const overviewMetricKeys = [
  "total-incidents",
  "copilot-analyzed",
  "high-severity",
  "medium-severity",
  "low-severity",
  "automatically-resolved",
  "awaiting-confirmation",
];

const dashboardLabels: Record<string, string> = {
  "total-incidents": "Total Incidents Received",
  "automatically-resolved": "Automatically Resolved",
  "awaiting-confirmation": "Awaiting Human Confirmation",
};

function selectMetrics(data: DashboardData, keys: string[]): KpiMetric[] {
  return keys
    .map((key) => data.kpis.find((metric) => metric.key === key))
    .filter((metric): metric is KpiMetric => Boolean(metric))
    .map((metric) => ({ ...metric, label: dashboardLabels[metric.key] ?? metric.label }));
}

export default function DashboardPage() {
  return (
    <DashboardView title="SOC Analyst Dashboard" description="Real-time overview of security incidents and operations">
      {(data) => {
        const failureMetric = data.kpis.find((metric) => metric.key === "agent-failures");
        return (
          <>
            <section aria-label="SOC overview metrics" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7">
              {selectMetrics(data, overviewMetricKeys).map((metric) => <KpiCard key={metric.key} metric={metric} />)}
            </section>

            <OverviewCharts data={data} />

            <section aria-label="Response timing and workflow" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-12">
              <div className="xl:col-span-2"><KpiCard metric={selectMetrics(data, ["mtta"])[0]} /></div>
              <div className="xl:col-span-2"><KpiCard metric={selectMetrics(data, ["mttr"])[0]} /></div>
              <EmptyDashboardPanel title="ServiceNow Approval Status" className="xl:col-span-3" height="min-h-[62px]" />
              <EmptyDashboardPanel title="Remediation Status" className="xl:col-span-5" height="min-h-[62px]" />
            </section>

            <section aria-label="Affected entities and technologies" className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-12">
              <TechnologyCard data={data} className="xl:col-span-3" />
              <RankingCard title="Top Affected Users" items={data.topUsers} icon={UsersRound} className="xl:col-span-2" />
              <RankingCard title="Top Malicious IP Addresses" items={data.topIpAddresses} icon={Network} className="xl:col-span-2" />
              <RankingCard title="Top Affected Applications" items={data.topApplications} icon={AppWindow} className="xl:col-span-2" />
              <FailureSummary metric={failureMetric} className="xl:col-span-3" />
            </section>

            <IncidentTable incidents={data.incidents} />
          </>
        );
      }}
    </DashboardView>
  );
}
