"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BellRing,
  Bot,
  FileBarChart,
  LayoutDashboard,
  ListTodo,
  SearchCheck,
  Settings,
  ShieldEllipsis,
  TicketCheck,
  Wrench,
} from "lucide-react";

import { BrandMark } from "@/components/layout/brand-mark";
import { cn } from "@/lib/utils";

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { label: "Incidents", icon: BellRing, href: "/incidents" },
  { label: "Investigations", icon: SearchCheck, href: "/investigations" },
  { label: "Remediation", icon: Wrench },
  { label: "My Tasks", icon: ListTodo },
  { label: "ServiceNow", icon: TicketCheck },
  { label: "Reports", icon: FileBarChart },
  { label: "Threat Intelligence", icon: ShieldEllipsis },
  { label: "Copilot Agents", icon: Bot },
  { label: "Settings", icon: Settings },
];

interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const pathname = usePathname();

  return (
    <div className="flex h-full min-h-0 flex-col bg-[linear-gradient(180deg,#07336f_0%,#05285c_55%,#031d45_100%)] text-white">
      <div className="flex h-[76px] shrink-0 items-center border-b border-white/10 px-5">
        <BrandMark inverse />
      </div>

      <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        <div className="space-y-1">
          {navigation.map(({ label, icon: Icon, href }) => {
            const active = pathname === href;
            const className = cn(
              "flex h-11 w-full items-center gap-3 rounded-md px-3 text-left text-[13px] font-medium transition",
              active
                ? "bg-[#0866e9] text-white shadow-md shadow-blue-950/20"
                : "text-blue-50/85 hover:bg-white/8 hover:text-white",
              !href && "cursor-default opacity-70",
            );
            const content = (
              <>
                <Icon className="size-[19px] shrink-0" />
                <span className="min-w-0 flex-1 truncate">{label}</span>
              </>
            );

            return href ? (
              <Link key={label} href={href} onClick={onNavigate} className={className}>
                {content}
              </Link>
            ) : (
              <div key={label} className={className} aria-disabled="true">
                {content}
              </div>
            );
          })}
        </div>
      </nav>

      {/* <div className="shrink-0 border-t border-white/10 p-3">
        <button
          type="button"
          className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm text-blue-100/80 transition hover:bg-white/8 hover:text-white"
        >
          <ChevronsLeft className="size-5" />
          Collapse
        </button>
      </div> */}
    </div>
  );
}
