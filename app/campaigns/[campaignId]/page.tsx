"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import supabase from "../../clients/supabase";
import { SupabaseCampaignRow } from "../page";
import { TasksPanel } from "../../components/tasks-panel";
import { BrandLogo } from "@/app/components/brand-logo";
import { BanknotesIcon, GlobeAltIcon, UserGroupIcon, CurrencyDollarIcon, PhotoIcon } from "@heroicons/react/24/outline";
import { usePortal } from "@/app/context/portal-context";
import BrandNavbar from "@/app/components/brand-navbar";
import AgencyNavbar from "@/app/components/agency-navbar";


const formatDate = (isoDate: string | null) =>
    isoDate
        ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(isoDate))
        : "TBD";

const extractBrandName = (brand: SupabaseCampaignRow["brand"]) => {
    if (Array.isArray(brand)) {
        return brand[0]?.name ?? null;
    }
    return brand?.name ?? null;
};

const currencyFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
});

const estimatedViewsFromPlatform = (creator: DealCreator | null) => {
    if (!creator?.reach) return 0;

    const parsed = Number(String(creator.reach).replace(/[^0-9.]/g, ""));
    return Number.isFinite(parsed) ? parsed * 0.7 : 0;
};

type CampaignWithBrandName = SupabaseCampaignRow & { brand_name: string | null };

type DealCreator = {
    id: string;
    name: string;
    avatar_initials: string;
    avatar_hue: number;
    reach: string | null;
    avg_engagement: string | null;
    primary_platform: string | null;
};

type CampaignDealRow = {
    id: string;
    title: string;
    status: string;
    total_value: number | string | null;
    creator_earnings: number | string | null;
    agency_earnings: number | string | null;
    is_paid: boolean | null;
    start_date: string | null;
    end_date: string | null;
    created_at: string;
    creator: DealCreator | null;
};

type SupabaseCampaignDealRow = {
    id: string;
    title: string;
    status: string;
    total_value: number | string | null;
    creator_earnings: number | string | null;
    agency_earnings: number | string | null;
    is_paid: boolean | null;
    start_date: string | null;
    end_date: string | null;
    created_at: string;
    creator: DealCreator | DealCreator[] | null;
};

type Post = {
    id: string;
    platform: string;
    views: number;
    comments: number;
    engagementRate: number | null;
    createdAt: string;
    creatorName: string;
    dealTitle: string;
    price: number;
    dealId: string;
};

type SupabasePostRow = {
    id: string;
    platform: string;
    views: number | null;
    comments: number | null;
    engagement_rate: number | null;
    created_at: string;
    price?: number | null;
    creator: { name: string | null } | { name: string | null }[] | null;
    deal: { id: string | null; title: string | null } | { id: string | null; title: string | null }[] | null;
};

export default function CampaignDetailPage() {
    const params = useParams<{ campaignId: string }>();
    const campaignId = params?.campaignId;
    const { portal } = usePortal();

    const [campaign, setCampaign] = useState<CampaignWithBrandName | null>(null);
    const [deals, setDeals] = useState<CampaignDealRow[]>([]);
    const [loadingCampaign, setLoadingCampaign] = useState(true);
    const [loadingDeals, setLoadingDeals] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [posts, setPosts] = useState<Post[]>([]);
    const router = useRouter();

    // caclulate total spent on campaign
    const totalSpent = useMemo(() => {
        return deals.reduce((sum, deal) => sum + Number(deal.total_value ?? 0), 0);
    }, [deals]);

    const creatorsSummary = useMemo(() => {
        const map = new Map<string, { creator: DealCreator; posts: number; estimatedViews: number }>();

        deals.forEach((deal) => {
            const creator = deal.creator;
            if (!creator) return;

            const estimatedViews = estimatedViewsFromPlatform(creator);
            const existing = map.get(creator.id);
            if (existing) {
                existing.posts += 1;
                existing.estimatedViews += estimatedViews;
            } else {
                map.set(creator.id, { creator, posts: 1, estimatedViews });
            }
        });

        return Array.from(map.values());
    }, [deals]);

    useEffect(() => {
        if (!campaignId) return;

        const fetchCampaign = async () => {
            setLoadingCampaign(true);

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
                .eq("id", campaignId)
                .maybeSingle();

            if (error) {
                console.error(error);
                setError(error.message);
                setCampaign(null);
                setLoadingCampaign(false);
                return;
            }

            if (!data) {
                setCampaign(null);
                setLoadingCampaign(false);
                return;
            }

            const normalizedCampaign: CampaignWithBrandName = {
                ...(data as SupabaseCampaignRow),
                brand_name: extractBrandName((data as SupabaseCampaignRow).brand),
            };

            setCampaign(normalizedCampaign);
            setLoadingCampaign(false);
        };

        fetchCampaign();
    }, [campaignId]);

    useEffect(() => {
        if (!campaignId) return;

        const fetchDeals = async () => {
            setLoadingDeals(true);

            const { data, error } = await supabase
                .from("deals")
                .select(`
                    id,
                    title,
                    status,
                    total_value,
                    creator_earnings,
                    agency_earnings,
                    is_paid,
                    start_date,
                    end_date,
                    created_at,
                    creator:creator_id (
                        id,
                        name,
                        avatar_initials,
                        avatar_hue,
                        reach,
                        avg_engagement,
                        primary_platform
                    )
                `)
                .eq("campaign_id", campaignId)
                .order("created_at", { ascending: false });

            if (error) {
                console.error(error);
                setDeals([]);
                setLoadingDeals(false);
                return;
            }

            const rows = (Array.isArray(data) ? data : []) as SupabaseCampaignDealRow[];
            const normalizedDeals: CampaignDealRow[] = rows.map((deal) => {
                const creator = Array.isArray(deal.creator)
                    ? (deal.creator[0] ?? null)
                    : (deal.creator ?? null);

                return {
                    id: deal.id,
                    title: deal.title,
                    status: deal.status,
                    total_value: deal.total_value,
                    creator_earnings: deal.creator_earnings,
                    agency_earnings: deal.agency_earnings,
                    is_paid: deal.is_paid,
                    start_date: deal.start_date,
                    end_date: deal.end_date,
                    created_at: deal.created_at,
                    creator: creator as DealCreator | null,
                };
            });

            setDeals(normalizedDeals);
            setLoadingDeals(false);
        };

        fetchDeals();
    }, [campaignId]);


    useEffect(() => {
        if (!campaignId) return;

        const fetchRecentPosts = async () => {
            const { data, error } = await supabase
                .from("posts")
                .select(`
                    id,
                    platform,
                    views,
                    comments,
                    price,
                    engagement_rate,
                    created_at,
                    creator:creator_id ( name ),
                    deal:deal_id ( id, title )
                `)
                .eq("campaign_id", campaignId)
                .order("created_at", { ascending: false });

            if (error) {
                console.error(error);
                setPosts([]);
                return;
            }

            const rows = Array.isArray(data) ? (data as SupabasePostRow[]) : [];
            const normalizedPosts: Post[] = rows.map((row) => {
                const creator = Array.isArray(row.creator) ? row.creator[0] : row.creator;
                const deal = Array.isArray(row.deal) ? row.deal[0] : row.deal;

                return {
                    id: row.id,
                    platform: row.platform,
                    views: Number(row.views ?? 0),
                    comments: Number(row.comments ?? 0),
                    engagementRate: row.engagement_rate,
                    createdAt: row.created_at,
                    creatorName: creator?.name ?? "Unknown creator",
                    dealTitle: deal?.title ?? "Untitled deal",
                    dealId: deal?.id ?? "",
                    price: Number(row.price ?? 0),
                };
            });

            setPosts(normalizedPosts);
        };

        fetchRecentPosts();
    }, [campaignId]);


    const brandName = useMemo(() => extractBrandName(campaign?.brand ?? null), [campaign]);
    const totalPosts = posts.length;
    const totalCreators = creatorsSummary.length;
    const totalEstimatedViews = creatorsSummary.reduce((sum, entry) => sum + entry.estimatedViews, 0);
    const recentPostsDisplay = useMemo(() => posts.slice(0, 10), [posts]);
    const dealPostSummary = useMemo(() => {
        return deals.map((deal) => {
            const postsForDeal = posts.filter((post) => post.dealId === deal.id);
            const totalViews = postsForDeal.reduce((sum, post) => sum + post.views, 0);
            const totalComments = postsForDeal.reduce((sum, post) => sum + post.comments, 0);
            const totalSpent = postsForDeal.reduce((sum, post) => sum + post.price, 0);

            return {
                dealId: deal.id,
                dealTitle: deal.title,
                creator: deal.creator,
                postCount: postsForDeal.length,
                totalViews,
                totalComments,
                totalSpent,
            };
        });
    }, [deals, posts]);

    if (loadingCampaign) {
        return (
            <div className="flex min-h-screen bg-[#fbfdfc] text-slate-900" style={{ fontFamily: '"Test Sohne Buch", sans-serif' }}>
                {portal === "brand" ? <BrandNavbar activeId="campaigns" /> : <AgencyNavbar activeId="campaigns" />}
                <main className="flex flex-1 items-center justify-center">
                    <p className="text-sm text-slate-500">Loading campaign…</p>
                </main>
            </div>
        );
    }

    if (!campaign || error) {
        return (
            <div className="flex min-h-screen bg-[#fbfdfc] text-slate-900" style={{ fontFamily: '"Test Sohne Buch", sans-serif' }}>
                {portal === "brand" ? <BrandNavbar activeId="campaigns" /> : <AgencyNavbar activeId="campaigns" />}
                <main className="flex flex-1 items-center justify-center">
                    <p className="text-sm text-slate-500">We couldn&apos;t find that campaign.</p>
                </main>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-[#fbfdfc] text-slate-900" style={{ fontFamily: '"Test Sohne Buch", sans-serif' }}>
            {portal === "brand" ? <BrandNavbar activeId="campaigns" /> : <AgencyNavbar activeId="campaigns" />}
            <main className="flex flex-1 flex-col px-10 py-6 gap-6">
                {/* put logo and title and description of brand here left aligned*/}
                <div className="flex gap-2">
                    <BrandLogo brand={brandName ?? "Unassigned"} logo_url={undefined} size="medium" />
                    <div className="flex flex-col">
                        <h1 className="text-lg font-bold text-slate-700">{campaign.title}</h1>
                        <p className="text-xs text-slate-500">{campaign.description}</p>
                    </div>
                </div>
                <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="rounded-xl border border-slate-200/80 bg-white/70 px-6 py-6 shadow-sm shadow-slate-900/5">
                        <p className="text-xs tracking-wide text-slate-400">Performance</p>
                        <div className="mt-4 flex flex-col gap-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 px-1">
                                    <GlobeAltIcon className="h-4 w-4" />
                                    <span className="text-sm font-medium text-slate-600">Views</span>
                                </div>
                                <span className="text-sm font-semibold text-slate-800">
                                    {totalEstimatedViews.toLocaleString()}K
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 px-1">
                                    <PhotoIcon className="h-4 w-4" />
                                    <span className="text-sm font-medium text-slate-600">Posts</span>
                                </div>
                                <span className="text-sm font-semibold text-slate-800">
                                    {currencyFormatter.format(Number(campaign.budget ?? 0))}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 px-1">
                                    <UserGroupIcon className="h-4 w-4" />
                                    <span className="text-sm font-medium text-slate-600">Creators</span>
                                </div>
                                <span className="text-sm font-semibold text-slate-800">{totalCreators}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 px-1">
                                    <BanknotesIcon className="h-4 w-4" />
                                    <span className="text-sm font-medium text-slate-600">Total spent</span>
                                </div>
                                <span className="text-sm font-semibold text-slate-800">
                                    {currencyFormatter.format(totalSpent)}
                                </span>
                            </div>

                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200/80 bg-white/70 p-6 shadow-sm shadow-slate-900/5">
                        <div className="flex items-center justify-between">
                            <p className="text-xs text-slate-500">Creators</p>
                            <span className="text-xs text-slate-400">{totalCreators}</span>
                        </div>
                        <div className="mt-4 flex flex-col gap-4">
                            {creatorsSummary.length > 0 ? (
                                creatorsSummary.map(({ creator, posts, estimatedViews }) => (
                                    <div key={creator.id} className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <span
                                                className="grid h-9 w-9 place-items-center rounded-full text-xs font-semibold text-slate-900"
                                                style={{
                                                    background: `linear-gradient(135deg, hsl(${creator.avatar_hue} 70% 86%), hsl(${creator.avatar_hue} 75% 70%))`,
                                                }}
                                            >
                                                {creator.avatar_initials}
                                            </span>
                                            <div className="flex flex-col">
                                                <span className="text-sm font-medium text-slate-700">{creator.name}</span>
                                                <span className="text-xs text-slate-400">
                                                    {creator.primary_platform ?? "Platform TBD"}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-end text-xs text-slate-500  font-['Test Sohne Kraftig']">
                                            <span className="text-slate-800">{posts} {posts === 1 ? "post" : "posts"}</span>
                                            <span>{Math.round(estimatedViews).toLocaleString()} views</span>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="rounded-md border border-dashed border-slate-200/80 px-3 py-4 text-center text-xs text-slate-400">
                                    No creators linked yet.
                                </div>
                            )}
                        </div>
                    </div>

                    <TasksPanel />
                </section>

                <section>
                    <div className="flex items-baseline gap-2">
                        <h2 className="text-sm text-slate-800">Deals</h2>
                        <span className="text-xs text-slate-400">{dealPostSummary.length}</span>
                    </div>
                    <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200/80 bg-white/70 shadow-sm shadow-slate-900/5">
                        <table className="w-full text-sm text-slate-700">
                            <thead className="text-[11px] uppercase tracking-wide text-slate-400">
                                <tr>
                                    <th className="px-4 py-3 text-left">Creator</th>
                                    <th className="px-4 py-3 text-left">Deal</th>
                                    <th className="px-4 py-3 text-right">Posts</th>
                                    <th className="px-4 py-3 text-right">Views</th>
                                    <th className="px-4 py-3 text-right">Comments</th>
                                    <th className="px-4 py-3 text-right">Total Spent</th>
                                </tr>
                            </thead>
                            <tbody className="[&>tr>td]:px-4 [&>tr>td]:py-3 text-xs text-slate-600">
                                {dealPostSummary.map((summary) => {
                                    const creator = summary.creator;
                                    return (
                                        <tr key={summary.dealId} className="border-t border-slate-200/70">
                                            <td>
                                                {creator ? (
                                                    <div className="flex items-center gap-3">
                                                        <span
                                                            className="grid h-7 w-7 place-items-center rounded-full text-[10px] font-semibold text-slate-900"
                                                            style={{
                                                                background: `linear-gradient(135deg, hsl(${creator.avatar_hue} 70% 86%), hsl(${creator.avatar_hue} 75% 70%))`,
                                                            }}
                                                        >
                                                            {creator.avatar_initials}
                                                        </span>
                                                        <span className="font-medium text-slate-700">{creator.name}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-slate-400">Unassigned</span>
                                                )}
                                            </td>
                                            <td className="text-slate-500">{summary.dealTitle}</td>
                                            <td className="text-center font-['Test Sohne Kraftig'] text-slate-800">
                                                {summary.postCount}
                                            </td>
                                            <td className="text-right font-medium text-slate-700">
                                                {summary.totalViews.toLocaleString()}
                                            </td>
                                            <td className="text-right font-medium text-slate-700">
                                                {summary.totalComments.toLocaleString()}
                                            </td>
                                            <td className="text-right font-medium text-slate-700">
                                                {currencyFormatter.format(summary.totalSpent)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section>
                    <div className="flex gap-2 items-baseline">
                        <h2 className="text-sm text-slate-800">Recent Posts</h2>
                        <span className="text-xs text-slate-400">{totalPosts}</span>
                    </div>
                    {recentPostsDisplay.length > 0 ? (
                        <div className="mt-4">
                            <div
                                className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                                style={{ scrollbarWidth: "none" }}
                            >
                                {recentPostsDisplay.map((post) => (
                                    <div
                                        key={post.id}
                                        className="flex w-[82%] min-w-[280px] flex-none snap-start items-start gap-4 rounded-2xl border border-slate-200/80 bg-white/70 p-4 shadow-sm shadow-slate-900/5 backdrop-blur md:w-[40%]"
                                    >
                                        <div className="flex h-30 w-18 flex-none items-center justify-center rounded-xl bg-gradient-to-br from-slate-300 via-slate-200 to-slate-100 text-xs font-medium text-slate-700">
                                            {post.platform}
                                        </div>
                                        <div className="flex flex-1 flex-col gap-4 justify-evenly h-full">
                                            <div className="flex flex-col gap-1">
                                                <p className="text-sm text-slate-800">
                                                    {post.dealTitle}
                                                </p>
                                                <div className="flex gap-1 text-xs text-slate-400">
                                                    {formatDate(post.createdAt)}
                                                    <span className="text-xs text-slate-400">•</span>
                                                    {currencyFormatter.format(post.price)}
                                                </div >
                                            </div>

                                            <div className="flex flex-col gap-1 text-sm text-slate-500 ">
                                                <span className="text-slate-800">
                                                    {post.views.toLocaleString()} <span className="text-xs font-normal text-slate-400">views</span>
                                                </span>
                                                <span className="text-slate-800">
                                                    {post.comments.toLocaleString()} <span className="text-xs font-normal text-slate-400">comments</span>
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="mt-4 rounded-md border border-dashed border-slate-200/80 px-3 py-4 text-center text-xs text-slate-400">
                            No posts found.
                        </div>
                    )}
                </section>
            </main>
        </div >
    );
}
