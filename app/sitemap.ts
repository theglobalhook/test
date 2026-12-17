import type { MetadataRoute } from "next";
import { getPublishedCatalog } from "@/lib/firebase-admin";
import { policyTitles } from "@/lib/copy";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.TGH_SITE_URL || process.env.NEXT_PUBLIC_STORE_URL || "http://localhost:3000";
  const products = await getPublishedCatalog();
  return [
    "/",
    "/shop",
    "/about", "/occasion",
    "/custom",
    "/contact",
    "/faq",
    "/policies",
    ...Object.keys(policyTitles).map((k) => "/policies/" + k),
    ...products.map((p) => "/shop/" + p.id),
  ].map((p) => ({ url: base + p }));
}
