"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, useShop } from "@/components/store";
import styles from "./detail.module.css";

function useEligible(productId: string) {
  const { ready, data } = useShop(),
    [eligible, setEligible] = useState(false);
  useEffect(() => {
    let active = true;
    setEligible(false);
    if (ready && productId)
      api<{ allowed: boolean }>(
        "review-eligibility/" + encodeURIComponent(productId),
      )
        .then((r) => {
          if (active) setEligible(r.allowed);
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [ready, productId, data.user?.id]);
  return eligible;
}
export function EligibleReviewLink({ productId }: { productId: string }) {
  const eligible = useEligible(productId);
  return eligible ? (
    <Link
      className={styles.textLink}
      href={
        "/reviews?product=" + encodeURIComponent(productId) + "#write-review"
      }
    >
      Review your purchase
    </Link>
  ) : null;
}
export function ReviewForm({
  productId,
  name,
}: {
  productId: string;
  name: string;
}) {
  const eligible = useEligible(productId),
    router = useRouter(),
    sending = useRef(false);
  const [done, setDone] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending.current) return;
    const form = new FormData(e.currentTarget);
    form.set("productId", productId);
    const upload = form.get("images");
    if (upload instanceof File && !upload.size) form.delete("images");
    sending.current = true;
    setError("");
    setBusy(true);
    try {
      await api("reviews/create", form);
      setDone(true);
      router.refresh();
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : "Please try again.");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  if (done) return <p role="status">Thank you for reviewing {name}.</p>;
  if (!eligible) return null;
  return (
    <form id="write-review" onSubmit={send} className={styles.reviewForm}>
      <h2>Review {name}</h2>
      <label>
        Rating
        <select name="rating" defaultValue="5">
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} out of 5
            </option>
          ))}
        </select>
      </label>
      <label>
        Review title
        <input name="title" required maxLength={90} />
      </label>
      <label>
        Your review
        <textarea name="body" required maxLength={1600} rows={3} />
      </label>
      <label>
        Photo (optional)
        <input
          type="file"
          name="images"
          accept="image/jpeg,image/png,image/webp"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" className={styles.primary} disabled={busy}>
        {busy ? "Submitting…" : "Submit review"}
      </button>
    </form>
  );
}
