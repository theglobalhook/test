import { storefrontMeta } from "@/lib/storefront-meta";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCatalog, getReviews } from "@/lib/db";
import { when } from "@/lib/model";
import { Stars } from "@/components/product-detail/Stars";
import { ReviewForm } from "@/components/product-detail/ReviewForm";
import styles from "@/components/product-detail/detail.module.css";

export const dynamic = "force-dynamic";
export const metadata = storefrontMeta(
  "Store reviews",
  "Read customer reviews of handmade flowers and bouquets from The Global Hook.",
  "/reviews",
);
export default async function StoreReviews({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>;
}) {
  const { product } = await searchParams;
  const flowers = getCatalog(),
    byId = new Map(flowers.map((p) => [p.id, p]));
  const selected = product ? byId.get(product) : undefined;
  const entries = getReviews()
    .slice()
    .sort((a, b) => Date.parse(b.created) - Date.parse(a.created));
  const average = entries.length
    ? entries.reduce((total, r) => total + r.rating, 0) / entries.length
    : 0;
  return (
    <article className={styles.reviewsPage}>
      <Link className={styles.textLink} href="/shop">
        <ArrowLeft size={16} /> Back to shop
      </Link>
      <header className={styles.reviewsHeader}>
        <h1>Store reviews</h1>
        <p>Notes on flowers from across The Global Hook collection.</p>
        {!!entries.length && (
          <div className={styles.rating}>
            <Stars score={average} />
            <b>{average.toFixed(1)} / 5</b>
            <span>
              from {entries.length}{" "}
              {entries.length === 1 ? "review" : "reviews"}
            </span>
          </div>
        )}
      </header>
      {selected && (
        <ReviewForm
          key={selected.id}
          productId={selected.id}
          name={selected.name}
        />
      )}
      {entries.length ? (
        <ul className={styles.reviewList}>
          {entries.map((entry) => (
            <li key={entry.id}>
              <div className={styles.reviewBy}>
                <b>{entry.name}</b>
                <time dateTime={entry.created}>{when(entry.created)}</time>
              </div>
              <Stars score={entry.rating} />
              <h2>{entry.title}</h2>
              <p>{entry.body}</p>
              {entry.image && (
                <img
                  className={styles.reviewPhoto}
                  src={entry.image}
                  alt={"Customer photograph of " + entry.productName}
                  loading="lazy"
                  width={160}
                  height={150}
                />
              )}
              {byId.has(entry.productId) ? (
                <Link
                  className={styles.textLink}
                  href={"/shop/" + encodeURIComponent(entry.productId)}
                >
                  {entry.productName}
                </Link>
              ) : (
                <small>{entry.productName}</small>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.empty}>
          <h2>The first note is still to come.</h2>
          <p>
            Customer reviews will appear here once shoppers review their
            flowers.
          </p>
          <Link className={styles.textLink} href="/shop">
            Explore the flowers
          </Link>
        </div>
      )}
    </article>
  );
}
