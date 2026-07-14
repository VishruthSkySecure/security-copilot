"use client";

import { DashboardView } from "@/components/dashboard/dashboard-view";
import { InvestigationsDashboard } from "@/components/dashboard/investigations-dashboard";

export default function InvestigationsPage() {
  return (
    <DashboardView
      title="Investigations Dashboard"
      description="End-to-end view of investigation pipeline and incident handling"
      showCustomerFilter
    >
      {(data) => <InvestigationsDashboard data={data} />}
    </DashboardView>
  );
}
