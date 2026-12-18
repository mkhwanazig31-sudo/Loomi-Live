// DEV BRANCH - LOOMI LIVE CLEAN FOR EVERYBODY
// Paste into: app/api/paystack/webhook/route.ts
import { NextResponse } from "next/server";
import crypto from "crypto";
import admin from "firebase-admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PACKS: Record<number, number> = {
  100: 100,
  320: 280,
  1100: 900,
};

function getAdminDb() {
  if (!admin.apps.length) {
    const projectId =
      process.env.FIREBASE_ADMIN_PROJECT_ID || "loomi-live";
    const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(
      /\\n/g,
      "\n"
    );

    if (!clientEmail || !privateKey) {
      throw new Error("Firebase Admin env missing in Vercel");
    }

    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  }
  return admin.firestore();
}

export async function POST(req: Request) {
  try {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      return NextResponse.json(
        { error: "Paystack secret key missing in Vercel" },
        { status: 500 }
      );
    }

    const rawBody = await req.text();
    const signature = req.headers.get("x-paystack-signature") || "";
    const expected = crypto
      .createHmac("sha512", secret)
      .update(rawBody)
      .digest("hex");

    const valid =
      signature.length === expected.length &&
      crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expected)
      );

    if (!valid) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const event = JSON.parse(rawBody);
    if (event.event !== "charge.success") {
      return NextResponse.json({ ok: true, ignored: event.event });
    }

    const data = event.data || {};
    const reference = String(data.reference || "");
    const username = String(data.metadata?.username || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "");
    const coins = Number(data.metadata?.coins);
    const priceZar = PACKS[coins];

    if (!reference || username.length < 3 || !priceZar) {
      return NextResponse.json({ error: "Invalid payment data" }, { status: 400 });
    }
    if (data.status !== "success") {
      return NextResponse.json({ ok: true, ignored: data.status });
    }
    if (data.currency !== "ZAR" || Number(data.amount) !== priceZar * 100) {
      return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
    }

    const db = getAdminDb();

    await db.runTransaction(async (tx) => {
      const paymentRef = db.collection("loomi_payments").doc(reference);
      const paymentSnap = await tx.get(paymentRef);
      if (paymentSnap.exists) return;

      const userSnap = await tx.get(
        db.collection("loomi_users").where("username", "==", username).limit(1)
      );
      if (userSnap.empty) {
        throw new Error("User not found: " + username);
      }

      const userRef = userSnap.docs[0].ref;
      tx.update(userRef, {
        keys: admin.firestore.FieldValue.increment(coins),
      });
      tx.set(paymentRef, {
        reference,
        username,
        coins,
        amountZar: priceZar,
        currency: "ZAR",
        status: "success",
        provider: "paystack",
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || "Webhook failed" },
      { status: 500 }
    );
  }
}
