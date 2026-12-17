// DEV BRANCH - LOOMI LIVE CLEAN FOR EVERYBODY
// Paste into: app/page.tsx
"use client";
export const dynamic = "force-dynamic";
import { useEffect, useRef, useState } from "react";
import { db, auth } from "../lib/firebase";
import { collection, addDoc, query, orderBy, limit, onSnapshot, serverTimestamp, doc, setDoc, deleteDoc, updateDoc, getDocs, where } from "firebase/firestore";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "firebase/auth";

type Post = { id:string; creator:string; caption:string; mediaUrl?:string; mediaType?:string; likes:number; likedBy?:string[]; createdAt?:any };
const CATS = ["All","Music","Chat","Gaming","Dancing","Comedy","Sport","Food"];
const getLSJ = (k:string,f:any)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):f}catch{return f}};
const setLS=(k:string,v:string)=>{try{localStorage.setItem(k,v)}catch{}};

export default function LoomiLive(){
  const [user,setUser]=useState<any>(null);
  const [loading,setLoading]=useState(true);
  const [mode,setMode]=useState<"login"|"signup">("login");
  const [email,setEmail]=useState(""); const [pass,setPass]=useState("");
  const [tempNick,setTempNick]=useState(""); const [nickname,setNickname]=useState("");
  const [agree,setAgree]=useState(false); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  const [keys,setKeys]=useState(0);
  const [tab,setTab]=useState<"feed"|"live"|"discover"|"dm"|"wallet">("feed");
  const [posts,setPosts]=useState<Post[]>([]);
  const [caption,setCaption]=useState(""); const [media,setMedia]=useState("");
  const [search,setSearch]=useState(""); const [cat,setCat]=useState("All");
  const [myCat,setMyCat]=useState("Chat");
  const [following,setFollowing]=useState<string[]>(()=>getLSJ("loomi_following",[]));
  const [liveHosts,setLiveHosts]=useState<any[]>([]);
  const [isLive,setIsLive]=useState(false); const [watching,setWatching]=useState<string|null>(null);
  const [camError,setCamError]=useState("");
  const [chat,setChat]=useState<any[]>([]); const [input,setInput]=useState("");
  const [dmThreads,setDmThreads]=useState<any[]>([]); const [openDM,setOpenDM]=useState<string|null>(null);
  const [dmMsgs,setDmMsgs]=useState<any[]>([]); const [dmInput,setDmInput]=useState("");
  const [showRules,setShowRules]=useState(false);
  const videoRef=useRef<HTMLVideoElement>(null); const streamRef=useRef<MediaStream|null>(null);
  const room = isLive ? nickname : watching;

  useEffect(()=>onAuthStateChanged(auth,async u=>{
    setLoading(false); setUser(u);
    if(!u){setNickname("");setKeys(0);return}
    try{
      const s=await getDocs(query(collection(db,"loomi_users"),where("uid","==",u.uid)));
      if(!s.empty){const d:any=s.docs[0].data();setNickname(d.username||"");setKeys(d.keys||0);if(d.category)setMyCat(d.category);if(d.following)setFollowing(d.following)}
    }catch{}
  }),[]);

  useEffect(()=>onSnapshot(query(collection(db,"loomi_posts"),orderBy("createdAt","desc"),limit(100)),s=>setPosts(s.docs.map(d=>({id:d.id,...d.data()} as Post))),()=>{}),[]);
  useEffect(()=>onSnapshot(collection(db,"live_rooms"),s=>setLiveHosts(s.docs.map(d=>d.data()).filter((h:any)=>h.isLive&&h.nickname!==nickname)),()=>{}),[nickname]);
  useEffect(()=>{
    if(!room){setChat([]);return}
    return onSnapshot(query(collection(db,"live_chat"),where("room","==",room),limit(100)),s=>setChat(s.docs.map(d=>({id:d.id,...d.data()} as any)).sort((a,b)=>(a.ts||0)-(b.ts||0))),()=>{});
  },[room]);
  useEffect(()=>{
    if(!nickname)return;
    return onSnapshot(query(collection(db,"loomi_dm_threads"),where("members","array-contains",nickname)),s=>setDmThreads(s.docs.map(d=>{const x:any=d.data();return{id:d.id,other:x.members.find((m:string)=>m!==nickname)||"",lastMsg:x.lastMsg||""}})),()=>{});
  },[nickname]);
  useEffect(()=>{
    if(!openDM||!nickname)return;
    const tid=[nickname,openDM].sort().join("__");
    return onSnapshot(query(collection(db,"loomi_dm_messages"),where("threadId","==",tid),orderBy("createdAt","asc"),limit(200)),s=>setDmMsgs(s.docs.map(d=>({id:d.id,...d.data()}))),()=>{});
  },[openDM,nickname]);

  const handleAuth=async()=>{
    setError("");
    if(!agree)return setError("Accept Rules first");
    if(!email.includes("@"))return setError("Enter a real email");
    if(pass.length<6)return setError("Password must be 6+ chars");
    if(busy)return; setBusy(true);
    try{
      if(mode==="signup"){
        const clean=tempNick.trim().toLowerCase().replace(/[^a-z0-9_]/g,"");
        if(clean.length<3)return setError("Username min 3 letters");
        const s=await getDocs(query(collection(db,"loomi_users"),where("username","==",clean)));
        if(!s.empty)return setError("@"+clean+" already taken");
        const c=await createUserWithEmailAndPassword(auth,email.trim(),pass);
        await setDoc(doc(db,"loomi_users",c.user.uid),{uid:c.user.uid,username:clean,email:email.trim().toLowerCase(),keys:100,category:"Chat",following:[],termsAccepted:true,createdAt:serverTimestamp()});
        setNickname(clean);setKeys(100);
      }else await signInWithEmailAndPassword(auth,email.trim(),pass);
    }catch(e:any){setError(e.code==="auth/invalid-credential"?"Wrong email or password":e.message||"Auth error")}
    finally{setBusy(false)}
  };

  const toggleFollow=async(u:string)=>{
    if(!u||u===nickname)return;
    const nx=following.includes(u)?following.filter(x=>x!==u):[...following,u];
    setFollowing(nx);setLS("loomi_following",JSON.stringify(nx));
    if(user)try{await updateDoc(doc(db,"loomi_users",user.uid),{following:nx})}catch{}
  };

  const createPost=async()=>{
    if(!caption.trim()&&!media)return alert("Add caption or media");
    await addDoc(collection(db,"loomi_posts"),{creator:nickname,caption:caption.trim().slice(0,1000),mediaUrl:media,mediaType:media.startsWith("data:video")?"video":"image",likes:0,likedBy:[],createdAt:serverTimestamp()});
    setCaption("");setMedia("");
  };
  const likePost=async(p:Post)=>{
    const liked=p.likedBy?.includes(nickname);
    const nx=liked?(p.likedBy||[]).filter(u=>u!==nickname):[...(p.likedBy||[]),nickname];
    try{await updateDoc(doc(db,"loomi_posts",p.id),{likedBy:nx,likes:Math.max(0,(p.likes||0)+(liked?-1:1))})}catch{}
  };
  const onFile=(e:any,setter:(v:string)=>void)=>{
    const f=e.target.files?.[0]; if(!f)return;
    if(f.size>8*1024*1024)return alert("File too big, under 8MB");
    const r=new FileReader(); r.onload=()=>setter(r.result as string); r.readAsDataURL(f);
  };

  const goLive=async()=>{
    if(!nickname)return alert("Log in first");
    try{
      setCamError(""); setTab("live");
      streamRef.current?.getTracks().forEach(t=>t.stop());
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user"},audio:true});
      streamRef.current=stream; setIsLive(true); setWatching(null);
      setTimeout(()=>{if(videoRef.current){videoRef.current.srcObject=stream;videoRef.current.muted=true;videoRef.current.play().catch(()=>{})}},100);
      await setDoc(doc(db,"live_rooms",nickname),{nickname,isLive:true,category:myCat,createdAt:serverTimestamp()});
    }catch(e:any){
      setCamError(e.name==="NotAllowedError"?"Camera blocked. Tap lock icon, Allow Camera, refresh.":e.name==="NotReadableError"?"Camera busy. Close other camera apps.":"Camera error: "+(e.message||"unknown"));
    }
  };
  const stopLive=async()=>{
    streamRef.current?.getTracks().forEach(t=>t.stop()); streamRef.current=null; setIsLive(false);
    try{await deleteDoc(doc(db,"live_rooms",nickname))}catch{}
  };
  const sendChat=async()=>{
    const t=input.trim(); if(!t||!room)return alert("Go live or watch first");
    setInput("");
    await addDoc(collection(db,"live_chat"),{room,user:nickname,msg:t,ts:Date.now(),createdAt:serverTimestamp()});
  };
  const sendDM=async()=>{
    if(!openDM||!dmInput.trim())return;
    const tid=[nickname,openDM].sort().join("__"); const t=dmInput.trim(); setDmInput("");
    await addDoc(collection(db,"loomi_dm_messages"),{threadId:tid,sender:nickname,receiver:openDM,msg:t,createdAt:serverTimestamp()});
    await setDoc(doc(db,"loomi_dm_threads",tid),{members:[nickname,openDM],lastMsg:t,lastAt:serverTimestamp()},{merge:true});
  };
  const filteredHosts=liveHosts.filter(h=>(cat==="All"||h.category===cat)&&String(h.nickname).toLowerCase().includes(search.toLowerCase()));
  const filteredPosts=posts.filter(p=>!search||p.creator.toLowerCase().includes(search.toLowerCase())||p.caption.toLowerCase().includes(search.toLowerCase()));

  if(loading)return <div className="min-h-screen bg-[#0A0A0E] text-white flex items-center justify-center">Loading...</div>;
  if(!user)return(
    <div className="min-h-screen bg-[#0A0A0E] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-[400px] bg-[#16161D] border border-white/10 rounded-3xl p-5 space-y-3">
        <p className="text-[11px] tracking-[0.25em] text-[#E8C469] font-bold text-center">LIVE • CHAT • CREATE</p>
        <h1 className="text-2xl font-black text-center">LOOMI LIVE</h1>
        <p className="text-xs text-white/50 text-center">For everybody. Watch, post, go live, earn.</p>
        <div className="flex gap-2">
          <button onClick={()=>setMode("login")} className={`flex-1 py-2 rounded-full text-xs font-bold ${mode==="login"?"bg-[#E8C469] text-black":"bg-[#0A0A0E] border border-white/10"}`}>Login</button>
          <button onClick={()=>setMode("signup")} className={`flex-1 py-2 rounded-full text-xs font-bold ${mode==="signup"?"bg-[#E8C469] text-black":"bg-[#0A0A0E] border border-white/10"}`}>Create account</button>
        </div>
        {mode==="signup"&&<input value={tempNick} onChange={e=>setTempNick(e.target.value)} placeholder="Username e.g. thabo" className="w-full bg-[#0A0A0E] border border-white/10 rounded-xl p-3 text-sm outline-none"/>}
        <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" type="email" className="w-full bg-[#0A0A0E] border border-white/10 rounded-xl p-3 text-sm outline-none"/>
        <input value={pass} onChange={e=>setPass(e.target.value)} placeholder="Password (6+ chars)" type="password" className="w-full bg-[#0A0A0E] border border-white/10 rounded-xl p-3 text-sm outline-none"/>
        <label className="flex gap-2 items-center text-xs"><input type="checkbox" checked={agree} onChange={e=>setAgree(e.target.checked)} className="w-4 h-4 accent-[#E8C469]"/> I accept the Rules</label>
        {error&&<p className="text-red-400 text-xs text-center">{error}</p>}
        <button onClick={handleAuth} disabled={busy} className="w-full bg-[#E8C469] text-black py-3 rounded-full font-bold disabled:opacity-50">{busy?"Please wait...":mode==="signup"?"Create account":"Login"}</button>
      </div>
    </div>
  );

  return(
    <div className="min-h-screen bg-[#0A0A0E] text-white max-w-[430px] mx-auto relative pb-[76px]">
      <div className="flex justify-between items-center px-4 py-3 border-b border-white/10 sticky top-0 bg-[#0A0A0E] z-40">
        <div><p className="text-[10px] tracking-[0.25em] text-[#E8C469] font-bold">LIVE • CHAT • CREATE</p><h1 className="font-black">LOOMI LIVE</h1></div>
        <div className="flex gap-2 items-center"><span className="bg-[#16161D] border border-white/10 px-3 py-1.5 rounded-full text-xs font-bold">🪙 {keys}</span><button onClick={()=>setShowRules(true)} className="bg-[#16161D] border border-white/10 px-3 py-1.5 rounded-full text-xs font-bold">Rules</button></div>
      </div>
      <p className="px-4 py-2 text-xs border-b border-white/5 font-bold">@{nickname} <span className="text-white/40">• {myCat}</span></p>
      {camError&&<div className="bg-red-600 px-3 py-2 text-[11px] text-center font-bold">{camError}</div>}

      {tab==="feed"&&<div className="p-4 space-y-4">
        <div className="bg-[#16161D] border border-white/10 rounded-2xl p-3 space-y-2">
          <textarea value={caption} onChange={e=>setCaption(e.target.value)} placeholder="What's happening?" className="w-full bg-[#0A0A0E] border border-white/10 rounded-xl p-3 text-sm" rows={2}/>
          {media&&(media.startsWith("data:video")?<video src={media} controls className="w-full max-h-[220px] rounded-xl"/>:<img src={media} className="w-full max-h-[220px] object-cover rounded-xl" alt=""/>)}
          <div className="flex gap-2">
            <label className="flex-1 text-center bg-[#0A0A0E] border border-white/10 py-2.5 rounded-full text-xs font-bold cursor-pointer">📷 Photo / Video<input type="file" accept="image/*,video/*" className="hidden" onChange={e=>onFile(e,setMedia)}/></label>
            <button onClick={createPost} className="flex-1 bg-[#E8C469] text-black py-2.5 rounded-full text-xs font-bold">Post</button>
          </div>
        </div>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Search people or posts" className="w-full bg-[#16161D] border border-white/10 rounded-full px-4 py-2.5 text-sm outline-none"/>
        {filteredPosts.length===0&&<p className="text-center text-white/40 text-xs py-8">No posts yet. Be first.</p>}
        {filteredPosts.map(p=>(
          <div key={p.id} className="bg-[#16161D] border border-white/10 rounded-2xl overflow-hidden">
            <div className="p-3 flex justify-between items-center">
              <b className="text-sm">@{p.creator}</b>
              {p.creator!==nickname&&<button onClick={()=>toggleFollow(p.creator)} className={`px-3 py-1.5 rounded-full text-[11px] font-bold ${following.includes(p.creator)?"bg-[#0A0A0E] border border-white/10":"bg-[#E8C469] text-black"}`}>{following.includes(p.creator)?"Following ✓":"Follow"}</button>}
              {p.creator===nickname&&<button onClick={async()=>{if(confirm("Delete post?"))await deleteDoc(doc(db,"loomi_posts",p.id))}} className="text-red-400 text-xs font-bold">Delete</button>}
            </div>
            <p className="px-3 pb-2 text-sm">{p.caption}</p>
            {p.mediaUrl&&(p.mediaType==="video"?<video src={p.mediaUrl} controls playsInline className="w-full max-h-[420px] object-cover bg-black"/>:<img src={p.mediaUrl} className="w-full max-h-[420px] object-cover" alt=""/>)}
            <div className="p-2 flex gap-2">
              <button onClick={()=>likePost(p)} className="flex-1 bg-[#0A0A0E] border border-white/10 py-2.5 rounded-full text-xs font-bold">{p.likedBy?.includes(nickname)?"❤":"🤍"} {p.likes||0}</button>
              {p.creator!==nickname&&<button onClick={()=>{setOpenDM(p.creator);setTab("dm")}} className="flex-1 bg-[#0A0A0E] border border-white/10 py-2.5 rounded-full text-xs font-bold">💬 Message</button>}
            </div>
          </div>
        ))}
      </div>}

      {tab==="live"&&<div className="p-4 space-y-3">
        <div className="relative bg-black rounded-3xl overflow-hidden aspect-[9/13] flex items-center justify-center">
          {isLive?<video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover" style={{transform:"scaleX(-1)"}}/>:
          <div className="text-center px-6">
            <p className="text-[11px] tracking-[0.25em] text-[#E8C469] font-bold">LOOMI LIVE</p>
            <h2 className="text-2xl font-black mt-2">{watching?"Watching @"+watching:"Go live for everybody"}</h2>
            <p className="text-xs text-white/50 mt-2">Music, chat, gaming, comedy, dancing, sport.</p>
            <select value={myCat} onChange={e=>setMyCat(e.target.value)} className="mt-4 bg-[#16161D] border border-white/10 rounded-full px-4 py-2 text-xs">{CATS.slice(1).map(c=><option key={c}>{c}</option>)}</select>
            <button onClick={goLive} className="block mx-auto mt-3 bg-[#E8C469] text-black px-10 py-4 rounded-full font-black">🔴 GO LIVE</button>
          </div>}
          {isLive&&<button onClick={stopLive} className="absolute top-3 right-3 bg-red-600 px-4 py-2 rounded-full text-xs font-bold">End Live</button>}
          {(isLive||watching)&&<span className="absolute top-3 left-3 bg-black/60 px-3 py-1.5 rounded-full text-xs font-bold">🔴 @{room}</span>}
        </div>
        <div className="bg-[#16161D] border border-white/10 rounded-2xl p-3 h-[180px] overflow-y-auto space-y-1">
          {chat.length===0&&<p className="text-white/30 text-xs text-center">No comments yet</p>}
          {chat.map((c:any)=><p key={c.id} className="text-[13px]"><b className="text-[#E8C469]">@{c.user}:</b> {c.msg}</p>)}
        </div>
        <div className="flex gap-2">
          <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&sendChat()} placeholder={room?"Chat in @"+room:"Go live or watch first"} className="flex-1 bg-[#16161D] border border-white/10 rounded-full px-4 py-2.5 text-sm outline-none"/>
          <button onClick={sendChat} className="bg-[#E8C469] text-black px-5 rounded-full text-sm font-bold">Send</button>
        </div>
      </div>}

      {tab==="discover"&&<div className="p-4 space-y-3">
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Search @username" className="w-full bg-[#16161D] border border-white/10 rounded-full px-4 py-2.5 text-sm outline-none"/>
        <div className="flex gap-2 overflow-x-auto">{CATS.map(c=><button key={c} onClick={()=>setCat(c)} className={`whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-bold ${cat===c?"bg-[#E8C469] text-black":"bg-[#16161D] border border-white/10"}`}>{c}</button>)}</div>
        <p className="text-xs text-white/50">{filteredHosts.length} live now</p>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={goLive} className="bg-[#E8C469] text-black rounded-2xl p-4 text-left"><p className="text-2xl font-black">+</p><b>Go LIVE</b><p className="text-[11px]">Start your room</p></button>
          {filteredHosts.map((h:any)=>(
            <div key={h.nickname} className="bg-[#16161D] border border-white/10 rounded-2xl p-3">
              <span className="bg-red-600 text-[10px] px-2 py-0.5 rounded-full font-bold">● LIVE</span>
              <p className="font-bold mt-2 truncate">@{h.nickname}</p>
              <p className="text-[11px] text-white/50">{h.category||"Chat"}</p>
              <div className="flex gap-1.5 mt-3">
                <button onClick={()=>{setWatching(h.nickname);setTab("live")}} className="flex-1 bg-[#E8C469] text-black py-2 rounded-full text-[11px] font-bold">Watch</button>
                <button onClick={()=>{setOpenDM(h.nickname);setTab("dm")}} className="flex-1 bg-[#0A0A0E] border border-white/10 py-2 rounded-full text-[11px] font-bold">DM</button>
              </div>
            </div>
          ))}
        </div>
        {filteredHosts.length===0&&<p className="text-center text-white/40 text-xs py-6">Nobody live in this category yet. Be first.</p>}
      </div>}

      {tab==="dm"&&!openDM&&<div className="p-4 space-y-3">
        <h2 className="font-black text-lg">Messages</h2>
        {dmThreads.length===0&&<p className="text-white/40 text-xs text-center py-8">No DMs yet. Message someone from Feed or Discover.</p>}
        {dmThreads.map(t=>(
          <button key={t.id} onClick={()=>setOpenDM(t.other)} className="w-full bg-[#16161D] border border-white/10 rounded-2xl p-3 flex items-center gap-3 text-left">
            <span className="w-11 h-11 rounded-full bg-[#E8C469] text-black flex items-center justify-center font-black">{t.other[0]?.toUpperCase()}</span>
            <span className="flex-1"><b className="text-sm block">@{t.other}</b><span className="text-xs text-white/50 truncate block">{t.lastMsg}</span></span><span>›</span>
          </button>
        ))}
      </div>}
      {tab==="dm"&&openDM&&<div className="p-4 space-y-3">
        <div className="flex items-center gap-3"><button onClick={()=>setOpenDM(null)} className="text-xl">←</button><b>@{openDM}</b></div>
        <div className="space-y-2 min-h-[300px]">
          {dmMsgs.map((m:any)=>(
            <div key={m.id} className={`flex ${m.sender===nickname?"justify-end":"justify-start"}`}>
              <p className={`max-w-[80%] rounded-2xl p-3 text-sm ${m.sender===nickname?"bg-[#E8C469] text-black":"bg-[#16161D] border border-white/10"}`}>{m.msg}</p>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input value={dmInput} onChange={e=>setDmInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&sendDM()} placeholder={"DM @"+openDM} className="flex-1 bg-[#16161D] border border-white/10 rounded-full px-4 py-2.5 text-sm outline-none"/>
          <button onClick={sendDM} className="bg-[#E8C469] text-black px-5 rounded-full font-bold text-sm">Send</button>
        </div>
      </div>}

      {tab==="wallet"&&<div className="p-4 space-y-3">
        <div className="bg-gradient-to-r from-[#E8C469] to-orange-400 text-black rounded-3xl p-5">
          <p className="text-xs font-bold">@{nickname}</p>
          <p className="text-4xl font-black mt-1">{keys} 🪙</p>
          <p className="text-[11px] font-bold opacity-70">Keys balance</p>
        </div>
        <a href="/buy-keys" className="block text-center bg-[#E8C469] text-black py-3.5 rounded-full font-bold text-sm">Buy Keys</a>
        <a href="/vip" className="block text-center bg-[#16161D] border border-white/10 py-3.5 rounded-full font-bold text-sm">VIP</a>
        <button onClick={()=>setShowRules(true)} className="w-full bg-[#16161D] border border-white/10 py-3.5 rounded-full font-bold text-sm">Rules</button>
        <button onClick={async()=>{await stopLive();await signOut(auth)}} className="w-full bg-red-600 py-3.5 rounded-full font-bold text-sm">Logout</button>
      </div>}

      {showRules&&<div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4">
        <div className="bg-[#121218] border border-[#E8C469] rounded-3xl p-5 w-full max-w-[400px] space-y-2 text-xs">
          <h2 className="font-black text-center text-base">LOOMI LIVE RULES</h2>
          <p>1. Be respectful. No harassment or hate.</p>
          <p>2. No spam, scams, or fake giveaways.</p>
          <p>3. No sharing other people's private info.</p>
          <p>4. Keep content clean and safe for everybody.</p>
          <p>5. Report and block anyone breaking rules.</p>
          <button onClick={()=>setShowRules(false)} className="w-full bg-[#E8C469] text-black py-3 rounded-full font-bold mt-2">Got it</button>
        </div>
      </div>}

      <div className="fixed bottom-0 left-0 right-0 max-w-[430px] mx-auto bg-[#0A0A0E]/95 backdrop-blur border-t border-white/10 flex justify-around py-2 z-[60]">
        {([["feed","✨","FEED"],["live","🔴","LIVE"],["discover","🔍","DISCOVER"],["dm","💬","DM"],["wallet","👤","WALLET"]] as const).map(([t,icon,label])=>(
          <button key={t} onClick={()=>setTab(t)} className={`flex flex-col items-center ${tab===t?"text-[#E8C469]":"text-white/50"}`}>
            <span className="text-[20px]">{icon}</span><span className="text-[9px] font-bold">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
