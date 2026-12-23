// Uses the production Next request handler and an isolated SQLite database.
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { once } from "node:events";
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { randomUUID, createHmac } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
const base = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const spec = process.argv.includes("--gateway"),
  tmp = process.env.TGH_TEST_TMP || tmpdir();
await mkdir(tmp, { recursive: true });
const dir = await mkdtemp(path.join(tmp, "tgh-journey-"));
process.env.TGH_DATA_DIR = dir;
process.env.TGH_PAYMENT_MODE = spec ? "razorpay" : "demo";
process.env.TGH_DEMO_ACCOUNT = spec ? "false" : "true";
process.env.NEXT_TELEMETRY_DISABLED = "1";
process.env.TGH_CATALOG_PATH = "";
process.env.TGH_SHIPPING_RUPEES = "0";
process.env.TGH_TAX_BASIS_POINTS = "0";
const nativeFetch = globalThis.fetch;
let providerCapturable = true;
const payToOrder = new Map();
const providers = new Map();
const receipts = new Map();
let dropFirstProviderReply = spec;
const signature = (value, secret) =>
  createHmac("sha256", secret).update(value).digest("hex");
if (spec) {
  process.env.RAZORPAY_KEY_ID = "test_local_fixture";
  process.env.RAZORPAY_KEY_SECRET = "fixture-key-for-isolated-tests";
  process.env.RAZORPAY_WEBHOOK_SECRET = "fixture-webhook-for-isolated-tests";
  globalThis.fetch = async (target, init) => {
    const url =
      typeof target === "string"
        ? target
        : target instanceof URL
          ? target.href
          : target.url;
    if (!url.startsWith("https://api.razorpay.com/v1/"))
      return nativeFetch(target, init);
    if (url.includes("/orders?receipt=")) {
      const receipt = new URL(url).searchParams.get("receipt");
      return Response.json({
        items: receipts.has(receipt) ? [receipts.get(receipt)] : [],
      });
    }
    if (url.endsWith("/orders")) {
      const body = JSON.parse(init?.body ?? (await target.text()));
      const id = "order_" + randomUUID().replaceAll("-", "");
      const item = {
        id,
        amount: body.amount,
        currency: "INR",
        receipt: body.receipt,
      };
      providers.set(id, body.amount);
      receipts.set(body.receipt, item);
      if (dropFirstProviderReply) {
        dropFirstProviderReply = false;
        throw Error("Fixture dropped the order creation response.");
      }
      return Response.json(item);
    }
    const id = url.split("/").pop(),
      order_id = payToOrder.get(id);
    return Response.json({
      id,
      order_id,
      amount: providers.get(order_id),
      currency: "INR",
      status: providerCapturable ? "captured" : "authorized",
    });
  };
}
const next = (await import("next")).default;
const app = next({ dev: false, dir: base });
let http, db;
const out = (s) => console.log("✓ " + s);
const script = (args) => {
  const r = spawnSync(
    process.execPath,
    [path.join(base, "scripts/studio.mjs"), ...args],
    { encoding: "utf8", env: process.env, cwd: base },
  );
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
};
try {
  await app.prepare();
  const handle = app.getRequestHandler();
  http = createServer((req, res) => handle(req, res));
  http.listen(0, "127.0.0.1");
  await once(http, "listening");
  const root = "http://127.0.0.1:" + http.address().port;
  function browser() {
    let cookie = "";
    return async (route, body, expected = 200, extra = {}) => {
      const form = body instanceof FormData;
      const headers = { ...extra };
      if (cookie) headers.Cookie = cookie;
      if (body !== undefined && !form)
        headers["Content-Type"] = "application/json";
      const r = await nativeFetch(root + route, {
        method: body === undefined ? "GET" : "POST",
        headers,
        body:
          body === undefined ? undefined : form ? body : JSON.stringify(body),
      });
      const ck = r.headers.get("set-cookie");
      if (ck) cookie = ck.split(";")[0];
      const content = r.headers.get("content-type") || "";
      const v = content.includes("json")
        ? await r.json()
        : content.startsWith("image/")
          ? Buffer.from(await r.arrayBuffer())
          : await r.text();
      assert.equal(
        r.status,
        expected,
        route +
          " " +
          (typeof v === "string"
            ? v.slice(0, 110)
            : JSON.stringify(v).slice(0, 150)),
      );
      return v;
    };
  }
  const a = browser(),
    b = browser(),
    asset = await readFile(
      path.join(base, "public/images/products/mini-1.webp"),
    );
  const state = () => a("/api/state");
  await state();
  db = new DatabaseSync(path.join(dir, "studio.sqlite"));
  const catalog = db
    .prepare("SELECT info FROM products")
    .all()
    .map((r) => JSON.parse(r.info));
  assert.equal(catalog.length, 36);
  for (const cat of new Set(catalog.map((p) => p.category)))
    assert.equal(catalog.filter((p) => p.category === cat).length, 6);
  for (const p of catalog) {
    for (const g of p.gallery)
      assert((await stat(path.join(base, "public", g.src))).size > 1000);
  }
  const p = catalog[0],
    slug = p.id;
  const html = await a("/");
  assert(
    html.includes("Shop by collection") &&
      /wordmark-horizontal-(ivory|plum)\.webp/.test(html),
  );
  for (const route of [
    "/shop",
    "/shop?occasion=Birthday",
    "/custom",
    "/about",
    "/cart",
    "/checkout",
    "/account?tab=wishlist",
    "/contact",
    "/faq",
    "/policies",
    "/sitemap.xml",
    "/robots.txt",
  ]) {
    assert((await a(route)).length > 10, route);
  }
  for (const policy of [
    "privacy",
    "terms",
    "shipping",
    "returns",
    "cancellations",
    "custom",
    "payment",
    "care",
  ])
    await a("/policies/" + policy);
  for (const product of catalog) {
    const body = await a("/shop/" + product.id);
    assert(body.includes(product.name));
  }
  out(
    "All 36 products, 72 photographs, six categories, shop pages and eight policies",
  );
  let s = await a("/api/cart", { id: slug, qty: 2, mode: "add" });
  assert.equal(s.cart[0].qty, 2);
  assert.equal(s.cart[0].product.image, p.image);
  await a("/api/wishlist", { id: slug, saved: true });
  if (!spec) {
    s = await a("/api/auth/login", {
      email: "demo@theglobalhook.test",
      password: "Petals123!",
    });
    assert.equal(s.user.name, "Studio Guest");
    assert.equal(s.cart[0].qty, 2);
    await a("/api/auth/logout", {});
  }
  const account = {
    name: "Journey Customer",
    email: "journey@example.test",
    password: "StudioTest123!",
  };
  await a("/api/cart", { id: slug, qty: 1, mode: "add" });
  await a("/api/wishlist", { id: slug, saved: true });
  s = await a("/api/auth/register", account);
  assert(s.wishlist.includes(slug));
  assert(s.cart[0].qty >= 1);
  const profile = {
    name: "Journey Maker",
    email: account.email,
    phone: "+919876543210",
    bio: "A local test account.",
    password: "",
  };
  s = await a("/api/account/profile", profile);
  assert.equal(s.user.name, profile.name);
  const address = {
    label: "Home",
    name: "Test Recipient",
    phone: "9876543210",
    alternate: "",
    house: "Unit 1",
    street: "Test Street",
    landmark: "",
    city: "Pune",
    state: "Maharashtra",
    pin: "411001",
    country: "India",
    isDefault: false,
  };
  s = await a("/api/addresses/save", address);
  const id1 = s.addresses[0].id;
  assert(s.addresses[0].isDefault);
  s = await a("/api/addresses/save", {
    ...address,
    label: "Work",
    house: "Unit 2",
  });
  const id2 = s.addresses.find((v) => v.label === "Work").id;
  await a("/api/addresses/default", { id: id2 });
  await a("/api/addresses/save", {
    ...address,
    id: id1,
    landmark: "Blue gate",
  });
  await a("/api/addresses/delete", { id: id2 });
  assert((await state()).addresses[0].isDefault);
  await a("/api/auth/logout", {});
  await a("/api/auth/login", {
    email: account.email,
    password: account.password,
  });
  assert((await state()).wishlist.includes(slug));
  assert.equal((await state()).addresses[0].landmark, "Blue gate");
  out(
    "Guest cart and wishlist merge, account login, profile and address changes persist",
  );
  const form = new FormData(),
    date = new Date(Date.now() + 35 * 86400000).toISOString().slice(0, 10);
  const brief = {
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    bouquetType: "Classic Bouquet",
    flower: "Tulips",
    palette: "Sage and blush",
    size: "Signature",
    occasion: "Birthday",
    budget: "₹1,000–2,500",
    quantity: "2",
    date,
    instructions: "Use the ribbon in my picture.",
    requestKey: randomUUID(),
  };
  for (const [k, v] of Object.entries(brief)) form.set(k, v);
  form.append(
    "images",
    new Blob([asset], { type: "image/webp" }),
    "ribbon.webp",
  );
  form.append(
    "images",
    new Blob([asset], { type: "image/webp" }),
    "petal.webp",
  );
  const request = await a("/api/custom/create", form);
  assert.equal((await a("/api/custom/create", form)).id, request.id);
  let custom = (await a("/api/custom"))[0];
  assert.equal(custom.images.length, 2);
  assert.equal(custom.details.instructions, brief.instructions);
  assert((await a(custom.images[0])).length > 1000);
  await b(custom.images[0], undefined, 404);
  script([
    "quote",
    request.id,
    "1850",
    date,
    "Hand-tied tulips and sage ribbon",
  ]);
  custom = (await a("/api/custom"))[0];
  assert.equal(custom.quotePrice, 1850);
  await a("/api/custom/accept", { id: request.id });
  assert.equal((await a("/api/custom"))[0].status, "Quote accepted");
  out(
    "Custom brief, multiple private reference images, submission retry, studio quote and acceptance",
  );
  await a("/api/cart", { id: slug, qty: 2, mode: "set" });
  const quote = await a("/api/quote");
  assert.equal(quote.totals.subtotal, p.price * 2);
  const check = {
    name: profile.name,
    email: profile.email,
    address: (await state()).addresses[0],
    requestKey: randomUUID(),
  };
  if (spec) await a("/api/checkout/start", check, 503);
  const attempt = await a("/api/checkout/start", check);
  assert.equal(
    (await a("/api/checkout/start", check)).attemptId,
    attempt.attemptId,
  );
  assert.equal(
    (await a("/api/checkout/start", { ...check, requestKey: randomUUID() }))
      .attemptId,
    attempt.attemptId,
  );
  if (spec) assert.equal(providers.size, 1);
  await b("/api/orders");
  let orderId;
  if (spec) {
    const pid = "pay_" + randomUUID().replaceAll("-", "");
    payToOrder.set(pid, attempt.providerOrder);
    const callback = {
      id: attempt.attemptId,
      payment: pid,
      signature: signature(
        attempt.providerOrder + "|" + pid,
        process.env.RAZORPAY_KEY_SECRET,
      ),
    };
    await a(
      "/api/checkout/demo",
      { id: attempt.attemptId, result: "approve" },
      404,
    );
    await a("/api/checkout/verify", { ...callback, signature: "bad" }, 403);
    providerCapturable = false;
    await a("/api/checkout/verify", callback, 409);
    providerCapturable = true;
    const evt = {
      event: "payment.captured",
      payload: {
        payment: { entity: { id: pid, order_id: attempt.providerOrder } },
      },
    };
    const raw = JSON.stringify(evt),
      headers = {
        "x-razorpay-signature": signature(
          raw,
          process.env.RAZORPAY_WEBHOOK_SECRET,
        ),
        "x-razorpay-event-id": "test-event-1",
      };
    await a("/api/payments/webhook", evt, 403, {
      ...headers,
      "x-razorpay-signature": "bad",
    });
    await a("/api/payments/webhook", evt, 200, headers);
    await a("/api/payments/webhook", evt, 200, headers);
    ({ orderId } = await a("/api/checkout/verify", callback));
  } else {
    await b(
      "/api/checkout/demo",
      { id: attempt.attemptId, result: "approve" },
      404,
    );
    await a(
      "/api/checkout/demo",
      { id: attempt.attemptId, result: "decline" },
      402,
    );
    assert.equal((await a("/api/orders")).length, 0);
    ({ orderId } = await a("/api/checkout/demo", {
      id: attempt.attemptId,
      result: "approve",
    }));
    assert.equal(
      (
        await a("/api/checkout/demo", {
          id: attempt.attemptId,
          result: "approve",
        })
      ).orderId,
      orderId,
    );
  }
  const order = await a("/api/orders/" + orderId);
  assert.equal(order.items[0].qty, 2);
  assert.equal(order.totals.total, quote.totals.total);
  assert.equal((await a("/api/orders")).length, 1);
  assert.equal((await state()).cart.length, 0);
  await b("/api/orders/" + orderId, undefined, 404);
  await a("/orders/" + orderId + "?confirmed=1");
  for (const stage of [
    "Handmade preparation",
    "Ready for dispatch",
    "Shipped",
    "Out for delivery",
    "Delivered",
  ]) {
    script([
      "advance",
      orderId,
      stage,
      ...(stage === "Shipped" ? ["Studio carrier test reference"] : []),
    ]);
  }
  assert.equal((await a("/api/orders/" + orderId)).status, "Delivered");
  const review = new FormData();
  review.set("productId", slug);
  review.set("rating", "5");
  review.set("title", "Integration fixture");
  review.set("body", "Fixture in an isolated test database.");
  review.append(
    "images",
    new Blob([asset], { type: "image/webp" }),
    "flower.webp",
  );
  if (spec) {
    assert((await a("/api/review-eligibility/" + slug)).allowed);
    await a("/api/reviews/create", review);
    await a("/api/reviews/create", review, 403);
    assert((await a("/api/reviews/" + slug))[0].image);
  } else {
    await a("/api/reviews/create", review, 403);
    assert.equal((await a("/api/reviews")).length, 0);
  }
  out(
    spec
      ? "Mocked provider capture, signature and webhook verification, duplicate callbacks, fulfilled purchase review"
      : "Test payment decline, retry, verified order, duplicate prevention, tracking and review eligibility",
  );
  const quick = await a("/api/quote?buy=" + slug + "&qty=3");
  assert.equal(quick.totals.total, p.price * 3);
  await a("/api/newsletter", { email: profile.email });
  await a("/api/newsletter", { email: profile.email });
  assert.equal(db.prepare("SELECT COUNT(*) n FROM newsletter").get().n, 1);
  const ticket = await a("/api/contact", {
    name: profile.name,
    email: profile.email,
    subject: "Order question",
    orderId,
    message: "Please check the ribbon.",
  });
  assert(ticket.id.startsWith("CARE-"));
  await a("/api/wishlist", { id: slug, saved: false });
  assert(!(await state()).wishlist.includes(slug));
  await a("/api/cart", { id: slug, qty: 1, mode: "add" });
  await a("/api/cart", { id: slug, qty: 0, mode: "set" });
  assert.equal((await state()).cart.length, 0);
  out(
    "Direct Buy Now quote, order support, newsletter deduplication, wishlist removal and bag removal",
  );
  if (!spec) {
    const { checkUpi } = await import("./upi-journey.mjs");
    await checkUpi(browser, p, db);
    out(
      "UPI full and split payments, coupon pricing, PIN lookup, ownership, retry and receipt edits",
    );
  }
  const customPay = {
    id: custom.id,
    quote: custom.quote,
    quotePrice: custom.quotePrice,
    quoteDate: custom.quoteDate,
    address: check.address,
  };
  await a("/api/custom/pay", { ...customPay, quotePrice: 1 }, 409);
  await b("/api/custom/pay", customPay, 404);
  const customAttempt = await a("/api/custom/pay", customPay);
  assert.equal(customAttempt.amount, 185000);
  assert.equal(
    (await a("/api/custom/pay", customPay)).attemptId,
    customAttempt.attemptId,
  );
  assert.equal((await a("/api/custom"))[0].status, "Payment pending");
  const beforeCount = (await a("/api/orders")).length;
  let paid;
  if (spec) {
    const pid = "pay_" + randomUUID().replaceAll("-", "");
    payToOrder.set(pid, customAttempt.providerOrder);
    const confirm = {
      id: customAttempt.attemptId,
      payment: pid,
      signature: signature(
        customAttempt.providerOrder + "|" + pid,
        process.env.RAZORPAY_KEY_SECRET,
      ),
    };
    providerCapturable = false;
    await a("/api/checkout/verify", confirm, 409);
    assert.equal((await a("/api/orders")).length, beforeCount);
    providerCapturable = true;
    const evt = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: { entity: { id: pid, order_id: customAttempt.providerOrder } },
      },
    });
    await a("/api/payments/webhook", JSON.parse(evt), 200, {
      "x-razorpay-signature": signature(
        evt,
        process.env.RAZORPAY_WEBHOOK_SECRET,
      ),
      "x-razorpay-event-id": randomUUID(),
    });
    paid = await a("/api/checkout/verify", confirm);
  } else {
    await a(
      "/api/checkout/demo",
      { id: customAttempt.attemptId, result: "decline" },
      402,
    );
    assert.equal((await a("/api/orders")).length, beforeCount);
    paid = await a("/api/checkout/demo", {
      id: customAttempt.attemptId,
      result: "approve",
    });
  }
  assert.equal((await a("/api/custom/pay", customPay)).orderId, paid.orderId);
  assert.equal((await a("/api/orders")).length, beforeCount + 1);
  const paidBrief = (await a("/api/custom"))[0];
  assert.equal(paidBrief.orderId, paid.orderId);
  assert.equal(paidBrief.orderStatus, "Handmade preparation");
  const bespoke = (await a("/api/orders")).find((o) => o.id === paid.orderId);
  assert.equal(bespoke.totals.total, 1850);
  assert.equal(bespoke.items[0].customRequestId, custom.id);
  assert.equal(bespoke.items[0].qty, 2);
  out(
    "Published custom quote, payment confirmation, one paid order and order tracking",
  );
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  db?.close();
  if (http) {
    http.closeAllConnections();
    await new Promise((resolve) => http.close(resolve));
  }
  await app.close();
  await rm(dir, { recursive: true, force: true });
}
