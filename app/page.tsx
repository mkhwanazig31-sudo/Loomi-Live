// MAIN BRANCH VERSION - PRE-REGISTER ONLY - DO NOT PUT FULL APP HERE
// Live until 1 Jan 2027 00:00 SAST, then auto-unlocks. Dev lives on dev branch.
// Creator Access code: loomi2027 | Dev link: ?dev=loomi
"use client";
import { useEffect, useState } from "react";
import { db } from "../lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

const LAUNCH = new Date("2027-01-01T00:00:00+02:00").getTime();

export default function MainPreRegister() {
  const [now, setNow] = useState(Date.now());
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Both");
  const [updates, setUpdates] = useState(true);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [creatorCode, setCreatorCode] = useState("");
  const [creatorOK, setCreatorOK] = useState(false);

  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);

  const diff = Math.max(0, LAUNCH - now);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  const unlocked = diff <= 0;

  const submit = async () => {
    setError("");
    if (!name.trim()) return setError("Enter your name");
    if (!email.includes("@")) return setError("Enter a real email");
    setBusy(true);
    try {
      await addDoc(collection(db, "loomi_pre_registrations"), {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role,
        updates,
        createdAt: serverTimestamp(),
      });
      setDone(true);
    } catch (e: any) {
      setError(e?.message || "Could not save - try again");
    }
    setBusy(false);
  };

  const checkCreator = () => {
    if (creatorCode.trim() === "loomi2027") {
      setCreatorOK(true);
    } else {
      setError("Wrong Creator Code");
    }
  };

  if (unlocked) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F9A8D4] via-[#E879F9] to-[#8B5CF6] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-[420px] bg-white/15 backdrop-blur-2xl border border-white/30 rounded-[32px] p-6 text-center space-y-3">
          <div className="text-[64px]">🐼</div>
          <h1 className="text-[32px] font-black">Loomi Live</h1>
          <p className="text-sm text-white/90">We are LIVE! 🎉</p>
          <p className="text-xs text-white/70">Launch time reached — full app is now open.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F9A8D4] via-[#E879F9] to-[#8B5CF6] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-[420px] bg-white/15 backdrop-blur-2xl border border-white/30 rounded-[32px] p-5 space-y-4 shadow-[0_25px_60px_rgba(139,92,246,0.5)]">
        <div className="flex flex-col items-center gap-2">
          <div className="w-[88px] h-[88px] rounded-[28px] bg-white shadow-[0_15px_40px_rgba(0,0,0,0.3)] flex items-center justify-center text-[52px]">🐼</div>
          <p className="text-[11px] tracking-[0.3em] text-white/80 font-bold">WELCOME TO</p>
          <h1 className="text-[34px] leading-none font-black text-center drop-shadow-[0_4px_12px_rgba(0,0,0,0.3)]">Loomi Live <span className="inline-block w-3 h-3 bg-red-500 rounded-full align-middle"></span></h1>
          <p className="text-[12px] text-white/80 text-center">SA&apos;s 18+ Live App • Go Live • Get Paid • Virtual Only</p>
        </div>

        <div className="bg-black/30 rounded-2xl p-3 text-center">
          <p className="text-[11px] tracking-widest text-white/70 font-bold">LAUNCHING IN</p>
          <p className="text-[22px] font-black mt-1">{days}d : {String(hours).padStart(2, "0")}h : {String(mins).padStart(2, "0")}m : {String(secs).padStart(2, "0")}s</p>
          <p className="text-[11px] text-white/60 mt-1">1 January 2027 • 00:00 SAST</p>
        </div>

        {done ? (
          <div className="bg-white text-black rounded-2xl p-4 text-center space-y-2">
            <p className="text-[28px]">🎉</p>
            <p className="font-bold">You&apos;re pre-registered, {name}!</p>
            <p className="text-xs text-black/60">We&apos;ll email you the release link at {email}. First 30 creators get in Friday 8pm.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="font-bold text-center">Pre-Register — Get Early Access</p>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="w-full bg-white/25 border border-white/40 rounded-2xl p-3.5 text-sm outline-none placeholder:text-white/70 text-white" />
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email for updates + release link" type="email" className="w-full bg-white/25 border border-white/40 rounded-2xl p-3.5 text-sm outline-none placeholder:text-white/70 text-white" />
            <div className="flex gap-2">
              {["Host", "Viewer", "Both"].map((r) => (
                <button key={r} onClick={() => setRole(r)} className={`flex-1 py-2.5 rounded-full text-xs font-bold ${role === r ? "bg-white text-black" : "bg-white/20 border border-white/30"}`}>{r}</button>
              ))}
            </div>
            <label className="flex gap-2 items-center text-xs"><input type="checkbox" checked={updates} onChange={(e) => setUpdates(e.target.checked)} className="w-4 h-4 accent-white" /> Email me updates + release link</label>
            {error && <p className="text-xs text-center bg-red-500/80 rounded-xl py-2 px-3">{error}</p>}
            <button onClick={submit} disabled={busy} className="w-full bg-white text-black py-4 rounded-full font-black text-sm">{busy ? "Saving..." : "Pre-Register — I&apos;m In 🚀"}</button>
            <p className="text-[11px] text-white/60 text-center">18+ only • Virtual only • No meetups • No spam, just launch link</p>
          </div>
        )}

        <div className="bg-black/20 rounded-2xl p-3 space-y-2">
          <p className="text-xs font-bold text-center">Creator Access</p>
          {creatorOK ? (
            <p className="text-xs text-center bg-green-500/80 rounded-xl py-2 px-3">Creator access granted ✅ — Check DM for dev link (?dev=loomi)</p>
          ) : (
            <div className="flex gap-2">
              <input value={creatorCode} onChange={(e) => setCreatorCode(e.target.value)} placeholder="Creator code" className="flex-1 bg-white/20 border border-white/30 rounded-full px-4 py-2.5 text-xs outline-none placeholder:text-white/60" />
              <button onClick={checkCreator} className="bg-white text-black px-4 rounded-full text-xs font-bold">Unlock</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
