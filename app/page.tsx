"use client";
import {useEffect,useState} from "react";
import {supabase} from "@/lib/supabase";

type Profile={id:string;full_name:string|null;email:string|null;role:string};
type FileRow={id:string;name:string;description:string|null;storage_path:string;mime_type:string|null;created_at:string};
type Ticket={id:string;subject:string;status:string;created_at:string;user_id:string};
export default function Home(){
 const [sb]=useState(()=>supabase());
 const [session,setSession]=useState<any>(null),[profile,setProfile]=useState<Profile|null>(null);
 const [files,setFiles]=useState<FileRow[]>([]),[users,setUsers]=useState<Profile[]>([]);
 const [tickets,setTickets]=useState<Ticket[]>([]),[messages,setMessages]=useState<any[]>([]);
 const [msg,setMsg]=useState(""),[subject,setSubject]=useState(""),[complaint,setComplaint]=useState("");
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[name,setName]=useState("");
 const [upload,setUpload]=useState<File|null>(null),[fileDesc,setFileDesc]=useState("");
 const [activeTicket,setActiveTicket]=useState<string|null>(null);
 useEffect(()=>{sb.auth.getSession().then(({data})=>setSession(data.session));const {data:{subscription}}=sb.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>subscription.unsubscribe()},[sb]);
 useEffect(()=>{if(session) load(); else {setProfile(null);setFiles([])}},[session]);
 async function load(){
  const {data:u}=await sb.from("profiles").select("id,full_name,email,role").eq("id",session.user.id).single();
  setProfile(u as Profile|null);
  const {data:f}=await sb.from("files").select("*").order("created_at",{ascending:false});setFiles((f||[]) as FileRow[]);
  const {data:t}=await sb.from("support_tickets").select("*").order("created_at",{ascending:false});setTickets(t||[]);
  if(u?.role==="admin"){const {data:us}=await sb.from("profiles").select("id,full_name,email,role").order("created_at",{ascending:false});setUsers((us||[]) as Profile[])}
 }
 async function signUp(){setBusy(true);setNotice("");const {error}=await sb.auth.signUp({email,password,options:{data:{full_name:name},emailRedirectTo:location.origin}});setNotice(error?.message||"ইমেইলে যাচাইকরণ লিংক পাঠানো হয়েছে। ইনবক্স দেখুন।");setBusy(false)}
 async function signIn(){setBusy(true);const {error}=await sb.auth.signInWithPassword({email,password});setNotice(error?.message||"");setBusy(false)}
 async function google(){const {error}=await sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin}});if(error)setNotice(error.message)}
 async function reset(){if(!email){setNotice("প্রথমে Gmail লিখুন।");return}const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+"/?reset=1"});setNotice(error?.message||"পাসওয়ার্ড রিসেটের লিংক আপনার ইমেইলে পাঠানো হয়েছে।")}
 async function updatePassword(){const p=prompt("নতুন পাসওয়ার্ড লিখুন (কমপক্ষে ৮ অক্ষর):");if(!p)return;const {error}=await sb.auth.updateUser({password:p});setNotice(error?.message||"পাসওয়ার্ড পরিবর্তন হয়েছে।")}
 async function uploadFile(){if(!upload||!profile)return;setBusy(true);const path=`${profile.id}/${Date.now()}-${upload.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;const {error:e}=await sb.storage.from("user-files").upload(path,upload);if(e){setNotice(e.message);setBusy(false);return}const {error}=await sb.from("files").insert({name:upload.name,description:fileDesc,storage_path:path,mime_type:upload.type});setNotice(error?.message||"ফাইল আপলোড হয়েছে।");setUpload(null);setFileDesc("");await load();setBusy(false)}
 async function downloadFile(f:FileRow){const {data,error}=await sb.storage.from("user-files").createSignedUrl(f.storage_path,120);if(error){setNotice(error.message);return}window.open(data.signedUrl,"_blank","noopener,noreferrer")}
 async function deleteFile(f:FileRow){if(!confirm("এই ফাইলটি মুছে ফেলবেন?"))return;await sb.storage.from("user-files").remove([f.storage_path]);const {error}=await sb.from("files").delete().eq("id",f.id);setNotice(error?.message||"ফাইল মুছে ফেলা হয়েছে।");load()}
 async function createTicket(){const {data,error}=await sb.from("support_tickets").insert({subject,description:complaint}).select().single();setNotice(error?.message||"অভিযোগ জমা হয়েছে।");setSubject("");setComplaint("");if(data){setActiveTicket(data.id);load()}}
 async function openMessages(id:string){setActiveTicket(id);const {data}=await sb.from("support_messages").select("*").eq("ticket_id",id).order("created_at");setMessages(data||[])}
 async function sendMessage(){if(!activeTicket||!msg.trim())return;const {error}=await sb.from("support_messages").insert({ticket_id:activeTicket,message:msg});if(error)setNotice(error.message);else{setMsg("");openMessages(activeTicket)}}
 async function adminReset(targetEmail:string){const {error}=await sb.auth.resetPasswordForEmail(targetEmail,{redirectTo:location.origin+"/?reset=1"});setNotice(error?.message||`রিসেট লিংক ${targetEmail} ঠিকানায় পাঠানো হয়েছে।`)}
 if(!session)return <main><div className="card"><h1>শরীফ টেস্ট পেপার এসএসসি</h1><p>QR কোড স্ক্যান করে এখানে আসুন। Gmail দিয়ে অ্যাকাউন্ট খুলে PDF, ছবি ও ভিডিও দেখুন এবং ডাউনলোড করুন।</p><button onClick={google}>Google দিয়ে চালিয়ে যান</button><hr/><h2>ইমেইল দিয়ে অ্যাকাউন্ট</h2><label>আপনার নাম</label><input value={name} onChange={e=>setName(e.target.value)} placeholder="পূর্ণ নাম"/><label>Gmail / ইমেইল</label><input value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@gmail.com"/><label>পাসওয়ার্ড</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="কমপক্ষে ৮ অক্ষর"/><div className="row"><button disabled={busy} onClick={signUp}>Sign Up</button><button className="secondary" disabled={busy} onClick={signIn}>Login</button><button className="secondary" onClick={reset}>Forgot Password</button></div><p>{notice}</p></div></main>;
 return <main><div className="row between"><div><h1>শরীফ টেস্ট পেপার এসএসসি</h1><p>{profile?.full_name||session.user.user_metadata?.full_name||"ব্যবহারকারী"} · {session.user.email}</p></div><button className="secondary" onClick={()=>sb.auth.signOut()}>Logout</button></div>
 {notice&&<div className="card">{notice}</div>}
 {location.search.includes("reset=1")&&<div className="card"><h2>নতুন পাসওয়ার্ড</h2><button onClick={updatePassword}>পাসওয়ার্ড পরিবর্তন করুন</button></div>}
 <section className="card"><h2>ফাইল সংগ্রহশালা</h2><p>প্রকাশিত ফাইলগুলো দেখা ও ডাউনলোড করা যাবে।</p><div className="grid">{files.map(f=><div className="file" key={f.id}><b>{f.name}</b><p>{f.description}</p><small>{new Date(f.created_at).toLocaleDateString("bn-BD")}</small><p><button onClick={()=>downloadFile(f)}>ডাউনলোড</button> {profile?.role==="admin"&&<button className="danger" onClick={()=>deleteFile(f)}>ডিলিট</button>}</p></div>)}</div>{!files.length&&<p>এখনো কোনো ফাইল আপলোড করা হয়নি।</p>}</section>
 {profile?.role==="admin"&&<section className="card"><h2>Admin · ফাইল আপলোড</h2><label>ফাইল নির্বাচন (অডিও নয়)</label><input type="file" accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip" onChange={e=>setUpload(e.target.files?.[0]||null)}/><label>বর্ণনা</label><input value={fileDesc} onChange={e=>setFileDesc(e.target.value)}/><button disabled={!upload||busy} onClick={uploadFile}>আপলোড</button><p><small>শুধু অনুমোদিত ফাইল ধরন; অডিও আপলোড বন্ধ।</small></p></section>}
 <section className="card"><h2>Help Center · অভিযোগ / সাপোর্ট</h2><label>বিষয়</label><input value={subject} onChange={e=>setSubject(e.target.value)} placeholder="সমস্যার বিষয়"/><label>বিস্তারিত</label><textarea value={complaint} onChange={e=>setComplaint(e.target.value)} placeholder="সমস্যাটি লিখুন"/><button onClick={createTicket} disabled={!subject.trim()||!complaint.trim()}>অভিযোগ জমা দিন</button><hr/><h2>আপনার সাপোর্ট অনুরোধ</h2>{tickets.map(t=><div className="file" key={t.id}><b>{t.subject}</b> · {t.status}<p><button className="secondary" onClick={()=>openMessages(t.id)}>চ্যাট খুলুন</button></p></div>)}{activeTicket&&<div className="file"><h2>সাপোর্ট চ্যাট</h2>{messages.map(m=><p key={m.id}>{m.message}</p>)}<textarea value={msg} onChange={e=>setMsg(e.target.value)} placeholder="মেসেজ লিখুন"/><button onClick={sendMessage}>পাঠান</button></div>}</section>
 {profile?.role==="admin"&&<section className="card"><h2>Admin · ব্যবহারকারী</h2><p>শুধু নাম ও Gmail দেখানো হয়; কারও পাসওয়ার্ড দেখা যায় না।</p>{users.map(u=><div className="file row between" key={u.id}><div><b>{u.full_name||"নাম দেওয়া নেই"}</b><p>{u.email}</p></div><button className="secondary" onClick={()=>u.email&&adminReset(u.email)}>রিসেট লিংক পাঠান</button></div>)}</section>}
 </main>;
}
