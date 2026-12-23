import type { MetadataRoute } from "next";
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const url = new URL(process.env.TGH_SITE_URL || "http://localhost:3000").origin;
  return (process.env.TGH_PAYMENT_MODE || "demo") === "demo"
    ? { rules: { userAgent: "*", disallow: "/" } }
    : {
        rules: {
          userAgent: "*",
          allow: "/",
          disallow: ["/api/", "/account", "/cart", "/checkout", "/orders/"],
        },
        sitemap: url + "/sitemap.xml",
      };
}
