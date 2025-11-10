"use client";

import {
    HomeIcon as HomeOutline,
    PresentationChartBarIcon as PresentationOutline,
    UserGroupIcon as UserGroupOutline,
    WalletIcon as WalletOutline,
} from "@heroicons/react/24/outline";
import {
    HomeIcon as HomeSolid,
    PresentationChartBarIcon as PresentationSolid,
    UserGroupIcon as UserGroupSolid,
    WalletIcon as WalletSolid,
} from "@heroicons/react/24/solid";
import clsx from "clsx";
import { useEffect, useState, type ComponentType, type SVGProps } from "react";
import { useRouter } from "next/navigation";

type BrandNavKey = "overview" | "campaigns" | "partners" | "billing";

const ICON_MAP: Record<
    BrandNavKey,
    { outline: ComponentType<SVGProps<SVGSVGElement>>; solid: ComponentType<SVGProps<SVGSVGElement>> }
> = {
    overview: { outline: HomeOutline, solid: HomeSolid },
    campaigns: { outline: PresentationOutline, solid: PresentationSolid },
    partners: { outline: UserGroupOutline, solid: UserGroupSolid },
    billing: { outline: WalletOutline, solid: WalletSolid },
};

type BrandNavItem = {
    id: BrandNavKey;
    label: string;
    href: string;
};

const NAV_ITEMS: BrandNavItem[] = [
    { id: "overview", label: "Overview", href: "/" },
    { id: "campaigns", label: "Campaigns", href: "/campaigns" },
    { id: "partners", label: "Partners", href: "/partners" },
    { id: "billing", label: "Billing", href: "/billing" },
];

export default function BrandNavbar({ activeId = "overview" }: { activeId?: BrandNavKey }) {
    const router = useRouter();
    const [current, setCurrent] = useState<BrandNavKey>(activeId);

    useEffect(() => {
        setCurrent(activeId);
    }, [activeId]);

    const handleSelect = (item: BrandNavItem) => {
        setCurrent(item.id);
        router.push(item.href);
    };

    return (
        <aside className="flex min-h-screen w-full max-w-[16rem] flex-col border-r border-slate-200/70 bg-slate-50/80 px-10 py-6 backdrop-blur">
            <div className="mb-4 flex items-center">
                <span className="text-m uppercase tracking-[0.2em] text-slate-400">July</span>
            </div>
            <nav className="flex flex-1 flex-col gap-4">
                <div className="flex flex-col gap-1">
                    {NAV_ITEMS.map((item) => {
                        const Icon = current === item.id ? ICON_MAP[item.id].solid : ICON_MAP[item.id].outline;
                        const isActive = current === item.id;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                className={clsx(
                                    "group flex w-max items-center gap-3 rounded-md py-1 pr-6 text-[16px] transition whitespace-nowrap cursor-pointer",
                                    isActive ? "text-slate-900" : "text-slate-500 hover:text-slate-700"
                                )}
                                onClick={() => handleSelect(item)}
                            >
                                <Icon
                                    className={clsx(
                                        "h-4 w-4 transition",
                                        isActive ? "text-slate-900" : "text-slate-500 group-hover:text-slate-900"
                                    )}
                                />
                                <span className="font-medium">{item.label}</span>
                            </button>
                        );
                    })}
                </div>
            </nav>
        </aside>
    );
}


