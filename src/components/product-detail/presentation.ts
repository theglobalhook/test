import type { Product, Review } from "@/lib/model";

// Replace these preview settings when the store has its own rating and order metrics.
export const showPreviewRatings = true;
export const storeMilestone: { count: number; preview: boolean } = {
  count: 5000,
  preview: true,
};

export function ratingFor(
  id: string,
  reviews: readonly Pick<Review, "rating">[],
) {
  const valid = reviews.filter(
    (r) => Number.isFinite(r.rating) && r.rating >= 1 && r.rating <= 5,
  );
  if (valid.length)
    return {
      score: valid.reduce((n, r) => n + r.rating, 0) / valid.length,
      count: valid.length,
      sample: false,
    };
  if (!showPreviewRatings) return { score: 0, count: 0, sample: false };
  let seed = 2166136261;
  for (const letter of id)
    seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619) >>> 0;
  return {
    score: (46 + ((seed >>> 8) % 4)) / 10,
    count: 38 + (seed % 217),
    sample: true,
  };
}

export function relatedFlowers(p: Product, catalog: readonly Product[]) {
  const rank = (item: Product) =>
    Number(item.category === p.category) * 4 + Number(item.color === p.color);
  return catalog
    .filter((item) => item.id !== p.id)
    .sort((a, b) => rank(b) - rank(a))
    .slice(0, 4);
}

export function deliveryDates(now = new Date()) {
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = Object.fromEntries(
    format.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  const start = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
  );
  const label = new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });
  return [0, 2, 4].map((days) =>
    label.format(new Date(start + days * 86400000)),
  );
}
