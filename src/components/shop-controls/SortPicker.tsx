import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowDownNarrowWide,
  ArrowUpNarrowWide,
  Check,
  ChevronDown,
  Clock3,
  Flower2,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { choices, setField } from "./catalog-bridge";
import { sortOrders, type ExtraSort } from "./extra-sort";
import styles from "./shop-controls.module.css";

function sortIcon(text: string) {
  const v = text.toLowerCase();
  if (/new|recent|latest/.test(v)) return Clock3;
  if (/best|popular|sell/.test(v)) return TrendingUp;
  if (/high.*low|desc|highest/.test(v)) return ArrowDownNarrowWide;
  if (/low.*high|asc|lowest/.test(v)) return ArrowUpNarrowWide;
  return /feature/.test(v) ? Sparkles : Flower2;
}
export function SortPicker({
  field,
  after,
  extended,
  extraSort,
  chooseExtra,
}: {
  field: HTMLSelectElement;
  after: () => void;
  extended: boolean;
  extraSort: ExtraSort | null;
  chooseExtra: (v: ExtraSort | null) => void;
}) {
  const [open, setOpen] = useState(false),
    [pos, setPos] = useState({ top: 0, left: 0, width: 220, height: 340 });
  const trigger = useRef<HTMLButtonElement>(null),
    menu = useRef<HTMLDivElement>(null),
    id = useId();
  const opts: { value: string; label: string; extra?: ExtraSort }[] = choices(
    field,
  ).filter((o) => !o.disabled);
  if (extended)
    for (const option of sortOrders) {
      if (
        !opts.some(
          (o) => option.match.test(o.label) || option.match.test(o.value),
        )
      )
        opts.push({
          value: "gh-order-" + option.key,
          label: option.label,
          extra: option.key,
        });
    }
  const current = extraSort ? "gh-order-" + extraSort : field.value;
  const selected = opts.find((o) => o.value === current) ?? opts[0];
  const initial = useRef<number | undefined>(undefined);
  function close(focus = false) {
    setOpen(false);
    if (focus) trigger.current?.focus();
  }
  useLayoutEffect(() => {
    if (!open) return;
    function place() {
      const a = trigger.current?.getBoundingClientRect();
      if (!a) return;
      const width = Math.min(Math.max(226, a.width), window.innerWidth - 20);
      const down = window.innerHeight - a.bottom - 14,
        up = a.top - 14,
        above = down < Math.min(opts.length * 46 + 14, 300) && up > down;
      const height = Math.max(45, Math.min(340, above ? up : down));
      setPos({
        width,
        height,
        left: Math.max(
          10,
          Math.min(a.right - width, window.innerWidth - width - 10),
        ),
        top: above
          ? Math.max(
              7,
              a.top -
                6 -
                Math.min(
                  height,
                  menu.current?.scrollHeight || opts.length * 46 + 12,
                ),
            )
          : a.bottom + 6,
      });
    }
    place();
    const buttons = menu.current?.querySelectorAll<HTMLButtonElement>("button");
    const index =
      initial.current ??
      Math.max(
        0,
        opts.findIndex((o) => o.value === current),
      );
    initial.current = undefined;
    buttons?.[index]?.focus({ preventScroll: true });
    buttons?.[index]?.scrollIntoView({ block: "nearest" });
    const onScroll = (e: Event) => {
      if (!menu.current?.contains(e.target as Node)) place();
    };
    window.addEventListener("resize", place);
    document.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("resize", place);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, [open, field, opts.length]);
  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) {
      if (
        !menu.current?.contains(e.target as Node) &&
        !trigger.current?.contains(e.target as Node)
      )
        close();
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    const rows = Array.from(
        menu.current?.querySelectorAll<HTMLButtonElement>("button") || [],
      ),
      i = rows.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "Tab") {
      trigger.current?.focus();
      setOpen(false);
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      close(true);
      return;
    }
    let next = i;
    if (e.key === "ArrowDown") next = (i + 1) % rows.length;
    else if (e.key === "ArrowUp") next = (i - 1 + rows.length) % rows.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = rows.length - 1;
    else if (e.key.length === 1 && e.key !== " ") {
      const n = opts.findIndex((o) =>
        o.label.toLowerCase().startsWith(e.key.toLowerCase()),
      );
      if (n < 0) return;
      next = n;
    } else return;
    e.preventDefault();
    rows[next]?.focus();
  }
  if (!selected) return null;
  return (
    <>
      <button
        type="button"
        ref={trigger}
        className={styles.sortTrigger}
        aria-label={"Sort by " + selected.label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            initial.current = e.key === "ArrowUp" ? opts.length - 1 : undefined;
            setOpen(true);
          }
        }}
      >
        <span>Sort by</span>
        <b>{selected.label}</b>
        <ChevronDown size={15} />
      </button>
      {open &&
        createPortal(
          <div
            id={id}
            ref={menu}
            role="menu"
            aria-label="Sort flowers"
            data-gh-sort-menu=""
            className={styles.menu}
            style={{
              left: pos.left,
              top: pos.top,
              width: pos.width,
              maxHeight: pos.height,
            }}
            onKeyDown={keys}
          >
            {opts.map((o) => {
              const Icon = sortIcon(o.label);
              return (
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={current === o.value}
                  key={o.value}
                  tabIndex={-1}
                  onClick={() => {
                    chooseExtra(o.extra ?? null);
                    if (!o.extra) setField(field, o.value);
                    after();
                    close(true);
                  }}
                >
                  <Icon size={17} />
                  <span>{o.label}</span>
                  {current === o.value && <Check size={15} />}
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </>
  );
}
