import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCatalog } from "@/lib/db";
import { money, discount, type Product, type Review } from "@/lib/model";
import { Delivery } from "./Delivery";
import { Gallery, type FlowerPhoto } from "./Gallery";
import { FlowerFeatures } from "./FlowerFeatures";
import { RelatedShopFlowers } from "./RelatedShopFlowers";
import { Purchase } from "./Purchase";
import { Stars } from "./Stars";
import { CustomerReviews } from "./CustomerReviews";
import {
  deliveryDates,
  ratingFor,
  relatedFlowers,
  storeMilestone,
} from "./presentation";
import styles from "./detail.module.css";

function photographs(p: Product): FlowerPhoto[] {
  const unique = new Map<string, FlowerPhoto>();
  for (const g of p.gallery ?? []) {
    if (!g.src || unique.has(g.src)) continue;
    const fallback =
      unique.size === 0 ? "Studio view" : "Detail " + unique.size;
    const label =
      "label" in g && typeof g.label === "string" ? g.label : fallback;
    unique.set(g.src, { src: g.src, label: label || fallback });
  }
  if (!unique.has(p.image))
    return [{ src: p.image, label: "Studio view" }, ...unique.values()];
  return [
    unique.get(p.image)!,
    ...Array.from(unique.values()).filter((v) => v.src !== p.image),
  ];
}

function flowerDescription(product: Product) {
  for (const key of [
    "description",
    "shortDescription",
    "story",
    "desc",
    "short",
  ] as const) {
    if (key in product) {
      const value = (product as unknown as Record<string, unknown>)[key];
      if (typeof value === "string" && value.trim()) return value;
    }
  }
  return (
    product.name +
    " is part of our " +
    product.category.toLowerCase() +
    " collection, shaped and assembled by hand."
  );
}

export function ProductView({
  p,
  reviews,
  related = [],
  delivery = "",
}: {
  p: Product;
  reviews: Review[];
  related?: Product[];
  delivery?: string;
}) {
  const rating = ratingFor(
    p.id,
    reviews.filter((r) => r.productId === p.id),
  );
  const candidates = new Map(
    related.filter((item) => item.id !== p.id).map((item) => [item.id, item]),
  );
  if (candidates.size < 4)
    for (const item of getCatalog()) candidates.set(item.id, item);
  const cards = relatedFlowers(p, Array.from(candidates.values()));
  const saving = p.original - p.price;
  return (
    <article className={styles.page}>
      <nav className={styles.crumb} aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden>/</span>
        <Link href="/shop">Shop</Link>
        <span aria-hidden>/</span>
        <span>{p.name}</span>
      </nav>
      <div className={styles.top}>
        <Gallery key={p.id} name={p.name} photos={photographs(p)} />
        <section className={styles.info} aria-labelledby="flower-name">
          <div className={styles.rating}>
            <Stars score={rating.score} />
            {rating.count ? (
              <>
                <b>{rating.score.toFixed(1)}</b>
                <i aria-hidden />{" "}
                <span>
                  {rating.count}{" "}
                  {rating.sample
                    ? "sample reviews"
                    : rating.count === 1
                      ? "review"
                      : "reviews"}
                </span>
              </>
            ) : (
              <span>Awaiting the first review</span>
            )}
          </div>
          <p className={styles.categoryEyebrow}>{p.category}</p>
          <h1 id="flower-name">{p.seo?.h1 || p.name}</h1>
          {p.subtitle && <p className={styles.subtitle}>{p.subtitle}</p>}
          <p className={styles.description}>{flowerDescription(p)}</p>
          <div className={styles.pricing}>
            <strong aria-label={"Current price " + money(p.price)}>
              {money(p.price)}
            </strong>
            {saving > 0 && (
              <>
                <del aria-label={"Original price " + money(p.original)}>
                  {money(p.original)}
                </del>
                <span className={styles.discount}>{discount(p)}% off</span>
              </>
            )}
          </div>
          {saving > 0 && (
            <p className={styles.saving}>
              You save <b>{money(saving)}</b>
            </p>
          )}
          <Purchase product={p} />
          <FlowerFeatures />
          {p.availability !== "By request" && (
            <Delivery dates={deliveryDates()} productId={p.id} />
          )}
          <section className={styles.productDetails} aria-label="Product information">
            <details>
              <summary>Description</summary>
              <p>{flowerDescription(p)}</p>
            </details>
            <details>
              <summary>Materials &amp; construction</summary>
              <p>{p.materials}. Each petal is formed and finished individually. Flower type: {p.flower}.</p>
            </details>
            {(p.video || (p.steps && p.steps.length > 0)) && (
              <details>
                <summary>How to use</summary>
                {p.video && (
                  <video controls preload="metadata" playsInline className={styles.productVideo}>
                    <source src={p.video} />
                  </video>
                )}
                {p.steps && p.steps.length > 0 && (
                  <ol className={styles.productSteps}>
                    {p.steps.map((step, index) => (
                      <li key={`${index}-${step.text}`}>
                        <p>{step.text}</p>
                        {step.media && (/\.(mp4|webm|mov)(\?|$)/i.test(step.media) ? (
                          <video controls preload="metadata" playsInline src={step.media} className={styles.productVideo} />
                        ) : (
                          <img src={step.media} alt={`${p.name} step ${index + 1}`} loading="lazy" className={styles.stepImage} />
                        ))}
                      </li>
                    ))}
                  </ol>
                )}
              </details>
            )}
            <details>
              <summary>Product details</summary>
              <dl>
                <div><dt>Palette</dt><dd>{p.color}</dd></div>
                <div><dt>Size</dt><dd>{p.size}</dd></div>
                <div><dt>Availability</dt><dd>{p.availability}</dd></div>
                <div><dt>Category</dt><dd>{p.category}</dd></div>
              </dl>
            </details>
            <details>
              <summary>Delivery &amp; timing</summary>
              <p>{delivery ? `Estimated delivery ${delivery}. Your order page will show recorded dispatch updates.` : "Made-to-order scheduling is confirmed by the studio. Your order page will show dispatch and delivery updates as they are recorded."} See our <Link href="/policies/shipping">shipping policy</Link>.</p>
            </details>
            <details>
              <summary>Caring for your flowers</summary>
              <p>Dust off with a soft, dry brush. Support the stem while shaping petals and keep the fibres away from water.</p>
            </details>
            <details>
              <summary>Returns &amp; refunds</summary>
              <p>There is no Cancel/Return option for this product. Please read the <Link href="/policies/returns">return policy</Link> for details.</p>
            </details>
          </section>
        </section>
      </div>
      <CustomerReviews productId={p.id} productName={p.name} reviews={reviews.filter((review) => review.productId === p.id)} />
      <section className={styles.milestone} aria-labelledby="flower-milestone">
        <div aria-hidden className={styles.orbitOne}>
          <img
            src="/images/hero/daisy-ivory.webp"
            alt=""
            width={120}
            height={120}
          />
        </div>
        <div aria-hidden className={styles.orbitTwo}>
          <img
            src="/images/hero/daisy-pink.webp"
            alt=""
            width={92}
            height={92}
          />
        </div>
        <div className={styles.milestoneCopy}>
          {storeMilestone.preview && <small>Store milestone preview</small>}
          <h2 id="flower-milestone">
            <em>{storeMilestone.count.toLocaleString("en-IN")}+</em> orders,
            each made by hand.
          </h2>
          <Link href="/reviews" className={styles.textLink}>
            View all reviews <ArrowRight size={16} />
          </Link>
        </div>
      </section>
      {cards.length > 0 && (
        <section className={styles.related}>
          <div className={styles.sectionHead}>
            <h2>Related flowers</h2>
            <Link href="/shop" className={styles.textLink}>
              View more <ArrowRight size={16} />
            </Link>
          </div>
          <RelatedShopFlowers items={cards} className={styles.relatedGrid} />
        </section>
      )}
    </article>
  );
}
