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

function parseMetadata(raw: any) {
  if (!raw) return {};
  if (typeof raw === "object") return raw;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }
  return {};
}

export async function GET() {
  return NextResponse.json({ ok: true, webhook: "loomi-paystack" });
}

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
    if (!event.data?.reference) return NextResponse.json({ ok: true, ignored: "no-reference" });

    const reference = String(event.data.reference);
    const eventMeta = parseMetadata(event.data.metadata);

    const verify = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${secret}` } }
    );
    const v = await verify.json();

    if (!v.status || !v.data || v.data.status !== "success") {
      return NextResponse.json({ error: "Not verified" }, { status: 400 });
    }

    const verifiedMeta = parseMetadata(v.data.metadata);
    const uid = String(verifiedMeta.uid || eventMeta.uid || "");
    const packId = String(verifiedMeta.pack || eventMeta.pack || "");
    const pack = PACKS[packId];

    if (!uid || !pack) {
      console.error("Webhook missing uid or pack", { reference, uid, packId });
      return NextResponse.json({ ok: true, ignored: "no-uid-or-pack" });
    }
    if (v.data.currency !== "ZAR" || Number(v.data.amount) !== pack.amount) {
      console.error("Webhook amount mismatch", { reference, amount: v.data.amount, packId });
      return NextResponse.json({ ok: true, ignored: "amount-mismatch" });
    }

    const db = getAdminDb();
    const topupRef = db.collection("loomi_topups").doc(reference);
    const userRefById = db.collection("loomi_users").doc(uid);
    let duplicate = false;

    await db.runTransaction(async (tx) => {
      const already = await tx.get(topupRef);
      if (already.exists) {
        duplicate = true;
        return;
      }

      const userSnap = await tx.get(userRefById);
      let userRef = userRefById;

      // Old profiles may have random doc ID with uid field inside
      if (!userSnap.exists) {
        const q = db.collection("loomi_users").where("uid", "==", uid).limit(1);
        const qs = await tx.get(q);
        if (!qs.empty) userRef = qs.docs[0].ref;
      }

      tx.set(userRef, { uid, keys: FieldValue.increment(pack.coins) }, { merge: true });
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
