"use client";
import { useLayoutEffect, useEffect, useRef, useState } from "react";
import { readShopLimit, saveShopLimit } from "./ScrollMemory";
import { Search, SlidersHorizontal, X } from "lucide-react";
import {
  categories,
  collections,
  collectionProducts,
  discount,
  occasions,
  type Product,
} from "@/lib/model";
import { Crumbs, Empty, ProductCard, Field } from "./common";
const defaults = {
  category: "",
  occasion: "",
  collection: "",
  search: "",
  sort: "Featured",
  min: "",
  max: "",
  availability: "",
  off: "",
};
type Filters = typeof defaults;
function GlobalHookCatalogWithOriginalControls({
  products,
  initial,
  categoryOptions = [],
  occasionOptions = [],
  categoryArtwork,
}: {
  products: Product[];
  initial: Partial<Filters>;
  categoryOptions?: string[];
  occasionOptions?: string[];
  categoryArtwork?: { phoneImage?: string; desktopImage?: string; description?: string };
}) {
  const globalHookOrder = useCatalogOrder();

  const [f, set] = useState<Filters>({ ...defaults, ...initial }),
    [limit, setLimit] = useState(12);
  const dialog = useRef<HTMLDialogElement>(null);
  const visibleCategories = [...new Set([...categoryOptions, ...products.map(p => p.category)])].sort((a,b) => a.localeCompare(b));
  const visibleOccasions = [...new Set([...occasionOptions, ...products.flatMap(p => p.occasions)])].sort((a,b) => a.localeCompare(b));
  useLayoutEffect(() => { setLimit(readShopLimit()); }, [initial]);
  function update(next: Filters) {
    set(next);
    setLimit(12);
    const q = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v && v !== defaults[k as keyof Filters]) q.set(k, v);
    });
    history.replaceState(null, "", "/shop" + (q.size ? "?" + q : ""));
    saveShopLimit(12);
  }
  function change(k: keyof Filters, v: string) {
    update({ ...f, [k]: v });
  }
  useEffect(() => {
    const read = () => {
      const p = new URLSearchParams(location.search),
        v = { ...defaults };
      for (const k of Object.keys(v) as (keyof Filters)[])
        v[k] = p.get(k) ?? defaults[k];
      set(v);
      setLimit(readShopLimit());
    };
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  let list = collectionProducts(products, f.collection).filter(
    (p) =>
      (!f.category || String(p.category || "").trim().toLowerCase() === f.category.trim().toLowerCase()) &&
      (!f.occasion || p.occasions.some(o => String(o).trim().toLowerCase() === f.occasion.trim().toLowerCase())) &&
      (!f.availability || p.availability === f.availability) &&
      (!f.min || p.price >= Number(f.min)) &&
      (!f.max || p.price <= Number(f.max)) &&
      (!f.off || discount(p) >= Number(f.off)) &&
      (!f.search ||
        [p.name, p.category, p.flower, p.color, p.description]
          .join(" ")
          .toLowerCase()
          .includes(f.search.trim().toLowerCase())),
  );
  if (f.sort === "Newest") list = list.sort((a, b) => b.created - a.created);
  if (f.sort === "Price: low to high")
    list = list.sort((a, b) => a.price - b.price);
  if (f.sort === "Price: high to low")
    list = list.sort((a, b) => b.price - a.price);
  if (f.sort === "Bestselling")
    list = list.sort((a, b) => b.sales - a.sales || a.featured - b.featured);
  const active = (
    ["occasion", "collection", "availability", "off", "min", "max"] as const
  ).filter((k) => f[k]);
  return (
    <div className="container shop-page">
      <Crumbs items={[{ name: "Shop" }]} />
      <div className="shop-intro">
        <div>
          <p className="eyebrow">The flower shop</p>
          <h1>{f.category || f.occasion || f.collection || "All flowers"}</h1>
          <p>{categoryArtwork?.description || "Hand-shaped stems, thoughtfully gathered."}</p>
        </div>
        {categoryArtwork?.phoneImage || categoryArtwork?.desktopImage ? <picture><source media="(max-width: 700px)" srcSet={categoryArtwork.phoneImage || categoryArtwork.desktopImage}/><img src={categoryArtwork.desktopImage || categoryArtwork.phoneImage} alt="" /></picture> : <img src="/images/hero/daisy-pink.webp" alt="" />}
      </div>
      <div className="tabbar cat-tabs">
        <button
          aria-pressed={!f.category}
          className={!f.category ? "on" : ""}
          onClick={() => change("category", "")}
        >
          All flowers
        </button>
        {(visibleCategories.length ? visibleCategories : [...categories]).map((c) => (
          <button
            key={c}
            aria-pressed={f.category === c}
            className={f.category === c ? "on" : ""}
            onClick={() => change("category", c)}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="shop-tools">
        <label className="searchbox">
          <Search size={18} />
          <input
            aria-label="Search flowers"
            type="search"
            placeholder="Search flowers, colours or styles"
            value={f.search}
            onChange={(e) => change("search", e.target.value)}
          />
        </label>
        <button
          className="filter-btn"
          onClick={() => dialog.current?.showModal()}
        >
          <SlidersHorizontal size={17} />
          Filters{active.length > 0 && " (" + active.length + ")"}
        </button>
        <label className="sort">
          <span>Sort by</span>
          <select
            aria-label="Sort products"
            value={f.sort}
            onChange={(e) => change("sort", e.target.value)}
          >
            {[
              "Featured",
              "Newest",
              "Price: low to high",
              "Price: high to low",
              "Bestselling",
            ].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      {active.length > 0 && (
        <div className="chips">
          {active.map((k) => (
            <button key={k} onClick={() => change(k, "")}>
              {k === "off"
                ? f[k] + "% off or more"
                : k === "min"
                  ? "From ₹" + f[k]
                  : k === "max"
                    ? "Up to ₹" + f[k]
                    : f[k]}{" "}
              <X size={13} />
            </button>
          ))}
          <button className="text-link" onClick={() => update({ ...defaults })}>
            Clear all
          </button>
        </div>
      )}
      <p className="result-count" role="status">
        {list.length} {list.length === 1 ? "piece" : "pieces"}
      </p>
      {list.length ? (
        <>
          <div className="product-grid">
            {orderShopResults(list, globalHookOrder).slice(0, limit).map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
          {limit < list.length && (
            <div className="load-more">
              <p>
                Showing {Math.min(limit, list.length)} of {list.length} pieces
              </p>
              <button
                className="btn outline"
                onClick={() => { saveShopLimit(limit + 12); setLimit(limit + 12); }}
              >
                Load more flowers
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <Empty title="No flowers match this selection">
            Try a different colour, price range or occasion.
          </Empty>
          <div className="center">
            <button
              className="btn outline"
              onClick={() => update({ ...defaults })}
            >
              Reset filters
            </button>
          </div>
        </>
      )}
      <dialog
        className="filter-dialog"
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) {
            const a = dialog.current.getBoundingClientRect();
            if (
              e.clientX < a.left ||
              e.clientX > a.right ||
              e.clientY < a.top ||
              e.clientY > a.bottom
            )
              dialog.current.close();
          }
        }}
      >
        <div className="modal-head">
          <h2>Refine the collection</h2>
          <button
            className="round"
            aria-label="Close filters"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className="form-grid">
          {(
            [
              ["occasion", "Occasion", visibleOccasions],
              ["collection", "Collection", collections],
              ["availability", "Availability", ["Made to order", "By request"]],
            ] as const
          ).map(([k, label, opts]) => (
            <Field key={k} label={label} wide>
              <select value={f[k]} onChange={(e) => change(k, e.target.value)}>
                <option value="">All</option>
                {opts.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </Field>
          ))}
          <Field label="Minimum price (₹)">
            <input
              type="number"
              min="0"
              value={f.min}
              onChange={(e) => change("min", e.target.value)}
              placeholder="0"
            />
          </Field>
          <Field label="Maximum price (₹)">
            <input
              type="number"
              min="0"
              value={f.max}
              onChange={(e) => change("max", e.target.value)}
              placeholder="Any"
            />
          </Field>
          <Field label="Discount" wide>
            <select
              value={f.off}
              onChange={(e) => change("off", e.target.value)}
            >
              <option value="">All discounts</option>
              {[10, 15, 20, 25].map((n) => (
                <option key={n} value={n}>
                  {n}% off or more
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="form-actions">
          <button
            className="text-link"
            onClick={() =>
              update({ ...defaults, category: f.category, search: f.search })
            }
          >
            Clear filters
          </button>
          <button className="btn solid" onClick={() => dialog.current?.close()}>
            Show {list.length} pieces
          </button>
        </div>
      </dialog>
    </div>
  );
}

import { ShopControlLayer } from "./shop-controls/ShopControlLayer";
import { orderShopResults, useCatalogOrder } from "./shop-controls/extra-sort";

export function Catalog(props: Parameters<typeof GlobalHookCatalogWithOriginalControls>[0]) {
  return (
    <ShopControlLayer extendedSort products={props.products} renderCatalog={products => (
      <GlobalHookCatalogWithOriginalControls {...props} products={products} />
    )} />
  );
}
