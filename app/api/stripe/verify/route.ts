// FILE: app/api/stripe/verify/route.ts — create this file in your repo
// Called when user returns from Stripe. Verifies payment is really paid, returns coins.
import { NextResponse } from "next/server";
import Stripe from "stripe";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const sessionId = url.searchParams.get("session_id");
    if (!sessionId) return NextResponse.json({ error: "Missing session_id" }, { status: 400 });
    const secret = process.env.STRIPE_SECRET_KEY;
    if (!secret) return NextResponse.json({ error: "STRIPE_SECRET_KEY not set" }, { status: 500 });
    const stripe = new Stripe(secret);
    const s = await stripe.checkout.sessions.retrieve(sessionId);
    if (s.payment_status !== "paid") return NextResponse.json({ paid: false, error: "Payment not paid yet" }, { status: 200 });
    const coins = Number(s.metadata?.coins || 0);
    return NextResponse.json({ paid: true, coins, uid: s.metadata?.uid, amount_total: s.amount_total, currency: s.currency, email: s.customer_email });
  } catch (e: any) { return NextResponse.json({ error: e?.message || "Verify failed" }, { status: 500 }); }
}
