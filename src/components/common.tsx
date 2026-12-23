"use client";
import Link from "next/link";
import { Heart, Minus, Plus, Flower2 } from "lucide-react";
import { useState } from "react";
import { discount, money, type Product } from "@/lib/model";
import { useShop } from "./store";
export function Price({
  p,
  large = false,
}: {
  p: { price: number; original: number };
  large?: boolean;
}) {
  return (
    <span className={"prices " + (large ? "large" : "")}>
      <strong>{money(p.price)}</strong>
      {p.original > p.price && <del>{money(p.original)}</del>}
    </span>
  );
}
function CardCartControl({ product }: { product: Product }) {
  const { data, ready, add, mutate, notify } = useShop();
  const [busy, setBusy] = useState(false);
  const quantity = data.cart.find(item => item.id === product.id)?.qty ?? 0;

  async function change(step: 1 | -1) {
    setBusy(true);
    try {
      if (quantity === 0) {
        await add(product.id);
      } else {
        await mutate("cart", { id: product.id, qty: 1, mode: step > 0 ? "add" : "subtract" });
      }
    } catch (error) {
      notify((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (product.availability === "By request") {
    return <Link className="tgh-add" href={"/custom?piece=" + encodeURIComponent(product.name)}>
      Request piece
    </Link>;
  }
  if (!quantity) {
    return <button type="button" className="tgh-add" disabled={!ready || busy}
      aria-label={`Add ${product.name} to cart`} onClick={() => void change(1)}>
      {busy ? "Adding…" : "Add to cart"}
    </button>;
  }
  return <div className="tgh-quantity" role="group" aria-label={`Cart quantity for ${product.name}`}>
    <button type="button" disabled={busy} aria-label={`Decrease quantity of ${product.name}`}
      onClick={() => void change(-1)}><Minus size={16} aria-hidden /></button>
    <span aria-live="polite" aria-atomic="true">{quantity}</span>
    <button type="button" disabled={busy || quantity >= 20} aria-label={`Increase quantity of ${product.name}`}
      onClick={() => void change(1)}><Plus size={16} aria-hidden /></button>
  </div>;
}

export function ProductCard({ p }: { p: Product }) {
  const { data, wish, ready } = useShop();
  const [saving, setSaving] = useState(false);
  const [warmLink, setWarmLink] = useState(false);
  const saved = data.wishlist.includes(p.id);
  const percentOff = discount(p);
  return (
    <article className="product-card tgh-card" onPointerEnter={() => setWarmLink(true)} onFocus={() => setWarmLink(true)} onTouchStart={() => setWarmLink(true)}>
      <div className="tgh-photo">
        <img src={p.image} alt="" loading="lazy" draggable={false} width="512" height="512" />
        <button type="button" className="tgh-heart"
          aria-label={saved ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
          aria-pressed={saved} disabled={!ready || saving}
          onClick={async () => {
            setSaving(true);
            try { await wish(p.id); } finally { setSaving(false); }
          }}>
          <Heart size={17} strokeWidth={1.6} fill={saved ? "currentColor" : "none"} aria-hidden />
        </button>
        <div className="tgh-corner">
          <CardCartControl product={p} />
        </div>
      </div>
      <h3 className="tgh-name"><Link href={"/shop/" + p.id} prefetch={warmLink ? true : null}>{p.name}</Link></h3>
      <div className="tgh-price-row">
        <Price p={p} />
        {percentOff > 0 && <span className="tgh-discount">{percentOff}% off</span>}
      </div>
    </article>
  );
}
export function Stepper({
  value,
  onChange,
  disabled = false,
}: {
  value: number;
  onChange: (n: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="stepper">
      <button
        type="button"
        disabled={disabled || value <= 1}
        onClick={() => onChange(value - 1)}
        aria-label="Decrease quantity"
      >
        <Minus size={15} />
      </button>
      <span aria-live="polite">{value}</span>
      <button
        type="button"
        disabled={disabled || value >= 20}
        onClick={() => onChange(value + 1)}
        aria-label="Increase quantity"
      >
        <Plus size={15} />
      </button>
    </div>
  );
}
export function Empty({
  title,
  children,
  href,
  label,
}: {
  title: string;
  children?: React.ReactNode;
  href?: string;
  label?: string;
}) {
  return (
    <div className="empty">
      <Flower2 size={32} strokeWidth={1.1} />
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {href && (
        <Link href={href} className="btn solid">
          {label}
        </Link>
      )}
    </div>
  );
}
export function Crumbs({
  items,
}: {
  items: { href?: string; name: string }[];
}) {
  return (
    <nav aria-label="Breadcrumb" className="crumbs">
      <Link href="/">Home</Link>
      {items.map((it, i) => (
        <span key={i}>
          <span aria-hidden="true">/</span>
          {it.href ? <Link href={it.href}>{it.name}</Link> : it.name}
        </span>
      ))}
    </nav>
  );
}
export function ErrorText({ text }: { text: string }) {
  return text ? (
    <p className="form-error" role="alert">
      {text}
    </p>
  ) : null;
}
export function Field({
  label,
  children,
  wide = false,
}: {
  label: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <label className={"field " + (wide ? "wide" : "")}>
      <span>{label}</span>
      {children}
    </label>
  );
}
