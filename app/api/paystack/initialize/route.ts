import { NextResponse } from "next/server";
import { getAuth } from "firebase-admin/auth";
import { getAdminDb } from "../../../../lib/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Server sets price. Phone only sends pack id.
const PACKS: Record<string, { amount: number; coins: number }> = {
  keys100: { amount: 10000, coins: 100 },
  keys320: { amount: 28000, coins: 320 },
  keys1100: { amount: 90000, coins: 1100 },
};

export async function POST(req: Request) {
  try {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      return NextResponse.json({ error: "Paystack not configured" }, { status: 500 });
    }

    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) {
      return NextResponse.json({ error: "Log in first" }, { status: 401 });
    }

    // Starts Firebase Admin app, then verifies login token
    getAdminDb();
    const decoded = await getAuth().verifyIdToken(token);
    const uid = decoded.uid;
    const email = decoded.email;
    if (!email) {
      return NextResponse.json({ error: "Account has no email" }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const packId = String(body.pack || "");
    const pack = PACKS[packId];
    if (!pack) {
      return NextResponse.json({ error: "Invalid pack" }, { status: 400 });
    }

    const origin = req.headers.get("origin") || "https://loomi-live-qaba.vercel.app";
    const reference = `LOOMI-${Date.now()}-${Math.floor(Math.random() * 100000)}`;

    const res = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        amount: pack.amount,
        currency: "ZAR",
        reference,
        callback_url: `${origin}/buy-keys`,
        metadata: { uid, pack: packId },
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.status || !data.data?.authorization_url) {
      return NextResponse.json(
        { error: data.message || "Payment could not start" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      authorization_url: data.data.authorization_url,
      reference: data.data.reference,
    });
  } catch (err: any) {
    console.error("Initialize error:", err);
    return NextResponse.json(
      { error: err.message || "Payment could not start" },
      { status: 500 }
    );
  }
}
