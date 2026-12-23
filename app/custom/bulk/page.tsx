import Link from "next/link";
import { ArrowLeft, MessageCircle, Clock3, CheckCircle2 } from "lucide-react";
import { storefrontMeta } from "@/lib/storefront-meta";
import { BulkEnquiry } from "./BulkEnquiry";
import s from "./bulk.module.css";

export const metadata = storefrontMeta("Bulk bouquet orders", "Request a quantity-based quote for handmade bouquets for a wedding, an event or a team gift.", "/custom/bulk");

const steps = [
  { icon: MessageCircle, title: "1. Message us on WhatsApp", text: "Tell us the quantity, occasion, preferred flowers, and the date you have in mind." },
  { icon: Clock3, title: "2. Hear from our team within 12 hours", text: "We’ll get back to you to understand your requirements and discuss the details." },
  { icon: CheckCircle2, title: "3. Confirm your order within a day", text: "We’ll finalise the pricing and delivery date together. Once confirmed, we’ll make and deliver to the agreed schedule." },
];

export default function BulkOrders() {
  return <div className={s.page}>
    <div className={s.wrap}>
      <Link href="/custom" className={s.back}><ArrowLeft size={16} aria-hidden /> Custom bouquets</Link>
      <div className={s.spread}>
        <div className={s.intro}>
          <h1>Bulk bouquet <em>orders.</em></h1>
          <p>Thoughtful, handmade flowers for weddings, events, corporate gifting, celebrations, and teams. Tell us what you have in mind and we’ll plan the order with you.</p>
          <h2>Simple, personal, and planned together</h2>
          <ol className={s.steps}>{steps.map(({ icon: Icon, title, text }) =>
            <li key={title}><Icon aria-hidden size={21} strokeWidth={1.5}/><div><strong>{title}</strong><p>{text}</p></div></li>
          )}</ol>
        </div>
        <BulkEnquiry />
      </div>
    </div>
  </div>;
}
