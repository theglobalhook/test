import { Account } from "@/components/account";
import { getPublishedCatalog } from "@/lib/firebase-admin";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Customer account",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const products = await getPublishedCatalog();
  return (
    <Account
      products={products}
      tab={(await searchParams).tab || "profile"}
    />
  );
}
