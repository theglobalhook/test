"use client";
import Link from "next/link";
import { Steps, MoneyRows, OrderTracking } from "./CheckoutPresentation";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  LockKeyhole,
  Pencil,
  Mail,
  Phone,
  MapPin,
  ReceiptText,
  Trash2,
  Sparkles,
  Truck,
  Tag,
  Wallet,
} from "lucide-react";
import { StateBoundary, api, useShop } from "./store";
import { EmptyBag } from "./EmptyBag";
import { ErrorText, Stepper } from "./common";
import { AddressText } from "./addresses";
import { ContactFields, contactFor } from "./checkout-contact";
import { money, when, type Line, type Order } from "@/lib/model";
import { type Contact, type CheckoutQuote } from "@/lib/checkout-model";

function Lines({
  items,
  update,
  disabled = false,
}: {
  items: Line[];
  update?: (id: string, n: number) => void;
  disabled?: boolean;
}) {
  return (
    <ul className="flow-items">
      {items.map((i) => (
        <li key={i.id}>
          <Link
            className="bag-photo"
            href={i.customRequestId ? "/account?tab=requests" : "/shop/" + i.id}
          >
            <img src={i.image} alt={i.name} width={76} height={76} />
          </Link>
          <div className="flow-item-copy">
            <Link
              href={
                i.customRequestId ? "/account?tab=requests" : "/shop/" + i.id
              }
            >
              {i.name}
            </Link>
            <small>
              {i.color}
              {!update && " · Qty " + i.qty}
            </small>
            {update && (
              <Stepper
                value={i.qty}
                disabled={disabled}
                onChange={(n) => update(i.id, n)}
              />
            )}
          </div>
          <div className="flow-line-price">
            <b>{money(i.price * i.qty)}</b>
            {update && (
              <button
                type="button"
                aria-label={"Remove " + i.name}
                disabled={disabled}
                onClick={() => update(i.id, 0)}
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
function summaryPath(buy: string, qty: number, coupon: string) {
  const params = new URLSearchParams();
  if (buy) {
    params.set("buy", buy);
    params.set("qty", String(qty));
  }
  if (coupon) params.set("coupon", coupon);
  return "quote?" + params;
}
export function Cart({ draftId: _draftId = "" }: { draftId?: string }) {
  const { data, ready, mutate } = useShop();
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const cartKey = data.cart.map((item) => item.id + ":" + item.qty).join("|");

  useEffect(() => {
    if (!ready) return;
    let active = true;
    setQuote(null);
    setError("");
    api<CheckoutQuote>("quote")
      .then((result) => {
        if (active) setQuote(result);
      })
      .catch((reason) => {
        if (active) setError((reason as Error).message);
      });
    return () => {
      active = false;
    };
  }, [ready, cartKey]);

  async function update(id: string, quantity: number) {
    setBusy(true);
    setError("");
    try {
      await mutate("cart", { id, qty: quantity, mode: "set" });
      } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const fallbackItems: Line[] = data.cart.map(({ product, qty }) => ({
    id: product.id,
    name: product.name,
    image: product.image,
    category: product.category,
    color: product.color,
    qty,
    price: product.price,
    original: product.original,
  }));
  const items = quote?.items?.length ? quote.items : fallbackItems;

  return (
    <div className="flow-page">
      <p className="flow-bag-kicker">THE GLOBAL HOOK · YOUR SELECTION</p>
      <h1>Your bag</h1>
      <StateBoundary>
        {!items.length ? (
          <EmptyBag />
        ) : (
          <div className="flow-grid flow-cart-grid">
            <section className="flow-panel flow-cart-items">
              <div className="flow-side-title">
                <h2>Your flowers</h2>
                <span>{items.reduce((sum, item) => sum + item.qty, 0)} items</span>
              </div>
              <Lines items={items} update={update} disabled={busy} />
              <Link className="flow-back" href="/shop">
                <ChevronLeft size={16} /> Continue shopping
              </Link>
            </section>
            <aside className="flow-panel flow-cart-summary">
              <h2>Order summary</h2>
              {quote?.items?.length ? (
                <MoneyRows totals={quote.totals} />
              ) : error ? (
                <p className="flow-cart-error" role="alert">{error}</p>
              ) : quote && fallbackItems.length ? (
                <p className="flow-cart-error" role="alert">Your products are saved, but the order totals could not be loaded. Please retry.</p>
              ) : (
                <p role="status">Calculating your order…</p>
              )}
              {error && quote && <ErrorText text={error} />}
              <p className="flow-policy-note">
                Your flowers are carefully prepared and packed by hand.
              </p>
              <Link
                className="flow-primary flow-cart-continue"
                href="/checkout"
                aria-disabled={!items.length || busy}
                onClick={(event) => {
                  if (!items.length || busy) event.preventDefault();
                }}
              >
                Proceed to checkout <ArrowRight size={17} />
              </Link>
              <p className="flow-cart-secure"><LockKeyhole size={14} /> Secure checkout</p>
            </aside>
          </div>
        )}
      </StateBoundary>
    </div>
  );
}

type StoreQuote = Pick<CheckoutQuote, "items" | "totals" | "deliveryEstimate"> & {
  mode: string;
  paymentMethods: string[];
};
type Attempt = {
  attemptId: string;
  mode: string;
  providerOrder?: string;
  amount: number;
  keyId?: string;
  orderId?: string;
};
type RazorPayment = {
  razorpay_payment_id: string;
  razorpay_signature: string;
};
type RazorInstance = {
  open: () => void;
  on: (event: string, callback: () => void) => void;
};
type RazorConstructor = new (options: Record<string, unknown>) => RazorInstance;
declare global {
  interface Window {
    Razorpay?: RazorConstructor;
  }
}
async function loadRazorpay(): Promise<RazorConstructor> {
  if (window.Razorpay) return window.Razorpay;
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => window.Razorpay
      ? resolve(window.Razorpay)
      : reject(new Error("The payment window could not open."));
    script.onerror = () => {
      script.remove();
      reject(new Error("The payment window could not load. Please retry."));
    };
    document.head.appendChild(script);
  });
}
function paymentTotals(base: CheckoutQuote["totals"], method: string) {
  if (method === "partial") {
    // Partial COD: 50% of the discounted product amount is paid now.
    // The remaining 50% plus the ₹70 delivery fee is due on delivery.
    const shipping = base.subtotal > 0 ? 70 : 0;
    const total = Math.round((base.subtotal + shipping + base.tax) * 100) / 100;

    return {
      ...base,
      shipping,
      payInFullDiscount: 0,
      total,
    };
  }

  if (method === "razorpay") {
    // Full prepaid orders receive an additional 5% discount.
    const discount = Math.round(base.subtotal * 0.05 * 100) / 100;
    const subtotal = Math.max(
      0,
      Math.round((base.subtotal - discount) * 100) / 100
    );
    const total = Math.max(
      0,
      Math.round((subtotal + base.tax) * 100) / 100
    );

    return {
      ...base,
      subtotal,
      shipping: 0,
      payInFullDiscount: discount,
      total,
    };
  }

  return {
    ...base,
    payInFullDiscount: 0,
  };
}
export function Checkout({
  buy,
  qty,
  draftId: _draftId = "",
}: {
  buy: string;
  qty: number;
  draftId?: string;
}) {
  const { data, ready, mutate, refresh } = useShop();
  const router = useRouter();

  const [quote, setQuote] = useState<StoreQuote | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [step, setStep] = useState<"details" | "payment">("details");
  const [contact, setContact] = useState<Contact>(() => contactFor());
  const [saveAddress, setSaveAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("razorpay");
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);

  const requestKey = useRef("");
  const pending = useRef(false);

  const owner = data.user?.id || "guest";
  const cartKey = data.cart.map((item) => item.id + ":" + item.qty).join("|");

  const fallbackItems: Line[] = data.cart.map(({ product, qty }) => ({
    id: product.id,
    name: product.name,
    image: product.image,
    category: product.category,
    color: product.color,
    qty,
    price: product.price,
    original: product.original,
  }));

  const displayItems = quote?.items?.length
    ? quote.items
    : buy
      ? []
      : fallbackItems;

  const quoteReady = !!quote?.items?.length;

  useEffect(() => {
    if (!ready) return;

    requestKey.current = "";
    let active = true;

    setQuote(null);
    setQuoteError("");

    api<StoreQuote>(summaryPath(buy, qty, ""))
      .then((result) => {
        if (!active) return;

        setQuote(result);

        if (
          result.paymentMethods?.length &&
          !result.paymentMethods.includes(paymentMethod)
        ) {
          setPaymentMethod(
            result.paymentMethods.includes("razorpay")
              ? "razorpay"
              : result.paymentMethods[0]
          );
        }
      })
      .catch((reason) => {
        if (active) setQuoteError((reason as Error).message);
      });

    return () => {
      active = false;
    };
  }, [ready, cartKey, buy, qty, owner]);

  useEffect(() => {
    if (!ready) return;

    const defaultAddress =
      data.addresses.find((address) => address.isDefault) ||
      data.addresses[0];

    setContact(
      contactFor(
        data.user?.name,
        data.user?.email,
        data.user?.phone,
        defaultAddress
      )
    );
  }, [ready, owner]);

  // The API always sends paymentMethods. An explicit empty array means the
  // administrator has disabled every method; do not resurrect the fallback
  // mode and accidentally display a disabled payment option.
  const availableMethods = Array.isArray(quote?.paymentMethods)
    ? quote.paymentMethods
    : quote?.mode
      ? [quote.mode]
      : ["cod"];

  const totals =
    quoteReady && quote
      ? paymentTotals(quote.totals, paymentMethod)
      : null;

  // The partial advance is half of the discounted product subtotal.
  // It is not half of the total after adding the delivery fee.
  const advance =
    quote && paymentMethod === "partial"
      ? Math.round((quote.totals.subtotal / 2) * 100) / 100
      : 0;

  const payNow =
    paymentMethod === "partial"
      ? advance
      : paymentMethod === "cod"
        ? 0
        : totals?.total || 0;

  const dueOnDelivery = totals
    ? Math.max(
        0,
        Math.round((totals.total - payNow) * 100) / 100
      )
    : 0;

  function paymentLabel(method: string) {
    if (method === "razorpay") return "Pay in full";
    if (method === "partial") return "Pay 50% now";
    if (method === "cod") return "Cash on delivery";
    if (method === "demo") return "Test payment";
    return "Online payment";
  }

  async function updateItem(id: string, quantity: number) {
    setBusy(true);
    setError("");

    try {
      await mutate("cart", { id, qty: quantity, mode: "set" });
      requestKey.current = "";
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function completeOrder(orderId: string) {
    setFinished(true);
    await refresh().catch(() => {});
    router.replace("/orders/" + orderId + "?confirmed=1");
  }

  async function startOrder() {
    if (!quoteReady || !quote || pending.current) return;

    pending.current = true;
    setBusy(true);
    setError("");

    try {
      if (
        !/^(?=(?:\D*\d){7,15}\D*$)[+\d\s()-]{7,22}$/.test(
          contact.address.phone
        )
      ) {
        throw new Error("Enter a valid recipient phone number.");
      }

      if (saveAddress && data.user) {
        await mutate("addresses/save", {
          ...contact.address,
          id: "",
          name: [contact.firstName, contact.lastName]
            .filter(Boolean)
            .join(" "),
        });

        setSaveAddress(false);
      }

      requestKey.current ||= crypto.randomUUID();

      const result = await api<Attempt>("checkout/start", {
        name: [contact.firstName, contact.lastName]
          .filter(Boolean)
          .join(" "),
        email: contact.email,
        address: {
          ...contact.address,
          name: [contact.firstName, contact.lastName]
            .filter(Boolean)
            .join(" "),
        },
        requestKey: requestKey.current,
        paymentMethod,
        ...(buy ? { buy: { id: buy, qty } } : {}),
      });

      if (result.orderId) {
        await completeOrder(result.orderId);
        return;
      }

      setAttempt(result);

      if (result.mode === "demo") {
        setBusy(false);
        pending.current = false;
        return;
      }

      if (result.mode === "razorpay" || result.mode === "partial") {
        const Razorpay = await loadRazorpay();

        const checkout = new Razorpay({
          key: result.keyId,
          order_id: result.providerOrder,
          amount: result.amount,
          currency: "INR",
          name: "The Global Hook",
          description:
            result.mode === "partial"
              ? "Partial payment · balance on delivery"
              : "Handcrafted flowers",
          prefill: {
            name: [contact.firstName, contact.lastName]
              .filter(Boolean)
              .join(" "),
            email: contact.email,
            contact: contact.address.phone,
          },
          theme: { color: "#4b1428" },
          handler: async (payment: RazorPayment) => {
            setBusy(true);

            try {
              const verified = await api<{ orderId: string }>(
                "checkout/verify",
                {
                  id: result.attemptId,
                  payment: payment.razorpay_payment_id,
                  signature: payment.razorpay_signature,
                }
              );

              await completeOrder(verified.orderId);
            } catch (reason) {
              setError((reason as Error).message);
              setBusy(false);
              pending.current = false;
            }
          },
          modal: {
            ondismiss: () => {
              setError(
                "The payment window was closed. Your bag is safe; you can retry payment."
              );
              setBusy(false);
              pending.current = false;
            },
          },
        });

        checkout.on("payment.failed", () => {
          setError(
            "The payment provider declined this payment. You can retry."
          );
          setBusy(false);
          pending.current = false;
        });

        checkout.open();
        return;
      }

      setBusy(false);
      pending.current = false;
    } catch (reason) {
      setError((reason as Error).message);
      setBusy(false);
      pending.current = false;
    }
  }

  async function confirmDemo(result: "approve" | "decline") {
    if (!attempt || pending.current) return;

    pending.current = true;
    setBusy(true);
    setError("");

    try {
      const response = await api<{ orderId: string }>(
        "checkout/demo",
        {
          id: attempt.attemptId,
          result,
        }
      );

      await completeOrder(response.orderId);
    } catch (reason) {
      setError((reason as Error).message);
      setBusy(false);
      pending.current = false;
    }
  }

  return (
    <div className="flow-page">
      <Steps step={step === "details" ? 0 : 1} />
      <h1>{step === "details" ? "Checkout" : "Payment"}</h1>

      <StateBoundary>
        {finished ? (
          <p role="status">Confirming your order…</p>
        ) : !displayItems.length && quoteError ? (
          <div className="flow-panel">
            <ErrorText text={quoteError} />
            <button
              className="flow-text"
              onClick={() => {
                setQuoteError("");
                setQuote(null);
                api<StoreQuote>(summaryPath(buy, qty, ""))
                  .then(setQuote)
                  .catch((reason) =>
                    setQuoteError((reason as Error).message)
                  );
              }}
            >
              Retry order summary
            </button>
            <p>
              <Link href="/cart">Return to your bag</Link>
            </p>
          </div>
        ) : !displayItems.length && !quote && !quoteError ? (
          <p role="status">Preparing your order…</p>
        ) : !displayItems.length && quote ? (
          <EmptyBag />
        ) : step === "details" ? (
          <div className="flow-grid">
            <section className="flow-panel">
              <form
                className="flow-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  setError("");
                  setStep("payment");
                  requestKey.current = "";
                }}
              >
                <div className="flow-side-title">
                  <h2>Delivery details</h2>
                  <Link className="flow-text" href="/cart">
                    Edit bag
                  </Link>
                </div>

                {data.addresses.length > 0 && (
                  <label className="field">
                    <span>Saved address</span>
                    <select
                      value={contact.address.id}
                      onChange={(event) => {
                        const selected = data.addresses.find(
                          (address) => address.id === event.target.value
                        );

                        setContact((current) => ({
                          ...current,
                          address: selected
                            ? { ...selected }
                            : {
                                ...contactFor().address,
                                phone: current.address.phone,
                              },
                        }));
                      }}
                    >
                      <option value="">Enter a new address</option>
                      {data.addresses.map((address) => (
                        <option key={address.id} value={address.id}>
                          {address.label} · {address.street}, {address.city}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <ContactFields
                  key={contact.address.id + "-" + owner}
                  value={contact}
                  change={setContact}
                  signedIn={!!data.user}
                />

                {data.user && !contact.address.id && (
                  <label className="flow-check">
                    <input
                      type="checkbox"
                      checked={saveAddress}
                      onChange={(event) =>
                        setSaveAddress(event.target.checked)
                      }
                    />
                    Save this address to my account
                  </label>
                )}

                <ErrorText text={error} />
                {quoteError && <ErrorText text={quoteError} />}

                <button
                  className="flow-primary"
                  type="submit"
                  disabled={!quoteReady}
                >
                  Continue to payment <ArrowRight size={17} />
                </button>

                {!quote && (
                  <button
                    className="flow-text"
                    type="button"
                    onClick={() => {
                      setQuoteError("");
                      api<StoreQuote>(summaryPath(buy, qty, ""))
                        .then(setQuote)
                        .catch((reason) =>
                          setQuoteError((reason as Error).message)
                        );
                    }}
                  >
                    Retry order summary
                  </button>
                )}
              </form>
            </section>

            <aside className="flow-panel flow-summary">
              <h2>Order summary</h2>
              <Lines
                items={displayItems}
                update={buy ? undefined : updateItem}
                disabled={busy}
              />
              {totals && <MoneyRows totals={totals} />}
              {!quoteReady && (
                <ErrorText
                  text={quoteError || "Confirming product prices…"}
                />
              )}
              <p className="flow-policy-note">
                {quote?.deliveryEstimate
                  ? "Estimated delivery · " + quote.deliveryEstimate + ". "
                  : "Delivery timing will be confirmed by our team. "}
                Your flowers are prepared with care.
              </p>
            </aside>
          </div>
        ) : (
          <div className="flow-grid">
            {/* Payment plan */}
            <section className="flow-panel flow-payment">
              <h2>Payment plan</h2>

              <fieldset className="plan-choices">
                <legend className="flow-sr">
                  Select your payment plan
                </legend>

                {availableMethods.length === 0 ? (
                  <p className="flow-policy-note" role="status">
                    Online payment options are not currently available. Please
                    contact the store or try again later.
                  </p>
                ) : availableMethods.map((method) => {
                  const selected = paymentMethod === method;
                  const isFull = method === "razorpay";
                  const isPartial = method === "partial";
                  const methodTotals =
                    quoteReady && quote
                      ? paymentTotals(quote.totals, method)
                      : null;

                  const todayAmount = isFull
                    ? methodTotals?.total || 0
                    : isPartial
                      ? Math.round(
                          ((quote?.totals.subtotal || 0) / 2) * 100
                        ) / 100
                      : method === "cod"
                        ? 0
                        : methodTotals?.total || 0;

                  const deliveryAmount = methodTotals
                    ? Math.max(
                        0,
                        Math.round(
                          (methodTotals.total - todayAmount) * 100
                        ) / 100
                      )
                    : 0;

                  return (
                    <label className="plan-choice" key={method}>
                      <input
                        type="radio"
                        name="payment-plan"
                        value={method}
                        checked={selected}
                        disabled={busy}
                        onChange={() => {
                          setPaymentMethod(method);
                          setAttempt(null);
                          setError("");
                          requestKey.current = "";
                        }}
                      />

                      <span className="plan-choice-title">
                        {paymentLabel(method)}
                      </span>

                      <span className="plan-check" aria-hidden="true">
                        <Check size={15} />
                      </span>

                      {isFull && (
                        <span className="plan-ribbon">
                          <span className="plan-ribbon-face">
                            <Sparkles size={13} />
                            Recommended
                          </span>
                        </span>
                      )}

                      <span className="plan-schedule">
                        <span>
                          Today
                          <b>{money(todayAmount)}</b>
                        </span>
                        <span>
                          On delivery
                          <b>{money(deliveryAmount)}</b>
                        </span>
                      </span>

                      <span >
                        {isFull ? (
                          <>
 <span className="plan-perks">
  <span className="full-payment-badge">
    <Truck size={13} />
    Free delivery
  </span>

  <span className="full-payment-badge">
    <Tag size={13} />
    Extra 5% off
  </span>
</span>
                          </>
                        ) : isPartial ? (
                          <> <span className="plan-perks">
                            <span className="plann">
                              <Truck size={13} />
                              ₹70 delivery
                            </span>
                            <span className="plann">
                              <Tag size={13} />
                              0% discount
                            </span> </span>
                          </>
                        ) : method === "cod" ? (
                          <span>
                            <Wallet size={13} />
                            Pay when your flowers arrive
                          </span>
                        ) : (
                          <span>{paymentLabel(method)}</span>
                        )}
                      </span>

                     

                      {method === "cod" && (
                        <span className="plan-terms">
                          The full order amount is due on delivery.
                        </span>
                      )}
                    </label>
                  );
                })}
              </fieldset>

              {attempt?.mode === "demo" ? (
                <div className="flow-demo-confirm">
                  <p>
                    Confirm your test payment of{" "}
                    <strong>{money(attempt.amount / 100)}</strong>.
                    No money will be transferred.
                  </p>
                  <button
                    className="flow-primary"
                    disabled={busy}
                    onClick={() => void confirmDemo("approve")}
                  >
                    {busy ? "Confirming…" : "Approve test payment"}
                  </button>
                  <button
                    className="flow-text"
                    disabled={busy}
                    onClick={() => void confirmDemo("decline")}
                  >
                    Simulate a decline
                  </button>
                </div>
              ) : (
                <button
                  className="flow-primary"
                  disabled={busy || !quoteReady || availableMethods.length === 0 || !availableMethods.includes(paymentMethod)}
                  onClick={() => void startOrder()}
                >
                  {busy ? "Processing…" : "Continue payment"}
                  {!busy && <ArrowRight size={17} />}
                </button>
              )}

              <ErrorText text={error} />
              {quoteError && <ErrorText text={quoteError} />}

              <button
                className="flow-text"
                type="button"
                disabled={busy}
                onClick={() => {
                  setStep("details");
                  setAttempt(null);
                  setError("");
                  requestKey.current = "";
                }}
              >
                <ChevronLeft size={16} />
                Back to delivery details
              </button>
            </section>

            {/* Bill summary */}
            <aside className="flow-panel plan-bill">
              <h2>Your bill</h2>

              {totals && (
                <>
                  <MoneyRows totals={totals} />

                  <dl className="flow-money plan-settlement">
                    <div>
                      <dt>Due on delivery</dt>
                      <dd>{money(dueOnDelivery)}</dd>
                    </div>
                    <div className="flow-total">
                      <dt>Pay now</dt>
                      <dd>{money(payNow)}</dd>
                    </div>
                  </dl>
                </>
              )}

              {!quoteReady && (
                <ErrorText
                  text={quoteError || "Confirming product prices…"}
                />
              )}

              
            </aside>
          </div>
        )}
      </StateBoundary>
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
  const { ready, data } = useShop(),
    [order, setOrder] = useState<Order | null>(null),
    [error, setError] = useState(""),
    [retry, reload] = useState(0);
  const [editing, setEditing] = useState(false),
    [contact, setContact] = useState<Contact>(() => contactFor()),
    [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!ready) return;
    let active = true;
    setError("");
    setOrder(null);
    setEditing(false);
    api<Order>("orders/" + encodeURIComponent(id))
      .then((v) => {
        if (active) setOrder(v);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [ready, id, retry, data.user?.id]);
  function edit() {
    if (!order) return;
    const current = contactFor(
      order.name,
      data.user?.email || order.email,
      order.address.phone,
      order.address,
    );
    setContact({
      ...current,
      firstName: order.firstName || current.firstName,
      lastName: order.lastName || current.lastName,
    });
    setError("");
    setNotice("");
    setEditing(true);
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const updated = await api<Order>("orders/contact", { id, contact });
      setOrder(updated);
      setEditing(false);
      setNotice("Order details updated.");
    } catch (ex) {
      setError((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flow-page">
      <Steps step={2} />
      <h1>Your order</h1>
      <StateBoundary>
        {!order ? (
          <>
            <ErrorText text={error} />
            {error ? (
              <button
                className="flow-text"
                onClick={() => reload((n) => n + 1)}
              >
                Retry
              </button>
            ) : (
              <p>Opening your order…</p>
            )}
          </>
        ) : (
          <>
            <p className="flow-reference">
              Order ID <strong>{order.id}</strong> · {when(order.created)}
            </p>
            {confirmed && (
              <p className="flow-confirm">
                <Check size={17} /> Thank you, {order.firstName || order.name}.
                Your order is confirmed.
              </p>
            )}
            <div className="flow-grid">
              <div>
                <section className="flow-panel">
                  <h2>Order summary</h2>
                  <Lines items={order.items} />
                  <MoneyRows
                    totals={order.totals}
                    includedInQuote={order.items.some((i) => i.customRequestId)}
                  />
                  <dl className="flow-money">
                    <div>
                      <dt>
                        {order.paymentMode === "demo"
                          ? "Paid now (test)"
                          : "Paid"}
                      </dt>
                      <dd>
                        {money(order.settlement?.paidNow ?? order.totals.total)}
                      </dd>
                    </div>
                    <div>
                      <dt>Due on delivery</dt>
                      <dd>{money(order.settlement?.dueOnDelivery ?? 0)}</dd>
                    </div>
                    {order.settlement && (
                      <div>
                        <dt>Payment method</dt>
                        <dd>{order.settlement.app ? "UPI · " + order.settlement.app : "UPI"}</dd>
                      </div>
                    )}
                  </dl>
                </section>
                <OrderTracking order={order} />
              </div>
              <aside className="flow-panel customer-card">
                <p role="status" className="flow-hint">
                  {notice}
                </p>
                {editing ? (
                  <form className="flow-form" onSubmit={save}>
                    <ContactFields
                      value={contact}
                      change={setContact}
                      signedIn={!!data.user}
                    />
                    <ErrorText text={error} />
                    <button className="flow-primary" disabled={busy}>
                      {busy ? "Saving…" : "Save order details"}
                    </button>
                    <button
                      className="flow-text"
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setEditing(false);
                        setError("");
                      }}
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <>
                    <div className="flow-side-title">
                      <h2>Customer information</h2>
                      <button
                        className="flow-edit"
                        aria-label="Edit customer and shipping details"
                        onClick={edit}
                      >
                        <Pencil size={16} /> Edit
                      </button>
                    </div>
                    <div className="contact-identity">
                      <span className="contact-initials" aria-hidden="true">
                        {order.name.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join("").toLocaleUpperCase()}
                      </span>
                      <div>
                        <p className="contact-name">{order.name}</p>
                        {order.email && <a href={"mailto:" + order.email}><Mail size={15} aria-hidden="true" /><span>{order.email}</span></a>}
                        {order.address.phone && <a href={"tel:" + order.address.phone}><Phone size={15} aria-hidden="true" /><span>{order.address.phone}</span></a>}
                      </div>
                    </div>
                    <div className="contact-block address-detail">
                      <MapPin size={18} aria-hidden="true" />
                      <div><h2>Shipping address</h2><AddressText a={order.address} /></div>
                    </div>
                    <div className="contact-block address-detail">
                      <ReceiptText size={18} aria-hidden="true" />
                      <div><h2>Billing address</h2><p>Same as shipping address.</p></div>
                    </div>
                  </>
                )}
              </aside>
            </div>
            <Link className="flow-back" href="/account?tab=orders">
              View order history <ArrowRight size={15} />
            </Link>
          </>
        )}
      </StateBoundary>
    </div>
  );
}
