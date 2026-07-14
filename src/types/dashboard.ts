export type Severity = "High" | "Medium" | "Low" | "Informational";

export type MetricTone = "blue" | "red" | "amber" | "green" | "purple";

export interface KpiMetric {
  key: string;
  label: string;
  value: number | null;
  displayValue?: string;
  changePercent: number;
  changeDirection: "up" | "down";
  changeIsPositive: boolean;
  tone: MetricTone;
}

export interface IncidentTrendPoint {
  time: string;
  total: number;
  high: number;
  medium: number;
  low: number;
}

export interface DistributionItem {
  name: string;
  value: number;
  color: string;
}

export interface RankedItem {
  name: string;
  count: number;
  riskScore?: number;
}

export interface TechnologyItem extends RankedItem {
  percentage: number;
}

export interface DashboardIncident {
  id: string;
  incidentId: string;
  title: string;
  severity: Severity;
  technology: string | null;
  status: string | null;
  investigationStage: string | null;
  agentConfidence: number | null;
  owner: string | null;
  serviceNowTicket?: string | null;
  age: string;
}

export interface InvestigationTrendPoint {
  time: string;
  received: number;
  completed: number;
  backlog: number;
}

export interface TimingTrendPoint {
  time: string;
  mttaMinutes: number | null;
  mttrHours: number | null;
}

export interface StageSeverityItem {
  stage: string;
  high: number;
  medium: number;
  low: number;
  informational: number;
}

export interface DashboardData {
  lastUpdatedAt: string;
  kpis: KpiMetric[];
  incidentsOverTime: IncidentTrendPoint[];
  severityDistribution: DistributionItem[];
  classificationDistribution: DistributionItem[];
  investigationStages: DistributionItem[];
  investigationTrend: InvestigationTrendPoint[];
  timingTrend: TimingTrendPoint[];
  confidenceDistribution: DistributionItem[];
  stageBySeverity: StageSeverityItem[];
  technologies: TechnologyItem[];
  topUsers: RankedItem[];
  topIpAddresses: RankedItem[];
  topApplications: RankedItem[];
  incidents: DashboardIncident[];
}
