import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

export async function checkUpi(browser, product, db) {
  const guest = browser(),
    stranger = browser();
  await guest("/api/state");
  assert.deepEqual(await guest("/api/pin/110045"), {
    city: "New Delhi",
    state: "Delhi",
  });
  await guest("/api/pin/12345", undefined, 400);
  await guest("/api/checkout-quote?coupon=not-a-coupon", undefined, 400);
  const who = {
    firstName: "Asha",
    lastName: "Rao",
    email: "asha@example.test",
    address: {
      label: "Home",
      street: "7 Studio Road",
      landmark: "Post office",
      pin: "110045",
      city: "New Delhi",
      state: "Delhi",
      country: "India",
      phone: "9876543210",
    },
  };
  // Use the isolated test database to exercise the exact split-payment example.
  db.prepare("UPDATE products SET info=? WHERE id=?").run(
    JSON.stringify({ ...product, price: 1000, original: 1000 }),
    product.id,
  );
  try {
    const cart = (qty) =>
      guest("/api/cart", { id: product.id, qty, mode: "set" });
    await cart(1);
    const q = await guest("/api/checkout-quote");
    const id = randomUUID();
    await guest("/api/checkout/draft", { ...who, id, quoteKey: q.quoteKey });
    await stranger("/api/checkout-draft/" + id, undefined, 404);
    const approve = { id, app: "PhonePe", plan: "split", quoteKey: q.quoteKey };
    await cart(2);
    await guest("/api/checkout/upi", approve, 409);
    await cart(1);
    const result = await guest("/api/checkout/upi", { ...approve, amount: 1 });
    assert.deepEqual(await guest("/api/checkout/upi", approve), result);
    assert.equal((await guest("/api/state")).cart.length, 0);
    assert.equal((await guest("/api/orders")).length, 1);
    const receipt = await guest("/api/orders/" + result.orderId);
    assert.deepEqual(receipt.settlement, {
      app: "PhonePe",
      plan: "split",
      paidNow: 500,
      dueOnDelivery: 570,
    });
    assert.equal(receipt.totals.total, 1070);
    assert.equal(receipt.totals.shipping, 70);
    assert.equal(
      db
        .prepare("SELECT amount FROM demo_captures WHERE id=?")
        .get(receipt.paymentId).amount,
      50000,
    );
    await stranger(
      "/api/orders/contact",
      { id: result.orderId, contact: who },
      404,
    );
    const edited = await guest("/api/orders/contact", {
      id: result.orderId,
      contact: {
        ...who,
        address: { ...who.address, landmark: "East entrance" },
      },
      items: [],
      totals: {},
    });
    assert.equal(edited.address.landmark, "East entrance");
    assert.deepEqual(edited.items, receipt.items);
    assert.deepEqual(edited.totals, receipt.totals);

    const customer = await guest("/api/auth/register", {
      name: "UPI Tester",
      email: "upi@example.test",
      password: "StudioTest123!",
    });
    await cart(2);
    const buy = { id: product.id, qty: 1 };
    const quote = await guest(
      "/api/checkout-quote?buy=" + buy.id + "&qty=1&coupon=bloom10",
    );
    assert.equal(quote.totals.couponDiscount, 100);
    assert.equal(quote.totals.total, 900);
    const second = randomUUID();
    await guest("/api/checkout/draft", {
      ...who,
      id: second,
      buy,
      coupon: "bloom10",
      quoteKey: quote.quoteKey,
    });
    assert.equal(
      (await guest("/api/checkout-draft/" + second)).email,
      customer.user.email,
    );
    const full = await guest("/api/checkout/upi", {
      id: second,
      app: "Google Pay",
      plan: "full",
      quoteKey: quote.quoteKey,
    });
    const paid = await guest("/api/orders/" + full.orderId);
    assert.equal(paid.email, customer.user.email);
    assert.deepEqual(paid.settlement, {
      app: "Google Pay",
      plan: "full",
      paidNow: 855,
      dueOnDelivery: 0,
    });
    assert.equal(paid.totals.shipping, 0);
    assert.equal(paid.totals.payInFullDiscount, 45);
    assert.equal(paid.totals.total, 855);
    assert.equal(db.prepare("SELECT amount FROM demo_captures WHERE id=?").get(paid.paymentId).amount, 85500);
    assert.equal((await guest("/api/state")).cart[0].qty, 2);
  } finally {
    db.prepare("UPDATE products SET info=? WHERE id=?").run(
      JSON.stringify(product),
      product.id,
    );
  }
}
