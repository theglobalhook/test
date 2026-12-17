"use client";
import { useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase-client";
import { useRouter } from "next/navigation";
export default function AdminLogin(){
 const [busy,setBusy]=useState(false),[error,setError]=useState(""); const router=useRouter();
 async function login(){setBusy(true);setError("");try{const result=await signInWithPopup(auth,googleProvider);const token=await result.user.getIdToken(true);const response=await fetch("/api/admin/claim",{method:"POST",headers:{Authorization:`Bearer ${token}`}});const data=await response.json();if(!response.ok)throw new Error(data.error||"Admin access denied");router.replace("/admin");}catch(e){setError(e instanceof Error?e.message:"Sign-in failed");}finally{setBusy(false)}}
 return <main style={{minHeight:"75vh",display:"grid",placeItems:"center",padding:24}}><section style={{maxWidth:440,width:"100%",padding:36,border:"1px solid #e8dfe2",background:"#fffdfc"}}><p style={{letterSpacing:3,fontSize:11}}>THE GLOBAL HOOK · STUDIO</p><h1 style={{fontFamily:"Georgia,serif",fontSize:34,fontWeight:400}}>Administrator access</h1><p style={{color:"#75666c",lineHeight:1.7}}>Sign in with the configured primary Google account. The first successful claim permanently closes registration to other accounts.</p><button onClick={login} disabled={busy} style={{width:"100%",padding:15,background:"#4b2538",color:"white",border:0,cursor:"pointer",marginTop:20}}>{busy?"Connecting…":"Continue with Google"}</button>{error&&<p role="alert" style={{color:"#a12b42",marginTop:16}}>{error}</p>}</section></main>
}
