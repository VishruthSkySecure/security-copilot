import { ArrowRight, ExternalLink } from "lucide-react";

import { cn } from "@/lib/utils";
import type { DashboardIncident, Severity } from "@/types/dashboard";

const severityStyles: Record<Severity, string> = {
  High: "bg-red-100 text-red-700",
  Medium: "bg-amber-100 text-amber-700",
  Low: "bg-emerald-100 text-emerald-700",
  Informational: "bg-slate-100 text-slate-700",
};

const statusStyles: Record<string, string> = {
  "Awaiting Confirmation": "bg-violet-100 text-violet-700",
  "In Progress": "bg-blue-100 text-blue-700",
  "Pending Review": "bg-orange-100 text-orange-700",
  "Pending Approval": "bg-amber-100 text-amber-700",
  Completed: "bg-emerald-100 text-emerald-700",
};

interface IncidentTableProps {
  incidents: DashboardIncident[];
  title?: string;
  count?: number;
}

export function IncidentTable({
  incidents,
  title = "Live Incident Feed",
  count,
}: IncidentTableProps) {
  return (
    <section className="dashboard-card min-w-0 overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="text-sm font-semibold text-[#102044]">{title}</h2>
          {count !== undefined && (
            <span className="rounded-md bg-red-500 px-2 py-1 text-[10px] font-bold tabular-nums text-white">
              {count.toLocaleString("en-IN")}
            </span>
          )}
        </div>
        <a href="#" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#0866e9]">
          View All Incidents
          <ArrowRight className="size-4" />
        </a>
      </div>

      <div className="scrollbar-thin overflow-x-auto">
        <table className="w-full min-w-[1180px] border-collapse text-left text-xs">
          <thead className="bg-slate-50 text-[10px] text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Severity</th>
              <th className="px-3 py-3 font-semibold">Incident ID</th>
              <th className="px-3 py-3 font-semibold">Title</th>
              <th className="px-3 py-3 font-semibold">Technology</th>
              <th className="px-3 py-3 font-semibold">Status</th>
              <th className="px-3 py-3 font-semibold">Investigation Stage</th>
              <th className="px-3 py-3 font-semibold">Agent Confidence</th>
              <th className="px-3 py-3 font-semibold">Owner</th>
              <th className="px-4 py-3 font-semibold">Age</th>
              <th className="px-3 py-3 font-semibold">ServiceNow Ticket</th>
            </tr>
          </thead>
          <tbody>
            {incidents.map((incident) => (
              <tr key={incident.id} className="border-t border-slate-100 transition hover:bg-blue-50/35">
                <td className="px-4 py-3">
                  <span className={cn("inline-flex rounded px-2 py-1 text-[10px] font-bold uppercase", severityStyles[incident.severity])}>
                    {incident.severity}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-600">{incident.incidentId}</td>
                <td className="max-w-[285px] px-3 py-3 font-semibold text-[#102044]">
                  <span className="block truncate" title={incident.title}>{incident.title}</span>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                  <span className="inline-flex items-center gap-2">
                    <span className="grid size-4 place-items-center rounded text-[9px] font-bold uppercase text-[#0866e9]">
                      {incident.technology?.slice(0, 3) ?? ""}
                    </span>
                    {incident.technology ?? "N/A"}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <span className={cn("inline-flex whitespace-nowrap rounded px-2 py-1 text-[10px] font-medium", statusStyles[incident.status ?? ""] ?? "bg-slate-100 text-slate-700")}>
                    {incident.status ?? "N/A"}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-600">{incident.investigationStage ?? "N/A"}</td>
                <td className="px-3 py-3">
                  {incident.agentConfidence === null ? (
                    <span className="text-slate-400">N/A</span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="w-8 tabular-nums text-slate-600">{incident.agentConfidence}%</span>
                      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${incident.agentConfidence}%` }} />
                      </div>
                    </div>
                  )}
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-600">{incident.owner ?? "N/A"}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-500">{incident.age}</td>
                <td className="px-3 py-3">
                  {incident.serviceNowTicket ? (
                    <span className="inline-flex items-center gap-1 text-[#0866e9]">
                      {incident.serviceNowTicket}
                      <ExternalLink className="size-3" />
                    </span>
                  ) : (
                    <span className="text-slate-400">N/A</span>
                  )}
                </td>
              </tr>
            ))}
            {incidents.length === 0 && (
              <tr>
                <td colSpan={10} className="h-36 px-4 text-center text-sm text-slate-400">
                  No incidents are available for the selected time range.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
