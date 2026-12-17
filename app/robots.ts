import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  const url = process.env.TGH_SITE_URL || process.env.NEXT_PUBLIC_STORE_URL || "http://localhost:3000";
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
