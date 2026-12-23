"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  findShopControls,
  neutral,
  setField,
  valueSnapshot,
  type Sheet,
} from "./catalog-bridge";
import { FilterPanel } from "./FilterPanel";
import { CatalogOrder, type ExtraSort } from "./extra-sort";
import { SortPicker } from "./SortPicker";
import styles from "./shop-controls.module.css";

type Slot = { host: HTMLElement; dispose: () => void };
type View = {
  sheet: Sheet | null;
  sort: HTMLSelectElement | null;
  sheetHost: HTMLElement | null;
  sortHost: HTMLElement | null;
  key: string;
};
const blank: View = {
  sheet: null,
  sort: null,
  sheetHost: null,
  sortHost: null,
  key: "",
};
function makePanel(panel: HTMLElement): Slot {
  const host = document.createElement("div");
  host.dataset.ghToolsHost = "filters";
  host.className = styles.sheetHost;
  const fullHeight =
    panel.getBoundingClientRect().height >= window.innerHeight * 0.89;
  if (fullHeight) panel.dataset.ghTallPanel = "";
  panel.appendChild(host);
  panel.dataset.ghFilterSurface = "";
  // Site overlays can reserve room for navigation or use a smaller, clipped dialog.
  // Size the sheet to the visible opening so that only its middle row scrolls.
  const containers: HTMLElement[] = [];
  for (
    let a = panel.parentElement;
    a && a !== document.body;
    a = a.parentElement
  ) {
    const css = getComputedStyle(a);
    if (
      css.position === "fixed" ||
      /hidden|clip|auto|scroll/.test(css.overflowY)
    )
      containers.push(a);
  }
  const viewport = window.visualViewport;
  const fit = () => {
    let top = viewport?.offsetTop ?? 0,
      bottom = top + (viewport?.height ?? window.innerHeight);
    for (const el of containers) {
      const rect = el.getBoundingClientRect(),
        css = getComputedStyle(el);
      if (!el.clientHeight) continue;
      const start = rect.top + el.clientTop;
      top = Math.max(top, start + (parseFloat(css.paddingTop) || 0));
      bottom = Math.min(
        bottom,
        start + el.clientHeight - (parseFloat(css.paddingBottom) || 0),
      );
    }
    const css = getComputedStyle(panel);
    if (
      (css.position === "fixed" || css.position === "absolute") &&
      css.top !== "auto" &&
      css.bottom === "auto"
    )
      top = Math.max(top, panel.getBoundingClientRect().top);
    const limit = Math.floor(Math.max(0, bottom - top)) + "px";
    if (panel.style.getPropertyValue("--gh-panel-limit") !== limit)
      panel.style.setProperty("--gh-panel-limit", limit);
  };
  const observer = new ResizeObserver(fit);
  containers.forEach((el) => observer.observe(el));
  window.addEventListener("resize", fit);
  viewport?.addEventListener("resize", fit);
  viewport?.addEventListener("scroll", fit);
  fit();
  return {
    host,
    dispose: () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
      panel.style.removeProperty("--gh-panel-limit");
      delete panel.dataset.ghFilterSurface;
      delete panel.dataset.ghTallPanel;
      host.remove();
    },
  };
}
function makeSort(field: HTMLSelectElement): Slot {
  const wrapper = field.closest("label") || field,
    host = document.createElement("div");
  host.dataset.ghToolsHost = "sort";
  host.className = styles.sortHost;
  wrapper.insertAdjacentElement("afterend", host);
  const hide = new Set<HTMLElement>([
    wrapper,
    ...Array.from(field.labels || []),
  ]);
  hide.forEach((el) => {
    el.dataset.ghSortSource = "";
  });
  return {
    host,
    dispose: () => {
      hide.forEach((el) => {
        delete el.dataset.ghSortSource;
      });
      host.remove();
    },
  };
}
function same(a: View, b: View) {
  return (
    a.key === b.key &&
    a.sort === b.sort &&
    a.sheetHost === b.sheetHost &&
    a.sortHost === b.sortHost &&
    a.sheet?.apply === b.sheet?.apply &&
    a.sheet?.occasion === b.sheet?.occasion &&
    a.sheet?.collection === b.sheet?.collection &&
    a.sheet?.low === b.sheet?.low &&
    a.sheet?.high === b.sheet?.high &&
    a.sheet?.discount === b.sheet?.discount &&
    a.sheet?.availability === b.sheet?.availability &&
    a.sheet?.clear === b.sheet?.clear &&
    a.sheet?.close === b.sheet?.close
  );
}

export function ShopControlLayer<
  P extends { price: number; original: number },
>({
  products,
  renderCatalog,
  extendedSort = false,
}: {
  products: P[];
  renderCatalog: (items: P[]) => ReactNode;
  extendedSort?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null),
    scan = useRef<() => void>(() => {});
  const [view, setView] = useState(blank),
    [extra, setExtra] = useState(0);
  const [extraSort, setExtraSort] = useState<ExtraSort | null>(null);
  const after = useCallback(() => scan.current(), []);
  const filtered = useMemo(
    () =>
      extra === 0
        ? extraSort
          ? products.slice()
          : products
        : products.filter(
            (p) =>
              p.original > 0 &&
              Math.round((1 - p.price / p.original) * 100) >= extra,
          ),
    [products, extra, extraSort],
  );
  const max = useMemo(
    () =>
      Math.ceil(
        products.reduce(
          (highest, item) =>
            Number.isFinite(item.price)
              ? Math.max(highest, item.price)
              : highest,
          0,
        ),
      ),
    [products],
  );
  useLayoutEffect(() => {
    const shop = root.current!;
    let live = true,
      raf = 0,
      last = blank,
      sortSlot: Slot | null = null,
      panelSlot: Slot | null = null;
    let previousFocus: HTMLElement | null = null;
    let opener: HTMLButtonElement | null = null;
    function sync() {
      if (!live) return;
      if (!opener?.isConnected) {
        opener =
          Array.from(shop.querySelectorAll<HTMLButtonElement>("button")).find(
            (b) =>
              !b.closest("[data-gh-tools-host]") &&
              /^(open )?filters?\b/i.test(
                (b.getAttribute("aria-label") || b.textContent || "").trim(),
              ),
          ) || null;
        if (opener) opener.dataset.ghFilterOpener = "";
      }
      const { sheet, sort } = findShopControls(shop);
      if (
        sheet?.panel !== last.sheet?.panel ||
        (panelSlot && !panelSlot.host.isConnected)
      ) {
        panelSlot?.dispose();
        panelSlot = sheet ? makePanel(sheet.panel) : null;
        if (
          !sheet &&
          previousFocus?.isConnected &&
          !previousFocus.closest("[hidden]")
        ) {
          previousFocus.focus({ preventScroll: true });
          previousFocus = null;
        }
      }
      if (sort !== last.sort || (sortSlot && !sortSlot.host.isConnected)) {
        sortSlot?.dispose();
        sortSlot = sort ? makeSort(sort) : null;
      }
      const availability = sheet?.availability;
      if (availability && availability.value !== neutral(availability))
        queueMicrotask(() => {
          if (live && availability.isConnected)
            setField(availability, neutral(availability));
        });
      const value: View = {
        sheet,
        sort,
        sheetHost: panelSlot?.host || null,
        sortHost: sortSlot?.host || null,
        key: valueSnapshot(sheet, sort),
      };
      if (!same(value, last)) {
        last = value;
        setView(value);
      }
    }
    function queue() {
      if (live && !raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          sync();
        });
    }
    function onClick(e: Event) {
      const element =
        e.target instanceof Element
          ? e.target.closest<HTMLButtonElement>("button")
          : null;
      if (
        element &&
        shop.contains(element) &&
        !element.closest("[data-gh-tools-host]")
      ) {
        const label = (
          element.getAttribute("aria-label") ||
          element.textContent ||
          ""
        ).trim();
        if (!last.sheet && /^(open )?filters?\b/i.test(label))
          previousFocus = element;
        if (/^(clear|reset)\s+(all\s+)?filters/i.test(label)) setExtra(0);
      }
      queue();
    }
    const observer = new MutationObserver((records) => {
      if (
        records.some((r) => {
          const el =
            r.target instanceof Element ? r.target : r.target.parentElement;
          return el && !el.closest("[data-gh-tools-host],[data-gh-sort-menu]");
        })
      )
        queue();
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        "class",
        "value",
        "selected",
        "disabled",
        "aria-hidden",
        "hidden",
        "open",
      ],
    });
    scan.current = sync;
    sync();
    document.addEventListener("click", onClick, true);
    document.addEventListener("change", queue, true);
    document.addEventListener("input", queue, true);
    document.addEventListener("transitionend", queue, true);
    window.addEventListener("resize", queue);
    return () => {
      live = false;
      scan.current = () => {};
      cancelAnimationFrame(raf);
      observer.disconnect();
      if (opener) delete opener.dataset.ghFilterOpener;
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("change", queue, true);
      document.removeEventListener("input", queue, true);
      document.removeEventListener("transitionend", queue, true);
      window.removeEventListener("resize", queue);
      sortSlot?.dispose();
      panelSlot?.dispose();
    };
  }, []);
  useEffect(after, [after, extra, products]);
  return (
    <div ref={root} className={styles.scope}>
      <CatalogOrder.Provider value={extraSort}>
        {renderCatalog(filtered)}
      </CatalogOrder.Provider>
      {view.sheet &&
        view.sheetHost &&
        createPortal(
          <FilterPanel
            sheet={view.sheet}
            max={max}
            extra={extra}
            setExtra={setExtra}
            after={after}
          />,
          view.sheetHost,
        )}
      {view.sort &&
        view.sortHost &&
        createPortal(
          <SortPicker
            field={view.sort}
            after={after}
            extended={extendedSort}
            extraSort={extraSort}
            chooseExtra={setExtraSort}
          />,
          view.sortHost,
        )}
    </div>
  );
}
