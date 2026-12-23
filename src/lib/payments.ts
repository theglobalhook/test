import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { inIndiaToday, when } from "./model";
import {
  getProduct,
  many,
  now,
  one,
  Problem,
  run,
  state,
  transaction,
  uid,
  type Session,
} from "./db";
import { checkoutSchema } from "./validation";
import type { Address, Line, Order, Totals } from "./model";

interface Snapshot {
  name: string;
  email: string;
  address: Address;
  items: Line[];
  totals: Totals;
  fromCart: boolean;
  deliveryEstimate: string;
  paidOnline?: number;
  dueOnDelivery?: number;
}
interface Attempt {
  id: string;
  owner: string;
  mode: string;
  snapshot: string;
  amount: number;
  provider_id: string | null;
  request_key: string;
}
interface StoredOrder {
  id: string;
  owner: string;
  mode: string;
  snapshot: string;
  payment_id: string;
  status: string;
  tracking: string;
  events: string;
  created: string;
}
const same = (a: string, b: string) => {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
const hmac = (secret: string, value: string | Buffer) =>
  createHmac("sha256", secret).update(value).digest("hex");
function fee(key: string, max: number) {
  const v = Number(process.env[key] || 0);
  if (!Number.isInteger(v) || v < 0 || v > max)
    throw new Problem(
      "The studio needs to check its pricing configuration.",
      503,
    );
  return v;
}
export function totals(
  items: { price: number; original: number; qty: number }[],
): Totals {
  const original = items.reduce((n, l) => n + l.original * l.qty, 0),
    subtotal = items.reduce((n, l) => n + l.price * l.qty, 0);
  // No automatic cart-wide discount: payment-specific offers are applied only
  // after the customer selects Partial COD or Full Prepaid.
  const automaticDiscount = 0;
  const payableSubtotal = subtotal;
  const taxRate = fee("TGH_TAX_BASIS_POINTS", 10000),
    shipping = items.length ? fee("TGH_SHIPPING_RUPEES", 100000) : 0,
    tax = Math.round((payableSubtotal * taxRate) / 100) / 100;
  return {
    original,
    discount: original - subtotal + automaticDiscount,
    subtotal: payableSubtotal,
    shipping,
    tax,
    taxConfigured: !!taxRate,
    total: Math.round((payableSubtotal + shipping + tax) * 100) / 100,
  };
}
export function deliveryEstimate() {
  const low = process.env.TGH_DELIVERY_MIN_DAYS,
    high = process.env.TGH_DELIVERY_MAX_DAYS;
  if (!low || !high) return "";
  const a = Number(low),
    b = Number(high);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < a || b > 365)
    return "";
  const start = Date.parse(inIndiaToday() + "T12:00:00+05:30");
  return [a, ...(a === b ? [] : [b])]
    .map((days) => when(new Date(start + days * 86400000).toISOString()))
    .join(" – ");
}
export function razorpayReady() {
  const keyId = (process.env.RAZORPAY_KEY_ID || "").trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();
  const site = process.env.TGH_SITE_URL || process.env.NEXT_PUBLIC_STORE_URL || "";
  // Checkout can verify captured payments directly with Razorpay's API and signature.
  // A webhook secret is additionally required only for the webhook endpoint.
  if (!keyId || !keySecret) return false;
  if (process.env.NODE_ENV === "production" && (!webhookSecret || !site.startsWith("https://") || !keyId.startsWith("rzp_live_"))) return false;
  return true;
}
export function partialPaymentAmount(orderTotal: number, _discountedTotal = orderTotal) {
  return Math.round(orderTotal * 0.5 * 100) / 100;
}
export function paymentDiscount(total: number, mode: string) {
  return mode === "razorpay" ? Math.round(total * 0.05 * 100) / 100 : 0;
}
function paymentTotals(base: Totals, mode: string): Totals {
  if (mode === "partial") {
    const shipping = base.subtotal > 0 ? 79 : 0;
    return { ...base, shipping, total: Math.round((base.subtotal + shipping + base.tax) * 100) / 100 };
  }
  if (mode === "razorpay") {
    const discount = paymentDiscount(base.subtotal, mode);
    const subtotal = Math.max(0, Math.round((base.subtotal - discount) * 100) / 100);
    return { ...base, subtotal, shipping: 0, discount: Math.round((base.discount + discount) * 100) / 100, total: Math.max(0, Math.round((subtotal + base.tax) * 100) / 100) };
  }
  return base;
}
export function availablePaymentMethods(enabledOverride?: string[]) {
  // Payment methods can be hidden by the store owner; Razorpay choices also require valid credentials.
  const enabled = enabledOverride || (process.env.TGH_PAYMENT_OPTIONS || "cod,partial,razorpay").split(",").map(x => x.trim());
  return [ ...(enabled.includes("cod") ? ["cod"] : []),
    ...(razorpayReady() && enabled.includes("partial") ? ["partial"] : []),
    ...(razorpayReady() && enabled.includes("razorpay") ? ["razorpay"] : []) ];
}
export function paymentMode() {
  const configured = (process.env.TGH_PAYMENT_MODE || "").trim();
  const mode = configured || (razorpayReady() ? "razorpay" : "cod");
  if (mode !== "demo" && mode !== "razorpay" && mode !== "cod")
    throw new Problem("The payment configuration needs attention.", 503);
  if (process.env.NODE_ENV === "production" && mode === "demo")
    throw new Problem("Test payments are disabled in production.", 503);

  // A missing/incomplete gateway configuration must not make the entire
  // checkout quote endpoint fail. Keep checkout usable with COD; online
  // methods are independently omitted by availablePaymentMethods(), and
  // createAttempt() still rejects an online attempt unless Razorpay is ready.
  if (mode === "razorpay" && !razorpayReady()) return "cod";
  return mode;
}
async function gateway(path: string, body?: unknown) {
  const key = process.env.RAZORPAY_KEY_ID!.trim(),
    secret = process.env.RAZORPAY_KEY_SECRET!.trim();
  let res: Response;
  try {
    res = await fetch("https://api.razorpay.com/v1/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization:
          "Basic " + Buffer.from(key + ":" + secret).toString("base64"),
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Problem(
      "The payment provider is taking longer than usual. Please retry.",
      503,
    );
  }
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const providerCode = String(payload?.error?.code || payload?.error?.description || "");
    // Keep provider diagnostics on the server; never expose credentials or raw payloads.
    console.error("[Razorpay]", {
      path,
      status: res.status,
      code: payload?.error?.code || "UNKNOWN",
      description: payload?.error?.description || "No provider description",
      field: payload?.error?.field || undefined,
    });
    if (res.status === 401 || res.status === 403) {
      throw new Problem("Razorpay rejected the configured API credentials. Check that the Key ID and Key Secret belong to the same Razorpay account and mode (test or live).", 502);
    }
    if (res.status === 400) {
      throw new Problem(providerCode.toLowerCase().includes("amount") ? "Razorpay rejected the payment amount. Please refresh checkout and try again." : "Razorpay could not create or verify this payment. Please check the order details and try again.", 502);
    }
    if (res.status === 429 || res.status >= 500) {
      throw new Problem("Razorpay is temporarily unavailable. Your checkout has been kept safe; please retry in a moment.", 503);
    }
    throw new Problem("Razorpay could not process this request. Please retry or choose another payment method.", 502);
  }
  return payload;
}
export function quoteCheckout(s: Session, buy?: { id: string; qty: number }) {
  const rows = buy
    ? [{ product: getProduct(buy.id), qty: buy.qty }]
    : state(s).cart;
  const items: Line[] = rows.map(({ product: p, qty }) => {
    if (p.availability === "By request")
      throw new Problem(p.name + " is available through a custom request.");
    return {
      id: p.id,
      name: p.name,
      image: p.image,
      category: p.category,
      color: p.color,
      qty,
      price: p.price,
      original: p.original,
    };
  });
  return { items, totals: totals(items), deliveryEstimate: deliveryEstimate() };
}
export async function createAttempt(s: Session, raw: unknown) {
  const body = checkoutSchema.parse(raw),
    mode = body.paymentMethod || paymentMode();
  if ((mode === "razorpay" || mode === "partial") && !razorpayReady()) throw new Problem("Razorpay is not ready. Configure the existing Razorpay webhook secret and HTTPS store URL.", 503);
  if (mode !== "cod" && mode !== "razorpay" && mode !== "partial" && mode !== "demo") throw new Problem("Choose a valid payment method.");
  let a = one<Attempt>(
    "SELECT * FROM attempts WHERE owner=? AND request_key=?",
    s.owner,
    body.requestKey,
  );
  if (!a) {
    const { items, totals: baseSummary } = quoteCheckout(s, body.buy);
    const summary = paymentTotals(baseSummary, mode);
    if (!items.length)
      throw new Problem("Add at least one flower to your bag.");
    const snapshot: Snapshot = {
      name: body.name,
      email: body.email,
      address: { ...body.address, id: body.address.id || "" },
      items,
      totals: summary,
      fromCart: !body.buy,
      deliveryEstimate: deliveryEstimate(),
    };
    const encoded = JSON.stringify(snapshot);
    a = transaction(() => {
      const previous = one<Attempt>(
        "SELECT a.* FROM attempts a WHERE a.owner=? AND a.mode=? AND a.snapshot=? AND NOT EXISTS(SELECT 1 FROM orders o WHERE o.attempt_id=a.id) ORDER BY a.created DESC LIMIT 1",
        s.owner,
        mode,
        encoded,
      );
      if (previous) return previous;
      const id = uid("PAY");
      run(
        "INSERT INTO attempts(id,owner,request_key,snapshot,amount,mode,created) VALUES(?,?,?,?,?,?,?)",
        id,
        s.owner,
        body.requestKey,
        encoded,
        Math.round((mode === "partial" ? partialPaymentAmount(baseSummary.total, summary.total) : summary.total) * 100),
        mode,
        now(),
      );
      return one<Attempt>("SELECT * FROM attempts WHERE id=?", id)!;
    });
  }
  const existing = one<{ id: string }>(
    "SELECT id FROM orders WHERE attempt_id=?",
    a.id,
  );
  if (existing) return { orderId: existing.id };
  if (a.mode !== mode)
    throw new Problem(
      "The payment configuration changed. Please reopen checkout.",
      409,
    );
  if (mode === "cod") return { orderId: finalize(a, "COD_" + a.id) };
  if (
    (mode === "razorpay" || mode === "partial") &&
    (!a.provider_id ||
      a.provider_id.startsWith("claim:") ||
      a.provider_id.startsWith("recover:"))
  ) {
    const previous = a.provider_id;
    if (
      previous?.startsWith("claim:") &&
      Date.now() - Number(previous.split(":")[1]) < 90000
    )
      throw new Problem(
        "The payment window is opening. Try again in a moment.",
        409,
      );
    const claim = "claim:" + Date.now() + ":" + a.id;
    const picked = run(
      "UPDATE attempts SET provider_id=? WHERE id=? AND provider_id IS ?",
      claim,
      a.id,
      previous,
    );
    if (!picked.changes)
      throw new Problem("This payment is being prepared. Please retry.", 409);
    try {
      let provider;
      // Recover an order that the gateway created before a timeout or process restart.
      if (previous) {
        const found = await gateway(
          "orders?receipt=" + encodeURIComponent(a.id),
        );
        provider = found.items?.find(
          (item: { receipt: string }) => item.receipt === a!.id,
        );
      }
      if (!provider)
        provider = await gateway("orders", {
          amount: a.amount,
          currency: "INR",
          receipt: a.id,
        });
      if (
        typeof provider.id !== "string" ||
        provider.amount !== a.amount ||
        provider.currency !== "INR"
      )
        throw new Problem(
          "The provider returned different order details.",
          502,
        );
      run(
        "UPDATE attempts SET provider_id=? WHERE id=? AND provider_id=?",
        provider.id,
        a.id,
        claim,
      );
      a.provider_id = provider.id;
    } catch (e) {
      run(
        "UPDATE attempts SET provider_id=? WHERE id=? AND provider_id=?",
        "recover:" + a.id,
        a.id,
        claim,
      );
      throw e;
    }
  }
  return {
    attemptId: a.id,
    mode: a.mode,
    amount: a.amount,
    providerOrder: a.provider_id,
    keyId: mode === "razorpay" || mode === "partial" ? process.env.RAZORPAY_KEY_ID?.trim() : null,
  };
}
function finalize(a: Attempt, paymentId: string) {
  return transaction(() => {
    const existing = one<{ id: string }>(
      "SELECT id FROM orders WHERE attempt_id=?",
      a.id,
    );
    if (existing) return existing.id;
    if (one("SELECT 1 FROM orders WHERE payment_id=?", paymentId))
      throw new Problem("This payment has already been recorded.", 409);
    const snap: Snapshot = JSON.parse(a.snapshot),
      id = uid("TGH"),
      date = now(),
      status = "Order Placed";
    const owner = one<{ owner: string }>(
      "SELECT owner FROM attempts WHERE id=?",
      a.id,
    )!.owner;
    const paidOnline = a.mode === "cod" ? 0 : a.amount / 100;
    snap.paidOnline = paidOnline;
    snap.dueOnDelivery = Math.max(0, Math.round((snap.totals.total - paidOnline) * 100) / 100);
    const savedSnapshot = JSON.stringify(snap);
    run(
      "INSERT INTO orders(id,owner,attempt_id,payment_id,mode,snapshot,status,events,created) VALUES(?,?,?,?,?,?,?,?,?)",
      id,
      owner,
      a.id,
      paymentId,
      a.mode,
      savedSnapshot,
      status,
      JSON.stringify([{ status, date }]),
      date,
    );
    for (const item of snap.items) {
      run("INSERT INTO order_lines VALUES(?,?,?)", id, item.id, item.qty);
      if (snap.fromCart) {
        const row = one<{ qty: number }>(
          "SELECT qty FROM cart WHERE owner=? AND product_id=?",
          owner,
          item.id,
        );
        if (row && row.qty > item.qty)
          run(
            "UPDATE cart SET qty=qty-? WHERE owner=? AND product_id=?",
            item.qty,
            owner,
            item.id,
          );
        else
          run(
            "DELETE FROM cart WHERE owner=? AND product_id=?",
            owner,
            item.id,
          );
      }
    }
    return id;
  });
}
function ownAttempt(s: Session, id: string) {
  const a = one<Attempt>(
    "SELECT * FROM attempts WHERE owner=? AND id=?",
    s.owner,
    id,
  );
  if (!a)
    throw new Problem("This payment could not be found in your session.", 404);
  return a;
}
export function completeDemo(s: Session, id: string, result: string) {
  if (paymentMode() !== "demo")
    throw new Problem("Local test payments are disabled.", 404);
  const a = ownAttempt(s, id);
  if (a.mode !== "demo")
    throw new Problem("The payment method does not match.");
  const previous = one<{ id: string }>(
    "SELECT id FROM orders WHERE attempt_id=?",
    a.id,
  );
  if (previous) return { orderId: previous.id };
  if (result === "decline")
    throw new Problem(
      "The local test payment was declined. You can retry with the same bag.",
      402,
    );
  const key = one<{ value: string }>(
    "SELECT value FROM settings WHERE key='demo_signing_key'",
  )!.value;
  const pid = uid("DEMO"),
    signed = hmac(key, [a.id, pid, a.amount, "INR"].join("|"));
  run(
    "INSERT OR IGNORE INTO demo_captures VALUES(?,?,?,?)",
    pid,
    a.id,
    signed,
    a.amount,
  );
  const cap = one<{ id: string; signature: string; amount: number }>(
    "SELECT * FROM demo_captures WHERE attempt_id=?",
    a.id,
  )!;
  if (
    cap.amount !== a.amount ||
    !same(cap.signature, hmac(key, [a.id, cap.id, cap.amount, "INR"].join("|")))
  )
    throw new Problem("The local payment could not be verified.", 409);
  return { orderId: finalize(a, cap.id) };
}
async function captured(a: Attempt, pid: string) {
  if (!/^pay_[a-zA-Z0-9]+$/.test(pid))
    throw new Problem("Invalid payment reference.");
  let pay = await gateway("payments/" + encodeURIComponent(pid));
  if (
    pay.id !== pid ||
    pay.order_id !== a.provider_id ||
    pay.amount !== a.amount ||
    pay.currency !== "INR"
  )
    throw new Problem("The payment details do not match this checkout. No order has been placed.", 409);
  // Some Razorpay accounts use manual capture. Capture an authorized payment here
  // so a successful checkout callback does not remain stuck in "authorized".
  if (pay.status === "authorized") {
    try {
      await gateway("payments/" + encodeURIComponent(pid) + "/capture", {
        amount: a.amount,
        currency: "INR",
      });
    } catch (error) {
      // A capture request can return an "already captured" response after a network
      // timeout. Re-read the payment before deciding that capture failed.
      console.error("[Razorpay capture]", error instanceof Error ? error.message : "Capture request failed");
      const refreshed = await gateway("payments/" + encodeURIComponent(pid));
      if (refreshed.status !== "captured") {
        throw new Problem("Your payment is authorized but not yet captured. Please wait a moment and retry verification; do not pay again yet.", 409);
      }
      pay = refreshed;
    }
    if (pay.status !== "captured") pay = await gateway("payments/" + encodeURIComponent(pid));
  }
  if (pay.status !== "captured")
    throw new Problem(
      pay.status === "failed"
        ? "Razorpay marked this payment as failed. No order was placed; you can retry payment from this checkout."
        : "Razorpay has not confirmed the payment yet. No order was placed; please retry verification shortly.",
      409,
    );
  return finalize(a, pid);
}
export async function verifyOnline(
  s: Session,
  data: { id: string; payment: string; signature: string },
) {
  const a = ownAttempt(s, data.id);
  if ((a.mode !== "razorpay" && a.mode !== "partial") || !razorpayReady() ||
    !a.provider_id || !/^order_[a-zA-Z0-9]+$/.test(a.provider_id))
    throw new Problem("This payment session is not ready. Please retry from checkout.");
  if (
    !same(
      hmac(
        process.env.RAZORPAY_KEY_SECRET!.trim(),
        a.provider_id + "|" + data.payment,
      ),
      data.signature,
    )
  )
    throw new Problem("Payment verification failed.", 403);
  return { orderId: await captured(a, data.payment) };
}
export async function webhook(raw: Buffer, signature: string, eventId: string) {
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();
  if (
    !razorpayReady() || !webhookSecret ||
    !same(hmac(webhookSecret, raw), signature)
  )
    throw new Problem("Invalid webhook signature.", 403);
  if (!eventId || eventId.length > 150)
    throw new Problem("Missing event reference.");
  if (one("SELECT 1 FROM webhook_events WHERE id=?", eventId))
    return { received: true };
  const e = JSON.parse(raw.toString("utf8"));
  if (["payment.captured", "order.paid"].includes(e.event)) {
    const pay = e.payload?.payment?.entity;
    if (!pay || !/^order_[a-zA-Z0-9]+$/.test(pay.order_id || ""))
      throw new Problem("Missing provider order.", 400);
    let a = one<Attempt>(
      "SELECT * FROM attempts WHERE provider_id=? AND mode IN ('razorpay','partial')",
      pay.order_id,
    );
    if (!a) {
      const provider = await gateway(
        "orders/" + encodeURIComponent(pay.order_id),
      );
      const local =
        typeof provider.receipt === "string"
          ? one<Attempt>(
              "SELECT * FROM attempts WHERE id=? AND mode IN ('razorpay','partial')",
              provider.receipt,
            )
          : undefined;
      if (
        local &&
        provider.id === pay.order_id &&
        provider.amount === local.amount &&
        provider.currency === "INR" &&
        (!local.provider_id ||
          local.provider_id.startsWith("claim:") ||
          local.provider_id.startsWith("recover:"))
      ) {
        run(
          "UPDATE attempts SET provider_id=? WHERE id=? AND provider_id IS ?",
          provider.id,
          local.id,
          local.provider_id,
        );
        a = one<Attempt>(
          "SELECT * FROM attempts WHERE provider_id=?",
          provider.id,
        );
      }
    }
    if (a) await captured(a, pay.id);
  }
  run("INSERT OR IGNORE INTO webhook_events VALUES(?,?)", eventId, now());
  return { received: true };
}
function formatOrder(r: StoredOrder): Order {
  const p: Snapshot = JSON.parse(r.snapshot);
  return {
    ...p,
    id: r.id,
    created: r.created,
    status: r.status,
    paymentMode: r.mode,
    paymentId: r.payment_id,
    tracking: r.tracking,
    events: JSON.parse(r.events),
  };
}

export function localOrderCount() { return Number(one<{count:number}>("SELECT COUNT(*) AS count FROM orders")?.count || 0); }
export function localAdminOrders(limit = 100) {
  return many<StoredOrder>("SELECT * FROM orders ORDER BY created DESC LIMIT ?", Math.min(200, Math.max(1, limit))).map((row) => {
    const order = formatOrder(row);
    return { ...order, totalAmount: order.totals.total, phone: order.address.phone, customerName: order.name };
  });
}
export function updateLocalOrderDetails(id: string, details: { name?: string; email?: string; address?: Partial<Address> }) {
  const row = one<StoredOrder>("SELECT * FROM orders WHERE id=?", id);
  if (!row) return false;
  const snapshot = JSON.parse(row.snapshot) as Snapshot;
  if (typeof details.name === "string") snapshot.name = details.name.slice(0, 120);
  if (typeof details.email === "string") snapshot.email = details.email.slice(0, 254);
  if (details.address && typeof details.address === "object") snapshot.address = { ...snapshot.address, ...details.address };
  run("UPDATE orders SET snapshot=? WHERE id=?", JSON.stringify(snapshot), id);
  return true;
}
export function updateLocalOrderStatus(id: string, status: string, tracking?: string) {
  const row = one<StoredOrder>("SELECT * FROM orders WHERE id=?", id);
  if (!row) return false;
  const events = JSON.parse(row.events || "[]") as {status:string;date:string}[];
  events.push({ status, date: now() });
  run("UPDATE orders SET status=?,tracking=?,events=? WHERE id=?", status, typeof tracking === "string" ? tracking.slice(0,180) : row.tracking, JSON.stringify(events), id);
  return true;
}

export function isDeliveredOrderForProduct(orderId: string, productId: string) {
  return !!one("SELECT 1 FROM orders o JOIN order_lines l ON l.order_id=o.id WHERE o.id=? AND o.status='Delivered' AND l.product_id=?", orderId, productId);
}

export function trackLocalOrder(id: string, phone: string) {
  const row = one<StoredOrder>("SELECT * FROM orders WHERE id=?", id.trim());
  if (!row) throw new Problem("We couldn't find an order with those details.", 404);
  const snapshot: Snapshot = JSON.parse(row.snapshot);
  const normalize = (value: string) => value.replace(/\D/g, "").slice(-10);
  if (!phone || normalize(snapshot.address.phone) !== normalize(phone))
    throw new Problem("The order ID and phone number do not match our records.", 403);
  return formatOrder(row);
}

export function orderHistory(s: Session) {
  return many<StoredOrder>(
    "SELECT * FROM orders WHERE owner=? ORDER BY created DESC",
    s.owner,
  ).map(formatOrder);
}
export function orderDetail(s: Session, id: string) {
  const r = one<StoredOrder>(
    "SELECT * FROM orders WHERE id=? AND owner=?",
    id,
    s.owner,
  );
  if (!r)
    throw new Problem(
      "This order is unavailable in this account or browser session.",
      404,
    );
  return formatOrder(r);
}
