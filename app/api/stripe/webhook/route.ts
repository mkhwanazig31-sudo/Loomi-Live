// FILE: app/api/stripe/webhook/route.ts — create this file in your repo
// Backup: Stripe sends this when payment completes. Main crediting happens via /verify (no service-account key needed).
// Set STRIPE_WEBHOOK_SECRET in Vercel from Stripe Dashboard > Developers > Webhooks > Add endpoint: https://loomi-live-qaba.vercel.app/api/stripe/webhook
import { NextResponse } from "next/server";
import Stripe from "stripe";

export async function POST(req: Request) {
  try {
    const secret = process.env.STRIPE_SECRET_KEY;
    const whSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret || !whSecret) return NextResponse.json({ received: true, note: "Webhook secret not set - verify route is primary" });
    const stripe = new Stripe(secret);
    const body = await req.text();
    const sig = req.headers.get("stripe-signature") || "";
    let event: Stripe.Event;
    try { event = stripe.webhooks.constructEvent(body, sig, whSecret); } catch (e: any) { return NextResponse.json({ error: `Webhook signature failed: ${e.message}` }, { status: 400 }); }
    if (event.type === "checkout.session.completed") {
      const s = event.data.object as Stripe.Checkout.Session;
      console.log("STRIPE PAID:", s.id, s.metadata?.uid, s.metadata?.coins, s.amount_total);
      // Crediting is done by /verify on return - this log is your audit trail if user closes tab before return.
    }
    return NextResponse.json({ received: true });
  } catch (e: any) { return NextResponse.json({ error: e?.message || "Webhook error" }, { status: 500 }); }
}
