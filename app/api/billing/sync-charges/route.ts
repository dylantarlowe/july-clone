"use server";

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase =
    supabaseUrl && supabaseServiceKey
        ? createClient(supabaseUrl, supabaseServiceKey)
        : null;

// Platform fee percentage (2% of gross amount)
const PLATFORM_FEE_PERCENT = 0.02;

export async function POST(request: NextRequest) {
    if (!supabase) {
        return NextResponse.json({ error: "Supabase not configured." }, { status: 500 });
    }

    try {
        // Fetch all posts with their deal information
        const { data: posts, error: postsError } = await supabase
            .from("posts")
            .select(`
                id,
                deal_id,
                campaign_id,
                creator_id,
                price,
                deals!inner (
                    id,
                    brand_id,
                    agency_id,
                    creator_earnings,
                    agency_earnings,
                    total_value
                )
            `);

        if (postsError) {
            console.error("Failed to fetch posts:", postsError);
            return NextResponse.json({ error: "Failed to fetch posts." }, { status: 500 });
        }

        if (!posts || posts.length === 0) {
            return NextResponse.json({ message: "No posts found." }, { status: 200 });
        }

        const chargesToCreate = [];
        const chargesToUpdate = [];

        for (const post of posts) {
            const deal = Array.isArray(post.deals) ? post.deals[0] : post.deals;
            if (!deal) continue;

            const grossAmount = Number(post.price);
            const platformFeeAmount = grossAmount * PLATFORM_FEE_PERCENT;

            // Calculate split based on deal percentages
            const dealTotal = Number(deal.total_value);
            const creatorPercentage = dealTotal > 0 ? Number(deal.creator_earnings) / dealTotal : 0.8; // Default 80%
            const agencyPercentage = dealTotal > 0 ? Number(deal.agency_earnings) / dealTotal : 0.2; // Default 20%

            // Calculate payout amounts (after platform fee)
            const netAmount = grossAmount - platformFeeAmount;
            const creatorPayoutAmount = netAmount * creatorPercentage;
            const agencyPayoutAmount = netAmount * agencyPercentage;

            // Check if charge already exists
            const { data: existingCharge } = await supabase
                .from("charges")
                .select("id")
                .eq("post_id", post.id)
                .single();

            const chargeData = {
                post_id: post.id,
                deal_id: deal.id,
                campaign_id: post.campaign_id,
                brand_id: deal.brand_id,
                creator_id: post.creator_id,
                agency_id: deal.agency_id,
                gross_amount: grossAmount,
                platform_fee_amount: platformFeeAmount,
                agency_payout_amount: agencyPayoutAmount,
                creator_payout_amount: creatorPayoutAmount,
                status: "unpaid",
            };

            if (existingCharge) {
                // Update existing charge
                chargesToUpdate.push({
                    id: existingCharge.id,
                    ...chargeData,
                });
            } else {
                // Create new charge
                chargesToCreate.push(chargeData);
            }
        }

        // Create new charges
        if (chargesToCreate.length > 0) {
            const { error: createError } = await supabase.from("charges").insert(chargesToCreate);
            if (createError) {
                console.error("Failed to create charges:", createError);
                return NextResponse.json({ error: "Failed to create charges." }, { status: 500 });
            }
        }

        // Update existing charges
        for (const charge of chargesToUpdate) {
            const { id, ...updateData } = charge;
            const { error: updateError } = await supabase
                .from("charges")
                .update(updateData)
                .eq("id", id);

            if (updateError) {
                console.error(`Failed to update charge ${id}:`, updateError);
            }
        }

        return NextResponse.json({
            message: "Charges synced successfully",
            created: chargesToCreate.length,
            updated: chargesToUpdate.length,
        });
    } catch (error) {
        console.error("Error syncing charges:", error);
        return NextResponse.json({ error: "Failed to sync charges." }, { status: 500 });
    }
}

