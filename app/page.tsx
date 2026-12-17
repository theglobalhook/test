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
export const metadata = { alternates: { canonical: "/" } };
export default async function Home() {
  const [products, occasions, ratingSnapshot] = await Promise.all([
    getPublishedCatalog(),
    getPublishedOccasions(),
    db.collection("overallRatings").where("approved", "==", true).limit(100).get(),
  ]);
  const overallRatings = ratingSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
    .sort((a: any, b: any) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
    .map((row: any) => ({ id: row.id, name: row.name, title: row.title || "", body: row.review || row.body || "", rating: row.rating || 5, images: row.images || [], created: row.createdAt }));
  return (
    <>
      <Hero />
      <Discover products={products} />
      <ProductTypes />
      <div className="container story-wrap">
        <StudioJournal />
      </div>
      <Occasions products={products} occasions={occasions} />
      <LuxuryFeature />
      <Testimonials reviews={overallRatings.length ? overallRatings as any : [...getReviews()].sort(() => Math.random() - 0.5)} demo={useDemoAccount()} />
      <CustomCTA />
      <Motion />
    </>
  );
}
