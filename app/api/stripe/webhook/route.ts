// DEV BRANCH - LOOMI LIVE CLEAN FOR EVERYBODY
// Paste into: app/api/stripe/webhook/route.ts
// Stripe is removed. Paystack is the only payment system.
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    { error: "Stripe removed. Use Paystack." },
    { status: 410 }
  );
}

export async function POST() {
  return NextResponse.json(
    { error: "Stripe removed. Use Paystack." },
    { status: 410 }
  );
}
