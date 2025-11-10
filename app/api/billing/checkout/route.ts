"use server";

import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const stripe =
    process.env.STRIPE_SECRET_KEY !== undefined
        ? new Stripe(process.env.STRIPE_SECRET_KEY, {
            apiVersion: "2024-06-20",
        })
        : null;

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase =
    supabaseUrl && supabaseServiceKey
        ? createClient(supabaseUrl, supabaseServiceKey)
        : null;

export async function POST(request: NextRequest) {
    if (!stripe) {
        return NextResponse.json({ error: "Stripe secret key is not configured." }, { status: 500 });
    }

    if (!supabase) {
        return NextResponse.json({ error: "Supabase not configured." }, { status: 500 });
    }

    let payload: unknown;

    try {
        payload = await request.json();
    } catch (error) {
        console.error("Failed to parse checkout payload", error);
        return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    if (!payload || typeof payload !== "object" || !("charge_ids" in payload) || !("brand_id" in payload)) {
        return NextResponse.json({ error: "Missing charge_ids or brand_id in payload." }, { status: 400 });
    }

    const { charge_ids, brand_id } = payload as { charge_ids: unknown; brand_id: unknown };

    if (!Array.isArray(charge_ids) || charge_ids.length === 0 || !charge_ids.every((id) => typeof id === "string")) {
        return NextResponse.json({ error: "charge_ids must be a non-empty array of strings." }, { status: 400 });
    }

    if (typeof brand_id !== "string") {
        return NextResponse.json({ error: "brand_id must be a string." }, { status: 400 });
    }

    // Fetch unpaid charges
    let { data: charges, error: chargesError } = await supabase
        .from("charges")
        .select("*")
        .in("id", charge_ids)
        .eq("brand_id", brand_id)
        .eq("status", "unpaid");

    if (chargesError) {
        console.error("Failed to fetch charges:", chargesError);
        return NextResponse.json({ error: "Failed to fetch charges." }, { status: 500 });
    }

    // If no unpaid charges, reset any pending charges and try again
    if (!charges || charges.length === 0) {
        // Reset pending charges back to unpaid
        await supabase
            .from("charges")
            .update({ status: "unpaid" })
            .in("id", charge_ids)
            .eq("status", "pending");

        // Fetch again
        const { data: resetCharges, error: resetError } = await supabase
            .from("charges")
            .select("*")
            .in("id", charge_ids)
            .eq("brand_id", brand_id)
            .eq("status", "unpaid");

        if (resetError) {
            console.error("Failed to fetch reset charges:", resetError);
            return NextResponse.json({ error: "Failed to fetch charges." }, { status: 500 });
        }

        charges = resetCharges;
    }

    if (!charges || charges.length === 0) {
        return NextResponse.json({ error: "No unpaid charges found." }, { status: 400 });
    }

    // Calculate totals
    const totalAmount = charges.reduce((sum, charge) => sum + Number(charge.gross_amount), 0);
    const totalPlatformFee = charges.reduce((sum, charge) => sum + Number(charge.platform_fee_amount), 0);

    // Create payment batch
    const { data: batch, error: batchError } = await supabase
        .from("payment_batches")
        .insert({
            brand_id,
            total_amount: totalAmount,
            status: "pending",
        })
        .select()
        .single();

    if (batchError || !batch) {
        console.error("Failed to create payment batch:", batchError);
        return NextResponse.json({ error: "Failed to create payment batch." }, { status: 500 });
    }

    // Link charges to batch
    const batchChargeLinks = charges.map((charge) => ({
        batch_id: batch.id,
        charge_id: charge.id,
    }));

    const { error: batchChargesError } = await supabase.from("batch_charges").insert(batchChargeLinks);

    if (batchChargesError) {
        console.error("Failed to link charges to batch:", batchChargesError);
        // Clean up batch if linking fails
        await supabase.from("payment_batches").delete().eq("id", batch.id);
        return NextResponse.json({ error: "Failed to link charges to batch." }, { status: 500 });
    }

    // Update charges status to pending
    const chargeIdsToUpdate = charges.map((c: any) => c.id);
    const { error: updateChargesError } = await supabase
        .from("charges")
        .update({ status: "pending" })
        .in("id", chargeIdsToUpdate);

    if (updateChargesError) {
        console.error("Failed to update charges status:", updateChargesError);
        // Reset charges and clean up batch on failure
        await supabase.from("charges").update({ status: "unpaid" }).in("id", chargeIdsToUpdate);
        await supabase.from("payment_batches").delete().eq("id", batch.id);
        return NextResponse.json({ error: "Failed to update charges status." }, { status: 500 });
    }

    const origin = request.headers.get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

    try {
        // Create Stripe Checkout Session with application fee
        const session = await stripe.checkout.sessions.create({
            mode: "payment",
            payment_method_types: ["card"],
            line_items: charges.map((charge) => ({
                quantity: 1,
                price_data: {
                    currency: "usd",
                    product_data: {
                        name: `Charge for Post ${charge.post_id}`,
                        description: `Payment for creator post`,
                    },
                    unit_amount: Math.round(Number(charge.gross_amount) * 100),
                },
            })),
            payment_intent_data: {
                transfer_group: batch.id, // Links all transfers together
                // Money comes to platform account, platform fee is what we keep after transfers
            },
            metadata: {
                batch_id: batch.id,
                charge_ids: charge_ids.join(","),
            },
            success_url: `${origin}/billing?portal=brand&status=success&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/billing?portal=brand&status=cancelled`,
        });

        if (!session.url) {
            return NextResponse.json({ error: "Unable to create checkout session." }, { status: 500 });
        }

        // Update batch with checkout session ID
        await supabase
            .from("payment_batches")
            .update({ stripe_checkout_session_id: session.id })
            .eq("id", batch.id);

        return NextResponse.json({ url: session.url, batch_id: batch.id });
    } catch (error) {
        console.error("Stripe checkout session error", error);
        // Reset charges back to unpaid and clean up batch on error
        const chargeIdsToReset = charges.map((c: any) => c.id);
        await supabase.from("charges").update({ status: "unpaid" }).in("id", chargeIdsToReset);
        await supabase.from("payment_batches").delete().eq("id", batch.id);
        return NextResponse.json({ error: "Failed to create checkout session." }, { status: 500 });
    }
}


