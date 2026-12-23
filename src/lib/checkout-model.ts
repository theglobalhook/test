import type { Address, Line, Totals } from "./model";

export const upiApps = ["Google Pay", "PhonePe", "Paytm"] as const;
export type UpiApp = (typeof upiApps)[number];
export type Plan = "full" | "split";
export type Contact = {
  firstName: string;
  lastName: string;
  email: string;
  address: Address;
};
export type QuickBuy = { id: string; qty: number };
export type CheckoutQuote = {
  items: Line[];
  totals: Totals;
  deliveryEstimate: string;
  quoteKey: string;
};
export type Draft = Contact &
  CheckoutQuote & {
    id: string;
    buy?: QuickBuy;
    coupon: string;
    orderId?: string;
  };
export type Settlement = {
  plan: Plan;
  app?: UpiApp;
  paidNow: number;
  dueOnDelivery: number;
};

/** Input is the merchandise total after coupon and configured tax, excluding delivery. */
export function instalments(base: number, plan: Plan) {
  const paise = Math.round(base * 100);
  const split = plan === "split";
  const discountPaise = split ? 0 : Math.round(paise * 5 / 100);
  const remainingPaise = split ? Math.floor(paise / 2) : 0;
  const deliveryPaise = split ? 7000 : 0;
  return {
    payInFullDiscount: discountPaise / 100,
    shipping: deliveryPaise / 100,
    total: (paise - discountPaise + deliveryPaise) / 100,
    paidNow: (paise - discountPaise - remainingPaise) / 100,
    dueOnDelivery: (remainingPaise + deliveryPaise) / 100,
  };
}
