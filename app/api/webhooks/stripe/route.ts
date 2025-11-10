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
        console.error("Stripe secret key is not configured.");
        return NextResponse.json({ error: "Stripe not configured" }, { status: 500 });
    }

    if (!supabase) {
        console.error("Supabase service role key is not configured.");
        return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
    }

    const body = await request.text();
    const signature = request.headers.get("stripe-signature");

    if (!signature) {
        console.error("Missing stripe-signature header");
        return NextResponse.json({ error: "Missing signature" }, { status: 400 });
    }

    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
        console.error("STRIPE_WEBHOOK_SECRET is not configured.");
        return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 });
    }

    let event: Stripe.Event;

    try {
        event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (error) {
        console.error("Webhook signature verification failed:", error);
        return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    if (event.type === "checkout.session.completed") {
        const session = event.data.object as Stripe.Checkout.Session;

        if (session.payment_status !== "paid") {
            console.log(`Session ${session.id} is not paid (status: ${session.payment_status}), resetting charges`);
            const batchId = session.metadata?.batch_id;
            const chargeIds = session.metadata?.charge_ids;

            if (batchId && chargeIds) {
                const chargeIdArray = chargeIds.split(",").map((id) => id.trim()).filter(Boolean);
                if (chargeIdArray.length > 0) {
                    // Reset charges back to unpaid
                    await supabase
                        .from("charges")
                        .update({
                            status: "unpaid",
                            updated_at: new Date().toISOString(),
                        })
                        .in("id", chargeIdArray);

                    // Update batch status to failed
                    await supabase
                        .from("payment_batches")
                        .update({
                            status: "failed",
                            updated_at: new Date().toISOString(),
                        })
                        .eq("id", batchId);
                }
            }
            return NextResponse.json({ received: true });
        }

        const batchId = session.metadata?.batch_id;
        const chargeIds = session.metadata?.charge_ids;

        if (!batchId || !chargeIds) {
            console.error(`Session ${session.id} missing batch_id or charge_ids in metadata`);
            return NextResponse.json({ received: true });
        }

        const chargeIdArray = chargeIds.split(",").map((id) => id.trim()).filter(Boolean);

        if (chargeIdArray.length === 0) {
            console.error(`Session ${session.id} has empty charge_ids`);
            return NextResponse.json({ received: true });
        }

        try {
            // Update payment batch status
            const { error: batchUpdateError } = await supabase
                .from("payment_batches")
                .update({
                    status: "completed",
                    stripe_payment_intent_id: session.payment_intent as string | null,
                    paid_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                })
                .eq("id", batchId);

            if (batchUpdateError) {
                console.error(`Failed to update payment batch ${batchId}:`, batchUpdateError);
                return NextResponse.json({ error: "Failed to update batch" }, { status: 500 });
            }

            // Update charges status to paid
            const { error: chargesUpdateError } = await supabase
                .from("charges")
                .update({
                    status: "paid",
                    stripe_payment_intent_id: session.payment_intent as string | null,
                    updated_at: new Date().toISOString(),
                })
                .in("id", chargeIdArray);

            if (chargesUpdateError) {
                console.error(`Failed to update charges:`, chargesUpdateError);
            }

            // Fetch charges with payout amounts
            const { data: charges, error: chargesFetchError } = await supabase
                .from("charges")
                .select("*")
                .in("id", chargeIdArray);

            if (chargesFetchError || !charges) {
                console.error(`Failed to fetch charges for payouts:`, chargesFetchError);
                return NextResponse.json({ error: "Failed to fetch charges" }, { status: 500 });
            }

            // Get payment intent for transfers
            const paymentIntentId = session.payment_intent as string;
            if (!paymentIntentId) {
                console.error(`Session ${session.id} missing payment_intent`);
                return NextResponse.json({ error: "Missing payment intent" }, { status: 500 });
            }

            // Retrieve PaymentIntent to get the Charge ID (source_transaction needs Charge ID, not PaymentIntent ID)
            let chargeId: string | null = null;
            try {
                const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId, {
                    expand: ['latest_charge']
                });
                // Get the charge ID from the payment intent
                if (paymentIntent.latest_charge) {
                    chargeId = typeof paymentIntent.latest_charge === 'string'
                        ? paymentIntent.latest_charge
                        : (paymentIntent.latest_charge as Stripe.Charge).id;
                }

                if (!chargeId) {
                    console.error(`[TRANSFER] PaymentIntent ${paymentIntentId} has no charge ID`);
                    return NextResponse.json({ error: "PaymentIntent has no charge" }, { status: 500 });
                }
                console.log(`[TRANSFER] Found charge ID: ${chargeId} for payment intent ${paymentIntentId}`);
            } catch (error) {
                console.error(`[TRANSFER] Failed to retrieve PaymentIntent ${paymentIntentId}:`, error);
                return NextResponse.json({ error: "Failed to retrieve PaymentIntent" }, { status: 500 });
            }

            console.log(`[TRANSFER] Starting transfers for batch ${batchId}, charge ${chargeId}, ${charges.length} charges`);

            // Create payout records and transfers
            const payoutPromises: Promise<void>[] = [];

            for (const charge of charges) {
                // Create creator payout
                if (charge.creator_id && Number(charge.creator_payout_amount) > 0) {
                    // Get creator's Stripe account
                    const { data: creatorAccount } = await supabase
                        .from("stripe_accounts")
                        .select("stripe_account_id")
                        .eq("user_type", "creator")
                        .eq("user_id", charge.creator_id)
                        .eq("account_status", "active")
                        .single();

                    if (creatorAccount?.stripe_account_id) {
                        const payoutPromise = (async () => {
                            // Create payout record
                            const { data: payout, error: payoutError } = await supabase
                                .from("payouts")
                                .insert({
                                    charge_id: charge.id,
                                    batch_id: batchId,
                                    recipient_type: "creator",
                                    recipient_id: charge.creator_id,
                                    stripe_account_id: creatorAccount.stripe_account_id,
                                    amount: Number(charge.creator_payout_amount),
                                    currency: "usd",
                                    stripe_transfer_group: batchId,
                                    status: "pending",
                                })
                                .select()
                                .single();

                            if (payoutError || !payout) {
                                console.error(`Failed to create creator payout for charge ${charge.id}:`, payoutError);
                                return;
                            }

                            // Create Stripe transfer
                            try {
                                console.log(`[TRANSFER] Creating transfer: $${charge.creator_payout_amount} to ${creatorAccount.stripe_account_id}`);
                                const transfer = await stripe.transfers.create({
                                    amount: Math.round(Number(charge.creator_payout_amount) * 100),
                                    currency: "usd",
                                    destination: creatorAccount.stripe_account_id,
                                    source_transaction: chargeId!,
                                    transfer_group: batchId,
                                });

                                console.log(`[TRANSFER] Success: ${transfer.id}`);

                                // Update payout with transfer ID
                                await supabase
                                    .from("payouts")
                                    .update({
                                        stripe_transfer_id: transfer.id,
                                        status: "paid",
                                        paid_at: new Date().toISOString(),
                                        updated_at: new Date().toISOString(),
                                    })
                                    .eq("id", payout.id);

                                console.log(`Created transfer ${transfer.id} to creator ${charge.creator_id} for $${charge.creator_payout_amount}`);
                            } catch (transferError) {
                                console.error(`[TRANSFER] Failed for creator ${charge.creator_id}:`, transferError);
                                // Update payout status to failed
                                await supabase
                                    .from("payouts")
                                    .update({
                                        status: "failed",
                                        failure_reason: transferError instanceof Error ? transferError.message : "Transfer failed",
                                        updated_at: new Date().toISOString(),
                                    })
                                    .eq("id", payout.id);
                            }
                        })();

                        payoutPromises.push(payoutPromise);
                    } else {
                        console.warn(`[TRANSFER] Creator ${charge.creator_id} has no Stripe account`);
                    }
                }

                // Create agency payout
                if (charge.agency_id && Number(charge.agency_payout_amount) > 0) {
                    // Get agency's Stripe account
                    const { data: agencyAccount } = await supabase
                        .from("stripe_accounts")
                        .select("stripe_account_id")
                        .eq("user_type", "agency")
                        .eq("user_id", charge.agency_id)
                        .eq("account_status", "active")
                        .single();

                    if (agencyAccount?.stripe_account_id) {
                        const payoutPromise = (async () => {
                            // Create payout record
                            const { data: payout, error: payoutError } = await supabase
                                .from("payouts")
                                .insert({
                                    charge_id: charge.id,
                                    batch_id: batchId,
                                    recipient_type: "agency",
                                    recipient_id: charge.agency_id,
                                    stripe_account_id: agencyAccount.stripe_account_id,
                                    amount: Number(charge.agency_payout_amount),
                                    currency: "usd",
                                    stripe_transfer_group: batchId,
                                    status: "pending",
                                })
                                .select()
                                .single();

                            if (payoutError || !payout) {
                                console.error(`Failed to create agency payout for charge ${charge.id}:`, payoutError);
                                return;
                            }

                            // Create Stripe transfer
                            try {
                                console.log(`[TRANSFER] Creating transfer: $${charge.agency_payout_amount} to ${agencyAccount.stripe_account_id}`);
                                const transfer = await stripe.transfers.create({
                                    amount: Math.round(Number(charge.agency_payout_amount) * 100),
                                    currency: "usd",
                                    destination: agencyAccount.stripe_account_id,
                                    source_transaction: chargeId!,
                                    transfer_group: batchId,
                                });

                                console.log(`[TRANSFER] Success: ${transfer.id}`);

                                // Update payout with transfer ID
                                await supabase
                                    .from("payouts")
                                    .update({
                                        stripe_transfer_id: transfer.id,
                                        status: "paid",
                                        paid_at: new Date().toISOString(),
                                        updated_at: new Date().toISOString(),
                                    })
                                    .eq("id", payout.id);

                                console.log(`Created transfer ${transfer.id} to agency ${charge.agency_id} for $${charge.agency_payout_amount}`);
                            } catch (transferError) {
                                console.error(`[TRANSFER] Failed for agency ${charge.agency_id}:`, transferError);
                                // Update payout status to failed
                                await supabase
                                    .from("payouts")
                                    .update({
                                        status: "failed",
                                        failure_reason: transferError instanceof Error ? transferError.message : "Transfer failed",
                                        updated_at: new Date().toISOString(),
                                    })
                                    .eq("id", payout.id);
                            }
                        })();

                        payoutPromises.push(payoutPromise);
                    } else {
                        console.warn(`[TRANSFER] Agency ${charge.agency_id} has no Stripe account`);
                    }
                }
            }

            // Wait for all transfers to complete
            console.log(`[TRANSFER] Waiting for ${payoutPromises.length} transfers to complete`);
            await Promise.all(payoutPromises);
            console.log(`[TRANSFER] Completed batch ${batchId}`);
        } catch (error) {
            console.error("Error processing payment:", error);
            return NextResponse.json({ error: "Payment processing failed" }, { status: 500 });
        }
    }

    // Handle cancelled or expired checkout sessions - reset charges back to unpaid
    if (event.type === "checkout.session.async_payment_failed" || event.type === "checkout.session.expired") {
        const session = event.data.object as Stripe.Checkout.Session;
        const batchId = session.metadata?.batch_id;
        const chargeIds = session.metadata?.charge_ids;

        if (!batchId || !chargeIds) {
            console.log(`Session ${session.id} missing batch_id or charge_ids, skipping reset`);
            return NextResponse.json({ received: true });
        }

        const chargeIdArray = chargeIds.split(",").map((id) => id.trim()).filter(Boolean);

        if (chargeIdArray.length === 0) {
            return NextResponse.json({ received: true });
        }

        try {
            // Update batch status to failed
            await supabase
                .from("payment_batches")
                .update({
                    status: "failed",
                    updated_at: new Date().toISOString(),
                })
                .eq("id", batchId);

            // Reset charges back to unpaid
            await supabase
                .from("charges")
                .update({
                    status: "unpaid",
                    updated_at: new Date().toISOString(),
                })
                .in("id", chargeIdArray);

            console.log(`Reset ${chargeIdArray.length} charge(s) from batch ${batchId} back to unpaid`);
        } catch (error) {
            console.error("Error resetting charges:", error);
        }
    }

    return NextResponse.json({ received: true });
}

