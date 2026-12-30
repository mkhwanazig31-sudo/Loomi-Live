// DEV BRANCH - LOOMI LIVE CLEAN FOR EVERYBODY
// Paste into: app/vip/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  getDocs,
  query,
  runTransaction,
  where,
} from "firebase/firestore";
import { auth, db } from "../../../lib/firebase";

const VIP_COST = 30;
const VIP_DAYS = 30;

export default function VipPage() {
  const [user, setUser] = useState<any>(null);
  const [username, setUsername] = useState("");
  const [userDocId, setUserDocId] = useState("");
  const [keys, setKeys] = useState(0);
  const [vipUntilMs, setVipUntilMs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const isVip = vipUntilMs > Date.now();

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u) {
        setLoading(false);
        return;
      }
      try {
        const snap = await getDocs(
          query(collection(db, "loomi_users"), where("uid", "==", u.uid))
        );
        if (!snap.empty) {
          const data: any = snap.docs[0].data();
          setUserDocId(snap.docs[0].id);
          setUsername(data.username || "");
          setKeys(data.keys || 0);
          setVipUntilMs(data.vipUntilMs || 0);
        }
      } catch {
        setError("Could not load your account");
      } finally {
        setLoading(false);
      }
    });
  }, []);

  const unlockVip = async () => {
    setError("");
    setDone("");
    if (!user || !userDocId) return setError("Log in first");
    if (busy) return;
    if (!confirm(`Unlock VIP for ${VIP_COST} keys?`)) return;

    setBusy(true);
    try {
      const ref = doc(db, "loomi_users", userDocId);
      const newUntil = Date.now() + VIP_DAYS * 24 * 60 * 60 * 1000;

      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) throw new Error("Account not found");
        const data: any = snap.data();
        const balance = data.keys || 0;
        if (balance < VIP_COST) {
          throw new Error("Not enough keys. Buy keys first.");
        }
        tx.update(ref, {
          keys: balance - VIP_COST,
          isVip: true,
          vipUntilMs: newUntil,
        });
      });

      setKeys((k) => k - VIP_COST);
      setVipUntilMs(newUntil);
      setDone("VIP unlocked. Welcome in.");
    } catch (e: any) {
      setError(e.message || "VIP unlock failed");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0E] text-white flex items-center justify-center">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0E] text-white max-w-[430px] mx-auto p-4 space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/" className="text-2xl">←</Link>
        <div>
          <p className="text-[10px] tracking-[0.25em] text-[#E8C469] font-bold">
            LOOMI LIVE
          </p>
          <h1 className="text-xl font-black">VIP</h1>
        </div>
      </div>

      {!user ? (
        <div className="bg-[#16161D] border border-white/10 rounded-3xl p-5 text-center space-y-3">
          <p className="text-sm text-white/70">Log in first.</p>
          <Link
            href="/"
            className="block bg-[#E8C469] text-black py-3 rounded-full font-bold text-sm"
          >
            Go to Login
          </Link>
        </div>
      ) : (
        <>
          <div className="bg-gradient-to-r from-[#E8C469] to-orange-400 text-black rounded-3xl p-5">
            <p className="text-xs font-bold">@{username || "loading"}</p>
            <p className="text-4xl font-black mt-1">
              {isVip ? "VIP 👑" : "Not VIP"}
            </p>
            <p className="text-[11px] font-bold opacity-70">
              {isVip
                ? "Active until " + new Date(vipUntilMs).toLocaleDateString()
                : `${keys} keys balance`}
            </p>
          </div>

          <div className="bg-[#16161D] border border-white/10 rounded-3xl p-5 space-y-3 text-sm">
            <h2 className="font-black">VIP perks</h2>
            <p>👑 Gold VIP badge on your profile</p>
            <p>✨ Gold name in live chat</p>
            <p>🔥 Priority boost in Discover</p>
            <p>🎁 Exclusive VIP gifts and stickers</p>
            <p>🚀 Early access to new Loomi features</p>
          </div>

          {error && <p className="text-red-400 text-xs text-center">{error}</p>}
          {done && <p className="text-green-400 text-xs text-center">{done}</p>}

          {!isVip && (
            <button
              onClick={unlockVip}
              disabled={busy}
              className="w-full bg-[#E8C469] text-black py-4 rounded-full font-black disabled:opacity-50"
            >
              {busy ? "Unlocking..." : `Unlock VIP - ${VIP_COST} Keys / ${VIP_DAYS} days`}
            </button>
          )}

          <Link
            href="/buy-keys"
            className="block text-center bg-[#16161D] border border-white/10 py-3.5 rounded-full font-bold text-sm"
          >
            Buy Keys
          </Link>
        </>
      )}
    </div>
  );
}
