// DEV BRANCH - LOOMI LIVE CLEAN FOR EVERYBODY
// Paste into: app/buy-keys/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { collection, doc, getDocs, onSnapshot, query, where } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";

const PACKS = [
  { id: "keys100", coins: 100, price: 100, tag: "Starter" },
  { id: "keys320", coins: 320, price: 280, tag: "Popular" },
  { id: "keys1100", coins: 1100, price: 900, tag: "Best value" },
];

export default function BuyKeysPage() {
  const [user, setUser] = useState<any>(null);
  const [username, setUsername] = useState("");
  const [keys, setKeys] = useState(0);
  const [selected, setSelected] = useState(1);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let unsubDoc: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (unsubDoc) unsubDoc();
      if (!u) {
        setLoading(false);
        return;
      }

      const ref = doc(db, "loomi_users", u.uid);
      unsubDoc = onSnapshot(
        ref,
        async (snap) => {
          if (snap.exists()) {
            const data: any = snap.data();
            setUsername(data.username || "");
            setKeys(Number(data.keys || 0));
          } else {
            try {
              const q = await getDocs(
                query(collection(db, "loomi_users"), where("uid", "==", u.uid))
              );
              if (!q.empty) {
                const data: any = q.docs[0].data();
                setUsername(data.username || "");
                setKeys(Number(data.keys || 0));
              }
            } catch {}
          }
          setLoading(false);
        },
        () => setLoading(false)
      );
    });

    return () => {
      unsubAuth();
      if (unsubDoc) unsubDoc();
    };
  }, []);

  const buy = async () => {
    setError("");
    if (!user) return setError("Log in first");
    if (buying) return;

    const pack = PACKS[selected];
    setBuying(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pack: pack.id }),
      });
      const data = await res.json().catch(() => ({}));
      const url =
        data.authorization_url ||
        data.authorizationUrl ||
        data.data?.authorization_url ||
        data.url;
      if (!res.ok || !url) {
        throw new Error(data.error || data.message || "Payment could not start");
      }
      window.location.href = url;
    } catch (e: any) {
      setError(e.message || "Payment could not start");
      setBuying(false);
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
          <h1 className="text-xl font-black">Buy Keys</h1>
        </div>
      </div>

      {!user ? (
        <div className="bg-[#16161D] border border-white/10 rounded-3xl p-5 text-center space-y-3">
          <p className="text-sm text-white/70">Log in first so keys go to your account.</p>
          <Link href="/" className="block bg-[#E8C469] text-black py-3 rounded-full font-bold text-sm">
            Go to Login
          </Link>
        </div>
      ) : (
        <>
          <div className="bg-gradient-to-r from-[#E8C469] to-orange-400 text-black rounded-3xl p-5">
            <p className="text-xs font-bold">@{username || "loading"}</p>
            <p className="text-4xl font-black mt-1">{keys} 🪙</p>
            <p className="text-[11px] font-bold opacity-70">Current balance</p>
          </div>

          <div className="space-y-3">
            {PACKS.map((pack, i) => (
              <button
                key={pack.id}
                onClick={() => setSelected(i)}
                className={`w-full rounded-3xl p-4 flex items-center justify-between border text-left ${
                  selected === i
                    ? "bg-[#E8C469] text-black border-[#E8C469]"
                    : "bg-[#16161D] border-white/10"
                }`}
              >
                <span>
                  <span className="block text-[10px] font-black tracking-widest uppercase opacity-70">
                    {pack.tag}
                  </span>
                  <span className="block text-2xl font-black">{pack.coins} Keys</span>
                </span>
                <span className="text-xl font-black">R{pack.price}</span>
              </button>
            ))}
          </div>

          {error && <p className="text-red-400 text-xs text-center">{error}</p>}

          <button
            onClick={buy}
            disabled={buying}
            className="w-full bg-[#E8C469] text-black py-4 rounded-full font-black disabled:opacity-50"
          >
            {buying ? "Opening Paystack..." : `Pay R${PACKS[selected].price} with Paystack`}
          </button>

          <p className="text-[11px] text-white/40 text-center">
            Keys are for gifts, VIP and in-app features. Payment is secure via Paystack.
          </p>
        </>
      )}
    </div>
  );
}
