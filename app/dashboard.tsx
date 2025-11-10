"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { AgencyCreatorEarning } from "./types/database-types";
import supabase from "./clients/supabase";
import { useAgency } from "./context/agency-context";
import { TasksPanel } from "./components/tasks-panel";

export default function Dashboard() {
  const { agencyId } = useAgency();
  const [agencyCreatorEarnings, setAgencyCreatorEarnings] = useState<AgencyCreatorEarning[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDeals = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .rpc('get_agency_creator_deals', { agency_id: agencyId });
      if (error) throw error;
      console.log(data);
      setLoading(false);
      setAgencyCreatorEarnings(data);
    };
    fetchDeals();
  }, [agencyId]);

  const currencyFormatter = useMemo(() => new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }), []);

  const totalRevenue = useMemo(() => {
    return agencyCreatorEarnings.reduce((acc, earning) => acc + Number(earning.total_deal_value), 0);
  }, [agencyCreatorEarnings]);

  return (
    <main className="flex flex-1 flex-col px-10 py-8">
      <div className="grid flex-1 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200/80 overflow-hidden">
            <div className="px-6 pt-6 pb-4">
              <p className="font-['Test Sohne Buch'] text-xs text-slate-500">2025 Revenue</p>
              <h2 className="font-['Test Sohne Kraftig'] text-2xl font-bold text-slate-700">
                {currencyFormatter.format(totalRevenue)}
              </h2>
            </div>
            <div className="h-44 w-full">
              <Image
                src="/graphics/revenue-sparkline.svg"
                alt="Sparkline showing revenue trend"
                width={400}
                height={160}
                className="h-full w-full object-cover"
                priority
              />
            </div>
          </div>
          <TasksPanel />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[16px] text-slate-700">
            <thead className="text-[14px] tracking-wide text-slate-500 border-b border-slate-200/80">
              <tr>
                <th className="pb-2 text-left font-normal">Talent</th>
                <th className="pb-2 text-left font-normal">Deals</th>
                <th className="pb-2 text-right font-normal">Total Deal Value</th>
                <th className="pb-2 text-right font-normal">Agency Earnings</th>
                <th className="pb-2 text-right font-normal">Talent Earnings</th>
              </tr>
            </thead>
            <tbody className="[&_td]:py-2 [&_tr:not(:last-child)]:border-b [&_tr:not(:last-child)]:border-slate-200/80">
              {agencyCreatorEarnings.map((creatorDeals) => (
                <tr
                  key={creatorDeals.creator_name}
                  className="text-slate-500"
                >
                  <td className="w-[45%]">
                    <div className="flex items-center gap-3">
                      <span
                        className="grid h-6 w-6 place-items-center rounded-full text-[10px] text-slate-900"
                        style={{
                          background: `linear-gradient(135deg, hsl(${creatorDeals.avatar_hue} 70% 88%), hsl(${creatorDeals.avatar_hue} 75% 72%))`,
                        }}
                      >
                        {creatorDeals.avatar_initials}
                      </span>
                      {creatorDeals.creator_name}
                    </div>
                  </td>
                  <td className="text-left tabular-nums">{creatorDeals.deals}</td>
                  <td className="whitespace-nowrap text-right tabular-nums">
                    {currencyFormatter.format(Number(creatorDeals.total_deal_value))}
                  </td>
                  <td className="whitespace-nowrap text-right tabular-nums text-slate-600">
                    {currencyFormatter.format(Number(creatorDeals.agency_earnings))}
                  </td>
                  <td className="whitespace-nowrap text-right tabular-nums">
                    {currencyFormatter.format(Number(creatorDeals.creator_earnings))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}

