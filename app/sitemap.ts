import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/db";
import { policyTitles } from "@/lib/copy";
export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = new URL(process.env.TGH_SITE_URL || "http://localhost:3000").origin;
  return [
    "/",
    "/shop",
    "/about", "/occasion",
    "/reviews",
    "/custom",
    "/custom/bulk",
    "/contact",
    "/faq",
    "/policies",
    ...Object.keys(policyTitles).map((k) => "/policies/" + k),
    ...getCatalog().map((p) => "/shop/" + p.id),
  ].map((p) => ({ url: base + p }));
}
