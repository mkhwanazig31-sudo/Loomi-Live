"use client";

import Link from "next/link";

export default function DevBoard() {
  const tasks = [
    { name: "Pre-register Main", status: "done", note: "Main online, launch page" },
    { name: "Buy Keys Page Dev", status: "done", note: "Gold page, pack id + login token" },
    { name: "Tailwind CSS Fix", status: "done", note: "globals.css added" },
    { name: "Restore Dev Home", status: "doing", note: "app/page.tsx has buy-keys code inside" },
    { name: "Paystack Initialize API", status: "doing", note: "Create app/api/paystack/initialize/route.ts" },
    { name: "Paystack Webhook", status: "doing", note: "Check route.ts, credits Firestore keys" },
    { name: "Keys Balance Firestore", status: "doing", note: "No localStorage, loomi_users keys" },
    { name: "VIP Unlock", status: "todo", note: "Check vip page file" },
    { name: "Agora SDK Camera", status: "todo", note: "Host video, go live" },
    { name: "Go Live Paystack Keys", status: "todo", note: "Replace test keys with live keys" },
  ];

  return (
    <div className="min-h-screen bg-black text-white max-w-md mx-auto p-4">
      <h1 className="text-xl font-bold">Loomi Dev Board</h1>
      <p className="text-zinc-500 text-xs mt-1">What we are working on</p>

      <div className="mt-6 space-y-3">
        {tasks.map((t) => (
          <div
            key={t.name}
            className={`p-3 rounded-xl border flex justify-between items-center ${
              t.status === "done"
                ? "bg-green-950/30 border-green-900"
                : t.status === "doing"
                ? "bg-yellow-950/30 border-yellow-800"
                : "bg-zinc-900 border-zinc-800"
            }`}
          >
            <div>
              <p className="font-bold text-sm">{t.name}</p>
              <p className="text-xs text-zinc-400 mt-0.5">{t.note}</p>
            </div>
            <span
              className={`text-xs px-2 py-1 rounded-full font-bold ${
                t.status === "done"
                  ? "bg-green-600"
                  : t.status === "doing"
                  ? "bg-yellow-500 text-black"
                  : "bg-zinc-700"
              }`}
            >
              {t.status.toUpperCase()}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-6 flex gap-2">
        <Link href="/" className="flex-1 bg-white text-black py-2 rounded-xl font-bold text-sm text-center">
          Go to Live App
        </Link>
        <Link href="/buy-keys" className="flex-1 bg-zinc-800 py-2 rounded-xl font-bold text-sm border border-zinc-700 text-center">
          Go to Buy Keys
        </Link>
      </div>
    </div>
  );
}
