import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getPublishedOccasions } from "@/lib/firebase-admin";
import styles from "./occasion.module.css";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Flowers by occasion",
  description: "Explore The Global Hook collections and find a thoughtful handmade gift.",
  alternates: { canonical: "/occasion" },
};
export default async function OccasionPage() {
  const published = await getPublishedOccasions();
  // Only occasions created and activated in the admin panel are displayed.
  const categories = published;
  return (
    <div className={styles.page}>
      <nav className={styles.crumbs} aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span>Occasion</span></nav>
      <header className={styles.intro}>
        <h1>Find the right <em>collection.</em></h1>
        <p>Thoughtfully gathered categories for the moments worth remembering.</p>
      </header>
      {categories.length ? <div className={styles.grid}>
        {categories.map((category, index) => {
          const image = String(category.desktopImage || category.phoneImage || category.image || "");
          return <article key={category.id}>
            <Link className={styles.card} style={{
              background: category.backgroundGradient || category.backgroundColor || undefined,
              color: category.textColor || undefined,
            }} data-tone={["blush","butter","rose","lilac","mist","sage","linen","peach"][index%8]} href={"/shop?occasion="+encodeURIComponent(category.name)}>
              <div className={styles.frame}>
                <div className={styles.photo}>
                  {image ? <picture>{category.phoneImage && <source media="(max-width: 700px)" srcSet={category.phoneImage}/>}<img src={image} alt={category.name} width={900} height={1100} loading="lazy"/></picture> : <div className={styles.photoFallback}>{category.name}</div>}
                </div>
                <span className={styles.pocket} aria-hidden="true"><span className={styles.arrow}><ArrowUpRight size={23} strokeWidth={1.65}/></span></span>
              </div>
              <h2>{category.name}</h2>
              <p>{String(category.description || category.introduction || "Explore thoughtful arrangements for this occasion.")}</p>
            </Link>
          </article>;
        })}
      </div> : <div style={{padding:"50px 20px",textAlign:"center"}}><h2>No collections published yet</h2><p>Our studio is preparing its first collection. Please check back soon.</p><Link href="/shop" className="text-link">Explore the shop</Link></div>}
    </div>
  );
}
