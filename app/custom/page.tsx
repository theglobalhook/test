import { storefrontMeta } from "@/lib/storefront-meta";
import { CustomStudio } from "@/components/custom";
export const metadata = storefrontMeta(
  "Custom bouquets",
  "Create a handmade bouquet brief with your reference photos, design notes and budget.",
  "/custom",
);
export default async function Custom({
  searchParams,
}: {
  searchParams: Promise<{ piece?: string }>;
}) {
  const q = await searchParams;
  return <CustomStudio piece={String(q.piece || "").slice(0, 160)} />;
}
