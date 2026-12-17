
"use client";

import { ProductCarousel } from "./ProductCarousel";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Heart,
  Expand,
  X,
  Star,
  Leaf,
  Truck,
  Check,
  BadgeCheck,
  Camera,
} from "lucide-react";
import {
  discount,
  when,
  type Product,
  type Review,
} from "@/lib/model";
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

  const [notes, setNotes] = useState(() =>
      [...reviews].sort(
        (a, b) =>
          Number(!!b.image) - Number(!!a.image) ||
          b.created.localeCompare(a.created)
      )
    ),
    [visibleReviews, setVisibleReviews] = useState(6),
    [can, setCan] = useState(false),
    [reviewError, setReviewError] = useState(""),
    [reviewSuccess, setReviewSuccess] = useState(""),
    [reviewBusy, setReviewBusy] = useState(false),
    [reviewRating, setReviewRating] = useState(5),
    [checkingOrder, setCheckingOrder] = useState(false);

  useEffect(() => {
    let active = true;

    setCan(false);
    setReviewError("");
    setReviewSuccess("");

    if (!data.user) {
      setCheckingOrder(false);
      return () => {
        active = false;
      };
    }

    setCheckingOrder(true);

    api<{ allowed: boolean }>("review-eligibility/" + p.id)
      .then((result) => {
        if (active) setCan(result.allowed);
      })
      .catch((error) => {
        if (active) setReviewError((error as Error).message);
      })
      .finally(() => {
        if (active) setCheckingOrder(false);
      });

    return () => {
      active = false;
    };
  }, [p.id, data.user?.id]);

  const avg = notes.length
    ? (
        notes.reduce((n, r) => n + r.rating, 0) /
        notes.length
      ).toFixed(1)
    : "";

  return (
    <div className="container product-page">
      <Crumbs
        items={[
          { name: "Shop", href: "/shop" },
          { name: p.name },
        ]}
      />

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
            aria-label={
              "Enlarge " + p.name + " " + p.gallery[index].label
            }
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

          <h1>{p.seo?.h1 || p.name}</h1>

          {p.subtitle && <p className="fine">{p.subtitle}</p>}

          <a className="rating-link" href="#reviews">
            <Star
              size={14}
              fill={notes.length ? "currentColor" : "none"}
            />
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
            <span className="discount plain">
              {discount(p)}% off
            </span>
          </div>

          {p.video && (
            <video
              controls
              preload="metadata"
              playsInline
              style={{
                width: "100%",
                maxHeight: 420,
                background: "#24141d",
                margin: "12px 0",
              }}
            >
              <source src={p.video} />
            </video>
          )}

          {p.steps?.length ? (
            <section className="product-instructions">
              <h2>How to use</h2>
              <ol>
                {p.steps.map((step, i) => (
                  <li key={i}>
                    <p>{step.text}</p>
                    {step.media &&
                      (/\.(mp4|webm|mov)(\?|$)/i.test(step.media) ? (
                        <video
                          controls
                          preload="metadata"
                          playsInline
                          style={{
                            width: "100%",
                            maxWidth: 460,
                          }}
                          src={step.media}
                        />
                      ) : (
                        <img
                          src={step.media}
                          alt={p.name + " · step " + (i + 1)}
                          loading="lazy"
                          style={{
                            width: "100%",
                            maxWidth: 460,
                          }}
                        />
                      ))}
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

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
              <Heart
                size={19}
                fill={saved ? "currentColor" : "none"}
              />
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
                  className="btn solid cta-shine"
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
                  className="btn outline cta-shine-secondary"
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

          

          <section
            className="product-order-journey"
            aria-label="Your order journey"
          >
            <h3>Your order journey</h3>
            <p>Here’s what happens after you place your order.</p>

            <ol>
              <li>
                <span aria-hidden="true">①</span>
                <div>
                  <strong>Order placed</strong>
                  <small>
                    We confirm your details and carefully prepare
                    your flowers.
                  </small>
                </div>
              </li>
              <li>
                <span aria-hidden="true">②</span>
                <div>
                  <strong>Dispatched</strong>
                  <small>
                    Usually dispatched by the next working day
                    after confirmation and stock check.
                  </small>
                </div>
              </li>
              <li>
                <span aria-hidden="true">③</span>
                <div>
                  <strong>At your doorstep</strong>
                  <small>
                    Estimated delivery within 3–6 business days
                    after dispatch.
                  </small>
                </div>
              </li>
            </ol>

            <p className="product-payment-savings">
              Save 5% with Partial COD or 8% with full prepaid
              payment at checkout.
            </p>
          </section>

          {/* Description - closed by default */}
          <details className="product-description-details">
            <summary>Description</summary>
            <p className="description">{p.description}</p>
          </details>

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
              "Dust off with a soft, dry brush. Support the stem while shaping petals and keep the fibres away from water.",
            ],
            [
              "Returns & refunds",
              "There is no Cancel/Return option for this product. Please read the return policy for details.",
            ],
          ].map(([title, body], i) => (
            <details key={title}>
              <summary>{title}</summary>
              <p>
                {body}{" "}
                {i === 1 && (
                  <Link href="/policies/shipping">
                    Shipping policy
                  </Link>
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
        <div className="reviews-heading">
          <div>
            <p className="eyebrow">Real words, real keepsakes</p>
            <h2>Customer love</h2>
            <p className="reviews-intro">
              Thoughts shared by customers after their order was
              delivered.
            </p>
          </div>

          <div className="reviews-rating-summary">
            <strong className="reviews-average">
              {notes.length ? avg : "—"}
            </strong>
            <span
              className="reviews-stars"
              aria-label={
                notes.length
                  ? `${avg} out of 5 stars`
                  : "No ratings yet"
              }
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={17}
                  fill={
                    notes.length &&
                    n <= Math.round(Number(avg))
                      ? "currentColor"
                      : "none"
                  }
                />
              ))}
            </span>
            <small>
              {notes.length
                ? `${notes.length} verified review${
                    notes.length === 1 ? "" : "s"
                  }`
                : "Be the first to share"}
            </small>
          </div>
        </div>

        {!notes.length ? (
          <div className="reviews-empty">
            <div className="reviews-empty-icon">
              <Star size={22} />
            </div>
            <h3>A little note goes a long way.</h3>
            <p>
              There are no reviews for this piece yet. We would
              love to hear from its first recipient.
            </p>
          </div>
        ) : (
          <div className="reviews-grid">
            {notes.slice(0, visibleReviews).map((r) => (
              <article className="review-card" key={r.id}>
                <div className="review-card-top">
                  <span className="review-avatar">
                    {r.name
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join("")
                      .toUpperCase()}
                  </span>

                  <div className="review-author">
                    <strong>{r.name}</strong>
                    <small>{when(r.created)}</small>
                  </div>

                  <span className="verified-review">
                    <BadgeCheck size={14} /> Verified purchase
                  </span>
                </div>

                <div
                  className="review-card-stars"
                  aria-label={`${r.rating} out of 5 stars`}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      size={15}
                      fill={n <= r.rating ? "currentColor" : "none"}
                    />
                  ))}
                </div>

                {r.title && <h3>{r.title}</h3>}
                <p>{r.body}</p>

                {r.image && (
                  <a className="review-photo-link" href={r.image}>
                    <img
                      className="review-image"
                      src={r.image}
                      alt={`Customer photo shared by ${r.name}`}
                      loading="lazy"
                    />
                    <span>
                      <Camera size={13} /> Customer photo
                    </span>
                  </a>
                )}
              </article>
            ))}
          </div>
        )}

        {visibleReviews < notes.length && (
          <button
            type="button"
            className="btn outline reviews-more"
            onClick={() =>
              setVisibleReviews((v) => v + 6)
            }
          >
            Show more reviews
          </button>
        )}

        <div className="review-invite">
          <div>
            <p className="eyebrow">Your experience matters</p>
            <h3>Have you received this piece?</h3>
            <p>
              Only signed-in customers with a delivered order
              containing this product can leave a verified review.
              We automatically check your recent orders — no order
              ID needed.
            </p>
          </div>

          {data.user ? (
            checkingOrder ? (
              <p className="fine">
                Checking your delivered orders…
              </p>
            ) : can ? (
              <form
                className="review-form review-form-polished"
                onSubmit={async (e) => {
                  e.preventDefault();

                  const form = e.currentTarget;

                  setReviewBusy(true);
                  setReviewError("");
                  setReviewSuccess("");

                  try {
                    const f = new FormData(form);
                    f.append("productId", p.id);
                    f.set("rating", String(reviewRating));

                    await api("reviews/create", f);

                    const refreshed = await api<Review[]>(
                      "reviews/" + p.id
                    );

                    setNotes(
                      refreshed.sort(
                        (a, b) =>
                          Number(!!b.image) -
                            Number(!!a.image) ||
                          b.created.localeCompare(a.created)
                      )
                    );

                    setVisibleReviews(6);
                    setReviewRating(5);
                    form.reset();

                    setReviewSuccess(
                      "Thank you — your verified review has been published."
                    );
                  } catch (err) {
                    setReviewError((err as Error).message);
                  } finally {
                    setReviewBusy(false);
                  }
                }}
              >
                <label className="review-rating-label">
                  Your rating
                </label>

                <div
                  className="review-rating-picker"
                  role="radiogroup"
                  aria-label="Choose a rating"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={reviewRating === n}
                      aria-label={`${n} star${n === 1 ? "" : "s"}`}
                      onClick={() => setReviewRating(n)}
                    >
                      <Star
                        size={27}
                        fill={
                          n <= reviewRating
                            ? "currentColor"
                            : "none"
                        }
                      />
                    </button>
                  ))}

                  <span>
                    {reviewRating === 5
                      ? "Loved it"
                      : reviewRating === 4
                        ? "Really lovely"
                        : reviewRating === 3
                          ? "It was nice"
                          : reviewRating === 2
                            ? "Could be better"
                            : "Not for me"}
                  </span>
                </div>

                <Field label="Review title (optional)">
                  <input
                    name="title"
                    maxLength={100}
                    placeholder="Sum it up in a few words"
                  />
                </Field>

                <Field label="Tell us about it" wide>
                  <textarea
                    name="body"
                    required
                    maxLength={2200}
                    placeholder="What did you love? How did it look when it arrived?"
                  />
                </Field>

                <Field label="Add a photo (optional)" wide>
                  <input
                    type="file"
                    name="images"
                    accept="image/png,image/jpeg,image/webp"
                  />
                </Field>

                <ErrorText text={reviewError} />

                {reviewSuccess && (
                  <p className="review-success" role="status">
                    {reviewSuccess}
                  </p>
                )}

                <button
                  disabled={reviewBusy}
                  className="btn solid"
                >
                  {reviewBusy
                    ? "Publishing…"
                    : "Publish my review"}
                </button>
              </form>
            ) : (
              <p className="fine">
                {reviewError ||
                  "Reviews unlock automatically once an order containing this product is marked Delivered."}
              </p>
            )
          ) : (
            <p className="fine">
              <Link href="/account" className="text-link">
                Sign in to check your orders
              </Link>{" "}
              to leave a verified review. You can share multiple
              reviews for this product.
            </p>
          )}
        </div>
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
