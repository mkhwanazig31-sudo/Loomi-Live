"use client";
import { useEffect, useState } from "react";
import { auth } from "../../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

declare global {
  interface Window {
    PaystackPop: any;
  }
}

const PACKS = [
  { id: "keys100", keys: 100, rand: 100, label: "100 Keys", popular: false },
  { id: "keys320", keys: 320, rand: 280, label: "320 Keys, Most Popular", popular: true },
  { id: "keys1100", keys: 1100, rand: 900, label: "1100 Keys", popular: false },
];

export default function BuyKeys() {
  const [ready, setReady] = useState(false);
  const [paying, setPaying] = useState(false);
  const [status, setStatus] = useState("");
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    if (window.PaystackPop) {
      setReady(true);
    } else {
      const s = document.createElement("script");
      s.src = "https://js.paystack.co/v2/inline.js";
      s.onload = () => setReady(true);
      s.onerror = () => setStatus("Paystack failed to load, check your connection");
      document.body.appendChild(s);
    }
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  const pay = (pack: (typeof PACKS)[number]) => {
    if (!ready) return alert("Loading...");
    if (!user) return alert("Login first, then buy keys");
    if (!user.email) return alert("Your account has no email, login with email first");

    const publicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
    if (!publicKey) return alert("Paystack public key is missing in Vercel");

    setPaying(true);
    setStatus("");

    const popup = new window.PaystackPop();
    popup.newTransaction({
      key: publicKey,
      email: user.email,
      amount: pack.rand * 100,
      currency: "ZAR",
      reference: `LOOMI-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
      metadata: { uid: user.uid, pack: pack.id },
      onSuccess: (res: any) => {
        setStatus(`Payment done. Keys loading. Ref: ${res.reference}`);
        setPaying(false);
        setTimeout(() => {
          window.location.href = "/";
        }, 2000);
      },
      onCancel: () => {
        setPaying(false);
        setStatus("Payment cancelled");
      },
      onError: (err: any) => {
        setPaying(false);
        setStatus(err?.message || "Payment error, try again");
      },
    });
  };

  return (
    <div className="min-h-screen bg-black text-white max-w-md mx-auto p-6">
      <h1 className="text-2xl font-bold">Get Loomi Keys 🔑</h1>
      <p className="text-zinc-400 text-sm mt-1">Unlock VIP and Premium Stickers</p>
      {!user && <p className="text-xs text-yellow-400 mt-3">Login first to buy keys</p>}

      <div className="mt-6 space-y-3">
        {PACKS.map((pack) => (
          <button
            key={pack.id}
            disabled={!ready || paying}
            onClick={() => pay(pack)}
            className={
              pack.popular
                ? "w-full bg-white text-black p-4 rounded-xl flex justify-between font-bold border-2 border-yellow-400 disabled:opacity-50"
                : "w-full bg-zinc-900 p-4 rounded-xl flex justify-between border border-zinc-800 disabled:opacity-50"
            }
          >
            <span>{pack.label}</span>
            <b>R{pack.rand}</b>
          </button>
        ))}
      </div>

      {status && <p className="text-center text-xs mt-4 text-yellow-300">{status}</p>}
      <p className="text-center text-xs mt-4">
        {ready ? "Paystack ready, Card, EFT, Scan to Pay" : "Loading..."}
      </p>
      <p className="text-xs text-zinc-500 mt-6 text-center">Secure via Paystack, Virtual Loomi Keys</p>
      <button onClick={() => (window.location.href = "/")} className="w-full mt-8 text-sm text-zinc-400 underline">
        Back to Live
      </button>
    </div>
  );
}
