import { BillingRow } from "../types/database-types";

export const MOCK_BILLING_ROWS: BillingRow[] = [
    {
        id: "row-1",
        postTitle: "Spring Refresh Reel",
        platform: "Instagram",
        creator: "Maya Chen",
        publishedAt: "2025-03-14",
        amount: 1450,
        status: "pending",
    },
    {
        id: "row-2",
        postTitle: "Sustainable Morning Routine",
        platform: "TikTok",
        creator: "Leo Bryant",
        publishedAt: "2025-03-11",
        amount: 980,
        status: "pending",
    },
    {
        id: "row-3",
        postTitle: "How I style my living room",
        platform: "YouTube",
        creator: "Jules Harper",
        publishedAt: "2025-02-28",
        amount: 2100,
        status: "paid",
    },
    {
        id: "row-4",
        postTitle: "Aurora x Casa Collab",
        platform: "Instagram",
        creator: "Casa Collective",
        publishedAt: "2025-02-22",
        amount: 1250,
        status: "pending",
    },
];