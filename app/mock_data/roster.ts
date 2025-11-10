import { AgencyRoster } from "../types/database-types";


export const ROSTER: AgencyRoster = {
    agency_name: "Signal North Talent",
    creators: [
        {
            id: "creator-ada",
            name: "Ada Rivera",
            avatar_initials: "AR",
            avatar_hue: 180,
            reach: "1.2M",
            avg_engagement: "5.4%",
            verticals: ["Wellness", "Lifestyle"],
            primary_platform: "Instagram",
            platform_stats: [
                { name: "Instagram", followers: "850K" },
                { name: "TikTok", followers: "260K" },
                { name: "YouTube", followers: "90K" },
            ],
        },
        {
            id: "creator-jules",
            name: "Jules Kim",
            avatar_initials: "JK",
            avatar_hue: 24,
            reach: "940K",
            avg_engagement: "4.1%",
            verticals: ["Tech", "Productivity"],
            primary_platform: "YouTube",
            platform_stats: [
                { name: "YouTube", followers: "610K" },
                { name: "Instagram", followers: "180K" },
                { name: "LinkedIn", followers: "150K" },
            ],
        },
        {
            id: "creator-mason",
            name: "Mason Blake",
            avatar_initials: "MB",
            avatar_hue: 286,
            reach: "720K",
            avg_engagement: "6.3%",
            verticals: ["Outdoor", "Lifestyle"],
            primary_platform: "TikTok",
            platform_stats: [
                { name: "TikTok", followers: "540K" },
                { name: "Instagram", followers: "140K" },
                { name: "YouTube", followers: "40K" },
            ],
        },
        {
            id: "creator-priya",
            name: "Priya Solano",
            avatar_initials: "PS",
            avatar_hue: 140,
            reach: "560K",
            avg_engagement: "7.1%",
            verticals: ["Beauty", "Skincare"],
            primary_platform: "Instagram",
            platform_stats: [
                { name: "Instagram", followers: "430K" },
                { name: "TikTok", followers: "95K" },
                { name: "Pinterest", followers: "35K" },
            ],
        },
        {
            id: "creator-leo",
            name: "Leo Navarro",
            avatar_initials: "LN",
            avatar_hue: 205,
            reach: "480K",
            avg_engagement: "4.8%",
            verticals: ["Gaming", "Entertainment"],
            primary_platform: "Twitch",
            platform_stats: [
                { name: "Twitch", followers: "350K" },
                { name: "YouTube", followers: "80K" },
                { name: "Twitter", followers: "50K" },
            ],
        },
    ],
};


