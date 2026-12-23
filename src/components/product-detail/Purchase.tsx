"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowUpRight, Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import type { Product } from "@/lib/model";
import { useShop } from "@/components/store";
import styles from "./detail.module.css";

export function Purchase({ product }: { product: Product }) {
  const { ready, add, wish, data } = useShop();
  const [qty, setQty] = useState(1),
    [busy, setBusy] = useState(false),
    [added, setAdded] = useState(false);
  const guard = useRef(false);
  const saved = data.wishlist.includes(product.id);
  function change(n: number) {
    setQty(n);
    setAdded(false);
  }
  async function put() {
    if (!ready || guard.current) return;
    guard.current = true;
    setBusy(true);
    try {
      setAdded(await add(product.id, qty));
    } finally {
      guard.current = false;
      setBusy(false);
    }
  }
  return (
    <div className={styles.purchase}>
      <div className={styles.buyTools}>
        {product.availability !== "By request" && (
          <div className={styles.qty}>
            <span>Quantity</span>
            <div>
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={qty <= 1 || busy}
                onClick={() => change(qty - 1)}
              >
                <Minus size={15} />
              </button>
              <output aria-live="polite">{qty}</output>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={qty >= 20 || busy}
                onClick={() => change(qty + 1)}
              >
                <Plus size={15} />
              </button>
            </div>
          </div>
        )}
        <button
          type="button"
          className={styles.save}
          aria-pressed={saved}
          disabled={!ready}
          aria-label={(saved ? "Remove from" : "Save to") + " wishlist"}
          onClick={() => void wish(product.id)}
        >
          <Heart size={17} fill={saved ? "currentColor" : "none"} />
          <span>{saved ? "Saved" : "Save"}</span>
        </button>
      </div>
      {product.availability === "By request" ? (
        <Link
          href={"/custom?piece=" + encodeURIComponent(product.id)}
          className={styles.primary}
        >
          Request this flower <ArrowUpRight size={18} />
        </Link>
      ) : (
        <div className={styles.buyActions}>
          <button
            type="button"
            className={styles.secondary}
            disabled={!ready || busy}
            onClick={put}
          >
            <ShoppingBag size={17} />
            {busy ? "Adding…" : "Add to cart"}
          </button>
          <Link
            className={styles.primary}
            href={
              "/checkout?buy=" + encodeURIComponent(product.id) + "&qty=" + qty
            }
          >
            Buy now <ArrowUpRight size={18} />
          </Link>
        </div>
      )}
      {added && (
        <p className={styles.added} role="status">
          Added to your cart. <Link href="/cart">View cart</Link>
        </p>
      )}
    </div>
  );
}
