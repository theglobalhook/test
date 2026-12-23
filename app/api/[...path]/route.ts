import { cachePublishedProduct } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { adminAuth, db, getPublishedProduct } from "@/lib/firebase-admin";
import { z } from "zod";
import {
  addressSchema,
  email,
  phone,
  short,
  signin,
  signup,
  supportSchema,
} from "@/lib/validation";
import {
  addresses,
  digest,
  eligibleToReview,
  getProduct,
  getReviews,
  hashPassword,
  loginAs,
  matches,
  many,
  newSession,
  now,
  one,
  Problem,
  publicUser,
  rateLimit,
  readSession,
  requireUser,
  run,
  state,
  transaction,
  uid,
  useDemoAccount,
  type Session,
} from "@/lib/db";
import {
  acceptQuote,
  pictures,
  requests,
  submitCustom,
  submitReview,
} from "@/lib/studio";
import {
  completeDemo,
  createAttempt,
  orderDetail,
  orderHistory,
  paymentMode,
  availablePaymentMethods,
  quoteCheckout,
  verifyOnline,
  webhook,
  trackLocalOrder,
} from "@/lib/payments";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ path: string[] }> };
const cookie = "tgh_session";
const secureCookie = (req: NextRequest) =>
  process.env.TGH_COOKIE_SECURE === "true" ||
  new URL(process.env.TGH_SITE_URL || req.url).protocol === "https:";
function respond(data: unknown, s: Session, req: NextRequest) {
  const r = NextResponse.json(data, {
    headers: { "Cache-Control": "private, no-store" },
  });
  if (s.fresh)
    r.cookies.set(cookie, s.fresh, {
      httpOnly: true,
      sameSite: "lax",
      secure: secureCookie(req),
      path: "/",
      maxAge: 60 * 60 * 24 * 60,
    });
  return r;
}
function error(e: unknown) {
  // Keep the actionable cause in the server terminal while returning a safe,
  // non-sensitive message to the browser.
  if (!(e instanceof Problem) && !(e instanceof z.ZodError) && !(e instanceof SyntaxError)) {
    console.error("[store-api] Unhandled request error:", e);
  }
  const message =
    e instanceof Problem
      ? e.message
      : e instanceof z.ZodError
        ? e.issues[0]?.message || "Check the highlighted fields."
        : e instanceof SyntaxError
          ? "The form data could not be read."
          : "Something went wrong while saving. Please try again.";
  return NextResponse.json(
    { error: message },
    {
      status:
        e instanceof Problem
          ? e.status
          : e instanceof z.ZodError || e instanceof SyntaxError
            ? 400
            : 500,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
function session(req: NextRequest) {
  return readSession(req.cookies.get(cookie)?.value) || newSession();
}

// A cart can outlive a local catalogue refresh. Rehydrate its published
// products before building the public state/quote so the JOIN in state()
// never silently drops a valid Firebase product.
async function hydrateCartProducts(s: Session) {
  const rows = many<{ id: string }>(
    "SELECT product_id AS id FROM cart WHERE owner=?",
    s.owner,
  );
  await Promise.all(rows.map(async ({ id }) => {
    const product = await getPublishedProduct(id);
    if (product) cachePublishedProduct(product);
  }));
}
export async function GET(req: NextRequest, ctx: Ctx) {
  try {
    const { path } = await ctx.params;
    if (path[0] === "media" && path[1]) {
      const m = one<{ kind: string; owner: string; data: Uint8Array }>(
          "SELECT kind,owner,data FROM media WHERE id=?",
          path[1],
        ),
        s = readSession(req.cookies.get(cookie)?.value);
      if (!m || (m.kind === "custom" && m.owner !== s?.owner))
        throw new Problem("Image unavailable.", 404);
      return new Response(new Uint8Array(m.data), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control":
            m.kind === "custom" ? "private, no-store" : "public, max-age=86400",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    const s = session(req);
    switch (path[0]) {
      case "state":
        await hydrateCartProducts(s);
        return respond(state(s), s, req);
      case "orders":
        return respond(
          path[1] ? orderDetail(s, path[1]) : orderHistory(s),
          s,
          req,
        );
      case "custom":
        return respond(requests(s), s, req);
      case "reviews":
        return respond(getReviews(path[1]), s, req);
      case "review-eligibility":
        return respond({ allowed: eligibleToReview(s, path[1] || "", req.nextUrl.searchParams.get("orderId") || undefined) }, s, req);
      case "quote": {
        const buy = req.nextUrl.searchParams.get("buy"),
          qty = z.coerce
            .number()
            .int()
            .min(1)
            .max(20)
            .parse(req.nextUrl.searchParams.get("qty") || 1);
        if (buy) {
          const published = await getPublishedProduct(buy);
          if (published) cachePublishedProduct(published);
          else getProduct(buy); // Preserve the explicit not-found response for unpublished IDs.
        } else {
          await hydrateCartProducts(s);
        }
        const paymentSettings = await db.collection("settings").doc("payment-options").get();
        const configured = paymentSettings.data() || {};
        const enabled = ["cod", "partial", "razorpay"].filter(key => configured[key] !== false);
        return respond({ ...quoteCheckout(s, buy ? { id: buy, qty } : undefined), mode: paymentMode(), paymentMethods: availablePaymentMethods(enabled) }, s, req);
      }
      default:
        throw new Problem("Page unavailable.", 404);
    }
  } catch (e) {
    return error(e);
  }
}
async function limitedBody(req: NextRequest, max: number): Promise<Request> {
  const declared = req.headers.get("content-length");
  if (declared !== null) {
    if (Number(declared) > max)
      throw new Problem("This submission is too large.", 413);
    return req;
  }
  // Chunked uploads have no declared length. Bound the stream before decoding.
  const reader = req.body?.getReader();
  if (!reader) return req;
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new Problem("This submission is too large.", 413);
    }
    chunks.push(value);
  }
  return new Request(req.url, {
    method: "POST",
    headers: req.headers,
    body: new Uint8Array(Buffer.concat(chunks)),
  });
}
export async function POST(req: NextRequest, ctx: Ctx) {
  try {
    const { path } = await ctx.params,
      action = path.join("/");
    const imageForm = [
      "custom/create",
      "reviews/create",
      "account/avatar",
    ].includes(action);
    const limit = imageForm
      ? 17 * 1024 * 1024
      : action === "payments/webhook"
        ? 256 * 1024
        : 64_000;
    const payload = await limitedBody(req, limit);
    if (action === "payments/webhook")
      return NextResponse.json(
        await webhook(
          Buffer.from(await payload.arrayBuffer()),
          req.headers.get("x-razorpay-signature") || "",
          req.headers.get("x-razorpay-event-id") || "",
        ),
      );
    const origin = req.headers.get("origin");
    if (
      req.headers.get("sec-fetch-site") === "cross-site" ||
      (origin &&
        new URL(origin).host !== req.headers.get("host") &&
        origin !== process.env.TGH_SITE_URL &&
        !(
          process.env.NODE_ENV === "development" &&
          new URL(origin).host === req.headers.get("x-forwarded-host")
        ))
    )
      throw new Problem("Please submit this form from the storefront.", 403);
    let s = session(req);
    if (action === "custom/create")
      return respond(await submitCustom(s, await payload.formData()), s, req);
    if (action === "reviews/create")
      return respond(await submitReview(s, await payload.formData()), s, req);
    if (action === "account/avatar") {
      const userId = requireUser(s);
      const f = await pictures((await payload.formData()).getAll("images"), 1);
      if (!f.length) throw new Problem("Choose a profile image.");
      const id = uid("AV");
      transaction(() => {
        run("DELETE FROM media WHERE parent=? AND kind='avatar'", userId);
        run(
          "INSERT INTO media VALUES(?,?,?,?,?)",
          id,
          userId,
          s.owner,
          "avatar",
          f[0],
        );
        run("UPDATE users SET avatar=? WHERE id=?", "/api/media/" + id, userId);
      });
      return respond(state(s), s, req);
    }
    const body = await payload.json();
    switch (action) {
      case "orders/track": {
        const v = z.object({ id: z.string().trim().min(3).max(60), phone: z.string().trim().min(7).max(22) }).parse(body);
        return respond(trackLocalOrder(v.id, v.phone), s, req);
      }
      case "auth/google": {
        const idToken = z.string().min(20).max(12000).parse(body.idToken);
        let identity;
        try { identity = await adminAuth.verifyIdToken(idToken, true); }
        catch { throw new Problem("Your Google session expired. Please sign in again.", 401); }
        if (!identity.email || identity.email_verified !== true)
          throw new Problem("A verified Google account is required.", 403);
        const normalizedEmail = identity.email.toLowerCase();
        let existing = one<{id:string}>("SELECT id FROM users WHERE email=?", normalizedEmail);
        if (!existing) {
          const id = uid("MEM");
          run("INSERT INTO users(id,name,email,hash) VALUES(?,?,?,?)", id, (identity.name || normalizedEmail.split("@")[0]).slice(0,100), normalizedEmail, hashPassword(randomBytes(48).toString("hex")));
          existing = { id };
        }
        s = loginAs(s, existing.id);
        break;
      }
      case "auth/register": {
        throw new Problem("Customer accounts use Google sign-in only.", 410);
        const v = signup.parse(body);
        rateLimit("reg:" + s.owner, 5, 15);
        if (one("SELECT 1 FROM users WHERE email=?", v.email))
          throw new Problem("That email address is already registered.", 409);
        const id = uid("MEM");
        run(
          "INSERT INTO users(id,name,email,hash) VALUES(?,?,?,?)",
          id,
          v.name,
          v.email,
          hashPassword(v.password),
        );
        s = loginAs(s, id);
        break;
      }
      case "auth/login": {
        throw new Problem("Customer accounts use Google sign-in only.", 410);
        const v = signin.parse(body);
        rateLimit("login:" + digest(v.email), 12, 5);
        const u = one<{ id: string; hash: string; demo: number }>(
          "SELECT id,hash,demo FROM users WHERE email=?",
          v.email,
        );
        if (!u) {
          throw new Problem("Check your email and password, then try again.", 401);
        }
        // Keep an explicit non-null assertion here because the database helper's
        // return type is not being narrowed reliably by the current TS config.
        const user = u!;
        if (!matches(v.password, user.hash) || (user.demo && !useDemoAccount())) {
          throw new Problem("Check your email and password, then try again.", 401);
        }
        run("DELETE FROM throttle WHERE key=?", "login:" + digest(v.email));
        s = loginAs(s, user.id);
        break;
      }
      case "auth/logout":
        run("DELETE FROM sessions WHERE token=?", s.tokenHash);
        s = newSession();
        break;
      case "account/profile": {
        const id = requireUser(s),
          v = z
            .object({
              name: short("Name"),
              email,
              phone: z.union([phone, z.literal("")]),
              bio: z.string().trim().max(400),
              password: z.string().max(128).default(""),
            })
            .parse(body);
        const current = publicUser(id)!;
        if (v.email !== current.email) {
          const user = one<{ hash: string; demo: number }>(
            "SELECT hash,demo FROM users WHERE id=?",
            id,
          )!;
          if (user.demo)
            throw new Problem(
              "The shared demo login keeps its original email. Register a personal local account to change yours.",
            );
          if (!matches(v.password, user.hash))
            throw new Problem(
              "Enter your current password to change your email.",
              403,
            );
          if (one("SELECT 1 FROM users WHERE email=? AND id<>?", v.email, id))
            throw new Problem("That email address is already registered.", 409);
        }
        run(
          "UPDATE users SET name=?,email=?,phone=?,bio=? WHERE id=?",
          v.name,
          v.email,
          v.phone,
          v.bio,
          id,
        );
        break;
      }
      case "addresses/save": {
        const who = requireUser(s),
          v = addressSchema.parse(body),
          id = v.id || uid("ADR");
        transaction(() => {
          if (
            v.id &&
            !one("SELECT 1 FROM addresses WHERE id=? AND user_id=?", id, who)
          )
            throw new Problem("Address unavailable.", 404);
          const current = addresses(who),
            isDefault =
              !!v.isDefault ||
              !current.length ||
              current.some((a) => a.id === id && a.isDefault);
          if (isDefault)
            run("UPDATE addresses SET is_default=0 WHERE user_id=?", who);
          run(
            "INSERT INTO addresses VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET info=excluded.info,is_default=excluded.is_default",
            id,
            who,
            JSON.stringify(v),
            Number(isDefault),
          );
        });
        break;
      }
      case "addresses/delete":
      case "addresses/default": {
        const who = requireUser(s),
          id = short("Address").parse(body.id);
        transaction(() => {
          if (!one("SELECT 1 FROM addresses WHERE id=? AND user_id=?", id, who))
            throw new Problem("Address unavailable.", 404);
          if (action.endsWith("delete")) {
            run("DELETE FROM addresses WHERE id=? AND user_id=?", id, who);
            if (!addresses(who).some((a) => a.isDefault))
              run(
                "UPDATE addresses SET is_default=1 WHERE id=(SELECT id FROM addresses WHERE user_id=? ORDER BY rowid LIMIT 1)",
                who,
              );
          } else {
            run("UPDATE addresses SET is_default=0 WHERE user_id=?", who);
            run("UPDATE addresses SET is_default=1 WHERE id=?", id);
          }
        });
        break;
      }
      case "wishlist": {
        const v = z
          .object({ id: short("Product", 120), saved: z.boolean() })
          .parse(body);
        const cloudProduct = await getPublishedProduct(v.id);
        if (cloudProduct) cachePublishedProduct(cloudProduct);
        getProduct(v.id);
        if (v.saved)
          run("INSERT OR IGNORE INTO wishlist VALUES(?,?)", s.owner, v.id);
        else
          run(
            "DELETE FROM wishlist WHERE owner=? AND product_id=?",
            s.owner,
            v.id,
          );
        break;
      }
      case "cart": {
        const v = z
            .object({
              id: short("Product", 120),
              qty: z.number().int().min(0).max(20),
              mode: z.enum(["add", "set", "subtract"]),
            })
            .parse(body),
          p = (await getPublishedProduct(v.id)) || getProduct(v.id);
        if (p) cachePublishedProduct(p);
        if (p.availability === "By request" && v.qty && v.mode !== "subtract")
          throw new Problem("This piece is made through a custom request.");
        transaction(() => {
          let qty = v.qty;
          if (v.mode !== "set") {
            const current = one<{ qty: number }>(
              "SELECT qty FROM cart WHERE owner=? AND product_id=?", s.owner, v.id,
            )?.qty ?? 0;
            qty = v.mode === "add" ? current + v.qty : Math.max(0, current - v.qty);
          }
          if (qty > 20)
            throw new Problem("For more than 20 pieces, send a custom request.");
          if (qty)
            run(
              "INSERT INTO cart VALUES(?,?,?) ON CONFLICT(owner,product_id) DO UPDATE SET qty=excluded.qty",
              s.owner,
              v.id,
              qty,
            );
          else
            run("DELETE FROM cart WHERE owner=? AND product_id=?", s.owner, v.id);
        });
        break;
      }
      case "newsletter": {
        const mail = email.parse(body.email);
        run("INSERT OR IGNORE INTO newsletter VALUES(?,?)", mail, now());
        return respond({ subscribed: true }, s, req);
      }
      case "contact": {
        const v = supportSchema.parse(body),
          id = uid("CARE");
        rateLimit("contact:" + s.owner, 20, 60);
        run(
          "INSERT INTO support VALUES(?,?,?,?)",
          id,
          s.owner,
          JSON.stringify(v),
          now(),
        );
        return respond({ id }, s, req);
      }
      case "custom/accept":
        return respond(acceptQuote(s, short("Request").parse(body.id)), s, req);
      case "checkout/start": {
        const paymentSettings = await db.collection("settings").doc("payment-options").get();
        const configured = paymentSettings.data() || {};
        const chosen = String(body.paymentMethod || paymentMode());
        if (["cod", "partial", "razorpay"].includes(chosen) && configured[chosen] === false) throw new Problem("This payment method is currently unavailable. Please choose another option.", 400);
        return respond(await createAttempt(s, body), s, req);
      }
      case "checkout/demo": {
        const v = z
          .object({
            id: short("Payment"),
            result: z.enum(["approve", "decline"]),
          })
          .parse(body);
        return respond(completeDemo(s, v.id, v.result), s, req);
      }
      case "checkout/verify":
        return respond(
          await verifyOnline(
            s,
            z
              .object({
                id: short("Payment"),
                payment: short("Payment reference"),
                signature: short("Signature", 150),
              })
              .parse(body),
          ),
          s,
          req,
        );
      default:
        throw new Problem("Page unavailable.", 404);
    }
    return respond(state(s), s, req);
  } catch (e) {
    return error(e);
  }
}
