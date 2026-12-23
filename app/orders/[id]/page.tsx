import "../../checkout-flow.css";
import { OrderScreen } from "@/components/checkout";
export const metadata = {
  title: "Order details & tracking",
  robots: { index: false, follow: false },
};
export default async function Order({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ confirmed?: string }>;
}) {
  const { id } = await params,
    { confirmed } = await searchParams;
  return <OrderScreen id={id} confirmed={confirmed === "1"} />;
}
