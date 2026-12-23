import { storefrontMeta } from "@/lib/storefront-meta";
import "./flower-types.css";
import "./occasion-cards.css";
import "./guestbook.css";
import { getReviews, useDemoAccount } from "@/lib/db";
import { db, getPublishedCatalog, getPublishedOccasions } from "@/lib/firebase-admin";
import { StudioJournal } from "@/components/StudioJournal";
import { LuxuryFeature } from "@/components/LuxuryFeature";
import { Discover, ProductTypes, Occasions, Testimonials, CustomCTA, Motion } from "@/components/home";
import { SkyHero as Hero } from "@/components/HomeScreen";

export const dynamic = "force-dynamic";
export const metadata = storefrontMeta(
  "Handmade flowers & custom bouquets",
  "Shop hand-shaped chenille flowers, keepsake bouquets and custom arrangements from The Global Hook in India.",
  "/",
);
export default async function Home() {
  const [products, occasions, ratingSnapshot] = await Promise.all([
    getPublishedCatalog(),
    getPublishedOccasions(),
    db.collection("overallRatings").where("approved", "==", true).get(),
  ]);
  const ratingRows = ratingSnapshot.docs.map((doc) => ({ id: doc.id, ...(doc.data() as Record<string, any>) }));
  const customerKeys = new Set(ratingRows.map((row: any) => String(row.customerId || row.userId || row.uid || row.email || row.name || row.id).trim().toLowerCase()).filter(Boolean));
  const overallRatings = ratingRows
    .sort((a: any, b: any) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
    .map((row: any) => ({ id: row.id, name: row.name, title: row.title || "", body: row.review || row.body || "", rating: row.rating || 5, images: row.images || [], created: row.createdAt }));
  return (
    <>
      <Hero />
      <Discover products={products} />
      <ProductTypes />
      <div className="container story-wrap"><StudioJournal /></div>
      <Occasions items={occasions} />
      <LuxuryFeature />
      <Testimonials reviews={overallRatings.length ? overallRatings as any : getReviews()} demo={useDemoAccount()} customerCount={customerKeys.size} />
      <CustomCTA />
      <Motion />
    </>
  );
}
