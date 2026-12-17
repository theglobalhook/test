import { Cart } from "@/components/checkout";
export const metadata = {
  title: "Shopping bag",
  robots: { index: false, follow: false },
};
export default function Bag() {
  return <Cart />;
}
