import { notFound } from "next/navigation";
import { getReviews } from "@/lib/db";
import { getPublishedCatalog } from "@/lib/firebase-admin";
import { deliveryEstimate } from "@/lib/payments";
import { ProductView } from "@/components/product";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params,
    p = (await getPublishedCatalog()).find((a) => a.id === slug);
  if (!p) return { title: "Flower unavailable" };
  const base = process.env.TGH_SITE_URL || process.env.NEXT_PUBLIC_STORE_URL || "http://localhost:3000";
  let canonical = "/shop/" + slug;
  if (p.seo?.canonicalUrl) { try { const candidate = new URL(p.seo.canonicalUrl, base); if (candidate.origin === new URL(base).origin) canonical = candidate.href; } catch {} }
  return {
    title: p.seo?.title || p.name,
    description: p.seo?.description || p.description,
    alternates: { canonical },
    robots: p.seo?.indexing === "noindex" ? { index: false, follow: true } : { index: true, follow: true },
    keywords: p.seo?.primaryKeyword ? [p.seo.primaryKeyword, ...(Array.isArray(p.seo.secondaryKeywords) ? p.seo.secondaryKeywords : [])] : undefined,
    openGraph: { title: p.seo?.ogTitle || p.seo?.title || p.name, description: p.seo?.ogDescription || p.seo?.description || p.description, images: [p.seo?.socialImage || p.image] },
  };
}
export default async function Detail({ params }: Props) {
  const { slug } = await params,
    all = await getPublishedCatalog(),
    p = all.find((v) => v.id === slug);
  if (!p) notFound();
  const related = all
    .filter((v) => v.id !== p.id)
    .sort(
      (a, b) =>
        Number(b.category === p.category) - Number(a.category === p.category) ||
        a.featured - b.featured,
    )
    .slice(0, 4);
  const structured = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    image: p.gallery.map(
      (g) =>
        new URL(g.src, process.env.TGH_SITE_URL || process.env.NEXT_PUBLIC_STORE_URL || "http://localhost:3000")
          .href,
    ),
    category: p.category,
    brand: { "@type": "Brand", name: "The Global Hook" },
  };
  return (
    <>
      <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structured).replaceAll("<", "\\u003c"),
          }}
      />
      <ProductView
        key={p.id}
        p={p}
        delivery={deliveryEstimate()}
        related={related}
        reviews={getReviews(p.id)}
      />
    </>
  );
}
