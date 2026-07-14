import { dataSourceConfig } from "@/config/data-source";
import { mockDashboardData } from "@/data/mock-dashboard";
import type { DashboardData } from "@/types/dashboard";

interface DashboardRequestOptions {
  signal?: AbortSignal;
}

export async function getDashboardData(
  options: DashboardRequestOptions = {},
): Promise<DashboardData> {
  if (dataSourceConfig.mode === "mock") {
    return {
      ...mockDashboardData,
      lastUpdatedAt: new Date().toISOString(),
    };
  }

  const response = await fetch(`${dataSourceConfig.apiBaseUrl}/dashboard`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error(`Dashboard request failed with status ${response.status}`);
  }

  const payload = (await response.json()) as Partial<DashboardData>;

  // Keep newly introduced panels stable while an older backend process is being restarted.
  return {
    lastUpdatedAt: payload.lastUpdatedAt ?? new Date().toISOString(),
    kpis: payload.kpis ?? [],
    incidentsOverTime: payload.incidentsOverTime ?? [],
    severityDistribution: payload.severityDistribution ?? [],
    classificationDistribution: payload.classificationDistribution ?? [],
    investigationStages: payload.investigationStages ?? [],
    investigationTrend: payload.investigationTrend ?? [],
    timingTrend: payload.timingTrend ?? [],
    confidenceDistribution: payload.confidenceDistribution ?? [],
    stageBySeverity: payload.stageBySeverity ?? [],
    technologies: payload.technologies ?? [],
    topUsers: payload.topUsers ?? [],
    topIpAddresses: payload.topIpAddresses ?? [],
    topApplications: payload.topApplications ?? [],
    incidents: payload.incidents ?? [],
  };
}
