import { Contact } from "@/components/contact";
export const metadata = {
  title: "Contact the studio",
  description:
    "Contact The Global Hook about a piece, custom brief, delivery or order.",
  alternates: { canonical: "/contact" },
};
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
