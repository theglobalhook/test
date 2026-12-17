import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/firebase-admin";
import ImageKit from "imagekit";
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  try {
    await verifyAdminRequest(req);
    const ik = new ImageKit({ publicKey: process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY || "", privateKey: process.env.IMAGEKIT_PRIVATE_KEY || "", urlEndpoint: process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT || "" });
    return NextResponse.json(ik.getAuthenticationParameters());
  } catch(e) { return e instanceof Response ? e : NextResponse.json({error:"Image upload authorization unavailable"},{status:503}); }
}
