"use client";

import { useMemo, useState } from "react";
import { BadgeCheck, Camera, Star } from "lucide-react";
import type { Review } from "@/lib/model";
import { when } from "@/lib/model";
import { ReviewForm } from "./ReviewForm";
import styles from "./detail.module.css";

export function CustomerReviews({
  productId,
  productName,
  reviews,
}: {
  productId: string;
  productName: string;
  reviews: Review[];
}) {
  const [visible, setVisible] = useState(6);
  const notes = useMemo(
    () =>
      [...reviews].sort(
        (a, b) => Number(!!b.image) - Number(!!a.image) || b.created.localeCompare(a.created),
      ),
    [reviews],
  );
  const average = notes.length
    ? (notes.reduce((sum, review) => sum + review.rating, 0) / notes.length).toFixed(1)
    : "—";

  return (
    <section className={styles.customerReviews} id="reviews" aria-labelledby="customer-reviews-title">
      <div className={styles.reviewsHeading}>
        <div>
          <p className={styles.reviewsEyebrow}>Real words, real keepsakes</p>
          <h2 id="customer-reviews-title">Customer love</h2>
          <p>Thoughts shared by customers after their order was delivered.</p>
        </div>
        <div className={styles.reviewsSummary}>
          <strong>{average}</strong>
          <span aria-label={notes.length ? `${average} out of 5 stars` : "No ratings yet"}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Star key={n} size={16} fill={notes.length && n <= Math.round(Number(average)) ? "currentColor" : "none"} />
            ))}
          </span>
          <small>{notes.length ? `${notes.length} verified review${notes.length === 1 ? "" : "s"}` : "Be the first to share"}</small>
        </div>
      </div>

      {notes.length === 0 ? (
        <div className={styles.reviewsEmpty}>
          <Star size={22} />
          <h3>A little note goes a long way.</h3>
          <p>There are no reviews for this piece yet. We would love to hear from its first recipient.</p>
        </div>
      ) : (
        <div className={styles.reviewsGrid}>
          {notes.slice(0, visible).map((review) => (
            <article className={styles.reviewCard} key={review.id}>
              <div className={styles.reviewCardTop}>
                <span className={styles.reviewAvatar} aria-hidden="true">
                  {review.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                </span>
                <div className={styles.reviewAuthor}>
                  <strong>{review.name}</strong>
                  <small>{when(review.created)}</small>
                </div>
                <span className={styles.verifiedReview}><BadgeCheck size={14} /> Verified purchase</span>
              </div>
              <div className={styles.reviewStars} aria-label={`${review.rating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} fill={n <= review.rating ? "currentColor" : "none"} />)}
              </div>
              {review.title && <h3>{review.title}</h3>}
              <p>{review.body}</p>
              {review.image && (
                <a className={styles.reviewPhoto} href={review.image} target="_blank" rel="noreferrer">
                  <img src={review.image} alt={`Customer photo shared by ${review.name}`} loading="lazy" />
                  <span><Camera size={13} /> Customer photo</span>
                </a>
              )}
            </article>
          ))}
        </div>
      )}

      {visible < notes.length && (
        <button className={styles.reviewsMore} type="button" onClick={() => setVisible((count) => count + 6)}>
          Show more reviews
        </button>
      )}
      <div className={styles.reviewInvite}>
        <div>
          <p className={styles.reviewsEyebrow}>Your experience matters</p>
          <h3>Have you received this piece?</h3>
          <p>Only signed-in customers with a delivered order containing this product can leave a verified review.</p>
        </div>
        <ReviewForm productId={productId} name={productName} />
      </div>
    </section>
  );
}
