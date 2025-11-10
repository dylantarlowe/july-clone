export type AgencyCreatorEarning = {
    creator_name: string;
    avatar_initials: string;
    avatar_hue: number;
    deals: number;
    total_deal_value: string;
    agency_earnings: string;
    creator_earnings: string;
};

export type ContactType = "brand" | "agency";

export type ContactRecord = {
    id: string;
    brand: string;
    email: string;
    category: string;
    logo_url: string;
    type: ContactType;
};

export type DealStatus = "negotiating" | "active" | "completed";

export type DealItem = {
    id: string;
    creator_id: string;
    agency_id: string;
    brand_id: string | null;
    title: string;
    start_date: string | null;
    end_date: string | null;
    status: DealStatus;
    total_value: number;
    creator_earnings: number;
    agency_earnings: number;
    is_paid: boolean;
    created_at: string;
};

export type CreatorPlatformStat = {
    name: string;
    followers: string;
};

export type CreatorProfile = {
    id: string;
    name: string;
    avatar_initials: string;
    avatar_hue: number;
    reach: string;
    avg_engagement: string;
    verticals: string[];
    primary_platform: string;
    platform_stats: CreatorPlatformStat[];
};

export type AgencyRoster = {
    agency_name: string;
    creators: CreatorProfile[];
};

export type TaskItem = {
    title: string;
    meta: string;
    completed: boolean;
};

export type BillingRow = {
    id: string;
    postTitle: string;
    platform: string;
    creator: string;
    publishedAt: string;
    amount: number;
    status: "pending" | "paid";
};