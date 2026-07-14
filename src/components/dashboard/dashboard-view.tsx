"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AlertCircle, DatabaseZap, RefreshCw } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { dataSourceConfig } from "@/config/data-source";
import { getDashboardData } from "@/lib/api";
import type { DashboardData } from "@/types/dashboard";

interface DashboardViewProps {
  title: string;
  description: string;
  showCustomerFilter?: boolean;
  children: (data: DashboardData) => ReactNode;
}

function LoadingState() {
  return (
    <div className="animate-pulse space-y-3" aria-label="Loading dashboard">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="h-[126px] rounded-lg border border-slate-200 bg-white p-4">
            <div className="h-9 w-9 rounded-lg bg-slate-100" />
            <div className="mt-3 h-4 w-2/3 rounded bg-slate-100" />
            <div className="mt-2 h-6 w-1/2 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="h-[320px] rounded-lg border border-slate-200 bg-white" />
    </div>
  );
}

export function DashboardView({ title, description, showCustomerFilter = false, children }: DashboardViewProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const requestInFlight = useRef(false);

  const loadDashboard = useCallback(async () => {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setRefreshing(true);

    try {
      setData(await getDashboardData());
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to load dashboard data.");
    } finally {
      requestInFlight.current = false;
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
    const intervalId = window.setInterval(() => void loadDashboard(), dataSourceConfig.pollIntervalMs);
    return () => window.clearInterval(intervalId);
  }, [loadDashboard]);

  return (
    <AppShell
      title={title}
      description={description}
      showCustomerFilter={showCustomerFilter}
      lastUpdatedAt={data?.lastUpdatedAt ?? ""}
      pollIntervalMs={dataSourceConfig.pollIntervalMs}
      refreshing={refreshing}
      onRefresh={() => void loadDashboard()}
    >
      {error && !data ? (
        <div className="dashboard-card mx-auto flex min-h-[360px] max-w-xl flex-col items-center justify-center p-8 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-red-50 text-red-600">
            <AlertCircle className="size-6" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-[#102044]">Dashboard data is unavailable</h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">{error}</p>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-md bg-[#0866e9] px-4 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <RefreshCw className="size-4" />
            Try again
          </button>
        </div>
      ) : !data ? (
        <LoadingState />
      ) : (
        <div className="space-y-2.5">
          {(error || dataSourceConfig.mode === "mock") && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {error ? (
              <p className="inline-flex items-center gap-2 text-xs text-amber-700">
                <AlertCircle className="size-4" />
                Refresh failed. Showing the latest available data.
              </p>
              ) : <span />}
              {dataSourceConfig.mode === "mock" && (
              <span className="inline-flex items-center gap-1.5 rounded border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                <DatabaseZap className="size-3.5" />
                Demo data
              </span>
              )}
            </div>
          )}
          {children(data)}
        </div>
      )}
    </AppShell>
  );
}
