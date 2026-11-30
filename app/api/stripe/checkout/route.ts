// FILE: app/api/stripe/checkout/route.ts — create this file in your repo
// Replaces Paystack. Uses Stripe Checkout (Card, Apple Pay, Google Pay, ZAR)
import { NextResponse } from "next/server";
import Stripe from "stripe";

const PRICE: Record<number, number> = { 5: 135, 30: 809, 40: 1079, 50: 1345, 70: 1885, 139: 3739 }; // cents (ZAR)

export async function POST(req: Request) {
  try {
    const { email, coins, uid } = await req.json();
    if (!email || !coins || !uid) return NextResponse.json({ error: "Missing email / coins / uid" }, { status: 400 });
    const amount = PRICE[Number(coins)];
    if (!amount) return NextResponse.json({ error: "Invalid coin pack" }, { status: 400 });
    const secret = process.env.STRIPE_SECRET_KEY;
    if (!secret) return NextResponse.json({ error: "STRIPE_SECRET_KEY not set in Vercel > Settings > Environment Variables" }, { status: 500 });
    const stripe = new Stripe(secret);
    const base = process.env.NEXT_PUBLIC_APP_URL || "https://loomi-live-qaba.vercel.app";
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: email,
      line_items: [{ price_data: { currency: "zar", product_data: { name: `${coins} Loomi Coins` }, unit_amount: amount }, quantity: 1 }],
      metadata: { uid, coins: String(Number(coins)) },
      success_url: `${base}/?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/?payment=cancelled`,
    });
    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (e: any) { return NextResponse.json({ error: e?.message || "Stripe checkout failed" }, { status: 500 }); }
}
