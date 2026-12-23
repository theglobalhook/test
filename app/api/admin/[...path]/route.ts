import { NextRequest, NextResponse } from "next/server";
import { FieldValue, db, verifyAdminRequest } from "@/lib/firebase-admin";
import { run as sqliteRun, many as sqliteMany } from "@/lib/db";
import { localAdminOrders, localOrderCount, updateLocalOrderStatus, updateLocalOrderDetails, isDeliveredOrderForProduct } from "@/lib/payments";
import type { Query } from "firebase-admin/firestore";
import { z } from "zod";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ path: string[] }> };
const collections = new Set(["products", "categories", "orders", "customDesigns", "reviews", "overallRatings", "enquiries", "newsletter", "coupons", "settings"]);
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
const safeId = z.string().min(1).max(140).regex(/^[A-Za-z0-9_-]+$/);
function clean(value: unknown): unknown {
  if (typeof value === "string") return value.trim().slice(0, 12000);
  if (Array.isArray(value)) return value.slice(0, 100).map(clean);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value as Record<string, unknown>).slice(0, 80).map(([k,v]) => [k, clean(v)]));
  return value;
}
async function authorized(request: NextRequest) { return verifyAdminRequest(request); }
function syncStoreCategory(id: string, data: Record<string, unknown>) {
  if (data.kind === "occasion") { sqliteRun("DELETE FROM store_categories WHERE id=?", id); return; }
  if (data.active === false) { sqliteRun("DELETE FROM store_categories WHERE id=?", id); return; }
  const name = String(data.name || "").trim(), slug = String(data.slug || id).trim().toLowerCase();
  if (!name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error("Categories need a name and a lowercase hyphenated slug.");
  const seo = data.seo && typeof data.seo === "object" ? JSON.stringify(data.seo) : "{}";
  sqliteRun("INSERT INTO store_categories(id,name,slug,description,seo,active,phone_image,desktop_image) VALUES(?,?,?,?,?,1,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,slug=excluded.slug,description=excluded.description,seo=excluded.seo,active=1,phone_image=excluded.phone_image,desktop_image=excluded.desktop_image", id, name, slug, String(data.description || ""), seo, String(data.phoneImage || data.image || ""), String(data.desktopImage || ""));
}
function syncAdminReview(id: string, data: Record<string, unknown>) {
  if (data.approved !== true) { sqliteRun("DELETE FROM admin_reviews WHERE id=?", id); return; }
  const productId = String(data.productId || "");
  const rating = Number(data.rating);
  const name = String(data.name || "The Global Hook customer").slice(0,100);
  const title = String(data.title || "").slice(0,140);
  const body = String(data.body || "").slice(0,3000);
  const orderId = String(data.orderId || "").trim();
  if (!productId || !Number.isInteger(rating) || rating < 1 || rating > 5 || !body || !orderId || !isDeliveredOrderForProduct(orderId, productId)) throw new Error("Reviews can only be approved for a delivered order containing this product. Check the order ID and product.");
  const images = Array.isArray(data.images) ? data.images : [];
  const image = typeof data.image === "string" ? data.image : typeof images[0] === "string" ? images[0] : null;
  sqliteRun("INSERT INTO admin_reviews(id,product_id,name,rating,title,body,image,created,approved) VALUES(?,?,?,?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET product_id=excluded.product_id,name=excluded.name,rating=excluded.rating,title=excluded.title,body=excluded.body,image=excluded.image,approved=1", id, productId, name, rating, title, body, image, String(data.createdAt || new Date().toISOString()));
}
function syncPublishedProduct(id: string, data: Record<string, unknown>) {
  const status = String(data.status || "draft").toLowerCase();
  if (!["published", "active"].includes(status)) {
    sqliteRun("DELETE FROM active_catalog WHERE id=?", id);
    return;
  }
  const name = String(data.name || "").trim();
  const price = Number(data.price), original = Number(data.originalPrice ?? data.price);
  const images = Array.isArray(data.images) ? data.images.filter((x): x is string => typeof x === "string" && /^https:\/\//.test(x)) : [];
  const image = (typeof data.image === "string" && /^https:\/\//.test(data.image) ? data.image : images[0]) || "";
  if (!name || !Number.isSafeInteger(price) || price < 1 || !Number.isSafeInteger(original) || original < price)
    throw new Error("To publish a product, provide its name, a positive whole-number price, and an original price equal to or above the selling price.");
  // A published product without any image must not remain visible in the storefront catalog.
  if (!image) {
    sqliteRun("DELETE FROM active_catalog WHERE id=?", id);
    sqliteRun("DELETE FROM products WHERE id=?", id);
    return;
  }
  const comboPrices = Array.isArray(data.comboPrices) ? data.comboPrices.map(Number) : [];
  const comboPieces = Array.isArray(data.comboPieces) ? data.comboPieces.map(Number) : [];
  if (comboPrices.length !== comboPieces.length || comboPrices.some(n => !Number.isSafeInteger(n) || n < 1) || comboPieces.some(n => !Number.isSafeInteger(n) || n < 1))
    throw new Error("Combo pack prices and pieces must have matching counts and positive whole numbers.");
  const galleryInput = Array.isArray(data.gallery) ? data.gallery : [];
  const gallery = galleryInput.filter((g): g is Record<string, unknown> => !!g && typeof g === "object" && typeof (g as Record<string,unknown>).src === "string" && /^https:\/\//.test(String((g as Record<string,unknown>).src))).map(g => ({ src:String(g.src), label:String(g.label || (data.seo && typeof data.seo === "object" && (data.seo as Record<string,unknown>).imageAlt) || name) }));
  const finalGallery = gallery.length ? gallery : (images.length ? images : [image]).map((src) => ({src,label:name}));
  const product = { id, name, subtitle:String(data.subtitle || ""), video:typeof data.video === "string" && /^https:\/\//.test(data.video) ? data.video : "", steps:Array.isArray(data.steps) ? data.steps.filter((step):step is Record<string,unknown> => !!step && typeof step === "object" && typeof (step as Record<string,unknown>).text === "string").slice(0,30).map(step=>({text:String(step.text).slice(0,2000),media:typeof step.media === "string" && /^https:\/\//.test(step.media) ? step.media : ""})) : [], comboPrices, comboPieces, category:String(data.category || "Classic Bouquet"), flower:String(data.flower || "Handcrafted flowers"), color:String(data.color || "Custom palette"), image, gallery:finalGallery, price, original, size:String(data.size || "Signature"), materials:String(data.materials || "Chenille stems"), description:String(data.description || "Handcrafted flower arrangement."), occasions:Array.isArray(data.occasions) ? data.occasions.filter((x):x is string=>typeof x === "string").slice(0,20) : [], created:Number(data.created || Date.now()), featured:Number(data.featured || 0), luxury:Boolean(data.luxury), availability:data.availability === "By request" ? "By request" : "Made to order", sales:0, saves:0, seo: data.seo && typeof data.seo === "object" ? data.seo : undefined };
  sqliteRun("INSERT INTO products(id,info) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET info=excluded.info", id, JSON.stringify(product));
  sqliteRun("INSERT OR IGNORE INTO active_catalog(id) VALUES(?)", id);
}
export async function GET(request: NextRequest, ctx: Ctx) {
  try {
    const admin = await authorized(request);
    const { path } = await ctx.params;
    const [resource, id] = path;
    if (resource === "inbox") {
      const inboxRef = db.collection("adminInbox").doc(admin.uid);
      const inboxSnap = await inboxRef.get();
      let lastSeen = String(inboxSnap.data()?.lastSeenOrderAt || "");
      if (!lastSeen) {
        lastSeen = new Date().toISOString();
        await inboxRef.set({ lastSeenOrderAt: lastSeen, initializedAt: lastSeen }, { merge: true });
      }
      const [cloudSnap, local] = await Promise.all([
        db.collection("orders").orderBy("createdAt", "desc").limit(500).get(),
        Promise.resolve(localAdminOrders(500)),
      ]);
      const asIso = (value: any) => value && typeof value.toDate === "function" ? value.toDate().toISOString() : String(value || "");
      const cloudNew = cloudSnap.docs.filter(d => asIso(d.data().createdAt || d.data().created) > lastSeen).length;
      const localNew = local.filter((o:any) => asIso(o.createdAt || o.created) > lastSeen).length;
      return json({ unreadOrders: cloudNew + localNew });
    }
    if (resource === "overview") {
      const names = ["orders", "products", "categories", "customDesigns", "enquiries", "newsletter", "reviews"];
      const counts = await Promise.all(names.map(async name => [name, (await db.collection(name).count().get()).data().count] as const));
      const recent = await db.collection("orders").orderBy("createdAt", "desc").limit(8).get();
      const local = localAdminOrders(8);
      const countMap = Object.fromEntries(counts) as Record<string, number>;
      countMap.newsletter = Number(sqliteMany<{count:number}>("SELECT COUNT(*) AS count FROM newsletter")[0]?.count || 0);
      countMap.orders = (countMap.orders || 0) + localOrderCount();
      const recentOrders = [...recent.docs.map(d => ({ id:d.id, ...d.data() })), ...local].sort((a:any,b:any)=>String(b.createdAt||b.created||"").localeCompare(String(a.createdAt||a.created||""))).slice(0,8);
      return json({ counts: countMap, recentOrders });
    }
    if (resource === "analytics") {
      const days = Math.min(90, Math.max(1, Number(request.nextUrl.searchParams.get("days") || 30)));
      const since = new Date(Date.now() - days * 86400000).toISOString();
      const [orders, events] = await Promise.all([
        db.collection("orders").where("createdAt", ">=", since).limit(1000).get(),
        db.collection("analyticsDaily").where("date", ">=", since.slice(0,10)).orderBy("date").limit(100).get(),
      ]);
      const rows = orders.docs.map(d => d.data());
      const local = localAdminOrders(200);
      const statusCounts:Record<string,number> = {};
      for (const order of [...rows, ...local]) { const status=String(order.status||"Unknown"); statusCounts[status]=(statusCounts[status]||0)+1; }
      const daily = events.docs.map(d=>d.data());
      return json({ orderCount: rows.length + localOrderCount(), deliveredRevenue: rows.filter(o => o.status === "Delivered").reduce((s,o) => s + Number(o.collectedAmount || o.totalAmount || 0),0) + local.filter(o => o.status === "Delivered").reduce((s,o) => s + Number(o.totals?.total || 0),0), visitorCount:daily.reduce((n,d)=>n+Number(d.visitors||0),0), pageViews:daily.reduce((n,d)=>n+Number(d.pageViews||0),0), statusCounts, analytics: daily });
    }
    if (!collections.has(resource)) return json({ error: "Unknown admin resource" }, 404);
    if (resource === "categories" && !id) {
      const requestedKind = request.nextUrl.searchParams.get("kind");
      const limit = Math.min(200, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 100)));
      const snap = await db.collection("categories").orderBy("createdAt", "desc").limit(500).get();
      const rows = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter((row:any) => !requestedKind || String(row.kind || "category") === requestedKind);
      rows.sort((a:any,b:any) => String(a.name||"").localeCompare(String(b.name||"")));
      return json({ items: rows.slice(0,limit), nextCursor:null });
    }
    if (resource === "customDesigns" && !id) {
      const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 50)));
      const cloud = await db.collection("customDesigns").orderBy("createdAt", "desc").limit(limit).get();
      const cloudRows = cloud.docs.map(d => ({ id:d.id, ...d.data() }));
      const localRows = sqliteMany<{id:string;details:string;status:string;created:string}>("SELECT id,details,status,created FROM custom_requests ORDER BY created DESC LIMIT ?", limit).map(r => {
        const media = sqliteMany<{id:string}>("SELECT id FROM media WHERE parent=? AND kind='custom' ORDER BY rowid", r.id).map(m => "/api/media/" + m.id);
        const details = JSON.parse(r.details);
        return { id:r.id, ...details, referenceImage: details.referenceImage || media[0] || "", referenceImages: media, status:r.status, createdAt:r.created, source:"legacy-local" };
      });
      const merged = Array.from(new Map([...cloudRows, ...localRows].map(row => [row.id, row])).values()).sort((a:any,b:any) => String(b.createdAt || "").localeCompare(String(a.createdAt || ""))).slice(0,limit);
      return json({ items: merged, nextCursor:null });
    }
    if (resource === "newsletter" && !id) {
      const limit = Math.min(500, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 100)));
      const rows = sqliteMany<{email:string;created:string}>("SELECT email,created FROM newsletter ORDER BY created DESC LIMIT ?", limit);
      return json({ items: rows.map(row => ({ id: Buffer.from(row.email).toString("base64url"), email: row.email, createdAt: row.created, status: "Subscribed" })), nextCursor: null });
    }
    if (resource === "orders" && !id) {
      const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 50)));
      const cloud = await db.collection("orders").orderBy("createdAt", "desc").limit(limit).get();
      const merged = [...cloud.docs.map(d => ({ id:d.id, ...d.data() })), ...localAdminOrders(limit)];
      const unique = Array.from(new Map(merged.map(row => [row.id, row])).values()).sort((a:any,b:any)=>String(b.createdAt||b.created||"").localeCompare(String(a.createdAt||a.created||""))).slice(0,limit);
      return json({ items: unique, nextCursor: null });
    }
    if (resource === "settings" && id === "payment-options") {
      const snap = await db.collection("settings").doc("payment-options").get();
      return json({ id: "payment-options", cod: true, partial: true, razorpay: true, ...(snap.data() || {}) });
    }
    if (id) {
      const snap = await db.collection(resource).doc(safeId.parse(id)).get();
      return snap.exists ? json({ id: snap.id, ...snap.data() }) : json({ error: "Not found" }, 404);
    }
    const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 50)));
    let query: Query = db.collection(resource).orderBy("createdAt", "desc").limit(limit);
    const status = request.nextUrl.searchParams.get("status");
    if (status) query = db.collection(resource).where("status", "==", status).orderBy("createdAt", "desc").limit(limit);
    const snap = await query.get();
    return json({ items: snap.docs.map(d => ({ id: d.id, ...d.data() })), nextCursor: snap.docs.length === limit ? snap.docs[snap.docs.length - 1].id : null });
  } catch (e) { if (e instanceof Response) return e; return json({ error: "Unable to load admin data" }, 500); }
}
export async function POST(request: NextRequest, ctx: Ctx) {
  try {
    const admin = await authorized(request);
    const { path } = await ctx.params;
    const [resource, id, action] = path;
    const body = clean(await request.json()) as Record<string, unknown>;

    // Delete an ImageKit asset and remove every reference from the edited Firestore record.
    if (resource === "imagekit-delete") {
      const imageUrl = body.url;
      if (typeof imageUrl !== "string" || !imageUrl.trim()) {
        return json({ error: "A valid ImageKit URL is required." }, 400);
      }
      const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
      const endpoint = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT;
      if (!privateKey || !endpoint) {
        return json({ error: "ImageKit server environment variables are missing." }, 500);
      }

      let submitted: URL;
      let endpointUrl: URL;
      try {
        submitted = new URL(imageUrl);
        endpointUrl = new URL(endpoint);
      } catch {
        return json({ error: "Invalid ImageKit URL." }, 400);
      }
      if (submitted.protocol !== "https:" || submitted.origin !== endpointUrl.origin) {
        return json({ error: "This URL does not belong to the configured ImageKit endpoint." }, 403);
      }

      const basePath = endpointUrl.pathname.replace(/\/+$/, "");
      const normalizePath = (rawPath: string) => {
        let value = rawPath.split("?")[0].split("#")[0];
        if (basePath && value.startsWith(basePath + "/")) value = value.slice(basePath.length);
        return value.split("/").filter(Boolean).filter(part => !part.startsWith("tr:"))
          .map(part => { try { return decodeURIComponent(part); } catch { return part; } }).join("/");
      };
      const targetPath = normalizePath(submitted.pathname);
      const targetName = targetPath.split("/").pop();
      if (!targetName || !targetPath.includes("/")) {
        return json({ error: "Could not identify the ImageKit file path." }, 400);
      }

      const authorization = "Basic " + Buffer.from(`${privateKey}:`).toString("base64");
      const parentPath = "/" + targetPath.split("/").slice(0, -1).join("/");
      let candidates: any[] = [];

      // List the containing folder directly. This avoids relying on URL equality or
      // ImageKit's search syntax, both of which can fail for transformed/encoded URLs.
      for (let skip = 0; skip < 2000; skip += 100) {
        const listUrl = new URL("https://api.imagekit.io/v1/files");
        listUrl.searchParams.set("path", parentPath);
        listUrl.searchParams.set("limit", "100");
        listUrl.searchParams.set("skip", String(skip));
        const listResponse = await fetch(listUrl.toString(), {
          headers: { Authorization: authorization, Accept: "application/json" },
          cache: "no-store",
        });
        if (!listResponse.ok) {
          const details = await listResponse.text();
          console.error("ImageKit folder listing failed:", details);
          return json({ error: "Unable to list files in the ImageKit folder." }, 502);
        }
        const page = await listResponse.json();
        if (!Array.isArray(page)) return json({ error: "Unexpected ImageKit file-list response." }, 502);
        candidates.push(...page);
        if (page.length < 100) break;
      }

      const matches = candidates.filter(file => {
        if (typeof file?.fileId !== "string") return false;
        const filePath = typeof file.filePath === "string"
          ? normalizePath(file.filePath)
          : typeof file.url === "string" ? normalizePath(new URL(file.url).pathname) : "";
        return filePath === targetPath;
      });

      if (matches.length !== 1) {
        console.error("ImageKit exact-path lookup failed:", {
          targetPath,
          parentPath,
          listed: candidates.length,
          matches: matches.map(file => ({ fileId: file.fileId, filePath: file.filePath, name: file.name })),
        });
        return json({
          error: matches.length === 0
            ? "ImageKit could not find this exact file path. No file was deleted."
            : "More than one ImageKit file matched. Deletion was cancelled.",
        }, 404);
      }

      const file = matches[0];
      const deleteResponse = await fetch(
        `https://api.imagekit.io/v1/files/${encodeURIComponent(file.fileId)}`,
        { method: "DELETE", headers: { Authorization: authorization, Accept: "application/json" }, cache: "no-store" }
      );
      if (!deleteResponse.ok) {
        const details = await deleteResponse.text();
        console.error("ImageKit file deletion failed:", details);
        return json({ error: "ImageKit rejected the file deletion." }, 502);
      }

      const sameImageAsset = (value: unknown) => {
        if (typeof value !== "string") return false;
        if (value === imageUrl) return true;
        try {
          const candidate = new URL(value);
          if (candidate.origin !== submitted.origin) return false;
          return normalizePath(candidate.pathname) === targetPath;
        } catch {
          return false;
        }
      };

      let updatedRecord: Record<string, unknown> | null = null;
      const recordResource = body.recordResource;
      const recordId = body.recordId;
      if (typeof recordResource === "string" &&
          ["products", "categories", "reviews", "overallRatings"].includes(recordResource) &&
          typeof recordId === "string" && recordId) {
        const recordRef = db.collection(recordResource).doc(safeId.parse(recordId));
        const recordSnap = await recordRef.get();
        if (recordSnap.exists) {
          const current = recordSnap.data() as Record<string, any>;
          const next: Record<string, any> = { ...current };
          if (recordResource === "products") {
            const images = (Array.isArray(current.images) ? current.images : []).filter((value: unknown) => !sameImageAsset(value));
            next.images = images;
            if (sameImageAsset(current.image)) next.image = images[0] || "";
            if (Array.isArray(current.gallery)) next.gallery = current.gallery.filter((entry: any) => !sameImageAsset(entry?.src));
            if (sameImageAsset(current.video)) next.video = "";
            if (Array.isArray(current.steps)) next.steps = current.steps.map((step: any) => sameImageAsset(step?.media) ? { ...step, media: "" } : step);
            if (sameImageAsset(current.socialImage)) next.socialImage = "";
            if (current.seo && typeof current.seo === "object" && sameImageAsset(current.seo.socialImage)) next.seo = { ...current.seo, socialImage: "" };
          } else if (recordResource === "categories") {
            if (sameImageAsset(current.phoneImage)) next.phoneImage = "";
            if (sameImageAsset(current.desktopImage)) next.desktopImage = "";
            if (sameImageAsset(current.image)) next.image = "";
            if (sameImageAsset(current.socialImage)) next.socialImage = "";
            if (current.seo && typeof current.seo === "object" && sameImageAsset(current.seo.socialImage)) next.seo = { ...current.seo, socialImage: "" };
          } else {
            next.images = (Array.isArray(current.images) ? current.images : []).filter((value: unknown) => !sameImageAsset(value));
            if (sameImageAsset(current.image)) next.image = "";
          }
          next.updatedAt = new Date().toISOString();
          await recordRef.set(next, { merge: false });
          if (recordResource === "products") syncPublishedProduct(recordRef.id, next);
          if (recordResource === "categories") syncStoreCategory(recordRef.id, next);
          updatedRecord = { id: recordRef.id, ...next };
        }
      }
      return json({ success: true, deleted: true, fileId: file.fileId, record: updatedRecord });
    }
    if (resource === "orders" && id === "seen") {
      const seenAt = new Date().toISOString();
      await db.collection("adminInbox").doc(admin.uid).set({ lastSeenOrderAt: seenAt }, { merge: true });
      return json({ ok: true, seenAt });
    }
    if (resource === "orders" && id && action === "status") {
      const status = z.enum(["Order Placed","Confirmed","Processing","Packed","Dispatched","Out for Delivery","Delivered","Cancelled","Return Requested","Returned"]).parse(body.status);
      const key = safeId.parse(id);
      const ref = db.collection("orders").doc(key);
      const cloudSnap = await ref.get();
      const localUpdated = updateLocalOrderStatus(key, status, typeof body.tracking === "string" ? body.tracking : undefined);
      if (cloudSnap.exists) await db.runTransaction(async tx => {
        const snap = await tx.get(ref);
        const history = Array.isArray(snap.data()?.history) ? snap.data()!.history : [];
        tx.update(ref, { status, tracking: typeof body.tracking === "string" ? body.tracking.slice(0,180) : snap.data()?.tracking || "", internalNotes: typeof body.note === "string" ? FieldValue.arrayUnion({ note: body.note.slice(0,1000), by: admin.email || admin.uid, at: new Date().toISOString() }) : snap.data()?.internalNotes || [], history: [...history, { status, at: new Date().toISOString(), by: admin.uid }], updatedAt: new Date().toISOString() });
      });
      if (!cloudSnap.exists && !localUpdated) return json({ error:"Order not found" },404);
      return json({ ok: true });
    }
    if (resource === "orders" && id && action !== "status") {
      const key = safeId.parse(id);
      const ref = db.collection("orders").doc(key);
      const snap = await ref.get();
      const patch = {
        ...(typeof body.name === "string" ? { name: body.name.slice(0,120) } : {}),
        ...(typeof body.email === "string" ? { email: body.email.slice(0,254) } : {}),
        ...(body.address && typeof body.address === "object" ? { address: body.address } : {}),
      };
      if (snap.exists) {
        await ref.set({ ...patch, updatedAt: new Date().toISOString() }, { merge: true });
        return json({ ok:true });
      }
      const updated = updateLocalOrderDetails(key, patch as any);
      return updated ? json({ ok:true }) : json({ error:"Order not found" },404);
    }
    if (resource === "overallRatings" && id === "import") {
      const rows = z.array(z.object({
        id: z.string().max(140).optional(),
        name: z.string().trim().min(1).max(100),
        title: z.string().trim().max(140).default(""),
        review: z.string().trim().min(1).max(3000),
        rating: z.number().int().min(1).max(5).default(5),
        images: z.array(z.string().url()).max(8).default([]),
        approved: z.boolean().default(true),
      })).max(500).parse(body.reviews);
      const batch = db.batch();
      rows.forEach((row, i) => {
        const ref = row.id ? db.collection("overallRatings").doc(safeId.parse(row.id)) : db.collection("overallRatings").doc();
        batch.set(ref, { ...row, body: row.review, createdAt: new Date().toISOString(), createdBy: admin.uid, importIndex: i }, { merge: true });
      });
      await batch.commit();
      return json({ imported: rows.length });
    }
    if (resource === "reviews" && id && action === "import") {
      const productId = safeId.parse(id);
      const rows = z.array(z.object({ name:z.string().trim().min(1).max(100), orderId:z.string().min(3).max(60), rating:z.number().int().min(1).max(5), title:z.string().max(140).default(""), body:z.string().min(1).max(3000), images:z.array(z.string().url()).max(5).default([]), createdAt:z.string().optional() })).max(500).parse(body.reviews).map(row => ({...row, productId}));
      const invalid = rows.find(row => !isDeliveredOrderForProduct(row.orderId, productId));
      if (invalid) return json({ error:`Order ${invalid.orderId} is not marked Delivered for this product.` },400);
      const batch = db.batch();
      rows.forEach((row,i) => batch.set(db.collection("reviews").doc(), { ...row, approved:false, verifiedPurchase:false, imported:true, createdAt:row.createdAt || new Date().toISOString(), importedBy:admin.uid, importIndex:i }));
      await batch.commit(); return json({ imported: rows.length });
    }
    if (!collections.has(resource)) return json({ error: "Unknown resource" }, 404);
    const ref = id
      ? db.collection(resource).doc(safeId.parse(id))
      : ["products", "categories"].includes(resource)
        ? db.collection(resource).doc(safeId.parse(String(body.slug || "")))
        : db.collection(resource).doc();
    const now = new Date().toISOString();
    const payload = { ...body, updatedAt: now, ...(id ? {} : { createdAt: now, createdBy: admin.uid }) };
    await ref.set(payload, { merge: Boolean(id) });
    if (resource === "products") {
      const saved = await ref.get();
      syncPublishedProduct(ref.id, saved.data() as Record<string, unknown>);
    }
    if (resource === "reviews") {
      const saved = await ref.get();
      syncAdminReview(ref.id, saved.data() as Record<string, unknown>);
    }
    if (resource === "categories") {
      const saved = await ref.get();
      syncStoreCategory(ref.id, saved.data() as Record<string, unknown>);
    }
    return json({ ok:true, id:ref.id }, id ? 200 : 201);
  } catch (e) { if (e instanceof Response) return e; if (e instanceof z.ZodError) return json({ error:e.issues[0]?.message || "Invalid data" },400); return json({ error: e instanceof Error ? e.message : "Unable to save" },400); }
}
export async function DELETE(request: NextRequest, ctx: Ctx) {
  try {
    await authorized(request);
    const { path } = await ctx.params; const [resource,id] = path;
    if (!collections.has(resource) || !id) return json({ error:"Invalid delete request" },400);
    if (resource === "newsletter") {
      let email = "";
      try { email = Buffer.from(id, "base64url").toString("utf8"); } catch {}
      if (!email || !email.includes("@")) return json({ error:"Invalid newsletter subscriber" },400);
      sqliteRun("DELETE FROM newsletter WHERE email=?", email);
      return json({ ok:true });
    }
    const key = safeId.parse(id);
    await db.collection(resource).doc(key).delete();
    if (resource === "products") { sqliteRun("DELETE FROM active_catalog WHERE id=?", key); sqliteRun("DELETE FROM products WHERE id=?", key); }
    if (resource === "reviews") sqliteRun("DELETE FROM admin_reviews WHERE id=?", key);
    if (resource === "categories") sqliteRun("DELETE FROM store_categories WHERE id=?", key);
    return json({ ok:true });
  } catch (e) { if (e instanceof Response) return e; return json({ error:"Unable to delete record" },500); }
}
