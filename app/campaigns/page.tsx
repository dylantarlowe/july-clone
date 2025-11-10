"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

import supabase from "../clients/supabase";
import { useAgency } from "../context/agency-context";
import { BrandLogo } from "../components/brand-logo";
import { useRouter } from "next/navigation";
import { usePortal } from "../context/portal-context";
import { useBrand } from "../context/brand-context";
import BrandNavbar from "../components/brand-navbar";
import AgencyNavbar from "../components/agency-navbar";

const formatDate = (isoDate: string | null) =>
    isoDate
        ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(isoDate))
        : "TBD";

export type SupabaseCampaignRow = {
    id: string;
    agency_id: string;
    brand_id: string | null;
    title: string;
    description: string | null;
    start_date: string | null;
    end_date: string | null;
    budget: number | string | null;
    target_market: string | null;
    viewership_goal: number | string | null;
    brand: { name: string | null } | { name: string | null }[] | null;
};

type CampaignWithBrandName = SupabaseCampaignRow & { brand_name: string | null };

const extractBrandName = (brand: SupabaseCampaignRow["brand"]) => {
    if (Array.isArray(brand)) {
        return brand[0]?.name ?? null;
    }
    return brand?.name ?? null;
};

export default function CampaignsPage() {
    const { agencyId } = useAgency();
    const { brandId } = useBrand();
    const { portal } = usePortal();
    const [campaigns, setCampaigns] = useState<CampaignWithBrandName[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();


    useEffect(() => {
        const fetchCampaigns = async () => {
            setLoading(true);

            const filterColumn = portal === "brand" ? "brand_id" : "agency_id";
            const filterValue = portal === "brand" ? brandId : agencyId;

            if (!filterValue) {
                setCampaigns([]);
                setError("Missing identifier for campaigns fetch.");
                setLoading(false);
                return;
            }

            const { data, error } = await supabase
                .from("campaigns")
                .select(`
                    id,
                    agency_id,
                    brand_id,
                    title,
                    description,
                    start_date,
                    end_date,
                    budget,
                    target_market,
                    viewership_goal,
                    brand:brand_id ( name )
                `)
                .eq(filterColumn, filterValue)
                .order("title", { ascending: true });

            if (error) {
                console.error(error);
                setCampaigns([]);
                setError(error.message);
                setLoading(false);
                return;
            }

            const normalizedCampaigns = ((data ?? []) as SupabaseCampaignRow[]).map((campaign) => ({
                ...campaign,
                brand_name: extractBrandName(campaign.brand),
            }));

            setCampaigns(normalizedCampaigns);
            setLoading(false);
        };

        fetchCampaigns();
    }, [agencyId, brandId, portal]);

    return (
        <div
            className="flex min-h-screen bg-[#fbfdfc] text-slate-900"
            style={{ fontFamily: '"Test Sohne Buch", sans-serif' }}
        >
            {portal === "brand" ? <BrandNavbar activeId="campaigns" /> : <AgencyNavbar activeId="campaigns" />}
            <main className="flex flex-1 flex-col">
                <div className="flex flex-row gap-2 justify-start items-baseline px-7 py-2">
                    <p className="text-lg text-slate-700">Campaigns</p>
                    <p className="text-sm text-slate-500">{campaigns.length}</p>
                </div>
                <div className="h-px w-full bg-slate-200/70"></div>
                {loading ? (
                    <div className="flex flex-1 items-center justify-center">
                        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
                    </div>
                ) : (
                    <section className="px-20 py-10 grid flex-1 gap-8 md:grid-cols-1 xl:grid-cols-2">
                        {campaigns.map((campaign) => (
                            <article
                                key={campaign.id}
                                onClick={() => router.push(`/campaigns/${campaign.id}`)}
                                className="rounded-xl h-min cursor-pointer gap-4 flex flex-col border border-slate-200/70 bg-white/70 p-10 shadow-sm shadow-slate-900/5 backdrop-blur transition hover:shadow-md hover:shadow-slate-900/10"
                            >
                                {/* put logo of brand on top and centered */}
                                <div className="flex justify-center">
                                    <BrandLogo brand={campaign.brand_name!} logo_url={undefined} size="large" />
                                </div>
                                <div className="flex flex-col gap-1 items-center">
                                    <h2 className="text-lg text-slate-800 text-center">{campaign.title}</h2>
                                    <p className="text-xs text-slate-400 text-center">{formatDate(campaign.start_date)} &ndash; {formatDate(campaign.end_date)}</p>
                                    <p className="text-sm text-slate-500 text-center w-4/5 mx-auto">{campaign.description}</p>
                                </div>
                            </article>
                        ))}

                        {campaigns.length === 0 && (
                            <div className="col-span-full flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200/70 bg-slate-50/60 p-6 text-center text-xs text-slate-400">
                                No campaigns yet
                            </div>
                        )}
                    </section>
                )}
            </main>
        </div>

    );
}

