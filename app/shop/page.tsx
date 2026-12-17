import { Catalog } from "@/components/shop";
import { getStoreCategories } from "@/lib/db";
import { getPublishedCatalog, getPublishedOccasions } from "@/lib/firebase-admin";
export const dynamic = "force-dynamic";
export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const selected = typeof q.category === "string" ? getStoreCategories().find(c => c.name === q.category || c.slug === q.category) : undefined;
  return {
    title: selected?.seo.title || selected?.name || "Shop handcrafted flowers",
    description: selected?.seo.description || selected?.description || "Browse handcrafted chenille bouquets, vase arrangements, flower gift boxes and single stems.",
    keywords: selected?.seo.primaryKeyword ? [selected.seo.primaryKeyword] : undefined,
    robots: selected?.seo.indexing === "noindex" ? { index:false, follow:true } : { index:true, follow:true },
    alternates: { canonical: selected ? "/shop?category=" + encodeURIComponent(selected.name) : "/shop" },
  };
}
export default async function Shop({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = await searchParams;
  const selectedCategory = typeof q.category === "string" ? getStoreCategories().find(c => c.name === q.category || c.slug === q.category) : undefined;
  const f = Object.fromEntries(
    Object.entries(q).filter(
      ([k, v]) =>
        typeof v === "string" &&
        [
          "category",
          "occasion",
          "collection",
          "search",
          "sort",
          "min",
          "max",
          "availability",
          "off",
        ].includes(k),
    ),
  ) as Partial<{ category:string; occasion:string; collection:string; search:string; sort:string; min:string; max:string; availability:string; off:string }>;
  const [products, publishedOccasions] = await Promise.all([getPublishedCatalog(), getPublishedOccasions()]);
  return (
    <Catalog key={JSON.stringify(f)} products={products} categoryOptions={getStoreCategories().map(c => c.name)} occasionOptions={publishedOccasions.map(o => o.name)} categoryArtwork={selectedCategory ? { phoneImage:selectedCategory.phoneImage, desktopImage:selectedCategory.desktopImage, description:selectedCategory.description } : undefined} initial={f} />
  );
}
