import {
  useRef,
  useState,
  useEffect,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { PriceGarden } from "./PriceGarden";
import styles from "./shop-controls.module.css";
export const rupees = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
type End = "low" | "high";
function Amount({
  label,
  value,
  min,
  max,
  change,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  change: (v: number) => void;
}) {
  const [text, setText] = useState(String(value)),
    editing = useRef(false);
  useEffect(() => {
    if (!editing.current) setText(String(value));
  }, [value]);
  function commit() {
    editing.current = false;
    const n = text.trim() === "" ? value : Number(text);
    const bounded = Number.isFinite(n)
      ? Math.max(min, Math.min(max, Math.round(n)))
      : value;
    setText(String(bounded));
    change(bounded);
  }
  return (
    <label className={styles.amount}>
      <span>{label}</span>
      <span>
        <i aria-hidden>₹</i>
        <input
          aria-label={label + " price in rupees"}
          inputMode="numeric"
          type="text"
          value={text}
          onFocus={() => {
            editing.current = true;
          }}
          onChange={(e) => setText(e.target.value.replace(/[^\d]/g, ""))}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
        />
      </span>
    </label>
  );
}
export function PriceRange({
  low,
  high,
  max,
  change,
}: {
  low: number;
  high: number;
  max: number;
  change: (which: End, value: number) => void;
}) {
  const rail = useRef<HTMLDivElement>(null),
    dragging = useRef<{
      end: End | "split";
      x: number;
      y: number;
      horizontal: boolean;
      pointerId: number;
    } | null>(null);
  function pos(e: PointerEvent<HTMLDivElement>) {
    const r = rail.current!.getBoundingClientRect();
    return Math.max(
      0,
      Math.min(max, Math.round(((e.clientX - r.left) * max) / (r.width || 1))),
    );
  }
  function set(which: End, n: number) {
    change(which, which === "low" ? Math.min(n, high) : Math.max(n, low));
  }
  const pct = (x: number) => (100 * x) / (max || 1);
  return (
    <fieldset className={styles.group}>
      <legend>Price range</legend>
      <div className={styles.rangeFields}>
        <Amount
          label="Minimum"
          min={0}
          max={high}
          value={low}
          change={(v) => set("low", v)}
        />
        <span aria-hidden>–</span>
        <Amount
          label="Maximum"
          min={low}
          max={max}
          value={high}
          change={(v) => set("high", v)}
        />
      </div>
      <PriceGarden low={low} high={high} max={max} />
      <div
        className={styles.range}
        style={
          { "--lo": pct(low) + "%", "--hi": pct(high) + "%" } as CSSProperties
        }
      >
        <div className={styles.rail} ref={rail}>
          <i />
        </div>
        <div
          className={styles.dragzone}
          aria-hidden="true"
          onPointerDown={(e) => {
            if (e.button !== 0 || !e.isPrimary || !max) return;
            const n = pos(e);
            const end =
              low === high && Math.abs(n - low) < max * 0.015
                ? "split"
                : low === high
                  ? n < low
                    ? "low"
                    : "high"
                  : Math.abs(n - low) <= Math.abs(n - high)
                    ? "low"
                    : "high";
            dragging.current = {
              end,
              x: e.clientX,
              y: e.clientY,
              horizontal: false,
              pointerId: e.pointerId,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const drag = dragging.current;
            if (!drag || drag.pointerId !== e.pointerId) return;
            if (!drag.horizontal) {
              const dx = Math.abs(e.clientX - drag.x),
                dy = Math.abs(e.clientY - drag.y);
              if (Math.max(dx, dy) < 3) return;
              if (dy > dx) {
                dragging.current = null;
                return;
              }
              drag.horizontal = true;
            }
            const n = pos(e);
            if (drag.end === "split") {
              if (n === low) return;
              drag.end = n < low ? "low" : "high";
            }
            set(drag.end, n);
          }}
          onPointerUp={(e) => {
            const drag = dragging.current;
            if (drag && drag.pointerId === e.pointerId && drag.end !== "split")
              set(drag.end, pos(e));
            dragging.current = null;
          }}
          onPointerCancel={() => {
            dragging.current = null;
          }}
          onLostPointerCapture={() => {
            dragging.current = null;
          }}
        />
        {(["low", "high"] as const).map((which) => {
          const value = which === "low" ? low : high;
          return (
            <input
              key={which}
              className={styles.slider}
              type="range"
              min="0"
              max={max || 1}
              step="1"
              disabled={!max}
              value={value}
              aria-label={which === "low" ? "Minimum price" : "Maximum price"}
              aria-valuemin={which === "low" ? 0 : low}
              aria-valuemax={which === "low" ? high : max}
              aria-valuetext={rupees(value)}
              onChange={(e) => set(which, Number(e.target.value))}
              onKeyDown={(e) => {
                if (e.key === "Home" || e.key === "End") {
                  e.preventDefault();
                  set(
                    which,
                    e.key === "Home"
                      ? which === "low"
                        ? 0
                        : low
                      : which === "low"
                        ? high
                        : max,
                  );
                }
              }}
            />
          );
        })}
      </div>
    </fieldset>
  );
}
