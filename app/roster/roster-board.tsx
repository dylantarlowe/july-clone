"use client";

import clsx from "clsx";
import { SocialIcon } from "react-social-icons";
import { useEffect, useMemo, useState } from "react";
import { ROSTER } from "../mock_data/roster";
import supabase from "../clients/supabase";
import { useAgency } from "../context/agency-context";
import { CreatorProfile } from "../types/database-types";
import { Loader2 } from "lucide-react";

type FilterOption = {
    id: string;
    label: string;
};


const PLATFORM_ICON_URL: Record<string, string> = {
    Instagram: "https://www.instagram.com/",
    TikTok: "https://www.tiktok.com/",
    YouTube: "https://www.youtube.com/",
    LinkedIn: "https://www.linkedin.com/",
    Pinterest: "https://www.pinterest.com/",
    Twitch: "https://www.twitch.tv/",
    Twitter: "https://www.twitter.com/",
};

export default function RosterBoard() {
    const [activeFilter, setActiveFilter] = useState<string>("all");
    const { agencyId, agencyName } = useAgency();
    const [creators, setCreators] = useState<CreatorProfile[]>([]);
    const [loading, setLoading] = useState(true);

    const filterOptions = useMemo(() => {
        return loading ? [] : [
            { id: "all", label: "All" },
            ...Array.from(new Set(creators.flatMap((creator) => creator.verticals))).map((vertical) => ({
                id: vertical,
                label: vertical,
            })),
        ];
    }, [creators, loading]);

    useEffect(() => {
        const fetchCreators = async () => {
            setLoading(true);
            // join agency creator creator id with creator table on creator id and select all
            const { data, error } = await supabase
                .from('agency_creators')
                .select(`
                creators (
                    id,
                    name,
                    avatar_initials,
                    avatar_hue,
                    reach,
                    avg_engagement,
                    primary_platform,
                    platform_stats,
                    verticals
                )
                `)
                .eq('agency_id', agencyId)

            if (error) throw error;
            const rows = (data ?? []) as { creators: unknown }[];
            const normalizedCreators: CreatorProfile[] = rows
                .flatMap((row) => (Array.isArray(row.creators) ? row.creators : [row.creators]))
                .filter((creator): creator is CreatorProfile => Boolean(creator))
                .map((creator) => ({
                    ...creator,
                    platform_stats: Object.entries(creator.platform_stats ?? {}).map(([name, stats]) => ({
                        name,
                        followers:
                            typeof stats === "object" && stats !== null && "followers" in stats
                                ? String((stats as { followers?: string | number }).followers ?? "")
                                : String(stats ?? ""),
                    })),
                }));
            setCreators(normalizedCreators);
            setLoading(false);
        };
        fetchCreators();
    }, [agencyId]);

    const filteredCreators = useMemo(() => {
        return creators.filter((creator) => activeFilter === "all" || creator.verticals?.includes(activeFilter));
    }, [creators, activeFilter]);

    return (
        <main className="flex flex-1 flex-col px-10 py-8">
            <header className="mb-6 flex flex-col gap-3 w-full justify-center items-center">
                <h1 className="text-3xl font-['Test Sohne Kraftig'] font-semibold tracking-tight text-slate-800">
                    {agencyName}
                </h1>
            </header>

            <div className="mb-6 flex flex-wrap gap-2 justify-center items-center">
                <div className="flex flex-wrap gap-2 justify-center items-center w-[50%]">
                    {filterOptions.map((option) => {
                        const isActive = option.id === activeFilter;

                        return (
                            <button
                                key={option.id}
                                type="button"
                                onClick={() => setActiveFilter(option.id)}
                                className={clsx(
                                    "rounded-md border cursor-pointer px-2 py-1 text-xs font-medium transition",
                                    isActive
                                        ? "bg-slate-900/90 text-white"
                                        : "border-slate-200/80 text-slate-600 hover:border-slate-300 hover:text-slate-800 dark:bg-transparent dark:text-slate-400 dark:border-slate-700 dark:hover:border-slate-500 dark:hover:text-slate-100"
                                )}
                            >
                                {option.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center items-center">
                    <Loader2 className="w-4 h-4 animate-spin" />
                </div>
            ) : (
                <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {filteredCreators.map((creator) => (
                        <article
                            key={creator.id}
                            className="flex flex-col gap-4 rounded-2xl border border-slate-200/70 bg-white/70 p-5 shadow-sm shadow-slate-900/5 backdrop-blur"
                        >
                            <div className="flex items-center gap-3">
                                <span
                                    className="grid h-14 w-14 place-items-center rounded-full text-sm font-semibold text-slate-900"
                                    style={{
                                        background: `linear-gradient(135deg, hsl(${creator.avatar_hue} 70% 86%), hsl(${creator.avatar_hue} 75% 70%))`,
                                    }}
                                >
                                    {creator.avatar_initials}
                                </span>
                                <div className="flex flex-col">
                                    <span className="text-lg font-semibold text-slate-800">
                                        {creator.name}
                                    </span>
                                    <div className="flex flex-wrap gap-2">
                                        {creator.verticals?.map((vertical) => (
                                            <span
                                                key={vertical}
                                                className="text-xs border border-slate-200/70 rounded-md p-1 text-slate-600"
                                            >
                                                {vertical}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-row gap-4 justify-evenly">
                                {creator.platform_stats.map((platform) => (
                                    <div
                                        key={platform.name}
                                        className="flex text-base text-slate-400 items-center justify-between"
                                    >
                                        <SocialIcon
                                            url={
                                                PLATFORM_ICON_URL[platform.name] ?? "https://www.google.com/"
                                            }
                                            bgColor="transparent"
                                            fgColor="slate-800"
                                            style={{ height: 28, width: 28, }}
                                        />
                                        {platform.followers}
                                    </div>
                                ))}
                            </div>
                        </article>
                    ))}
                </section>
            )}
        </main>
    );
}


