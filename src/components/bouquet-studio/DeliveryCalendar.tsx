"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { inIndiaToday } from "@/lib/model";
import s from "./studio.module.css";
const fmt = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { ...opts, timeZone: "UTC" });
const long = fmt({
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }),
  monthName = fmt({ month: "long", year: "numeric" });
const stamp = (key: string) => new Date(key + "T12:00:00Z");
const keyOf = (d: Date) => d.toISOString().slice(0, 10);
function offset(key: string, days: number) {
  const d = stamp(key);
  d.setUTCDate(d.getUTCDate() + days);
  return keyOf(d);
}
function shiftMonth(key: string, delta: number) {
  const d = stamp(key),
    day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + delta);
  const end = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
  ).getUTCDate();
  d.setUTCDate(Math.min(day, end));
  return keyOf(d);
}
export function displayDate(key: string) {
  return key ? long.format(stamp(key)) : "Choose a date";
}
export function DeliveryCalendar({
  value,
  change,
  label = "Preferred delivery date",
  optional = false,
}: {
  value: string;
  change: (key: string) => void;
  label?: string;
  optional?: boolean;
}) {
  const today = inIndiaToday(),
    id = useId(),
    [open, setOpen] = useState(false),
    [cursor, setCursor] = useState(value || today);
  const wrap = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    focusDay = useRef(false);
  const first = cursor.slice(0, 7) + "-01",
    days = new Date(
      Date.UTC(Number(first.slice(0, 4)), Number(first.slice(5, 7)), 0),
    ).getUTCDate();
  const leading = (stamp(first).getUTCDay() + 6) % 7;
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  function choose(key: string) {
    change(key);
    close();
  }
  function move(next: string, focus: boolean) {
    focusDay.current = focus;
    setCursor(next < today ? today : next);
  }
  useEffect(() => {
    if (open && focusDay.current) {
      wrap.current
        ?.querySelector<HTMLButtonElement>('[data-day="' + cursor + '"]')
        ?.focus({ preventScroll: true });
      focusDay.current = false;
    }
  }, [open, cursor]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  function keys(e: KeyboardEvent<HTMLButtonElement>, key: string) {
    const wd = (stamp(key).getUTCDay() + 6) % 7;
    const offsets: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -wd,
      End: 6 - wd,
    };
    const next =
      e.key in offsets
        ? offset(key, offsets[e.key])
        : e.key === "PageUp"
          ? shiftMonth(key, -1)
          : e.key === "PageDown"
            ? shiftMonth(key, 1)
            : null;
    if (next) {
      e.preventDefault();
      move(next, true);
    }
  }
  return (
    <div
      className={s.dateField}
      ref={wrap}
      onBlur={(e) => {
        if (
          e.relatedTarget &&
          !e.currentTarget.contains(e.relatedTarget as Node)
        )
          setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          close();
        }
      }}
    >
      <strong id={id + "-label"}>{label}{optional && " (optional)"}</strong>
      <button
        ref={trigger}
        id={id + "-button"}
        type="button"
        className={s.dateTrigger}
        aria-labelledby={id + "-label " + id + "-value"}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => {
          if (open) {
            setOpen(false);
            return;
          }
          move(value || today, true);
          setOpen(true);
        }}
      >
        <CalendarDays size={17} />
        <span id={id + "-value"}>
          {value
            ? fmt({ day: "numeric", month: "short", year: "numeric" }).format(
                stamp(value),
              )
            : "Choose a date"}
        </span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <div
          className={s.calendar}
          id={id}
          role="group"
          aria-label="Choose delivery date"
        >
          <div className={s.monthBar}>
            <button
              type="button"
              aria-label="Previous month"
              disabled={first.slice(0, 7) <= today.slice(0, 7)}
              onClick={() => move(shiftMonth(cursor, -1), false)}
            >
              <ChevronLeft size={17} />
            </button>
            <strong aria-live="polite">{monthName.format(stamp(first))}</strong>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => move(shiftMonth(cursor, 1), false)}
            >
              <ChevronRight size={17} />
            </button>
          </div>
          <div className={s.dayGrid}>
            {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
              <small aria-hidden="true" key={d}>
                {d}
              </small>
            ))}
            {Array.from({ length: leading }, (_, i) => (
              <span key={"pad" + i} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const key = first.slice(0, 8) + String(i + 1).padStart(2, "0");
              return (
                <button
                  type="button"
                  key={key}
                  data-day={key}
                  tabIndex={key === cursor ? 0 : -1}
                  aria-label={displayDate(key)}
                  aria-pressed={key === value}
                  aria-current={key === today ? "date" : undefined}
                  disabled={key < today}
                  onKeyDown={(e) => keys(e, key)}
                  onClick={() => choose(key)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className={s.todayButton}
            onClick={() => choose(today)}
          >
            Choose today
          </button>
          {optional && value && (
            <button type="button" className={s.todayButton} onClick={() => choose("")}>Clear date</button>
          )}
        </div>
      )}
    </div>
  );
}
