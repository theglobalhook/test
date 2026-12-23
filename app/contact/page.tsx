import { storefrontMeta } from "@/lib/storefront-meta";
import { Contact } from "@/components/contact";
export const metadata = storefrontMeta(
  "Contact the store",
  "Contact The Global Hook about a piece, custom brief, delivery or order.",
  "/contact",
);
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  return (
    <Contact
      order={(await searchParams).order || ""}
      email={process.env.TGH_CONTACT_EMAIL || ""}
    />
  );
}
