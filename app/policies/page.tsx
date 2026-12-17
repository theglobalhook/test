import Link from "next/link";
import { Crumbs } from "@/components/common";
import { policyTitles } from "@/lib/copy";
export const metadata = {
  title: "Studio policies",
  description: "Policies for The Global Hook floral shop.",
  alternates: { canonical: "/policies" },
};
export default function Policies() {
  return (
    <div className="container info-page narrow">
      <Crumbs items={[{ name: "Policies" }]} />
      <p className="eyebrow">Customer care</p>
      <h1>Studio policies</h1>
      <div className="policy-links">
        {Object.entries(policyTitles).map(([slug, title]) => (
          <Link href={"/policies/" + slug} key={slug}>
            {title}
          </Link>
        ))}
      </div>
    </div>
  );
}
