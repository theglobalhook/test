import { Suspense } from "react";
import ScrollMemory from "@/components/ScrollMemory";
import type { Metadata } from "next";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "./globals.css";
import { ShopProvider } from "@/components/store";
import { Footer } from "@/components/chrome";
import { StudioNavigation as Header } from "@/components/HomeScreen";
import ProductPhotoLighting from "@/components/ProductPhotoLighting";

const origin = process.env.TGH_SITE_URL || "http://localhost:3000";
export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: {
    default: "The Global Hook | Handcrafted floral atelier",
    template: "%s | The Global Hook",
  },
  description:
    "Discover sculpted chenille flowers, hand-tied bouquets and custom floral keepsakes from The Global Hook.",
  icons: { icon: "/images/brand/favicon.png" },
  openGraph: {
    siteName: "The Global Hook",
    type: "website",
    title: "The Global Hook",
    description: "Flowers, thoughtfully handcrafted.",
    images: ["/images/hero/hero.webp"],
  },
};
function social(value?: string) {
  try {
    const u = new URL(value || "");
    return u.protocol === "https:" ? u.href : "";
  } catch {
    return "";
  }
}
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html data-scroll-behavior="smooth" lang="en-IN">
      <body>
      <ProductPhotoLighting />
        <a href="#main" className="skip">
          Skip to content
        </a>
        <ShopProvider>
          <Header />
          <main id="main">{children}</main>
          <Suspense fallback={null}><ScrollMemory /></Suspense>
          <Footer
            contact={process.env.TGH_CONTACT_EMAIL || ""}
            instagram={social(process.env.TGH_INSTAGRAM_URL)}
            pinterest={social(process.env.TGH_PINTEREST_URL)}
          />
        </ShopProvider>
      </body>
    </html>
  );
}
