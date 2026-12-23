import type { Metadata } from "next";

export function storefrontMeta(title: string, description: string, url: string, image = "/images/hero/hero.webp"): Metadata {
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "The Global Hook", locale: "en_IN", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
