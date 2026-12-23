import { useId, useRef, useEffect, type CSSProperties } from "react";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import {
  choices,
  neutral,
  setField,
  fieldNumber,
  type Sheet,
  type Field,
} from "./catalog-bridge";
import { chipArt } from "./ChipArt";
import { PriceRange, rupees } from "./PriceRange";
import styles from "./shop-controls.module.css";

function Chips({
  label,
  field,
  after,
}: {
  label: string;
  field: HTMLSelectElement;
  after: () => void;
}) {
  const reset = neutral(field),
    rows = choices(field);
  return (
    <fieldset className={styles.group}>
      <legend>{label}</legend>
      <div className={styles.chips}>
        {rows.map((o) => {
          const all = o.value === reset,
            on = field.value === o.value;
          const [Icon, bg, ink, fill] = chipArt(o.label + " " + o.value, all);
          return (
            <button
              key={o.value}
              type="button"
              disabled={o.disabled}
              aria-pressed={on}
              className={styles.chip}
              style={
                {
                  "--tint": bg,
                  "--chip-ink": ink,
                  "--icon-fill": fill,
                } as CSSProperties
              }
              onClick={() => {
                setField(field, on ? reset : o.value);
                after();
              }}
            >
              <span className={styles.chipArt} aria-hidden="true">
                <Icon size={16} strokeWidth={1.65} />
              </span>
              <span>{all ? "All" : o.label}</span>
              {on && (
                <Check
                  size={12}
                  strokeWidth={2.8}
                  aria-hidden
                  className={styles.picked}
                />
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
function threshold(field: Field | undefined) {
  if (!field) return 0;
  if (field instanceof HTMLInputElement && field.type === "checkbox")
    return field.checked ? 1 : 0;
  if (field.value === neutral(field)) return 0;
  const label =
    field instanceof HTMLSelectElement
      ? field.selectedOptions[0]?.text || ""
      : field.value;
  const n = Number.parseFloat(label.match(/\d+(?:\.\d+)?/)?.[0] || field.value);
  return Number.isFinite(n) ? n : 1;
}
export function FilterPanel({
  sheet: s,
  max,
  extra,
  setExtra,
  after,
}: {
  sheet: Sheet;
  max: number;
  extra: number;
  setExtra: (v: number) => void;
  after: () => void;
}) {
  const title = useId(),
    lo = Math.max(0, Math.min(max, fieldNumber(s.low, 0))),
    hi = Math.max(lo, Math.min(max, fieldNumber(s.high, max)));
  const closeRef = useRef<HTMLButtonElement>(null);
  const footerTap = useRef<{
    button: HTMLButtonElement;
    x: number;
    y: number;
  } | null>(null);
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);
  const nativePct = threshold(s.discount),
    pct = Math.max(extra, nativePct);
  const numericChoices =
    s.discount instanceof HTMLSelectElement
      ? choices(s.discount)
          .filter((o) => o.value !== neutral(s.discount!))
          .map((o) => ({
            n: Number.parseFloat(
              o.label.match(/\d+(?:\.\d+)?/)?.[0] || o.value,
            ),
            value: o.value,
          }))
          .filter((o) => o.n > 0 && o.n <= 100)
      : [];
  function selectPct(n: number) {
    const match = numericChoices.find((o) => o.n === n);
    if (s.discount) {
      const binary =
        s.discount instanceof HTMLInputElement && s.discount.type === "checkbox"
          ? "on"
          : s.discount instanceof HTMLSelectElement
            ? choices(s.discount).find(
                (o) =>
                  o.value !== neutral(s.discount!) &&
                  /on sale|discounted|any discount/i.test(o.label),
              )?.value
            : undefined;
      setField(
        s.discount,
        match?.value ?? (n && binary ? binary : neutral(s.discount)),
      );
    }
    setExtra(match ? 0 : n);
    after();
  }
  const emptyPrices = useRef({
    low: s.low.value === "",
    high: s.high.value === "",
  });
  function price(which: "low" | "high", n: number) {
    const field = s[which],
      unbounded = which === "low" ? n === 0 : n === max;
    let value = String(n);
    if (unbounded) {
      if (field instanceof HTMLSelectElement) value = neutral(field);
      else if (field.type !== "range" && emptyPrices.current[which]) value = "";
    }
    setField(field, value);
    after();
  }
  function reset() {
    setExtra(0);
    if (s.clear) s.clear.click();
    else {
      [s.occasion, s.collection, s.availability, s.discount].forEach((el) => {
        if (el) setField(el, neutral(el));
      });
      price("low", 0);
      price("high", max);
    }
    after();
  }
  const active: { label: string; remove: () => void }[] = [];
  for (const field of [s.occasion, s.collection])
    if (field.value !== neutral(field))
      active.push({
        label: field.selectedOptions[0]?.text || field.value,
        remove: () => {
          setField(field, neutral(field));
          after();
        },
      });
  if (lo > 0 || hi < max)
    active.push({
      label: rupees(lo) + " – " + rupees(hi),
      remove: () => {
        price("low", 0);
        price("high", max);
      },
    });
  if (pct)
    active.push({
      label: pct === 1 ? "On sale" : pct + "%+ off",
      remove: () => selectPct(0),
    });
  const values = Array.from(
    new Set([
      10,
      20,
      30,
      ...numericChoices.map((o) => o.n),
      ...(pct > 0 ? [pct] : []),
    ]),
  ).sort((a, b) => a - b);
  const applyLabel =
    (s.apply.textContent || "").trim() ||
    s.apply.getAttribute("aria-label") ||
    "Show pieces";
  const ownDialog = !s.panel.closest('dialog,[role="dialog"]');
  function dismiss() {
    if (s.close) s.close.click();
    else if (!s.apply.disabled) s.apply.click();
    else s.panel.closest("dialog")?.close();
    after();
  }
  return (
    <div
      className={styles.sheet}
      role={ownDialog ? "dialog" : "group"}
      aria-modal={ownDialog ? true : undefined}
      aria-labelledby={title}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          dismiss();
          return;
        }
        if (e.key !== "Tab") return;
        const nodes = Array.from(
          e.currentTarget.querySelectorAll<HTMLElement>(
            "button:not(:disabled),input:not(:disabled),[href],[tabindex='0']",
          ),
        ).filter((el) => el.getClientRects().length);
        if (e.shiftKey && document.activeElement === nodes[0]) {
          e.preventDefault();
          nodes.at(-1)?.focus();
        } else if (!e.shiftKey && document.activeElement === nodes.at(-1)) {
          e.preventDefault();
          nodes[0]?.focus();
        }
      }}
    >
      <div className={styles.head}>
        <div className={styles.headTitle}>
          <h2 id={title}>Filters</h2>
          {active.length > 0 && <span>{active.length}</span>}
        </div>
        <button
          type="button"
          ref={closeRef}
          className={styles.close}
          aria-label="Close filters"
          onClick={dismiss}
        >
          <X size={19} />
        </button>
      </div>
      <div
        className={styles.scroll}
        role="region"
        aria-label="Filter options"
        tabIndex={0}
      >
        {active.length > 0 && (
          <div
            className={styles.active}
            role="group"
            aria-label="Active filters"
          >
            {active.map((a) => (
              <button
                type="button"
                key={a.label}
                onClick={a.remove}
                aria-label={"Remove " + a.label}
              >
                {a.label}
                <X size={12} />
              </button>
            ))}
          </div>
        )}
        <Chips label="Occasion" field={s.occasion} after={after} />
        <Chips label="Collection" field={s.collection} after={after} />
        <PriceRange low={lo} high={hi} max={max} change={price} />
        <fieldset className={styles.group}>
          <legend>Discount</legend>
          <div className={styles.deals}>
            <button
              type="button"
              aria-pressed={pct === 0}
              onClick={() => selectPct(0)}
            >
              Any
            </button>
            {values.map((n) => (
              <button
                type="button"
                key={n}
                aria-pressed={pct === n}
                onClick={() => selectPct(pct === n ? 0 : n)}
              >
                {n === 1 ? "On sale" : n + "%+"}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div
        className={styles.foot}
        role="group"
        aria-label="Filter actions"
        onTouchStart={(event) => {
          const point = event.touches[0];
          const button =
            event.target instanceof Element
              ? event.target.closest("button")
              : null;
          footerTap.current =
            event.touches.length === 1 && button && !button.disabled
              ? { button, x: point.clientX, y: point.clientY }
              : null;
        }}
        onTouchMove={(event) => {
          const tap = footerTap.current,
            point = event.touches[0];
          if (
            tap &&
            (event.touches.length !== 1 ||
              Math.hypot(point.clientX - tap.x, point.clientY - tap.y) > 10)
          )
            footerTap.current = null;
        }}
        onTouchCancel={() => {
          footerTap.current = null;
        }}
        onTouchEnd={(event) => {
          const tap = footerTap.current;
          footerTap.current = null;
          const point = event.changedTouches[0];
          if (
            !tap ||
            !point ||
            !event.cancelable ||
            event.touches.length ||
            !tap.button.contains(
              document.elementFromPoint(point.clientX, point.clientY),
            )
          )
            return;
          // A quick tap after dragging can lose its compatibility click on mobile.
          // Dispatch one activation and cancel the browser's deferred click.
          event.preventDefault();
          tap.button.click();
        }}
      >
        <button type="button" className={styles.clear} onClick={reset}>
          <RotateCcw size={14} />
          Clear all filters
        </button>
        <button
          type="button"
          className={styles.apply}
          disabled={s.apply.disabled}
          onClick={() => s.apply.click()}
        >
          <span aria-live="polite">{applyLabel}</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
