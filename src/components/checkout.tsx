"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LockKeyhole, ShoppingBag, Trash2, Check, Flower2 } from "lucide-react";
import { AddressText, AddressFields } from "./addresses";
import { StateBoundary, api, useShop } from "./store";
import { Crumbs, Empty, ErrorText, Field, Price, Stepper } from "./common";
import {
  blankAddress,
  money,
  when,
  type Address,
  type Line,
  type Order,
  type Totals,
} from "@/lib/model";
function partialAmount(total: number) { return Math.round(total * 0.5 * 100) / 100; }
function selectedTotals(base: Totals, method: string): Totals {
  if (method === "partial") {
    const shipping = base.subtotal > 0 ? 79 : 0;
    return { ...base, shipping, total: Math.round((base.subtotal + shipping + base.tax) * 100) / 100 };
  }
  if (method === "razorpay") {
    const off = Math.round(base.subtotal * 0.05 * 100) / 100;
    const subtotal = Math.max(0, Math.round((base.subtotal - off) * 100) / 100);
    return { ...base, subtotal, shipping: 0, discount: Math.round((base.discount + off) * 100) / 100, total: Math.max(0, Math.round((subtotal + base.tax) * 100) / 100) };
  }
  return base;
}

type Quote = {
  items: Line[];
  totals: Totals;
  deliveryEstimate: string;
  mode: "demo" | "razorpay" | "partial" | "cod";
  paymentMethods: string[];
};
function useQuote(buy: string, qty: number) {
  const { data, ready } = useShop(),
    [q, set] = useState<Quote | null>(null),
    [error, setError] = useState(""),
    [retry, again] = useState(0);
  const key = data.cart.map((x) => x.id + ":" + x.qty).join(",");
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    set(null);
    setError("");
    api<Quote>(
      "quote" + (buy ? "?buy=" + encodeURIComponent(buy) + "&qty=" + qty : ""),
    )
      .then((next) => {
        if (alive) set(next);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [ready, buy, qty, key, retry]);
  return { q, error, retry: () => again((n) => n + 1) };
}
function Summary({
  totals,
  children,
  paymentMode,
  payNow,
  codDue,
}: {
  totals: Totals;
  children?: React.ReactNode;
  paymentMode?: string;
  payNow?: number;
  codDue?: number;
}) {
  return (
    <div className="order-summary">
      <h2>Order summary</h2>
      <dl>
        <div>
          <dt>Original subtotal</dt>
          <dd>{money(totals.original)}</dd>
        </div>
        <div>
          <dt>Product & payment discounts</dt>
          <dd>−{money(totals.discount)}</dd>
        </div>
        <div>
          <dt>Subtotal</dt>
          <dd>{money(totals.subtotal)}</dd>
        </div>
        <div>
          <dt>Shipping</dt>
          <dd>{totals.shipping ? money(totals.shipping) : "Included"}</dd>
        </div>
        {totals.taxConfigured && (
          <div>
            <dt>Taxes</dt>
            <dd>{money(totals.tax)}</dd>
          </div>
        )}
        <div className="summary-total">
          <dt>Total</dt>
          <dd>{money(totals.total)}</dd>
        </div>
        {paymentMode === "partial" && (
          <>
            <div className="summary-payment-now">
              <dt>Pay now via Razorpay</dt>
              <dd>{money(payNow || 0)}</dd>
            </div>
            <div className="summary-cod-due">
              <dt>Remaining COD on delivery</dt>
              <dd>{money(codDue || 0)}</dd>
            </div>
          </>
        )}
        {paymentMode === "razorpay" && (
          <div className="summary-payment-now">
            <dt>Pay online now</dt>
            <dd>{money(totals.total)}</dd>
          </div>
        )}
      </dl>
      {children}
    </div>
  );
}
export function Cart() {
  const { data, mutate, notify } = useShop(),
    { q, error, retry } = useQuote("", 1),
    [busy, setBusy] = useState("");
  async function update(id: string, qty: number) {
    setBusy(id);
    try {
      await mutate("cart", { id, qty, mode: "set" });
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy("");
    }
  }
  return (
    <div className="container commerce-page">
      <Crumbs items={[{ name: "Bag" }]} />
      <p className="eyebrow">Your selections</p>
      <h1>Shopping bag</h1>
      <StateBoundary>
        {data.cart.length ? (
          <div className="commerce-layout">
            <div>
              <div className="bag-list">
                {data.cart.map(({ product: p, qty }) => (
                  <article className="bag-item" key={p.id}>
                    <Link className="bag-photo" href={"/shop/" + p.id}>
                      <img src={p.image} alt={p.name} />
                    </Link>
                    <div className="bag-info">
                      <span className="meta">{p.category}</span>
                      <h3>
                        <Link href={"/shop/" + p.id}>{p.name}</Link>
                      </h3>
                      <p>{p.color}</p>
                      <Price p={p} />
                      <Stepper
                        value={qty}
                        disabled={busy === p.id}
                        onChange={(n) => update(p.id, n)}
                      />
                    </div>
                    <div className="bag-end">
                      <b>{money(p.price * qty)}</b>
                      <button
                        className="subtle"
                        aria-label={"Remove " + p.name + " from bag"}
                        disabled={busy === p.id}
                        onClick={() => update(p.id, 0)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              <Link className="text-link" href="/shop">
                Continue shopping
              </Link>
            </div>
            <aside>
              {q ? (
                <Summary totals={q.totals}>
                  <Link className="btn solid full" href="/checkout">
                    <LockKeyhole size={15} />
                    Proceed to checkout
                  </Link>
                </Summary>
              ) : error ? (
                <>
                  <ErrorText text={error} />
                  <button className="text-link" onClick={retry}>
                    Retry summary
                  </button>
                </>
              ) : (
                <p className="loading">Updating summary…</p>
              )}
            </aside>
          </div>
        ) : (
          <Empty
            title="Your bag is waiting for flowers"
            href="/shop"
            label="Explore collection"
          >
            Find a piece you love and add it to your bag.
          </Empty>
        )}
      </StateBoundary>
    </div>
  );
}
type ProviderResult = {
  razorpay_payment_id: string;
  razorpay_signature: string;
};
type GatewayInstance = {
  open: () => void;
  on: (key: string, cb: () => void) => void;
};
type RazorConstructor = new (o: Record<string, unknown>) => GatewayInstance;
declare global {
  interface Window {
    Razorpay?: RazorConstructor;
  }
}
async function loadRazor() {
  if (window.Razorpay) return window.Razorpay;
  return new Promise<RazorConstructor>((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = "https://checkout.razorpay.com/v1/checkout.js";
    tag.onload = () =>
      window.Razorpay
        ? resolve(window.Razorpay)
        : reject(Error("The payment window could not open."));
    tag.onerror = () => {
      tag.remove();
      reject(Error("The payment window could not load. Please retry."));
    };
    document.head.appendChild(tag);
  });
}
type Attempt = {
  attemptId: string;
  mode: string;
  providerOrder?: string;
  amount: number;
  keyId?: string;
  orderId?: string;
};
export function Checkout({ buy, qty }: { buy: string; qty: number }) {
  const { data, ready, refresh, mutate } = useShop(),
    { q, error: quoteError, retry } = useQuote(buy, qty),
    router = useRouter(),
    [step, go] = useState(0),
    [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [address, setAddress] = useState<Address>({ ...blankAddress }),
    [save, setSave] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "razorpay" | "partial" | "demo">("razorpay");
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [attempt, setAttempt] = useState<Attempt | null>(null),
    [finishing, finish] = useState(false);
  const shownTotals = q ? selectedTotals(q.totals, paymentMethod) : null;
  const partialPayNow = shownTotals && paymentMethod === "partial" ? partialAmount(shownTotals.total) : 0;
  const partialCodDue = shownTotals ? Math.max(0, Math.round((shownTotals.total - partialPayNow) * 100) / 100) : 0;
  const filled = useRef(false),
    request = useRef(""),
    pending = useRef(false);
  useEffect(() => {
    if (!ready || filled.current) return;
    filled.current = true;
    if (data.user) {
      setName(data.user.name);
      setEmail(data.user.email);
      setAddress(
        data.addresses.find((a) => a.isDefault) || {
          ...blankAddress,
          name: data.user.name,
          phone: data.user.phone,
        },
      );
    }
  }, [data, ready]);
  useEffect(() => {
    if (q?.paymentMethods?.length && !q.paymentMethods.includes(paymentMethod))
      setPaymentMethod(q.paymentMethods[0] as "cod" | "razorpay" | "partial" | "demo");
  }, [q?.paymentMethods?.join(","), paymentMethod]);
  function back(n: number) {
    if (busy) return;
    go(n);
    setError("");
    setAttempt(null);
    request.current = "";
  }
  async function done(id: string) {
    finish(true);
    await refresh().catch(() => {});
    router.replace("/orders/" + id + "?confirmed=1");
  }
  async function start() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      request.current ||= crypto.randomUUID();
      const a = await api<Attempt>("checkout/start", {
        name,
        email,
        address,
        requestKey: request.current,
        paymentMethod,
        ...(buy ? { buy: { id: buy, qty } } : {}),
      });
      if (a.orderId) {
        await done(a.orderId);
        return;
      }
      setAttempt(a);
      if (a.mode === "razorpay" || a.mode === "partial") {
        const Razor = await loadRazor();
        const checkout = new Razor({
          key: a.keyId,
          order_id: a.providerOrder,
          amount: a.amount,
          currency: "INR",
          name: "The Global Hook",
          description: a.mode === "partial" ? "Partial payment · balance on delivery" : "Handcrafted flowers",
          prefill: { name, email, contact: address.phone },
          theme: { color: "#4b1428" },
          handler: async (pay: ProviderResult) => {
            setBusy(true);
            try {
              const v = await api<{ orderId: string }>("checkout/verify", {
                id: a.attemptId,
                payment: pay.razorpay_payment_id,
                signature: pay.razorpay_signature,
              });
              await done(v.orderId);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
              pending.current = false;
            }
          },
          modal: {
            ondismiss: () => {
              setError(
                "The payment window was closed. You can reopen it or check your orders.",
              );
              setBusy(false);
              pending.current = false;
            },
          },
        });
        checkout.on("payment.failed", () => {
          setError("The provider declined this payment. You can retry.");
          setBusy(false);
          pending.current = false;
        });
        checkout.open();
        return;
      }
      setBusy(false);
      pending.current = false;
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
      pending.current = false;
    }
  }
  async function demo(result: "approve" | "decline") {
    if (!attempt || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const v = await api<{ orderId: string }>("checkout/demo", {
        id: attempt.attemptId,
        result,
      });
      await done(v.orderId);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      pending.current = false;
    }
  }
  async function next(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (step === 1) {
      if (!/^(?=(?:\D*\d){7,15}\D*$)[+\d\s()-]{7,22}$/.test(address.phone)) {
        setError("Enter a valid recipient phone number.");
        return;
      }
      if (save && data.user) {
        setBusy(true);
        try {
          const n = await mutate("addresses/save", { ...address, id: "" });
          setAddress(
            n.addresses.find(
              (a) => a.house === address.house && a.pin === address.pin,
            ) ?? address,
          );
          setSave(false);
        } catch (e) {
          setError((e as Error).message);
          return;
        } finally {
          setBusy(false);
        }
      }
    }
    if (step === 0 && !address.name) setAddress({ ...address, name });
    go(step + 1);
  }
  return (
    <div className="container commerce-page">
      <Crumbs items={[{ name: "Bag", href: "/cart" }, { name: "Checkout" }]} />
      <p className="eyebrow">A thoughtful gift with every order</p>
      <h1>Checkout</h1>
      <StateBoundary>
        {finishing ? (
          <div className="loading">Opening your confirmed order…</div>
        ) : quoteError ? (
          <div>
            <ErrorText text={quoteError} />
            <button className="text-link" onClick={retry}>
              Try again
            </button>
          </div>
        ) : !q ? (
          <div className="loading">
            <span />
            Preparing your order…
          </div>
        ) : !q.items.length ? (
          <Empty
            title="Choose a flower first"
            href="/shop"
            label="Explore collection"
          />
        ) : (
          <div className="commerce-layout">
            <section className="checkout-form">
              <nav
                className="form-steps checkout-steps"
                aria-label="Checkout steps"
              >
                {["Customer", "Address", "Review", "Payment"].map((s, i) => (
                  <button
                    type="button"
                    disabled={i >= step || busy}
                    aria-current={i === step ? "step" : undefined}
                    className={i === step ? "current" : ""}
                    key={s}
                    onClick={() => back(i)}
                  >
                    {i < step ? <Check size={14} /> : <span>{i + 1}</span>}
                    {s}
                  </button>
                ))}
              </nav>
              {step < 3 ? (
                <form onSubmit={next}>
                  <h2>
                    {
                      [
                        "Customer information",
                        "Delivery address",
                        "Review your order",
                      ][step]
                    }
                  </h2>
                  {step === 0 ? (
                    <>
                      <div className="form-grid">
                        <Field label="Full name" wide>
                          <input
                            autoComplete="name"
                            required
                            maxLength={100}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                          />
                        </Field>
                        <Field label="Email address" wide>
                          <input
                            autoComplete="email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                          />
                        </Field>
                      </div>
                      {!data.user && (
                        <p className="fine">
                          Checking out as a guest? Your order stays available in
                          this browser.
                        </p>
                      )}
                    </>
                  ) : step === 1 ? (
                    <>
                      {data.addresses.length > 0 && (
                        <Field label="Saved addresses" wide>
                          <select
                            value={address.id}
                            onChange={(e) => {
                              setAddress(
                                data.addresses.find(
                                  (a) => a.id === e.target.value,
                                ) || { ...blankAddress, name },
                              );
                            }}
                          >
                            <option value="">Enter a new address</option>
                            {data.addresses.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.label} · {a.house}, {a.city}
                              </option>
                            ))}
                          </select>
                        </Field>
                      )}
                      <AddressFields
                        value={address}
                        change={(v) => setAddress({ ...v, id: "" })}
                      />
                      {data.user && !address.id && (
                        <label className="check-label">
                          <input
                            type="checkbox"
                            checked={save}
                            onChange={(e) => setSave(e.target.checked)}
                          />
                          Save this address to my account
                        </label>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="checkout-review">
                        <h3>Customer</h3>
                        <p>
                          {name}
                          <br />
                          {email}
                        </p>
                        <h3>Deliver to</h3>
                        <AddressText a={address} />
                      </div>
                      <MiniLines items={q.items} />
                      <p className="fine">
                        {q.deliveryEstimate
                          ? "Estimated delivery " + q.deliveryEstimate + "."
                          : "Preparation and delivery timing will be confirmed by the studio."}{" "}
                        Your current total is {money(q.totals.total)}.
                      </p>
                    </>
                  )}
                  <ErrorText text={error} />
                  <div className="form-actions">
                    {step > 0 ? (
                      <button
                        type="button"
                        className="text-link"
                        disabled={busy}
                        onClick={() => back(step - 1)}
                      >
                        Back
                      </button>
                    ) : (
                      <span />
                    )}
                    <button disabled={busy} className="btn solid">
                      {step === 2 ? "Continue to payment" : "Continue"}
                    </button>
                  </div>
                </form>
              ) : (
                <div>
                  <h2>Choose how to pay</h2>
                  <div className="payment-method-choices">
                    {(q.paymentMethods || [q.mode]).map((method) => {
                      const totals = selectedTotals(q.totals, method);
                      const advance = method === "partial" ? partialAmount(totals.total) : 0;
                      const isPrepaid = method === "razorpay";
                      return (
                        <label key={method} className={`payment-choice ${paymentMethod === method ? "selected" : ""} ${isPrepaid ? "payment-choice-recommended" : ""}`}>
                          <input type="radio" name="paymentMethod" value={method} checked={paymentMethod === method} onChange={() => setPaymentMethod(method as "cod" | "razorpay" | "partial" | "demo")} />
                          <span className="payment-choice-content">
                            <span className="payment-choice-heading">
                              <strong>{method === "cod" ? "Cash on delivery" : method === "partial" ? "Partial COD" : "Full prepaid"}</strong>
                              {isPrepaid && <span className="payment-recommended">RECOMMENDED</span>}
                              {method === "partial" && <span className="payment-saving">0% OFF</span>}
                              {isPrepaid && <span className="payment-saving">SAVE 5%</span>}
                            </span>
                            {method === "cod" ? (
                              <small>Pay the full order amount when your order arrives.</small>
                            ) : method === "partial" ? (
                              <>
                                <small>Pay half now and the remaining half in cash when your order arrives. Shipping is ₹79 extra.</small>
                                <span className="payment-choice-breakdown"><span>Pay 50% online now</span><b>{money(advance)}</b></span>
                                <span className="payment-choice-breakdown"><span>Remaining 50% in cash on delivery</span><b>{money(totals.total - advance)}</b></span>
                                <span className="payment-choice-breakdown"><span>Shipping</span><b>₹79</b></span>
                              </>
                            ) : (
                              <>
                                <small>Pay securely once and enjoy 5% off plus FREE shipping.</small>
                                <span className="payment-choice-breakdown"><span>5% prepaid discount</span><b>−{money(q.totals.subtotal * 0.05)}</b></span>
                                <span className="payment-choice-breakdown"><span>Shipping</span><b className="free-shipping-label">FREE</b></span>
                                <span className="payment-choice-total"><span>You pay today</span><b>{money(totals.total)}</b></span>
                              </>
                            )}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {paymentMethod === "cod" ? (
                    <div className="payment-panel">
                      <ShoppingBag />
                      <h3>Pay when your flowers arrive</h3>
                      <p>Place your order now and pay the delivery partner in cash when your order is delivered. No online payment is collected at checkout. Once your order is confirmed, our team will call you to confirm the details.</p>
                      <button className="btn solid" disabled={busy} onClick={start}>{busy ? "Placing order…" : "Place COD order · " + money(q.totals.total)}</button>
                    </div>
                  ) : paymentMethod === "demo" ? (
                    <div className="payment-panel">
                      <Flower2 />
                      <h3>Local test payment</h3>
                      <p>
                        This checkout simulates a prepaid transaction. No money
                        is collected.
                      </p>
                      {attempt ? (
                        <>
                          <p>
                            Amount to authorise{" "}
                            <strong>{money(attempt.amount / 100)}</strong>
                          </p>
                          <button
                            className="btn solid"
                            disabled={busy}
                            onClick={() => demo("approve")}
                          >
                            {busy ? "Verifying…" : "Approve test payment"}
                          </button>
                          <button
                            className="text-link"
                            disabled={busy}
                            onClick={() => demo("decline")}
                          >
                            Simulate a decline
                          </button>
                        </>
                      ) : (
                        <button
                          className="btn solid"
                          disabled={busy}
                          onClick={start}
                        >
                          {busy ? "Opening…" : "Open test payment"}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="payment-panel">
                      <LockKeyhole />
                      <h3>{paymentMethod === "partial" ? "Pay 50% now, 50% on delivery" : "Enjoy 5% off + FREE shipping"}</h3>
                      <p>
                        {paymentMethod === "partial" ? `There is no payment discount on Partial COD. Pay 50% (${money(partialPayNow)}) securely now and the remaining 50% (${money(partialCodDue)}) in cash to the delivery partner on arrival. A ₹79 shipping charge is included.` : "You are saving 5% on your order and getting FREE shipping. Pay the full discounted amount securely through Razorpay."} Your payment details are entered directly in Razorpay’s secure payment window.
                      </p>
                      <button
                        disabled={busy}
                        className="btn solid"
                        onClick={start}
                      >
                        {busy
                          ? "Waiting for payment…"
                          : "Pay " + money(paymentMethod === "partial" ? partialAmount((shownTotals || q.totals).total) : (shownTotals || q.totals).total)}
                      </button>
                     
                    </div>
                  )}
                  {error && (
                    <div className="payment-error-panel" role="alert">
                      <strong>Payment not completed</strong>
                      <p>{error}</p>
                      <p>Your basket and checkout details are still here. If money was debited, please do not pay again until your bank or Razorpay confirms the transaction status.</p>
                      <div className="payment-error-actions">
                        <button className="btn solid" type="button" disabled={busy} onClick={start}>
                          {busy ? "Checking payment…" : "Retry payment"}
                        </button>
                        <Link className="text-link" href="/checkout/payment-error">Payment help</Link>
                      </div>
                    </div>
                  )}
                  <button
                    className="text-link"
                    disabled={busy}
                    onClick={() => back(2)}
                  >
                    Back to review
                  </button>
                </div>
              )}
            </section>
            <aside>
              <Summary
                totals={shownTotals || q.totals}
                paymentMode={paymentMethod}
                payNow={partialPayNow}
                codDue={partialCodDue}
              >
                <MiniLines items={q.items} compact />
              </Summary>
              <section className="delivery-journey" aria-label="Your order journey"><h3>Your order journey</h3><p>Here’s what happens after you place your order.</p><ol><li><b>Step 01 · Order placed</b><span>We confirm your details and carefully prepare your order.</span></li><li><b>Step 02 · Dispatched</b><span>Usually dispatched by the next working day after confirmation and stock check.</span></li><li><b>Step 03 · At your doorstep</b><span>Estimated delivery within 3–6 business days after dispatch.</span></li></ol></section>
            </aside>
          </div>
        )}
      </StateBoundary>
    </div>
  );
}
export function MiniLines({
  items,
  compact = false,
}: {
  items: Line[];
  compact?: boolean;
}) {
  return (
    <div className={"mini-lines " + (compact ? "compact" : "")}>
      {items.map((i) => (
        <div key={i.id}>
          <Link href={"/shop/" + i.id}>
            <img src={i.image} alt={i.name} />
          </Link>
          <span>
            <Link href={"/shop/" + i.id}>{i.name}</Link>
            <small>
              {i.color} · Qty {i.qty}
            </small>
          </span>
          <b>{money(i.qty * i.price)}</b>
        </div>
      ))}
    </div>
  );
}
export function OrderScreen({
  id,
  confirmed,
}: {
  id: string;
  confirmed: boolean;
}) {
  const { ready } = useShop(),
    [order, set] = useState<Order | null>(null),
    [error, fail] = useState(""),
    [retry, load] = useState(0);
  useEffect(() => {
    if (!ready) return;
    let active = true;
    fail("");
    api<Order>("orders/" + encodeURIComponent(id))
      .then((v) => {
        if (active) set(v);
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [ready, id, retry]);
  return (
    <div className="container commerce-page">
      <Crumbs
        items={[{ name: "Orders", href: "/account?tab=orders" }, { name: id }]}
      />
      <StateBoundary>
        {error ? (
          <>
            <ErrorText text={error} />
            <button className="text-link" onClick={() => load(retry + 1)}>
              Retry
            </button>
          </>
        ) : !order ? (
          <p className="loading">Opening order details…</p>
        ) : (
          <>
            <div className="order-head">
              {confirmed && <img src="/images/hero/daisy-ivory.webp" alt="" />}
              <p className="eyebrow">
                {confirmed ? "Payment verified" : "Order history"}
              </p>
              <h1>
                {confirmed ? "Your flowers are ordered." : "Order details"}
              </h1>
              <p>
                {order.id} · {when(order.created)}
              </p>
            </div>
            <div className="commerce-layout">
              <div>
                <MiniLines items={order.items} />
                <div className="order-columns">
                  <div>
                    <h3>Delivery address</h3>
                    <AddressText a={order.address} />
                    <p className="fine">
                      {order.deliveryEstimate
                        ? "Estimated delivery " + order.deliveryEstimate
                        : "Delivery estimate awaiting studio confirmation."}
                    </p>
                  </div>
                  <div>
                    <h3>Payment</h3>
                    <p>
                      {order.paymentMode === "cod"
                        ? "Cash on delivery · payment due on arrival"
                        : order.paymentMode === "partial"
                          ? `${money(order.paidOnline ?? 0)} advance paid online · balance due on delivery`
                          : order.paymentMode === "demo"
                            ? "Local test payment verified"
                            : "Prepaid payment verified"}
                      <br />
                      Total: {money(order.totals.total)}
                      {typeof order.paidOnline === "number" && <><br />Paid online: {money(order.paidOnline)}</>}
                      {typeof order.dueOnDelivery === "number" && order.dueOnDelivery > 0 && <><br />Due on delivery: {money(order.dueOnDelivery)}</>}
                    </p>
                    <p className="fine">{order.paymentId}</p>
                  </div>
                </div>
                <section className="tracking" id="tracking">
                  <h2>Track your order</h2>
                  <ol>
                    {order.events.map((e, i) => (
                      <li key={i}>
                        <b>{e.status}</b>
                        <span>{when(e.date)}</span>
                      </li>
                    ))}
                  </ol>
                  <p>
                    {order.tracking
                      ? "Dispatch reference: " + order.tracking
                      : "The studio will add dispatch and delivery details here."}
                  </p>
                </section>
              </div>
              <aside>
                <Summary totals={order.totals}>
                  <a className="btn solid full" href="#tracking">
                    Track order
                  </a>
                  <Link className="text-link" href={"/contact?order=" + id}>
                    Order support
                  </Link>
                </Summary>
              </aside>
            </div>
            <Link className="text-link" href="/account?tab=orders">
              All my orders
            </Link>
          </>
        )}
      </StateBoundary>
    </div>
  );
}
