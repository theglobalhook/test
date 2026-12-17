import { Checkout } from "@/components/checkout";
export const metadata = {
  title: "Prepaid checkout",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ buy?: string; qty?: string }>;
}) {
  const { buy = "", qty = "1" } = await searchParams;
  return <Checkout buy={buy} qty={Number(qty)} />;
}
