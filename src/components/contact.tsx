"use client";
import { StoreAddress } from "./StoreAddress";
import { useState } from "react";
import Link from "next/link";
import { api, useShop } from "./store";
import { Crumbs, Field, ErrorText } from "./common";
export function Contact({ order, email }: { order: string; email: string }) {
  const { data } = useShop(),
    [sent, set] = useState(""),
    [error, fail] = useState(""),
    [busy, work] = useState(false);
  return (
    <div className="container info-page">
      <Crumbs items={[{ name: "Contact" }]} />
      <div className="contact-layout">
        <div>
          <p className="eyebrow">Customer care</p>
          <h1>Contact the store</h1>
          <p>
            Tell us about a piece, a delivery or an order you would like us to
            look into.
          </p>
          <StoreAddress />
          {email && (
            <a className="text-link" href={"mailto:" + email}>
              {email}
            </a>
          )}
          <p>
            <Link className="text-link" href="/faq">
              Frequently asked questions
            </Link>
          </p>
        </div>
        {sent ? (
          <div className="confirmation">
            <h2>Your message is saved.</h2>
            <p>
              Your support reference is <strong>{sent}</strong>. Keep it with
              your order details.
            </p>
          </div>
        ) : (
          <form
            className="form-grid"
            key={data.user?.id || "guest"}
            onSubmit={async (e) => {
              e.preventDefault();
              work(true);
              fail("");
              const f = Object.fromEntries(new FormData(e.currentTarget));
              try {
                const r = await api<{ id: string }>("contact", f);
                set(r.id);
              } catch (e) {
                fail((e as Error).message);
              } finally {
                work(false);
              }
            }}
          >
            <Field label="Customer name">
              <input
                required
                name="name"
                autoComplete="name"
                defaultValue={data.user?.name}
              />
            </Field>
            <Field label="Email address">
              <input
                required
                type="email"
                name="email"
                autoComplete="email"
                defaultValue={data.user?.email}
              />
            </Field>
            <Field label="Phone number (optional)">
              <input type="tel" name="phone" defaultValue={data.user?.phone} />
            </Field>
            <Field label="Order ID (if applicable)">
              <input name="orderId" maxLength={60} defaultValue={order} />
            </Field>
            <Field label="Subject" wide>
              <input required name="subject" maxLength={140} />
            </Field>
            <Field label="Message" wide>
              <textarea required name="message" maxLength={3500} rows={5} />
            </Field>
            <div className="wide">
              <ErrorText text={error} />
              <button disabled={busy} className="btn solid">
                {busy ? "Saving…" : "Send message"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
