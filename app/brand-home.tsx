"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

import supabase from "./clients/supabase";
import { BrandLogo } from "./components/brand-logo";
import { useBrand } from "./context/brand-context";
import { useRouter } from "next/navigation";

type SupabaseBrandRow = {
    id: string;
    name: string | null;
    logo_url: string | null;
    website: string | null;
    industry: string | null;
    description: string | null;
};

type SupabaseCampaignRow = {
    id: string;
    title: string;
    description: string | null;
    start_date: string | null;
    end_date: string | null;
    budget: number | string | null;
};

const formatDateRange = (start: string | null, end: string | null) => {
    if (!start && !end) return "Timing TBA";
    const formatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
    const startLabel = start ? formatter.format(new Date(start)) : "TBA";
    const endLabel = end ? formatter.format(new Date(end)) : "TBA";
    return `${startLabel} – ${endLabel}`;
};

export default function BrandHome() {
    const { brandId, brandName } = useBrand();
    const [brand, setBrand] = useState<SupabaseBrandRow | null>(null);
    const [campaigns, setCampaigns] = useState<SupabaseCampaignRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    useEffect(() => {
        const fetchBrandSnapshot = async () => {
            if (!brandId) {
                setError("Brand context is missing an ID.");
                setBrand(null);
                setCampaigns([]);
                setLoading(false);
                return;
            }

            setLoading(true);

            const [brandResult, campaignsResult] = await Promise.all([
                supabase
                    .from("brands")
                    .select("id, name, website")
                    .eq("id", brandId)
                    .maybeSingle(),
                supabase
                    .from("campaigns")
                    .select("id, title, description, start_date, end_date, budget")
                    .eq("brand_id", brandId)
                    .order("start_date", { ascending: false }),
            ]);

            if (brandResult.error) {
                console.error(brandResult.error);
            }

            if (campaignsResult.error) {
                console.error(campaignsResult.error);
            }

            if (brandResult.error && campaignsResult.error) {
                setError("Unable to load brand overview.");
                setBrand(null);
                setCampaigns([]);
                setLoading(false);
                return;
            }

            setBrand((brandResult.data as SupabaseBrandRow | null) ?? null);
            setCampaigns((campaignsResult.data as SupabaseCampaignRow[] | null) ?? []);
            setError(null);
            setLoading(false);
        };

        fetchBrandSnapshot();
    }, [brandId]);

    const stats = useMemo(() => {
        const totalBudget = campaigns.reduce((sum, campaign) => sum + Number(campaign.budget ?? 0), 0);
        const today = new Date();
        const activeCount = campaigns.filter((campaign) => {
            if (!campaign.start_date && !campaign.end_date) return false;
            const start = campaign.start_date ? new Date(campaign.start_date) : undefined;
            const end = campaign.end_date ? new Date(campaign.end_date) : undefined;
            if (start && end) return start <= today && today <= end;
            if (start && !end) return start <= today;
            if (!start && end) return today <= end;
            return false;
        }).length;
        const upcomingCount = campaigns.filter((campaign) => {
            if (!campaign.start_date) return false;
            return new Date(campaign.start_date) > today;
        }).length;

        return {
            totalBudget,
            activeCount,
            upcomingCount,
        };
    }, [campaigns]);

    if (loading) {
        return (
            <main className="flex flex-1 items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
            </main>
        );
    }

    if (error) {
        return (
            <main className="flex flex-1 items-center justify-center">
                <p className="text-sm text-slate-500">{error}</p>
            </main>
        );
    }

    const displayName = brand?.name ?? brandName;

    return (
        <main className="flex flex-1 flex-col gap-6 px-10 py-8">
            <section className="flex flex-col gap-4 rounded-xl border border-slate-200/80 bg-white/70 p-8 shadow-sm shadow-slate-900/5">
                <div className="flex items-center gap-4">
                    <BrandLogo brand={displayName} logo_url={undefined} size="medium" />
                    <div className="flex flex-col gap-1">
                        <h1 className="text-xl font-semibold text-slate-800">{displayName}</h1>
                        {brand?.website && (
                            <Link
                                href={brand.website.startsWith("http") ? brand.website : `https://${brand.website}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-slate-500 hover:text-slate-700"
                            >
                                {brand.website}
                            </Link>
                        )}
                    </div>
                </div>
            </section>

            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <article className="rounded-xl border border-slate-200/80 bg-white/70 p-6 shadow-sm shadow-slate-900/5">
                    <p className="text-xs uppercase tracking-wide text-slate-400">Active Campaigns</p>
                    <p className="mt-2 text-2xl font-semibold text-slate-800">{stats.activeCount}</p>
                    <p className="mt-1 text-xs text-slate-500">Currently live across all channels.</p>
                </article>
                <article className="rounded-xl border border-slate-200/80 bg-white/70 p-6 shadow-sm shadow-slate-900/5">
                    <p className="text-xs uppercase tracking-wide text-slate-400">Upcoming Campaigns</p>
                    <p className="mt-2 text-2xl font-semibold text-slate-800">{stats.upcomingCount}</p>
                    <p className="mt-1 text-xs text-slate-500">Scheduled launches over the next few weeks.</p>
                </article>
                <article className="rounded-xl border border-slate-200/80 bg-white/70 p-6 shadow-sm shadow-slate-900/5">
                    <p className="text-xs uppercase tracking-wide text-slate-400">Total Managed Budget</p>
                    <p className="mt-2 text-2xl font-semibold text-slate-800">
                        {new Intl.NumberFormat("en-US", {
                            style: "currency",
                            currency: "USD",
                            maximumFractionDigits: 0,
                        }).format(stats.totalBudget)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Aggregated across all brand campaigns.</p>
                </article>
                <article className="rounded-xl border border-slate-200/80 bg-white/70 p-6 shadow-sm shadow-slate-900/5">
                    <p className="text-xs uppercase tracking-wide text-slate-400">Campaign Count</p>
                    <p className="mt-2 text-2xl font-semibold text-slate-800">{campaigns.length}</p>
                    <p className="mt-1 text-xs text-slate-500">Includes in-flight, planned, and archived work.</p>
                </article>
            </section>

            <section className="flex flex-col gap-4">
                <div className="flex items-baseline justify-start gap-2">
                    <h2 className="text-sm font-semibold text-slate-800">Recent Campaigns</h2>
                    <span className="text-xs text-slate-400">{campaigns.length}</span>
                </div>

                {campaigns.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200/70 bg-slate-50/60 p-8 text-center text-xs text-slate-400">
                        No campaigns for this brand yet.
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                        {campaigns.slice(0, 4).map((campaign) => (
                            <article
                                key={campaign.id}
                                onClick={() => router.push(`/campaigns/${campaign.id}`)}
                                className="flex flex-col gap-3 rounded-xl border border-slate-200/70 bg-white/70 p-6 shadow-sm shadow-slate-900/5 cursor-pointer hover:bg-white/80 transition-colors"
                            >
                                <div className="flex flex-col gap-1">
                                    <h3 className="text-sm font-semibold text-slate-800">{campaign.title}</h3>
                                    <p className="text-xs text-slate-400">{formatDateRange(campaign.start_date, campaign.end_date)}</p>
                                </div>
                                {campaign.description && <p className="text-xs text-slate-500 line-clamp-3">{campaign.description}</p>}
                                <p className="text-sm font-bold text-slate-600">
                                    {new Intl.NumberFormat("en-US", {
                                        style: "currency",
                                        currency: "USD",
                                        maximumFractionDigits: 0,
                                    }).format(Number(campaign.budget ?? 0))} <span className="text-xs text-slate-500">budget</span>
                                </p>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}


