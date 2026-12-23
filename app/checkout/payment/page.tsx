import { redirect } from "next/navigation";
export const metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};
export default function PaymentPage() {
  // Payment is handled as the second step of /checkout so the order summary
  // and the selected products remain visible throughout the payment flow.
  redirect("/checkout");
}
