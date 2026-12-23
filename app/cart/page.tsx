import { Cart } from "@/components/checkout";
import "../checkout-flow.css";
export const metadata = {
  title: "Shopping bag",
  robots: { index: false, follow: false },
};
export default function Bag() {
  return <Cart />;
}
