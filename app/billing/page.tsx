"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

import BrandNavbar from "../components/brand-navbar";
import AgencyNavbar from "../components/agency-navbar";
import { usePortal } from "../context/portal-context";
import { useBrand } from "../context/brand-context";
import supabase from "../clients/supabase";

const currency = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

type ChargeRow = {
    id: string;
    post_id: string;
    gross_amount: number;
    status: string;
    creator_id: string;
    post: {
        platform: string;
        created_at: string;
    } | null;
    creator: {
        name: string;
    } | null;
};

export default function BillingPage() {
    const { portal } = usePortal();
    const { brandName, brandId } = useBrand();
    const [charges, setCharges] = useState<ChargeRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    useEffect(() => {
        if (!brandId || portal !== "brand") return;

        const fetchCharges = async () => {
            setLoading(true);
            const { data, error } = await supabase
                .from("charges")
                .select(`
                    id,
                    post_id,
                    gross_amount,
                    status,
                    creator_id,
                    posts!inner (
                        platform,
                        created_at
                    ),
                    creators (
                        name
                    )
                `)
                .eq("brand_id", brandId)
                .order("created_at", { ascending: false });

            if (error) {
                console.error("Failed to fetch charges:", error);
                setCharges([]);
            } else {
                // Normalize Supabase response (handle array responses)
                const normalizedData = (data || []).map((charge: any) => ({
                    ...charge,
                    post: Array.isArray(charge.posts) ? charge.posts[0] : charge.posts,
                    creator: Array.isArray(charge.creators) ? charge.creators[0] : charge.creators,
                }));
                setCharges(normalizedData as any);
                // Auto-select all unpaid charges
                const unpaidIds = normalizedData.filter((charge: any) => charge.status === "unpaid").map((charge: any) => charge.id);
                setSelectedIds(new Set(unpaidIds));
            }
            setLoading(false);
        };

        fetchCharges();
    }, [brandId, portal]);

    const pendingRows = useMemo(() => charges.filter((row) => row.status === "unpaid"), [charges]);
    const totalSelected = useMemo(
        () =>
            pendingRows
                .filter((row) => selectedIds.has(row.id))
                .reduce((sum, row) => sum + Number(row.gross_amount), 0),
        [pendingRows, selectedIds]
    );

    const handleToggle = (rowId: string) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(rowId)) {
                next.delete(rowId);
            } else {
                next.add(rowId);
            }
            return next;
        });
    };

    const handleToggleAll = () => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            const allSelected = pendingRows.every((row) => next.has(row.id));
            if (allSelected) {
                pendingRows.forEach((row) => next.delete(row.id));
            } else {
                pendingRows.forEach((row) => next.add(row.id));
            }
            return next;
        });
    };

    const handleContinue = async () => {
        if (selectedIds.size === 0 || submitting || !brandId) return;

        try {
            setSubmitting(true);
            setSubmitError(null);

            const response = await fetch("/api/billing/checkout", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    charge_ids: Array.from(selectedIds),
                    brand_id: brandId,
                }),
            });

            if (!response.ok) {
                const errorPayload = (await response.json().catch(() => null)) as { error?: string } | null;
                throw new Error(errorPayload?.error ?? "Unable to start Stripe checkout.");
            }

            const data = (await response.json()) as { url?: string };

            if (!data.url) {
                throw new Error("Stripe did not return a checkout URL.");
            }

            window.location.href = data.url;
        } catch (error) {
            console.error("Checkout redirect failed", error);
            setSubmitError(error instanceof Error ? error.message : "Failed to start Stripe checkout.");
            setSubmitting(false);
        }
    };

    if (portal !== "brand") {
        return (
            <div
                className="flex min-h-screen bg-[#fbfdfc] text-slate-900"
                style={{ fontFamily: '"Test Sohne Buch", sans-serif' }}
            >
                <AgencyNavbar activeId="payments" />
                <main className="flex flex-1 items-center justify-center">
                    <p className="text-sm text-slate-500">Agency billing is coming soon.</p>
                </main>
            </div>
        );
    }

    const allSelected = pendingRows.length > 0 && pendingRows.every((row) => selectedIds.has(row.id));

    return (
        <div
            className="flex min-h-screen bg-[#fbfdfc] text-slate-900"
            style={{ fontFamily: '"Test Sohne Buch", sans-serif' }}
        >
            <BrandNavbar activeId="billing" />
            <main className="flex flex-1 flex-col gap-6 px-10 py-8">
                <header className="flex items-center justify-between">
                    <div className="flex flex-col gap-1">
                        <h1 className="text-lg font-semibold text-slate-800">{brandName} Billing</h1>
                        <p className="text-xs text-slate-500">
                            Select the creator posts you want to settle now. You can export or pay the rest later.
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="rounded-lg border border-slate-200/70 bg-white/70 px-4 py-2">
                            <p className="text-[11px] uppercase tracking-wide text-slate-400">Amount Due</p>
                            <p className="text-sm font-semibold text-slate-800">
                                {currency.format(pendingRows.reduce((sum, row) => sum + Number(row.gross_amount), 0))}
                            </p>
                        </div>
                    </div>
                </header>

                <section className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white/70 p-6 shadow-sm shadow-slate-900/5">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={handleToggleAll}
                                className="text-xs font-medium text-slate-500 hover:text-slate-700"
                            >
                                {allSelected ? "Clear selection" : "Select all pending"}
                            </button>
                            <span className="text-xs text-slate-400">•</span>
                            <p className="text-xs text-slate-500">{selectedIds.size} selected</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="rounded-md border border-slate-200/80 bg-slate-50/60 px-3 py-1 text-xs text-slate-500">
                                {currency.format(totalSelected)} ready to pay
                            </div>
                            <button
                                type="button"
                                onClick={handleContinue}
                                disabled={selectedIds.size === 0 || submitting}
                                className="rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-300"
                            >
                                {submitting ? "Redirecting…" : "Continue to Stripe"}
                            </button>
                        </div>
                    </div>
                    {submitError && (
                        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
                            {submitError}
                        </div>
                    )}

                    <div className="overflow-hidden rounded-lg border border-slate-200/70">
                        <table className="w-full text-sm text-slate-700">
                            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
                                <tr>
                                    <th className="w-12 px-4 py-3 text-left">
                                        <input
                                            type="checkbox"
                                            className="h-4 w-4 rounded border-slate-300 text-slate-700 focus:ring-slate-500"
                                            checked={allSelected}
                                            onChange={handleToggleAll}
                                        />
                                    </th>
                                    <th className="px-4 py-3 text-left">Post</th>
                                    <th className="px-4 py-3 text-left">Platform</th>
                                    <th className="px-4 py-3 text-left">Creator</th>
                                    <th className="px-4 py-3 text-left">Published</th>
                                    <th className="px-4 py-3 text-right">Charge</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200/70 text-xs text-slate-600">
                                {loading ? (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-8 text-center">
                                            <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" />
                                        </td>
                                    </tr>
                                ) : charges.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                                            No charges found. Sync charges from posts to get started.
                                        </td>
                                    </tr>
                                ) : (
                                    charges.map((charge) => {
                                        const isPending = charge.status === "unpaid";
                                        const isSelected = selectedIds.has(charge.id);
                                        const post = charge.post;
                                        const creator = charge.creator;
                                        const creatorName = creator?.name ?? "Unknown";

                                        return (
                                            <tr key={charge.id} className={isPending ? "bg-white" : "bg-slate-50/70"}>
                                                <td className="px-4 py-3">
                                                    {isPending ? (
                                                        <input
                                                            type="checkbox"
                                                            className="h-4 w-4 rounded border-slate-300 text-slate-700 focus:ring-slate-500"
                                                            checked={isSelected}
                                                            onChange={() => handleToggle(charge.id)}
                                                        />
                                                    ) : (
                                                        <span className="text-[11px] uppercase tracking-wide text-slate-400">
                                                            Paid
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex flex-col">
                                                        <span className="font-medium text-slate-700">
                                                            Post {charge.post_id.slice(0, 8)}
                                                        </span>
                                                        <span className="text-[11px] text-slate-400">#{charge.id.slice(0, 8)}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">{post?.platform ?? "N/A"}</td>
                                                <td className="px-4 py-3">{creatorName}</td>
                                                <td className="px-4 py-3">
                                                    {post?.created_at
                                                        ? new Intl.DateTimeFormat("en-US", {
                                                            month: "short",
                                                            day: "numeric",
                                                            year: "numeric",
                                                        }).format(new Date(post.created_at))
                                                        : "N/A"}
                                                </td>
                                                <td className="px-4 py-3 text-right font-semibold text-slate-700">
                                                    {currency.format(Number(charge.gross_amount))}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </main>
        </div>
    );
}


