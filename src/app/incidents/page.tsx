"use client";

import { IncidentCharts, TechnologyConfidencePanel } from "@/components/dashboard/dashboard-charts";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { IncidentTable } from "@/components/dashboard/incident-table";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { AffectedEntitiesPanel, AutomatedResolutionRate, FailureSummary } from "@/components/dashboard/summary-panels";
import type { DashboardData, KpiMetric } from "@/types/dashboard";

const incidentMetricKeys = [
  "total-incidents",
  "open-incidents",
  "in-progress",
  "automatically-resolved",
  "analyst-resolved",
  "closed-incidents",
];

const incidentPageMetricLabels: Record<string, string> = {
  "awaiting-confirmation": "Incidents Awaiting Confirmation",
  mtta: "MTTA (Mean Time to Acknowledge)",
  mttr: "MTTR (Mean Time to Resolve)",
};

function selectMetrics(data: DashboardData, keys: string[]): KpiMetric[] {
  return keys
    .map((key) => data.kpis.find((metric) => metric.key === key))
    .filter((metric): metric is KpiMetric => Boolean(metric))
    .map((metric) => ({ ...metric, label: incidentPageMetricLabels[metric.key] ?? metric.label }));
}

export default function IncidentsPage() {
  return (
    <DashboardView
      title="Incidents Dashboard"
      description="Real-time overview of security incidents and their status"
      showCustomerFilter
    >
      {(data) => {
        const failureMetric = data.kpis.find((metric) => metric.key === "agent-failures");
        const openIncidentCount = data.kpis.find((metric) => metric.key === "open-incidents")?.value ?? data.incidents.length;
        const totalIncidentCount = data.kpis.find((metric) => metric.key === "total-incidents")?.value ?? null;

        return (
          <>
            <section aria-label="Incident status metrics" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {selectMetrics(data, incidentMetricKeys).map((metric) => <KpiCard key={metric.key} metric={metric} />)}
            </section>

            <IncidentCharts data={data} />

            <section aria-label="Incident operations metrics" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-12">
              <AutomatedResolutionRate data={data} className="xl:col-span-2" />
              {selectMetrics(data, ["awaiting-confirmation", "mtta", "mttr"]).map((metric) => (
                <div key={metric.key} className="xl:col-span-2"><KpiCard metric={metric} /></div>
              ))}
              <TechnologyConfidencePanel data={data} className="xl:col-span-4" />
            </section>

            <section className="grid min-w-0 grid-cols-1 gap-2.5 xl:grid-cols-12">
              <div className="xl:col-span-9">
                <IncidentTable incidents={data.incidents} title="Live Incidents" count={openIncidentCount} />
              </div>
              <div className="space-y-2.5 xl:col-span-3">
                <AffectedEntitiesPanel data={data} />
                <FailureSummary metric={failureMetric} totalIncidents={totalIncidentCount} />
              </div>
            </section>
          </>
        );
      }}
    </DashboardView>
  );
}
