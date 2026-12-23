import sharp from "sharp";
import { db as cloudDb } from "./firebase-admin";
import { z } from "zod";
import { customSchema, short } from "./validation";
import {
  eligibleToReview,
  getProduct,
  many,
  now,
  one,
  Problem,
  rateLimit,
  requireUser,
  run,
  transaction,
  uid,
  type Session,
} from "./db";
import type { CustomRequest } from "./model";
export async function pictures(files: FormDataEntryValue[], max: number) {
  const uploads = files.filter(
    (f): f is File => typeof f !== "string" && f.size > 0,
  );
  if (uploads.length > max)
    throw new Problem(
      "Choose up to " + max + " reference image" + (max === 1 ? "" : "s") + ".",
    );
  const output: Buffer[] = [];
  for (const file of uploads) {
    if (file.size > 4 * 1024 * 1024)
      throw new Problem("Each image must be under 4 MB.");
    try {
      const data = Buffer.from(await file.arrayBuffer()),
        instance = sharp(data, {
          limitInputPixels: 36_000_000,
          failOn: "warning",
        });
      const meta = await instance.metadata();
      if (!["jpeg", "png", "webp"].includes(meta.format || "")) throw Error();
      output.push(
        await instance
          .rotate()
          .resize({
            width: 1600,
            height: 1600,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 85 })
          .toBuffer(),
      );
    } catch {
      throw new Problem(
        "Choose a readable JPG, PNG or WebP image under 36 megapixels.",
      );
    }
  }
  return output;
}
export async function submitCustom(s: Session, form: FormData) {
  const data = customSchema.parse(Object.fromEntries(form)),
    { requestKey, ...fields } = data;
  const existing = one<{ id: string }>(
    "SELECT id FROM custom_requests WHERE owner=? AND request_key=?", s.owner, requestKey,
  );
  if (existing) return existing;
  const cloudExisting = await cloudDb.collection("customDesigns").where("owner", "==", s.owner).where("requestKey", "==", requestKey).limit(1).get();
  if (!cloudExisting.empty) return { id: cloudExisting.docs[0].id };
  rateLimit("custom:" + s.owner, 15, 60);
  const files = await pictures(form.getAll("images"), 1);
  const id = uid("BLOOM");
  let referenceImage = "";
  if (files.length) {
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY || "";
    if (!privateKey) throw new Problem("Reference image upload is temporarily unavailable. Please try again later.", 503);
    const upload = new FormData();
    upload.set("file", new Blob([new Uint8Array(files[0])], { type: "image/webp" }), `${id}.webp`);
    upload.set("fileName", `${id}.webp`);
    upload.set("folder", "/the-global-hook/custom-designs");
    const response = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
      method: "POST",
      headers: { Authorization: "Basic " + Buffer.from(privateKey + ":").toString("base64") },
      body: upload,
    });
    const result = await response.json().catch(() => ({})) as { url?: string; message?: string };
    if (!response.ok || !result.url) throw new Problem(result.message || "Could not upload your reference image. Please try again.", 502);
    referenceImage = result.url;
  }
  const createdAt = now();
  await cloudDb.collection("customDesigns").doc(id).set({
    ...fields, id, owner: s.owner, requestKey, status: "Awaiting review", referenceImage,
    createdAt, updatedAt: createdAt, source: "storefront",
  });
  transaction(() => {
    run("INSERT INTO custom_requests(id,owner,request_key,details,created) VALUES(?,?,?,?,?)", id, s.owner, requestKey, JSON.stringify(fields), createdAt);
    if (files.length) run("INSERT INTO media VALUES(?,?,?,?,?)", uid("IMG"), id, s.owner, "custom", files[0]);
  });
  return { id };
}

interface StoredCustom {
  id: string;
  status: string;
  created: string;
  details: string;
  quote: string;
  quote_price: number | null;
  quote_date: string;
}
export function requests(s: Session): CustomRequest[] {
  return many<StoredCustom>(
    "SELECT * FROM custom_requests WHERE owner=? ORDER BY created DESC",
    s.owner,
  ).map((r) => ({
    id: r.id,
    status: r.status,
    created: r.created,
    details: JSON.parse(r.details),
    quote: r.quote,
    quotePrice: r.quote_price,
    quoteDate: r.quote_date,
    images: many<{ id: string }>(
      "SELECT id FROM media WHERE parent=? ORDER BY rowid",
      r.id,
    ).map((m) => "/api/media/" + m.id),
  }));
}
export async function submitReview(s: Session, form: FormData) {
  const userId = requireUser(s),
    v = z
      .object({
        productId: short("Product", 120),
        orderId: z.string().trim().max(60).optional().default(""),
        rating: z.coerce.number().int().min(1).max(5),
        title: z.string().trim().max(100).default(""),
        body: short("Review", 2200),
      })
      .parse(Object.fromEntries(form));
  getProduct(v.productId);
  if (!eligibleToReview(s, v.productId, v.orderId || undefined))
    throw new Problem(
      "Reviews are available after an order containing this product has been marked Delivered.",
      403,
    );
  rateLimit("review:" + userId, 20, 60);
  const files = await pictures(form.getAll("images"), 1);
  return transaction(() => {
    if (!eligibleToReview(s, v.productId, v.orderId || undefined))
      throw new Problem("A delivered purchase is required before reviewing this product.", 409);
    const id = uid("NOTE");
    run(
      "INSERT INTO reviews VALUES(?,?,?,?,?,?,?)",
      id,
      userId,
      v.productId,
      v.rating,
      v.title,
      v.body,
      now(),
    );
    for (const f of files)
      run(
        "INSERT INTO media VALUES(?,?,?,?,?)",
        uid("IMG"),
        id,
        s.owner,
        "review",
        f,
      );
    return { id };
  });
}
export function acceptQuote(s: Session, id: string) {
  const row = run(
    "UPDATE custom_requests SET status='Quote accepted' WHERE owner=? AND id=? AND status='Quote ready'",
    s.owner,
    id,
  );
  if (!row.changes) throw new Problem("This request has no open quote.", 409);
  return { accepted: true };
}
