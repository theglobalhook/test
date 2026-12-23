"use client";
import { ProductCarousel } from "./ProductCarousel";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Heart, Expand, X, Star, Leaf, Truck, Check } from "lucide-react";
import { discount, when, type Product, type Review } from "@/lib/model";
import {
  Crumbs,
  Price,
  ProductCard,
  Stepper,
  ErrorText,
  Field,
} from "./common";
import { api, useShop } from "./store";
export function ProductView({
  p,
  related,
  reviews,
  delivery = "",
}: {
  p: Product;
  related: Product[];
  reviews: Review[];
  delivery?: string;
}) {
  const { data, ready, add, wish } = useShop(),
    [qty, setQty] = useState(1),
    [index, setIndex] = useState(0),
    [added, setAdded] = useState(false),
    [busy, setBusy] = useState(false);
  const [magnify, setMagnify] = useState(1);
  const zoom = useRef<HTMLDialogElement>(null),
    saved = data.wishlist.includes(p.id),
    byRequest = p.availability === "By request";
  const [notes, setNotes] = useState(reviews),
    [can, setCan] = useState(false),
    [reviewError, setReviewError] = useState(""),
    [reviewBusy, setReviewBusy] = useState(false);
  useEffect(() => {
    if (ready && data.user)
      api<{ allowed: boolean }>("review-eligibility/" + p.id)
        .then((v) => setCan(v.allowed))
        .catch(() => setCan(false));
    else setCan(false);
  }, [p.id, ready, data.user?.id]);
  const avg = notes.length
    ? (notes.reduce((n, r) => n + r.rating, 0) / notes.length).toFixed(1)
    : "";
  return (
    <div className="container product-page">
      <Crumbs items={[{ name: "Shop", href: "/shop" }, { name: p.name }]} />
      <div className="product-layout">
        <div className="gallery">
          <div className="thumbs">
            {p.gallery.map((g, i) => (
              <button
                className={index === i ? "sel" : ""}
                aria-label={"Show " + g.label}
                aria-pressed={index === i}
                key={g.src}
                onClick={() => setIndex(i)}
              >
                <img src={g.src} alt={g.label} />
              </button>
            ))}
          </div>
          <button
            className="gallery-main"
            aria-label={"Enlarge " + p.name + " " + p.gallery[index].label}
            onClick={() => {
              setMagnify(1);
              zoom.current?.showModal();
            }}
          >
            <img
              src={p.gallery[index].src}
              alt={p.name + " — " + p.gallery[index].label}
              fetchPriority="high"
            />
            <span>
              <Expand size={18} />
            </span>
          </button>
        </div>
        <div className="product-info">
          <p className="eyebrow">{p.category}</p>
          <h1>{p.name}</h1>
          <a className="rating-link" href="#reviews">
            <Star size={14} fill={notes.length ? "currentColor" : "none"} />
            {notes.length
              ? avg +
                " · " +
                notes.length +
                " review" +
                (notes.length > 1 ? "s" : "")
              : "No reviews yet"}
          </a>
          <div className="product-prices">
            <Price p={p} large />
            <span className="discount plain">{discount(p)}% off</span>
          </div>
          <p className="description">{p.description}</p>
          <dl className="spec-short">
            <div>
              <dt>Palette</dt>
              <dd>{p.color}</dd>
            </div>
            <div>
              <dt>Size</dt>
              <dd>{p.size}</dd>
            </div>
            <div>
              <dt>Availability</dt>
              <dd>{p.availability}</dd>
            </div>
          </dl>
          <div className="quantity-row">
            {!byRequest && (
              <>
                <span>Quantity</span>
                <Stepper value={qty} onChange={setQty} />
              </>
            )}
            <button
              disabled={!ready}
              aria-label="Save to wishlist"
              aria-pressed={saved}
              className={"round " + (saved ? "is-saved" : "")}
              onClick={() => wish(p.id)}
            >
              <Heart size={19} fill={saved ? "currentColor" : "none"} />
            </button>
          </div>
          {byRequest ? (
            <Link
              href={"/custom?piece=" + encodeURIComponent(p.name)}
              className="btn solid full"
            >
              Request this arrangement
            </Link>
          ) : (
            <>
              <div className="purchase-buttons">
                <button
                  disabled={busy || !ready}
                  className="btn solid"
                  onClick={async () => {
                    setBusy(true);
                    if (await add(p.id, qty)) setAdded(true);
                    setBusy(false);
                  }}
                >
                  {added ? (
                    <>
                      <Check size={16} /> Added to bag
                    </>
                  ) : (
                    "Add to bag"
                  )}
                </button>
                <Link
                  className="btn outline"
                  href={"/checkout?buy=" + p.id + "&qty=" + qty}
                >
                  Buy now
                </Link>
              </div>
              {added && (
                <Link href="/cart" className="added-link">
                  View your bag
                </Link>
              )}
            </>
          )}
          <div className="product-perks">
            <span>
              <Leaf size={16} /> Shaped by hand
            </span>
            <span>
              <Truck size={17} /> Prepaid delivery
            </span>
          </div>
          {[
            [
              "Materials & construction",
              p.materials +
                ". Each petal is formed and finished individually. Flower type: " +
                p.flower +
                ".",
            ],
            [
              "Delivery & timing",
              delivery
                ? "Estimated delivery " +
                  delivery +
                  ". Your order page will show recorded dispatch updates."
                : "Made-to-order scheduling is confirmed by the studio. Your order page will show dispatch and delivery updates as they are recorded.",
            ],
            [
              "Caring for your flowers",
              "Dust with a soft, dry brush. Support the stem while shaping petals and keep the fibres away from water.",
            ],
            [
              "Returns & refunds",
              "For a damaged, incorrect or defective piece, contact the studio from your order page.",
            ],
          ].map(([title, body], i) => (
            <details key={title}>
              <summary>{title}</summary>
              <p>
                {body}{" "}
                {i === 1 && (
                  <Link href="/policies/shipping">Shipping policy</Link>
                )}
                {i === 3 && (
                  <Link href="/policies/returns">Read the return policy</Link>
                )}
              </p>
            </details>
          ))}
        </div>
      </div>
      <dialog className="zoom-dialog" ref={zoom}>
        <button
          autoFocus
          aria-label="Close enlarged image"
          className="round"
          onClick={() => zoom.current?.close()}
        >
          <X />
        </button>
        <div className="zoom-stage">
          <img
            style={{ width: magnify * 100 + "%" }}
            src={p.gallery[index].src}
            alt={p.name + ", enlarged " + p.gallery[index].label}
          />
        </div>
        <label className="zoom-scale">
          Magnification{" "}
          <input
            type="range"
            min="1"
            max="3"
            step=".25"
            value={magnify}
            onChange={(e) => setMagnify(Number(e.target.value))}
          />
          <span>{magnify}×</span>
        </label>
        <div className="zoom-options">
          {p.gallery.map((g, i) => (
            <button
              key={g.src}
              className={i === index ? "text-link" : ""}
              onClick={() => setIndex(i)}
            >
              {g.label}
            </button>
          ))}
        </div>
      </dialog>
      <section className="reviews-section" id="reviews">
        <p className="eyebrow">From the guestbook</p>
        <h2>Customer reviews</h2>
        {!notes.length && (
          <p>This piece is waiting for its first customer review.</p>
        )}
        {notes.map((r) => (
          <article className="review-note" key={r.id}>
            <strong>{r.name}</strong>
            <small>
              {when(r.created)} · {r.rating}/5
            </small>
            {r.title && <h3>{r.title}</h3>}
            <p>{r.body}</p>
            {r.image && (
              <a href={r.image}>
                <img
                  className="review-image"
                  src={r.image}
                  alt={"Flower photograph from " + r.name}
                />
              </a>
            )}
          </article>
        ))}
        {can ? (
          <form
            className="form-grid review-form"
            onSubmit={async (e) => {
              e.preventDefault();
              setReviewBusy(true);
              setReviewError("");
              try {
                const f = new FormData(e.currentTarget);
                f.append("productId", p.id);
                await api("reviews/create", f);
                setNotes(await api<Review[]>("reviews/" + p.id));
                setCan(false);
              } catch (e) {
                setReviewError((e as Error).message);
              } finally {
                setReviewBusy(false);
              }
            }}
          >
            <Field label="Your rating">
              <select name="rating" defaultValue="5">
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Review title (optional)">
              <input name="title" maxLength={100} />
            </Field>
            <Field label="Your review" wide>
              <textarea name="body" required maxLength={2200} />
            </Field>
            <Field label="Add a flower photo (optional)" wide>
              <input
                type="file"
                name="images"
                accept="image/png,image/jpeg,image/webp"
              />
            </Field>
            <ErrorText text={reviewError} />
            <button disabled={reviewBusy} className="btn solid">
              Post review
            </button>
          </form>
        ) : (
          <p className="fine">
            Reviews open to signed-in customers after a delivered purchase.
          </p>
        )}
      </section>
      <section className="section">
        <div className="section-title">
          <h2>You may also love</h2>
          <Link href="/shop" className="text-link">
            View all flowers
          </Link>
        </div>
        <ProductCarousel label="Related products">
          {related.map((r) => (
            <ProductCard key={r.id} p={r} />
          ))}
        </ProductCarousel>
      </section>
    </div>
  );
}
