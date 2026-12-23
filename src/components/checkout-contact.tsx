"use client";
import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { Field } from "./common";
import { api } from "./store";
import { blankAddress, type Address } from "@/lib/model";
import type { Contact } from "@/lib/checkout-model";

export function contactFor(
  name = "",
  email = "",
  phone = "",
  address?: Address,
): Contact {
  const [firstName = "", ...rest] = name.trim().split(/\s+/);
  return {
    firstName,
    lastName: rest.join(" "),
    email,
    address: address ? { ...address } : { ...blankAddress, name, phone },
  };
}
export function ContactFields({
  value,
  change,
  signedIn,
}: {
  value: Contact;
  change: Dispatch<SetStateAction<Contact>>;
  signedIn: boolean;
}) {
  const [pinMessage, setPinMessage] = useState("");
  const revision = useRef(0);
  const a = value.address;
  function address(key: keyof Address, text: string) {
    change((v) => ({ ...v, address: { ...v.address, [key]: text } }));
  }
  async function pin(raw: string) {
    const code = raw.replace(/\s/g, "").slice(0, 6);
    const token = ++revision.current;
    setPinMessage("");
    change((v) => ({
      ...v,
      address: { ...v.address, pin: code, city: "", state: "" },
    }));
    if (!/^[1-9]\d{5}$/.test(code)) return;
    setPinMessage("Finding city and state…");
    try {
      const found = await api<{ city: string; state: string }>("pin/" + code);
      if (revision.current !== token) return;
      change((v) =>
        v.address.pin !== code
          ? v
          : {
              ...v,
              address: {
                ...v.address,
                city: v.address.city || found.city,
                state: v.address.state || found.state,
              },
            },
      );
      setPinMessage(
        found.city
          ? "City and state filled from your PIN. You can edit them."
          : "PIN not in the directory. Enter your city and state below.",
      );
    } catch {
      if (revision.current === token)
        setPinMessage("Lookup unavailable. Enter your city and state below.");
    }
  }
  return (
    <>
      <h2>Customer details</h2>
      <div className="flow-fields">
        <Field label="First name">
          <input
            required
            maxLength={48}
            autoComplete="given-name"
            value={value.firstName}
            onChange={(e) => change({ ...value, firstName: e.target.value })}
          />
        </Field>
        <Field label="Last name">
          <input
            required
            maxLength={48}
            autoComplete="family-name"
            value={value.lastName}
            onChange={(e) => change({ ...value, lastName: e.target.value })}
          />
        </Field>
        <Field label="Email address">
          <input
            required
            type="email"
            maxLength={254}
            autoComplete="email"
            readOnly={signedIn}
            value={value.email}
            onChange={(e) => change({ ...value, email: e.target.value })}
          />
        </Field>
        <Field label="Phone number">
          <input
            required
            type="tel"
            maxLength={22}
            autoComplete="tel"
            placeholder="+91"
            value={a.phone}
            onChange={(e) => address("phone", e.target.value)}
          />
        </Field>
      </div>
      <h2>Shipping details</h2>
      <div className="flow-fields">
        <Field label="Street address" wide>
          <input
            required
            maxLength={180}
            autoComplete="address-line1"
            value={a.street}
            onChange={(e) => address("street", e.target.value)}
            placeholder="Building, street and area"
          />
        </Field>
        <Field label="Flat or house number">
          <input
            required
            maxLength={180}
            autoComplete="address-line2"
            value={a.house}
            onChange={(e) => address("house", e.target.value)}
          />
        </Field>
        <Field label="Landmark (optional)">
          <input
            maxLength={180}
            value={a.landmark}
            onChange={(e) => address("landmark", e.target.value)}
            placeholder="Nearby place or building"
          />
        </Field>
        <Field label="PIN code" wide>
          <input
            required
            inputMode="numeric"
            autoComplete="postal-code"
            pattern="[1-9][0-9]{5}"
            value={a.pin}
            onChange={(e) => void pin(e.target.value)}
            placeholder="6-digit Indian PIN"
          />
        </Field>
        {pinMessage && (
          <p className="flow-hint wide" role="status">
            {pinMessage}
          </p>
        )}
        <Field label="City">
          <input
            required
            maxLength={100}
            autoComplete="address-level2"
            value={a.city}
            onChange={(e) => address("city", e.target.value)}
          />
        </Field>
        <Field label="State / union territory">
          <input
            required
            maxLength={100}
            autoComplete="address-level1"
            value={a.state}
            onChange={(e) => address("state", e.target.value)}
          />
        </Field>
      </div>
    </>
  );
}
