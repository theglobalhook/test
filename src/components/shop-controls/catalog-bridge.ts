import { flushSync } from "react-dom";

// The shop's existing form controls remain the source of truth for its query and result count.
export type Field = HTMLSelectElement | HTMLInputElement;
export type Choice = { value: string; label: string; disabled?: boolean };
export type Group =
  | "occasion"
  | "collection"
  | "availability"
  | "low"
  | "high"
  | "discount"
  | "sort";
export type Sheet = {
  panel: HTMLElement;
  apply: HTMLButtonElement;
  clear?: HTMLButtonElement;
  close?: HTMLButtonElement;
  occasion: HTMLSelectElement;
  collection: HTMLSelectElement;
  low: Field;
  high: Field;
  availability?: Field;
  discount?: Field;
};
const normal = (s: string) =>
  s
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[^a-z0-9]+/gi, " ")
    .toLowerCase()
    .trim();
export const clean = (s: string) => s.replace(/\s+/g, " ").trim();
export function choices(el: HTMLSelectElement): Choice[] {
  return Array.from(el.options, (opt) => ({
    value: opt.value,
    label: clean(opt.text),
    disabled: opt.disabled,
  }));
}
function labelText(label: Element) {
  const copy = label.cloneNode(true) as Element;
  copy
    .querySelectorAll("input,select,button,svg,script,style")
    .forEach((el) => el.remove());
  return clean(copy.textContent || "");
}
function identify(el: Field): Group | undefined {
  const ids = (el.getAttribute("aria-labelledby") || "")
    .split(/\s+/)
    .map((id) => document.getElementById(id))
    .filter((n): n is HTMLElement => !!n);
  const name = normal(
    [
      el.getAttribute("aria-label"),
      ...ids.map(labelText),
      ...Array.from(el.labels || [], labelText),
      !el.labels?.length && el.parentElement?.matches(".field,[data-field]")
        ? labelText(el.parentElement)
        : "",
      el.previousElementSibling?.matches("label,legend")
        ? labelText(el.previousElementSibling)
        : "",
      el.name,
      el.id,
      el.getAttribute("placeholder"),
    ]
      .filter(Boolean)
      .join(" "),
  );
  const options =
    el instanceof HTMLSelectElement
      ? Array.from(el.options, (o) => normal(o.text)).join(" ")
      : "";
  if (
    /\bsort\b/.test(name) ||
    (/featured/.test(options) && /newest|low to high|price low/.test(options))
  )
    return "sort";
  if (
    /occasion/.test(name) ||
    (/birthday/.test(options) && /anniversary/.test(options))
  )
    return "occasion";
  if (
    /collection|flower type|bouquet type/.test(name) ||
    (/new arrivals/.test(options) && /bestsellers|trending/.test(options))
  )
    return "collection";
  if (/availab|stock/.test(name) || /by request/.test(options))
    return "availability";
  if (/discount|on sale|\boff\b/.test(name)) return "discount";
  if (/\b(min|minimum|from|lower)\b/.test(name)) return "low";
  if (/\b(max|maximum|upper)\b/.test(name)) return "high";
}
function outsideNewUI(el: Element) {
  return !el.closest("[data-gh-tools-host],[data-gh-sort-menu]");
}
function findFields(scope: ParentNode) {
  const fields: Partial<Record<Group, Field>> = {};
  for (const el of Array.from(scope.querySelectorAll<Field>("select,input"))) {
    if (!outsideNewUI(el)) continue;
    const group = identify(el);
    if (group) fields[group] = el;
  }
  return fields;
}
function accessibleName(button: HTMLButtonElement) {
  return clean(button.getAttribute("aria-label") || button.textContent || "");
}
export function findShopControls(root: HTMLElement): {
  sheet: Sheet | null;
  sort: HTMLSelectElement | null;
} {
  const shopFields = findFields(root);
  const sort =
    shopFields.sort instanceof HTMLSelectElement ? shopFields.sort : null;
  const portals = Array.from(
    document.querySelectorAll<HTMLElement>(
      "dialog[open],[role=dialog],[aria-modal=true]",
    ),
  ).filter((el) => !root.contains(el) && el.getClientRects().length);
  for (const scope of [root, ...portals]) {
    const f = scope === root ? shopFields : findFields(scope);
    if (
      !(f.occasion instanceof HTMLSelectElement) ||
      !(f.collection instanceof HTMLSelectElement) ||
      !f.low ||
      !f.high
    )
      continue;
    for (
      let panel = f.occasion.parentElement;
      panel && panel !== document.body && panel !== root;
      panel = panel.parentElement
    ) {
      if (
        !panel.contains(f.collection) ||
        !panel.contains(f.low) ||
        !panel.contains(f.high)
      )
        continue;
      const buttons = Array.from(
        panel.querySelectorAll<HTMLButtonElement>("button"),
      ).filter(outsideNewUI);
      const apply = buttons.find((b) =>
        /^(show\b|apply\b|view\s+(\d+\s+)?(results|pieces|flowers|products))/i.test(
          accessibleName(b),
        ),
      );
      if (!apply) continue;
      // A site-wide catalog container could also contain the opener. Only enhance the filter surface.
      if (
        (sort && panel.contains(sort)) ||
        panel.querySelector(".product-card") ||
        !panel.getClientRects().length ||
        panel.closest(
          '[aria-hidden="true"],[hidden],[inert],dialog:not([open])',
        )
      )
        break;
      let surface = panel;
      const dialog = panel.closest<HTMLElement>("dialog,aside,[role=dialog]");
      if (
        dialog &&
        dialog !== panel &&
        !dialog.contains(sort) &&
        dialog.getBoundingClientRect().width <=
          panel.getBoundingClientRect().width + 90
      ) {
        surface = dialog;
      }
      const actions =
        surface === panel
          ? buttons
          : Array.from(
              surface.querySelectorAll<HTMLButtonElement>("button"),
            ).filter(outsideNewUI);
      return {
        sort,
        sheet: {
          panel: surface,
          apply,
          clear: actions.find((b) => /clear|reset/i.test(accessibleName(b))),
          close: actions.find((b) => /close|dismiss/i.test(accessibleName(b))),
          occasion: f.occasion,
          collection: f.collection,
          low: f.low,
          high: f.high,
          availability: f.availability,
          discount: f.discount,
        },
      };
    }
  }
  return { sheet: null, sort };
}
export function neutral(el: Field) {
  if (!(el instanceof HTMLSelectElement)) return "";
  const blank = choices(el).find(
    (o) =>
      o.value === "" ||
      /^(all|any|no minimum|no maximum|no discount|no limit|none)\b/i.test(
        o.label,
      ),
  );
  return blank?.value ?? el.options[0]?.value ?? "";
}
export function fieldNumber(el: Field, fallback: number) {
  if (
    el.value === "" ||
    (el instanceof HTMLSelectElement && el.value === neutral(el))
  )
    return fallback;
  const n = Number(el.value.replace(/[₹,\s]/g, ""));
  return Number.isFinite(n) ? n : fallback;
}
export function setField(el: Field, value: string) {
  if (el instanceof HTMLInputElement && el.type === "checkbox") {
    if (el.checked !== Boolean(value)) flushSync(() => el.click());
    return;
  }
  if (el.value === value) return;
  if (el instanceof HTMLSelectElement) {
    if (!Array.from(el.options).some((o) => o.value === value)) {
      let opt = el.querySelector<HTMLOptionElement>(
        "option[data-gh-price-value]",
      );
      if (!opt) {
        opt = new Option();
        opt.dataset.ghPriceValue = "";
        el.add(opt);
      }
      opt.text = value;
      opt.value = value;
    }
    el.value = value;
    flushSync(() => el.dispatchEvent(new Event("change", { bubbles: true })));
  } else {
    // Use the native setter so React sees an ordinary input edit, including its value tracker.
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(el, value);
    flushSync(() => {
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
}
export function valueSnapshot(s: Sheet | null, sort: HTMLSelectElement | null) {
  const options = (e: Field | undefined) =>
    e instanceof HTMLSelectElement ? choices(e) : null;
  return JSON.stringify([
    sort?.value,
    options(sort ?? undefined),
    s && [
      s.occasion.value,
      s.collection.value,
      s.low.value,
      s.high.value,
      s.discount?.value,
      s.availability?.value,
      options(s.occasion),
      options(s.collection),
      options(s.discount),
      accessibleName(s.apply),
      s.apply.disabled,
    ],
  ]);
}
