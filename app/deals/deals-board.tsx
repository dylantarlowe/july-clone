"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useAgency } from "../context/agency-context";
import { DealItem, DealStatus } from "../types/database-types";
import supabase from "../clients/supabase";
import { Loader2 } from "lucide-react";

type StageDefinition = {
    id: DealStatus;
    label: string;
    accentClasses: string;
};

const STAGES: StageDefinition[] = [
    {
        id: "negotiating",
        label: "Negotiating",
        accentClasses: "bg-cyan-500",
    },
    {
        id: "active",
        label: "Active",
        accentClasses: "bg-amber-500",
    },
    {
        id: "completed",
        label: "Completed",
        accentClasses: "bg-emerald-500",
    },
];

export default function DealsBoard() {
    const [deals, setDeals] = useState<DealItem[]>([]);
    const [loading, setLoading] = useState(true);
    const { agencyId } = useAgency();

    const currencyFormatter = useMemo(() => new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
    }), []);

    const dateFormatter = useMemo(() => new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    }), []);

    const formatSubDealData = (start: string | null, end: string | null, status: DealStatus) => {
        if (status === "completed") {
            return `Paid`;
        }
        if (status === "active") {
            return `Active ${dateFormatter.format(new Date(start ?? ""))}`;
        }
        if (status === "negotiating") {
            if (start) {
                return `Starting ${dateFormatter.format(new Date(start))}`;
            }
        }
        return "Schedule TBD";
    };

    useEffect(() => {
        const fetchDeals = async () => {
            setLoading(true);
            const { data, error } = await supabase.from('deals').select('*').eq('agency_id', agencyId);
            if (error) throw error;
            const normalizedDeals: DealItem[] = (data ?? []).map((deal) => ({
                ...deal,
                total_value: Number(deal.total_value ?? 0),
                creator_earnings: Number(deal.creator_earnings ?? 0),
                agency_earnings: Number(deal.agency_earnings ?? 0),
                is_paid: Boolean(deal.is_paid),
                start_date: deal.start_date ?? null,
                end_date: deal.end_date ?? null,
            }));
            setDeals(normalizedDeals);
            setLoading(false);
        };
        fetchDeals();
    }, [agencyId]);


    return (
        <main className="flex flex-1 flex-col">
            <div className="flex flex-row gap-2 justify-start items-baseline px-7 py-2">
                <p className="text-lg text-slate-700">Deals</p>
                <p className="text-sm text-slate-500">{deals.length}</p>
            </div>
            <div className="h-px w-full bg-slate-200/70"></div>
            <div className="px-6 pt-4 grid flex-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {loading ? (
                    <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200/70 bg-slate-50/60 p-6 text-center text-xs text-slate-400">
                        <Loader2 className="w-4 h-4 animate-spin" />
                    </div>
                ) : (
                    STAGES.map((stage) => {
                        const dealsForStage = deals.filter((deal: DealItem) => deal.status === stage.id);

                        return (
                            <section
                                key={stage.id}
                                className="flex flex-col gap-2 rounded-xl h-max bg-slate-100/60 p-2 pb-4 shadow-sm shadow-slate-900/5 backdrop-blur-sm"
                            >
                                <header className="flex items-start justify-between">
                                    <div className="flex flex-row gap-2 px-1 justify-center items-center">
                                        <div className={`w-2 h-2 rounded-full ${stage.accentClasses}`} />
                                        <div
                                            className={`w-fit rounded-full py-1 flex flex-row gap-1 justify-center items-center`}
                                        >
                                            <span className="text-xs font-medium tracking-wide">
                                                {stage.label}
                                            </span>
                                            <span className="text-xs text-slate-400">
                                                {dealsForStage.length > 0 && `${dealsForStage.length}`}
                                            </span>
                                        </div>
                                    </div>
                                </header>

                                <div className="flex flex-1 flex-col gap-4">
                                    {dealsForStage.map((deal) => (
                                        <article
                                            key={deal.id}
                                            className="flex flex-col gap-3 rounded-xl bg-[#fbfdfc] p-3 w-full shadow-sm shadow-slate-900/5 transition hover:shadow-md hover:shadow-slate-900/10"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex flex-col gap-1">
                                                    <span className="text-sm text-slate-800">
                                                        {deal.title}
                                                    </span>
                                                    <span className="text-xs text-slate-400">
                                                        {formatSubDealData(deal.start_date, deal.end_date, deal.status)}
                                                    </span>
                                                </div>
                                                <div className="text-sm font-medium text-slate-700">
                                                    {currencyFormatter.format(deal.total_value)}
                                                </div>
                                            </div>

                                        </article>
                                    ))}

                                    {dealsForStage.length === 0 && (
                                        <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200/70 bg-slate-50/60 p-6 text-center text-xs text-slate-400">
                                            No {stage.label.toLowerCase()} deals
                                        </div>
                                    )}
                                </div>
                            </section>
                        );
                    }))}
            </div>
        </main >
    )
}
