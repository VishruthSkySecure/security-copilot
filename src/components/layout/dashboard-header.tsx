"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CalendarDays,
  ChevronDown,
  LogOut,
  Menu,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
} from "lucide-react";

import { formatLastUpdated } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface DashboardHeaderProps {
  title: string;
  description: string;
  showCustomerFilter?: boolean;
  lastUpdatedAt: string;
  pollIntervalMs: number;
  refreshing: boolean;
  onMenuClick: () => void;
  onRefresh: () => void;
}

export function DashboardHeader({
  title,
  description,
  showCustomerFilter = false,
  lastUpdatedAt,
  pollIntervalMs,
  refreshing,
  onMenuClick,
  onRefresh,
}: DashboardHeaderProps) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (!profileMenuRef.current?.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setProfileMenuOpen(false);
    }

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <header className="border-b border-[#dfe6f0] bg-white px-4 py-3">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-md border border-slate-200 text-slate-700 lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold text-[#102044]">{title}</h1>
            <p className="mt-1 text-xs text-slate-500">
              {description}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 max-w-full items-center gap-2">
          <div className="scrollbar-thin flex min-w-0 items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
            <label className="flex h-11 min-w-[156px] items-center gap-2 rounded-md border border-slate-200 bg-white px-3">
              <CalendarDays className="size-4 shrink-0 text-slate-500" />
              <span className="sr-only">Time range</span>
              <select className="min-w-0 flex-1 bg-transparent text-xs font-medium text-[#102044] outline-none">
                <option>Last 24 Hours</option>
                <option>Last 7 Days</option>
                <option>Last 30 Days</option>
              </select>
            </label>
            <label className="flex h-11 min-w-[140px] flex-col justify-center rounded-md border border-slate-200 bg-white px-3">
              <span className="text-[8px] font-medium text-slate-500">Business Unit</span>
              <select className="w-full bg-transparent text-xs font-semibold text-[#102044] outline-none">
                <option>All</option>
                <option>Lending</option>
                <option>Insurance</option>
              </select>
            </label>
            {showCustomerFilter && (
              <label className="flex h-11 min-w-[140px] flex-col justify-center rounded-md border border-slate-200 bg-white px-3">
                <span className="text-[8px] font-medium text-slate-500">Customer / BU</span>
                <select className="w-full bg-transparent text-xs font-semibold text-[#102044] outline-none">
                  <option>All</option>
                </select>
              </label>
            )}
            <span className="hidden whitespace-nowrap text-[10px] text-slate-500 2xl:block">
              Auto refresh {Math.round(pollIntervalMs / 1000)}s - Updated {formatLastUpdated(lastUpdatedAt)}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              className="hidden h-11 shrink-0 items-center gap-2 rounded-md border border-slate-100 bg-white px-4 text-xs font-semibold text-[#102044] shadow-sm transition hover:bg-slate-50 md:inline-flex"
            >
              <SlidersHorizontal className="size-4 text-[#102044]" />
              Filters
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="grid size-11 shrink-0 place-items-center rounded-md border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
              title="Refresh dashboard"
            >
              <RefreshCw className={cn("size-4", refreshing && "animate-spin")} />
            </button>
            <button
              type="button"
              className="relative grid size-11 shrink-0 place-items-center rounded-md border border-slate-200 text-slate-600 transition hover:bg-slate-50"
              aria-label="Notifications"
            >
              <Bell className="size-5" />
            </button>
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((current) => !current)}
                className="flex h-11 items-center gap-2 rounded-md border border-slate-200 bg-white px-1.5 text-left transition hover:border-slate-300 hover:bg-slate-50 sm:px-2.5"
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
              >
                <span className="grid size-7 place-items-center rounded-full bg-[#0e3f88] text-white">
                  <UserRound className="size-4" />
                </span>
                <span className="hidden pr-1 text-xs leading-4 sm:block">
                  <strong className="block text-[#102044]">Analyst R</strong>
                  <span className="text-slate-500">SOC Tier 1</span>
                </span>
                <ChevronDown
                  className={cn(
                    "hidden size-3.5 text-slate-400 transition-transform sm:block",
                    profileMenuOpen && "rotate-180",
                  )}
                />
              </button>

              {profileMenuOpen && (
                <div
                  className="absolute right-0 top-12 z-50 w-[260px] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl shadow-slate-900/10"
                  role="menu"
                >
                  <div className="border-b border-slate-100 p-4">
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#0e3f88] text-white">
                        <UserRound className="size-5" />
                      </span>
                      <div className="min-w-0">
                        <strong className="block truncate text-sm text-[#102044]">Analyst R</strong>
                        <span className="block truncate text-xs text-slate-500">analyst.r@bajaj.com</span>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-2 rounded-md bg-emerald-50 px-2.5 py-2 text-xs font-medium text-emerald-700">
                      <ShieldCheck className="size-4" />
                      SOC Tier 1 - Active session
                    </div>
                  </div>

                  <div className="p-2">
                    <Link
                      href="/login"
                      onClick={() => setProfileMenuOpen(false)}
                      role="menuitem"
                      className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut className="size-4" />
                      Log out
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

    </header>
  );
}
