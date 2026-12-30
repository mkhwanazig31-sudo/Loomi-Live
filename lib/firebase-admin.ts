import admin from "firebase-admin";

function initAdmin() {
  if (admin.apps.length) return admin;

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) {
    throw new Error("Missing FIREBASE_SERVICE_ACCOUNT_JSON in Vercel Environment Variables");
  }

  const serviceAccount = JSON.parse(raw);

  // Vercel sometimes stores the private key with \n as text, fix it back to real line breaks
  if (serviceAccount.private_key) {
    serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, "\n");
  }

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });

  return admin;
}

export function getAdminDb() {
  initAdmin();
  return admin.firestore();
}

// Lazy db, so the build does not crash just from importing this file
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
