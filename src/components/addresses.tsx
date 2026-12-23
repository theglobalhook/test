"use client";
import type { Address } from "@/lib/model";
import { Field } from "./common";
export function AddressFields({
  value,
  change,
  allowDefault = false,
}: {
  value: Address;
  change: (v: Address) => void;
  allowDefault?: boolean;
}) {
  const set = (k: keyof Address, v: string | boolean) =>
    change({ ...value, [k]: v });
  const parts: [keyof Address, string, string, string, boolean][] = [
    ["name", "Recipient name", "name", "text", true],
    ["phone", "Phone number", "tel", "tel", true],
    ["alternate", "Alternate phone (optional)", "tel", "tel", false],
    ["house", "House / flat number", "address-line1", "text", false],
    ["street", "Street / area", "address-line2", "text", true],
    ["landmark", "Landmark (optional)", "off", "text", false],
    ["city", "City", "address-level2", "text", true],
    ["state", "State / union territory", "address-level1", "text", true],
    ["pin", "PIN code", "postal-code", "text", true],
  ];
  return (
    <div className="form-grid">
      <Field label="Address label">
        <select
          value={value.label}
          onChange={(e) => set("label", e.target.value)}
        >
          {["Home", "Work", "Other"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </Field>
      {parts.map(([k, label, auto, type, required]) => (
        <Field key={k} label={label}>
          <input
            value={String(value[k])}
            autoComplete={auto}
            type={type}
            required={required}
            maxLength={k === "pin" ? 6 : 180}
            inputMode={k === "pin" ? "numeric" : undefined}
            pattern={k === "pin" ? "[1-9][0-9]{5}" : undefined}
            onChange={(e) => set(k, e.target.value)}
          />
        </Field>
      ))}
      <Field label="Country">
        <input value={value.country} autoComplete="country-name" readOnly />
      </Field>
      {allowDefault && (
        <label className="check-label wide">
          <input
            type="checkbox"
            checked={value.isDefault}
            onChange={(e) => set("isDefault", e.target.checked)}
          />
          Use as my default address
        </label>
      )}
    </div>
  );
}
export function AddressText({ a }: { a: Address }) {
  return (
    <address>
      <strong>{a.name}</strong>
      <br />
      {[a.house, a.street].filter(Boolean).join(", ")}
      {a.landmark ? ", " + a.landmark : ""}
      <br />
      {a.city}, {a.state} {a.pin}
      <br />
      {a.country} · {a.phone}
    </address>
  );
}
