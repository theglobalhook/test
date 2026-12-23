
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getPublishedOccasions } from "@/lib/firebase-admin";
import styles from "./occasion.module.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Flowers by Occasion | The Global Hook",
  description:
    "Explore The Global Hook collections and discover thoughtful handmade floral gifts for every occasion.",
  alternates: { canonical: "/occasion" },
};

const tones = [
  "blush",
  "butter",
  "rose",
  "lilac",
  "mist",
  "sage",
  "linen",
  "peach",
];

export default async function OccasionPage() {
  const categories = await getPublishedOccasions();

  return (
    <main className={styles.page}>
      <nav className={styles.crumbs} aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span>Occasion</span>
      </nav>

      <header className={styles.intro}>
        <span className={styles.eyebrow}>
          THE ART OF GIVING
        </span>

        <h1>
          Flowers for the{" "}
          <em>occasion.</em>
        </h1>

        <p>
          Every moment deserves something beautiful.
          Find a handmade arrangement for the moments
          that matter most.
        </p>
      </header>

      {categories.length > 0 ? (
        <section className={styles.grid} aria-label="Flower occasions">
          {categories.map((category, index) => {
            const image = String(
              category.desktopImage ||
              category.phoneImage ||
              category.image ||
              ""
            );

            const tone = tones[index % tones.length];

            return (
              <article
                className={styles.item}
                key={category.id}
              >
                <Link
                  href={
                    "/shop?occasion=" +
                    encodeURIComponent(category.name)
                  }
                  className={styles.card}
                  data-tone={tone}
                  style={{
                    color: category.textColor || undefined,
                  }}
                >
                  <div className={styles.frame}>
                    <div className={styles.photo}>
                      {image ? (
                        <picture>
                          {category.phoneImage && (
                            <source
                              media="(max-width: 700px)"
                              srcSet={category.phoneImage}
                            />
                          )}

                          <img
                            src={image}
                            alt={category.name}
                            width={900}
                            height={1100}
                            loading="lazy"
                          />
                        </picture>
                      ) : (
                        <div className={styles.photoFallback}>
                          <span>{category.name}</span>
                        </div>
                      )}
                    </div>

                    <span
                      className={styles.arrow}
                      aria-hidden="true"
                    >
                      <ArrowUpRight
                        size={22}
                        strokeWidth={1.6}
                      />
                    </span>
                  </div>

                  <div className={styles.content}>
                    <h2>{category.name}</h2>

                    <p>
                      {String(
                        category.description ||
                        category.introduction ||
                        "Explore thoughtful arrangements for this occasion."
                      )}
                    </p>

                    <span className={styles.discover}>
                      Discover collection
                      <ArrowUpRight
                        size={14}
                        strokeWidth={1.7}
                      />
                    </span>
                  </div>
                </Link>
              </article>
            );
          })}
        </section>
      ) : (
        <div className={styles.empty}>
          <span className={styles.eyebrow}>
            COMING SOON
          </span>

          <h2>Something beautiful is on its way.</h2>

          <p>
            Our studio is preparing its first collection.
            Please check back soon.
          </p>

          <Link href="/shop" className={styles.shopLink}>
            Explore the shop
            <ArrowUpRight size={16} />
          </Link>
        </div>
      )}
    </main>
  );
}
