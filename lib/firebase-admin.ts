import admin from "firebase-admin";

function parseServiceAccount(raw: string) {
  let text = raw.trim();

  // If stored as base64, decode it first
  if (!text.startsWith("{") && !text.startsWith('"')) {
    try {
      text = Buffer.from(text, "base64").toString("utf8").trim();
    } catch {}
  }

  let parsed = JSON.parse(text);

  // If double-encoded as a JSON string, parse again
  if (typeof parsed === "string") {
    parsed = JSON.parse(parsed);
  }

  if (parsed.private_key) {
    parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
  }

  return parsed;
}

function initAdmin() {
  if (admin.apps.length) return admin.app();

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) {
    throw new Error("Missing FIREBASE_SERVICE_ACCOUNT_JSON in Vercel Environment Variables");
  }

  const serviceAccount = parseServiceAccount(raw);

  return admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

export function getAdminApp() {
  return initAdmin();
}

export function getAdminDb() {
  initAdmin();
  return admin.firestore();
}

export function getAdminAuth() {
  initAdmin();
  return admin.auth();
}

// Lazy db, so build does not crash just from importing this file
export const db: any = new Proxy(
  {},
  {
    get(_target, prop) {
      const realDb: any = getAdminDb();
      const value = realDb[prop];
      return typeof value === "function" ? value.bind(realDb) : value;
    },
  }
);

export default admin;
