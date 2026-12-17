import Link from "next/link";
import { Crumbs } from "@/components/common";
import { faq } from "@/lib/copy";
export const metadata = {
  title: "Frequently asked questions",
  description:
    "Answers on handmade flowers, orders, care, delivery and studio requests.",
  alternates: { canonical: "/faq" },
};
export default function FAQ() {
  return (
    <div className="container info-page narrow">
      <Crumbs items={[{ name: "FAQ" }]} />
      <p className="eyebrow">Customer care</p>
      <h1>Frequently asked questions</h1>
      <div className="faq-list">
        {faq.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
      <Link className="text-link" href="/contact">
        Contact the studio
      </Link>
    </div>
  );
}
