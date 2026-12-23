import "server-only";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { getCatalog } from "./db";
import type { Product } from "./model";

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const app = getApps()[0] || initializeApp({
  credential: cert({
    projectId: required("FIREBASE_PROJECT_ID"),
    clientEmail: required("FIREBASE_CLIENT_EMAIL"),
    privateKey: required("FIREBASE_PRIVATE_KEY").replace(/\\n/g, "\n"),
  }),
  projectId,
});
export const adminAuth = getAuth(app);
export const db = getFirestore(app);
export { FieldValue };

export async function verifyAdminRequest(request: Request) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new Response("Authentication required", { status: 401 });
  let decoded;
  try { decoded = await adminAuth.verifyIdToken(token, true); }
  catch { throw new Response("Invalid or expired session", { status: 401 }); }
  const snap = await db.collection("admins").doc(decoded.uid).get();
  if (!snap.exists || snap.data()?.active !== true) throw new Response("Administrator access required", { status: 403 });
  return decoded;
}


export async function getPublishedCatalog(): Promise<Product[]> {
  try {
  const snap = await db.collection("products").where("status", "in", ["published", "active"]).limit(500).get();
  const products: Product[] = snap.docs.map((doc): Product => {
    const d = doc.data();
    const images = Array.isArray(d.images) ? d.images.filter((v: unknown): v is string => typeof v === "string" && /^https:\/\//.test(v)) : [];
    const image = typeof d.image === "string" && /^https:\/\//.test(d.image) ? d.image : images[0] || "";
    const gallery = Array.isArray(d.gallery) ? d.gallery.filter((v: any) => v && typeof v.src === "string" && /^https:\/\//.test(v.src)).map((v: any) => ({src:v.src,label:String(v.label || d.name || d.title || "Handcrafted flowers")})) : [];
    const price = Number(d.price || 0), original = Number(d.originalPrice ?? d.original ?? d.price ?? 0);
    return { id:doc.id, name:String(d.name || d.title || doc.id), subtitle:String(d.subtitle || ""), video:String(d.video || ""), steps:Array.isArray(d.steps)?d.steps:[], comboPrices:Array.isArray(d.comboPrices)?d.comboPrices.map(Number):[], comboPieces:Array.isArray(d.comboPieces)?d.comboPieces.map(Number):[], category:String(d.category || "Classic Bouquet"), flower:String(d.flower || "Handcrafted flowers"), color:String(d.color || "Custom palette"), image, gallery:gallery.length?gallery:(image?[{src:image,label:String(d.name || d.title || "Handcrafted flowers")}]:[]), price, original, size:String(d.size || "Signature"), materials:String(d.materials || "Chenille stems"), description:String(d.description || d.subtitle || "Handcrafted flower arrangement."), occasions:Array.isArray(d.occasions)?d.occasions:[], created:Number(d.created || Date.parse(String(d.createdAt || "")) || 0), featured:Number(d.featured || 0), luxury:Boolean(d.luxury), availability:d.availability === "By request" ? "By request" : "Made to order", sales:Number(d.sales || 0), saves:Number(d.saves || 0), seo:d.seo && typeof d.seo === "object" ? d.seo : undefined };
  }).filter((p) => p.image && p.price > 0 && p.original >= p.price).sort((a,b)=>b.created-a.created);
  return products;
  } catch (error) {
    console.error("Cloud catalogue unavailable; using the local catalogue fallback.", error);
    return getCatalog();
  }
}
export async function getPublishedProduct(id: string): Promise<Product | null> {
  try {
    const snap = await db.collection("products").doc(id).get();
    if (!snap.exists) return null;
    const d = snap.data() || {};
    if (!["published", "active"].includes(String(d.status || "draft").toLowerCase())) return null;
    const all = await getPublishedCatalog();
    return all.find((p) => p.id === id) || null;
  } catch (error) {
    console.error("Cloud product lookup failed; checking the local catalogue.", error);
    return getCatalog().find((p) => p.id === id) || null;
  }
}


export async function getPublishedOccasions() {
  try {
    const snap = await db.collection("categories").where("kind", "==", "occasion").where("active", "==", true).get();
    return snap.docs.map(doc => {
      const data = doc.data() || {};
      return {
        id: doc.id,
        name: String(data.name || ""),
        slug: String(data.slug || doc.id),
        description: String(data.description || data.introduction || ""),
        introduction: String(data.introduction || data.description || ""),
        image: String(data.image || data.phoneImage || data.desktopImage || ""),
        desktopImage: String(data.desktopImage || data.image || ""),
        phoneImage: String(data.phoneImage || data.image || ""),
        backgroundColor: String(data.backgroundColor || ""),
        backgroundGradient: String(data.backgroundGradient || ""),
        textColor: String(data.textColor || ""),
        active: data.active !== false,
      };
    }).filter(row => row.name.trim() && row.active)
      .sort((a,b) => a.name.localeCompare(b.name));
  } catch (error) { console.error("Could not load published occasions.", error); return []; }
}
