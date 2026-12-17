import { NextRequest, NextResponse } from "next/server";
import { adminAuth, db } from "@/lib/firebase-admin";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  try {
    const header = req.headers.get("authorization") || "";
    if (!header.startsWith("Bearer ")) return NextResponse.json({error:"Sign in with Google first"},{status:401});
    const user = await adminAuth.verifyIdToken(header.slice(7), true);
    if (!user.email || !user.email_verified) return NextResponse.json({error:"A verified Google email is required"},{status:403});
    const allowedEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    if (!allowedEmail || user.email.toLowerCase() !== allowedEmail) return NextResponse.json({error:"This Google account is not the configured primary admin"},{status:403});
    const ref = db.collection("system").doc("primaryAdmin");
    await db.runTransaction(async tx => {
      const current = await tx.get(ref);
      if (current.exists && current.data()?.uid !== user.uid) throw new Error("Admin registration is permanently closed");
      tx.set(ref,{uid:user.uid,email:user.email,claimedAt:current.data()?.claimedAt || new Date().toISOString()},{merge:true});
      tx.set(db.collection("admins").doc(user.uid),{uid:user.uid,email:user.email,active:true,role:"primary",createdAt:new Date().toISOString()},{merge:true});
    });
    return NextResponse.json({ok:true});
  } catch(e) { return NextResponse.json({error:e instanceof Error ? e.message : "Registration failed"},{status:409}); }
}
