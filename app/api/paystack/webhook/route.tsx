import { NextResponse } from "next/server";
import crypto from "crypto";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb } from "../../../../lib/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Server decides coins from amount paid, metadata coins are never trusted
const PACKS: Record<string, { amount: number; coins: number }> = {
  keys100: { amount: 10000, coins: 100 },
  keys320: { amount: 28000, coins: 320 },
  keys1100: { amount: 90000, coins: 1100 },
};

export async function POST(req: Request) {
  try {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) return NextResponse.json({ error: "Paystack not configured" }, { status: 500 });

    const raw = await req.text();
    const signature = req.headers.get("x-paystack-signature") || "";
    const hash = crypto.createHmac("sha512", secret).update(raw).digest("hex");

    const hashBuf = Buffer.from(hash);
    const sigBuf = Buffer.from(signature);
    if (hashBuf.length !== sigBuf.length || !crypto.timingSafeEqual(hashBuf, sigBuf)) {
      return NextResponse.json({ error: "Bad signature" }, { status: 401 });
    }

    const event = JSON.parse(raw);
    if (event.event !== "charge.success") return NextResponse.json({ ok: true });
    if (!event.data?.reference) return NextResponse.json({ error: "No reference" }, { status: 400 });

    const reference = String(event.data.reference);
    let metadata = event.data.metadata || {};
    if (typeof metadata === "string") {
      try {
        metadata = JSON.parse(metadata);
      } catch {
        metadata = {};
      }
    }

    const uid = metadata.uid ? String(metadata.uid) : "";
    const packId = metadata.pack ? String(metadata.pack) : "";
    const pack = PACKS[packId];
    if (!uid || !pack) return NextResponse.json({ error: "No uid or pack" }, { status: 400 });

    const verify = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${secret}` } }
    );
    const v = await verify.json();

    if (!v.status || !v.data || v.data.status !== "success") {
      return NextResponse.json({ error: "Not verified" }, { status: 400 });
    }
    if (v.data.currency !== "ZAR" || Number(v.data.amount) !== pack.amount) {
      return NextResponse.json({ error: "Amount does not match pack" }, { status: 400 });
    }

    const db = getAdminDb();
    const topupRef = db.collection("loomi_topups").doc(reference);
    const userRef = db.collection("loomi_users").doc(uid);
    let duplicate = false;

    await db.runTransaction(async (tx) => {
      const already = await tx.get(topupRef);
      if (already.exists) {
        duplicate = true;
        return;
      }
      tx.set(userRef, { keys: FieldValue.increment(pack.coins) }, { merge: true });
      tx.set(topupRef, {
        uid,
        pack: packId,
        coins: pack.coins,
        amount: Number(v.data.amount),
        currency: v.data.currency,
        createdAt: FieldValue.serverTimestamp(),
      });
    });

    return NextResponse.json({ ok: true, duplicate, credited: duplicate ? 0 : pack.coins });
  } catch (err: any) {
    console.error("Webhook error:", err);
    return NextResponse.json({ error: err.message || "Webhook failed" }, { status: 500 });
  }
}
