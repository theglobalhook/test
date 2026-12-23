"use client";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LockKeyhole } from "lucide-react";
import {
  blankAddress,
  money,
  type Address,
  type CustomRequest,
} from "@/lib/model";
import { api, useShop } from "@/components/store";
import { AddressFields } from "@/components/addresses";
import s from "./studio.module.css";

type Attempt = {
  orderId?: string;
  attemptId: string;
  mode: "razorpay" | "demo";
  amount: number;
  keyId: string;
  providerOrder: string;
};
type GatewayResult = {
  razorpay_payment_id: string;
  razorpay_signature: string;
};
type Checkout = new (options: {
  key: string;
  amount: number;
  currency: "INR";
  order_id: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
  config: object;
  handler: (r: GatewayResult) => void;
  modal: { ondismiss: () => void };
}) => { open: () => void };
type GatewayWindow = Window & { Razorpay?: Checkout };
let loading: Promise<Checkout> | undefined;
function checkoutLibrary(): Promise<Checkout> {
  const browser = window as GatewayWindow;
  if (browser.Razorpay) return Promise.resolve(browser.Razorpay);
  if (!loading)
    loading = new Promise<Checkout>((resolve, reject) => {
      const script = document.createElement("script");
      const fail = () => {
        window.clearTimeout(timeout);
        script.remove();
        loading = undefined;
        reject(Error("The payment window could not open. Please try again."));
      };
      const timeout = window.setTimeout(fail, 20000);
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => {
        if (!browser.Razorpay) {
          fail();
          return;
        }
        window.clearTimeout(timeout);
        resolve(browser.Razorpay);
      };
      script.onerror = fail;
      document.head.append(script);
    });
  return loading;
}
export function QuotePayment({ request: r }: { request: CustomRequest }) {
  const { data } = useShop(),
    router = useRouter(),
    [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [test, setTest] = useState<Attempt | null>(null),
    lock = useRef(false);
  const [address, setAddress] = useState<Address>(
    () =>
      data.addresses.find((a) => a.isDefault) ??
      data.addresses.at(0) ?? {
        ...blankAddress,
        name: r.details.name,
        phone: r.details.phone,
      },
  );
  const payLabel = money(r.quotePrice ?? 0);
  function release() {
    lock.current = false;
    setBusy(false);
  }
  function go(id: string) {
    router.push("/orders/" + encodeURIComponent(id) + "?confirmed=1");
  }
  async function begin(e: FormEvent) {
    e.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const a = await api<Attempt>("custom/pay", {
        id: r.id,
        address,
        quotePrice: r.quotePrice,
        quoteDate: r.quoteDate,
        quote: r.quote,
      });
      if (a.orderId) {
        go(a.orderId);
        return;
      }
      if (a.mode === "demo") {
        setTest(a);
        release();
        return;
      }
      const Gateway = await checkoutLibrary();
      new Gateway({
        key: a.keyId,
        amount: a.amount,
        currency: "INR",
        order_id: a.providerOrder,
        name: "The Global Hook",
        description: "Custom bouquet · " + r.id,
        prefill: {
          name: address.name,
          email: r.details.email,
          contact: address.phone,
        },
        theme: { color: "#511c30" },
        config: {
          display: {
            blocks: {
              upi: { name: "Pay via UPI", instruments: [{ method: "upi" }] },
            },
            sequence: ["block.upi"],
            preferences: { show_default_blocks: false },
          },
        },
        modal: {
          ondismiss: () => {
            setError("Payment window closed. Your quote is saved.");
            release();
          },
        },
        handler: async (result) => {
          try {
            const v = await api<{ orderId: string }>("checkout/verify", {
              id: a.attemptId,
              payment: result.razorpay_payment_id,
              signature: result.razorpay_signature,
            });
            go(v.orderId);
          } catch (e) {
            setError(
              e instanceof Error
                ? e.message
                : "Confirmation is pending. Check your custom requests.",
            );
            release();
          }
        },
      }).open();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
      release();
    }
  }
  async function demo() {
    if (!test || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const v = await api<{ orderId: string }>("checkout/demo", {
        id: test.attemptId,
        result: "approve",
      });
      go(v.orderId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
      release();
    }
  }
  return (
    <div className={s.quotePay}>
      {!show ? (
        <button
          className="btn solid"
          type="button"
          onClick={() => setShow(true)}
        >
          Review and pay {payLabel} <ArrowRight size={15} />
        </button>
      ) : test ? (
        <div>
          <strong>Test payment · {payLabel}</strong>
          <p>This shop is in demo mode. No money will be collected.</p>
          <div className={s.payActions}>
            <button
              className="btn solid"
              type="button"
              disabled={busy}
              onClick={demo}
            >
              Confirm test payment
            </button>
            <button
              className="text-link"
              type="button"
              disabled={busy}
              onClick={() => setTest(null)}
            >
              Back
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={begin}>
          <h3>Where should we send your flowers?</h3>
          <AddressFields value={address} change={setAddress} />
          <p>
            Full quote for {r.details.quantity || 1} arrangement
            {String(r.details.quantity) === "1" ? "" : "s"}. We start making
            them once payment is confirmed.
          </p>
          <div className={s.payActions}>
            <button className="btn solid" type="submit" disabled={busy}>
              <LockKeyhole size={16} />
              {busy ? "Opening payment…" : "Continue to payment · " + payLabel}
            </button>
            <button
              type="button"
              className="text-link"
              disabled={busy}
              onClick={() => setShow(false)}
            >
              Back
            </button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className={s.error}>
          {error}
        </p>
      )}
    </div>
  );
}
