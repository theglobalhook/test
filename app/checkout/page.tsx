import { Checkout } from "@/components/checkout";
import "../checkout-flow.css";
export const metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ buy?: string; qty?: string; draft?: string }>;
}) {
  const { buy = "", qty = "1", draft = "" } = await searchParams;
  return <Checkout buy={buy} qty={Number(qty)} draftId={draft} />;
}
