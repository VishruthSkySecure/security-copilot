"use client";

import { useState, type ReactNode } from "react";

import { DashboardHeader } from "@/components/layout/dashboard-header";
import { MobileSidebar } from "@/components/layout/mobile-sidebar";
import { Sidebar } from "@/components/layout/sidebar";

interface AppShellProps {
  children: ReactNode;
  title: string;
  description: string;
  showCustomerFilter?: boolean;
  lastUpdatedAt: string;
  pollIntervalMs: number;
  refreshing: boolean;
  onRefresh: () => void;
}

export function AppShell({
  children,
  title,
  description,
  showCustomerFilter = false,
  lastUpdatedAt,
  pollIntervalMs,
  refreshing,
  onRefresh,
}: AppShellProps) {
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f4f7fb] lg:grid lg:grid-cols-[200px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen lg:block">
        <Sidebar />
      </aside>
      <MobileSidebar open={mobileNavigationOpen} onClose={() => setMobileNavigationOpen(false)} />

      <div className="min-w-0">
        <DashboardHeader
          title={title}
          description={description}
          showCustomerFilter={showCustomerFilter}
          lastUpdatedAt={lastUpdatedAt}
          pollIntervalMs={pollIntervalMs}
          refreshing={refreshing}
          onMenuClick={() => setMobileNavigationOpen(true)}
          onRefresh={onRefresh}
        />
        <main className="min-w-0 p-3 sm:p-4">{children}</main>
      </div>
    </div>
  );
}
