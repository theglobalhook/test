import { NextRequest, NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { db, FieldValue } from "@/lib/firebase-admin";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 try{
  const body=await req.json(); const page=typeof body.page==="string"?body.page.slice(0,240):"/"; const type=body.type==="product"?"product":body.type==="category"?"category":"page"; const entityId=typeof body.entityId==="string"?body.entityId.slice(0,140):"";
  const cookie=req.cookies.get("tgh_analytics")?.value||randomUUID(); const session=createHash("sha256").update(cookie).digest("hex").slice(0,32); const date=new Date().toISOString().slice(0,10); const day=db.collection("analyticsDaily").doc(date); const unique=db.collection("analyticsSessions").doc(`${date}_${session}`); const pageKey=createHash("sha256").update(page).digest("hex").slice(0,16); const view=db.collection("analyticsPageViews").doc(`${date}_${session}_${pageKey}`);
  await db.runTransaction(async tx=>{const [seen,viewed]=await Promise.all([tx.get(unique),tx.get(view)]);if(viewed.exists)return;tx.set(day,{date,pageViews:FieldValue.increment(1),visitors:FieldValue.increment(seen.exists?0:1),updatedAt:new Date().toISOString()},{merge:true});if(!seen.exists)tx.create(unique,{date,session,firstSeenAt:new Date().toISOString()});tx.create(view,{date,session,page,type,entityId,seenAt:new Date().toISOString()});});
  const response=NextResponse.json({ok:true});response.cookies.set("tgh_analytics",cookie,{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",path:"/",maxAge:60*60*24*365});return response;
 }catch{return NextResponse.json({error:"Analytics event could not be recorded"},{status:503})}
}
