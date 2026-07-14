import { AppWindow, CloudCog, Network, UsersRound } from "lucide-react";

import { formatNumber, formatPercent } from "@/lib/formatters";
import type { DashboardData, RankedItem } from "@/types/dashboard";

type RankingIcon = typeof UsersRound;

export function RankingCard({
  title,
  items,
  icon: Icon,
  className = "",
}: {
  title: string;
  items: RankedItem[];
  icon: RankingIcon;
  className?: string;
}) {
  const highestCount = Math.max(...items.map((item) => item.count), 1);

  return (
    <section className={`dashboard-card min-w-0 p-3.5 ${className}`}>
      <div className="mb-3 flex items-center gap-2">
        <Icon className="size-4 text-[#0866e9]" />
        <h2 className="text-xs font-semibold text-[#102044]">{title}</h2>
      </div>
      <div className="space-y-2.5">
        {items.length === 0 ? (
          <p className="grid min-h-[132px] place-items-center text-center text-[11px] text-slate-400">No data available</p>
        ) : items.slice(0, 5).map((item) => (
          <div key={item.name} className="min-w-0">
            <div className="mb-1 flex items-center justify-between gap-3 text-[10px]">
              <span className="min-w-0 truncate text-slate-600" title={item.name}>{item.name}</span>
              <strong className="shrink-0 tabular-nums text-[#102044]">{formatNumber(item.count)}</strong>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-[#0866e9]" style={{ width: `${Math.max(10, (item.count / highestCount) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function TechnologyCard({ data, className = "" }: { data: DashboardData; className?: string }) {
  const highestCount = Math.max(...data.technologies.map((item) => item.count), 1);

  return (
    <section className={`dashboard-card min-w-0 p-3.5 ${className}`}>
      <div className="mb-3 flex items-center gap-2">
        <CloudCog className="size-4 text-[#0866e9]" />
        <h2 className="text-xs font-semibold text-[#102044]">Incidents by Technology / Category</h2>
      </div>
      <div className="space-y-2.5">
        {data.technologies.length === 0 ? (
          <p className="grid min-h-[132px] place-items-center text-center text-[11px] text-slate-400">No data available</p>
        ) : data.technologies.slice(0, 6).map((item) => (
          <div key={item.name} className="grid grid-cols-[58px_minmax(50px,1fr)_auto] items-center gap-2 text-[10px]">
            <span className="truncate text-slate-600">{item.name}</span>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-[#2563eb]" style={{ width: `${Math.max(10, (item.count / highestCount) * 100)}%` }} />
            </div>
            <strong className="whitespace-nowrap tabular-nums text-[#102044]">
              {formatNumber(item.count)} <span className="font-normal text-slate-400">({formatPercent(item.percentage)})</span>
            </strong>
          </div>
        ))}
      </div>
    </section>
  );
}

export function TopEntities({ data }: { data: DashboardData }) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-2.5 md:grid-cols-2 2xl:grid-cols-4">
      <TechnologyCard data={data} />
      <RankingCard title="Top Affected Users" items={data.topUsers} icon={UsersRound} />
      <RankingCard title="Top Malicious IP Addresses" items={data.topIpAddresses} icon={Network} />
      <RankingCard title="Top Affected Applications" items={data.topApplications} icon={AppWindow} />
    </div>
  );
}
