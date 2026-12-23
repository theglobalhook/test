import { storefrontMeta } from "@/lib/storefront-meta";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Crumbs } from "@/components/common";
import { policyTitles, policyCopy } from "@/lib/copy";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  if (!Object.hasOwn(policyTitles, slug)) notFound();
  return storefrontMeta(policyTitles[slug], "The Global Hook policy for " + policyTitles[slug] + ".", "/policies/" + slug);
}
export default async function Policy({ params }: Props) {
  const { slug } = await params;
  if (!Object.hasOwn(policyCopy, slug)) notFound();
  return (
    <div className="container info-page narrow">
      <Crumbs
        items={[
          { name: "Policies", href: "/policies" },
          { name: policyTitles[slug] },
        ]}
      />
      <p className="eyebrow">Studio policies · Draft for review</p>
      <h1>{policyTitles[slug]}</h1>
      <article className="prose">
        {policyCopy[slug].map(([title, body]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </section>
        ))}
        <section>
          <h2>Merchant & customer care</h2>
          <p>
            {process.env.TGH_MERCHANT_NAME ||
              "Merchant legal name pending confirmation."}{" "}
            {process.env.TGH_MERCHANT_ADDRESS ||
              "Registered contact address pending confirmation."}{" "}
            {process.env.TGH_GRIEVANCE_CONTACT ||
              "Grievance officer details pending confirmation."}
          </p>
          <p>
            These local-edition policies require qualified legal review before
            publication.
          </p>
          <Link className="text-link" href="/contact">
            Contact the studio
          </Link>
        </section>
      </article>
    </div>
  );
}
