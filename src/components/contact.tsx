
"use client";

import { useState } from "react";
import Link from "next/link";
import { api, useShop } from "./store";
import { Crumbs, Field, ErrorText } from "./common";

export function Contact({
  order,
  email,
  address = "Tower E1, Supertech Upcountry, Sector 17A, Greater Noida, Uttar Pradesh, India",
  phone = "9625626850",
}: {
  order: string;
  email: string;
  address?: string;
  phone?: string;
}) {
  const { data } = useShop(),
    [sent, set] = useState(""),
    [error, fail] = useState(""),
    [busy, work] = useState(false);

  const whatsappMessage = encodeURIComponent(
    order
      ? `Hello The Global Hook! I need help with order ${order}.`
      : "Hello The Global Hook! I have an enquiry."
  );

  const whatsappUrl = `https://wa.me/91${phone}?text=${whatsappMessage}`;
  const mapQuery = encodeURIComponent(address);
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

  return (
    <div className="container info-page">
      <Crumbs items={[{ name: "Contact" }]} />

      <div className="contact-layout">
        <div>
          <p className="eyebrow">Customer care</p>

          <h1>Contact the studio.</h1>

          <p>
            Tell us about a piece, a delivery or an order you would like us to
            look into.
          </p>

          {/* Official email */}
          <p>
            <a className="text-link" href="mailto:theglobalhookofficial@gmail.com">
              theglobalhookofficial@gmail.com
            </a>
          </p>

          {/* Phone number */}
          <p>
            <a className="text-link" href={`tel:+91${phone}`}>
              +91 {phone}
            </a>
          </p>

          {/* WhatsApp */}
          <p>
            <a
              className="text-link"
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp: +91 {phone}
            </a>
          </p>

          {/* Business address */}
          <p>
            <strong>Our Address</strong>
          </p>

          <p>{address}</p>

          {/* Google Maps */}
          <p>
            <a
              className="text-link"
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              View on Google Maps
            </a>
          </p>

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
              <input
                type="tel"
                name="phone"
                defaultValue={data.user?.phone}
              />
            </Field>

            <Field label="Order ID (if applicable)">
              <input
                name="orderId"
                maxLength={60}
                defaultValue={order}
              />
            </Field>

            <Field label="Subject" wide>
              <input required name="subject" maxLength={140} />
            </Field>

            <Field label="Message" wide>
              <textarea
                required
                name="message"
                maxLength={3500}
                rows={5}
              />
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

      {/* Google Maps embed */}
      <div className="contact-map" style={{ marginTop: "2rem" }}>
        <iframe
          title="The Global Hook business location"
          src={`https://maps.google.com/maps?q=${mapQuery}&output=embed`}
          width="100%"
          height="350"
          style={{ border: 0, borderRadius: "12px" }}
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </div>
  );
}
