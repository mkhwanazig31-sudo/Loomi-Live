import { NextResponse } from "next/server";
import crypto from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PACKS: Record<string, { amount: number; coins: number }> = {
  keys100: { amount: 10000, coins: 100 },
  keys320: { amount: 28000, coins: 320 },
  keys1100: { amount: 90000, coins: 1100 },
};

function parseMetadata(raw: any) {
  if (!raw) return {};
  if (typeof raw === "object") return raw;
  if (typeof raw === "string") {
    try { return JSON.parse(raw); } catch { return {}; }
  }
  return {};
}

export async function GET() {
  return NextResponse.json({ ok: true, webhook: "loomi-paystack-rest-v2" });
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
    if (!uid || !pack) return NextResponse.json({ ok: true, ignored: "no-uid-or-pack" });
    if (v.data.currency !== "ZAR" || Number(v.data.amount) !== pack.amount) {
      return NextResponse.json({ ok: true, ignored: "amount-mismatch" });
    }

    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "loomi-live";
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.FIREBASE_API_KEY || "";
    const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
    const keyParam = apiKey ? `?key=${encodeURIComponent(apiKey)}` : "";
    const root = `projects/${projectId}/databases/(default)/documents`;

    let userDocName = `${root}/loomi_users/${uid}`;

    const qRes = await fetch(`${base}:runQuery${keyParam}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "loomi_users" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "uid" },
              op: "EQUAL",
              value: { stringValue: uid },
            },
          },
          limit: 1,
        },
      }),
    });
    if (qRes.ok) {
      const rows = await qRes.json();
      const found = Array.isArray(rows) ? rows.find((r: any) => r.document?.name) : null;
      if (found?.document?.name) userDocName = found.document.name;
    }

    const commitRes = await fetch(`${base}:commit${keyParam}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        writes: [
          {
            update: {
              name: `${root}/loomi_topups/${reference}`,
              fields: {
                uid: { stringValue: uid },
                pack: { stringValue: packId },
                coins: { integerValue: String(pack.coins) },
                amount: { integerValue: String(Number(v.data.amount)) },
                currency: { stringValue: String(v.data.currency) },
                createdAt: { timestampValue: new Date().toISOString() },
              },
            },
            currentDocument: { exists: false },
          },
          {
            update: {
              name: userDocName,
              fields: { uid: { stringValue: uid } },
            },
            updateMask: { fieldPaths: ["uid"] },
          },
          {
            transform: {
              document: userDocName,
              fieldTransforms: [
                {
                  fieldPath: "keys",
                  increment: { integerValue: String(pack.coins) },
                },
              ],
            },
          },
        ],
      }),
    });

    if (!commitRes.ok) {
      const text = await commitRes.text();
      if (text.includes("FAILED_PRECONDITION") || text.includes("already exists")) {
        return NextResponse.json({ ok: true, duplicate: true, credited: 0 });
      }
      console.error("Firestore commit failed:", commitRes.status, text);
      return NextResponse.json({ error: "Firestore commit failed" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, duplicate: false, credited: pack.coins });
  } catch (err: any) {
    console.error("Webhook error:", err);
    return NextResponse.json({ error: err.message || "Webhook failed" }, { status: 500 });
  }
}
