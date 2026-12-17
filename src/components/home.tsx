"use client";
import { ProductCarousel } from "./ProductCarousel";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Cake,
  Gem,
  GraduationCap,
  Heart,
  Infinity as InfinityIcon,
  Mail,
  PartyPopper,
  Sun,
  type LucideIcon,
  ChevronLeft,
  ChevronRight,
  Flower2,
} from "lucide-react";
import { categories, type Product } from "@/lib/model";
import { stories } from "@/lib/copy";
import { ProductCard } from "./common";
export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <img
        className="hero-photo"
        src="/images/hero/hero.webp"
        alt="Two hands holding a bouquet of individually sculpted chenille flowers beneath a blue sky"
        fetchPriority="high"
      />
      <div className="hero-title">
        <p className="eyebrow">
          <i />
          Handcrafted floral atelier
          <i />
        </p>
        <h1 id="hero-title">
          <img
            src="/images/brand/wordmark-horizontal-plum.webp"
            alt="The Global Hook"
            fetchPriority="high"
          />
        </h1>
      </div>
      <img
        className="hero-front"
        src="/images/hero/foreground.webp"
        alt=""
        aria-hidden="true"
      />
      <img
        className="float-daisy daisy-white"
        src="/images/hero/daisy-ivory.webp"
        alt=""
        aria-hidden="true"
      />
      <img
        className="float-daisy daisy-rose"
        src="/images/hero/daisy-pink.webp"
        alt=""
        aria-hidden="true"
      />
      <div className="hero-bottom">
        <div className="hero-copy">
          <h2>
            Flowers, thoughtfully
            <br />
            <em>handcrafted.</em>
          </h2>
          <p>Made to last, created to be remembered.</p>
        </div>
        <div className="hero-actions">
          <Link className="btn solid" href="/shop">
            Explore collection
          </Link>
          <Link className="btn ivory" href="/custom">
            Create your own
          </Link>
        </div>
      </div>
    </section>
  );
}
export function Discover({ products }: { products: Product[] }) {
  const tabs = Array.from(
    new Set([
      ...categories,
      ...products.map((p) => p.category).filter(Boolean),
    ]),
  );
  const [active, setActive] = useState<string>(tabs[0] || categories[0]);
  useEffect(() => {
    if (tabs.length && !tabs.includes(active)) setActive(tabs[0]);
  }, [tabs.join("|")]);
  const sorted = products
    .filter((p) => p.category === active)
    .sort((a, b) => b.created - a.created);
  return (
    <section className="container section discovery" id="collection">
      <div className="section-title">
        <div>
          <p className="eyebrow">The flower shop</p>
          <h2>Shop by collection</h2>
        </div>
        <Link
          className="text-link"
          href={"/shop?category=" + encodeURIComponent(active)}
        >
          View all flowers
        </Link>
      </div>
      <div className="tabbar" aria-label="Flower categories">
        {tabs.map((c) => (
          <button
            key={c}
            aria-pressed={active === c}
            className={active === c ? "on" : ""}
            onClick={() => setActive(c)}
          >
            {c}
          </button>
        ))}
      </div>
      {!tabs.length && (
        <p className="collection-note">
          New floral collections are being prepared in the studio.
        </p>
      )}
      <ProductCarousel key={active} label={active}>
        {sorted.map((p) => (
          <ProductCard p={p} key={p.id} />
        ))}
      </ProductCarousel>
    </section>
  );
}
const flowerTypeCards = {
  "Mini Bouquet": {
    theme: "mini",
    title: "Mini bouquets",
    detail: "Little hand-tied posies for small celebrations.",
    button: "Shop minis",
    image: "mini-1",
    alt: "Pink rose posy wrapped in blush paper",
  },
  "Classic Bouquet": {
    theme: "classic",
    title: "Classic bouquets",
    detail: "Full bunches, tied with ribbon.",
    button: "Shop classics",
    image: "classic-3",
    alt: "Lilac and ivory anemones with a lilac ribbon",
  },
  "Grand Flowers": {
    theme: "grand",
    title: "Grand flowers",
    detail: "Generous armfuls of bloom.",
    button: "Shop grand",
    image: "grand-1",
    alt: "Large, trailing bouquet in rose, apricot and wine",
  },
  "Vase Luxury Arrangement": {
    theme: "vase",
    title: "Luxury vases",
    detail: "Arranged and ready to display.",
    button: "Shop vases",
    image: "vase-3",
    alt: "Blossoming branches arranged in a round ivory vase",
  },
  "Single Stems": {
    theme: "stem",
    title: "Single stems",
    detail: "One flower at a time.",
    button: "Shop stems",
    image: "stem-2",
    alt: "One long-stemmed ivory daisy with a golden centre",
  },
  "Flower Gift Box": {
    theme: "gift",
    title: "Flower gift boxes",
    detail: "A floral keepsake, already boxed and tied.",
    button: "Shop boxes",
    image: "box-5",
    alt: "Apricot tulips and daisies in a sage ribboned box",
  },
} satisfies Record<
  (typeof categories)[number],
  {
    theme: string;
    title: string;
    detail: string;
    button: string;
    image: string;
    alt: string;
  }
>;

export function ProductTypes() {
  return (
    <section className="type-section" aria-labelledby="flower-type-heading">
      <div className="container section">
        <div className="section-title">
          <div>
            <p className="eyebrow">Find your arrangement</p>
            <h2 id="flower-type-heading">Shop by flower type</h2>
          </div>
        </div>
        <div className="flower-mosaic">
          {categories.map((category) => {
            const card = flowerTypeCards[category];
            return (
              <article
                key={category}
                className={`flower-tile flower-${card.theme}`}
              >
                <div className="flower-tile-copy">
                  <h3>{card.title}</h3>
                  <p>{card.detail}</p>
                </div>
                <div className="flower-print">
                  <img
                    src={`/images/products/${card.image}.webp`}
                    alt={card.alt}
                    width={512}
                    height={512}
                    loading="lazy"
                  />
                </div>
                <Link
                  className="flower-shop"
                  href={"/shop?category=" + encodeURIComponent(category)}
                  aria-label={`Shop ${card.title.toLowerCase()}`}
                >
                  {card.button}
                  <ArrowUpRight aria-hidden size={16} strokeWidth={1.7} />
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
export function StoryBook({ about = false }: { about?: boolean }) {
  const [page, setPage] = useState(0),
    s = stories[page];
  return (
    <section
      className={"storybook " + (about ? "about-book" : "")}
      aria-label="Studio story"
    >
      <div className="story-picture" key={s.img}>
        <img src={s.img} alt={s.alt} loading="lazy" />
      </div>
      <div className="story-text">
        <p className="eyebrow">The studio journal</p>
        <div className="story-leaf" key={s.title} aria-live="polite">
          <h2>{s.title}</h2>
          <p>{s.text}</p>
        </div>
        <div className="story-control">
          <button
            className="round"
            aria-label="Previous story"
            onClick={() => setPage((page + 4) % 5)}
          >
            <ChevronLeft />
          </button>
          <span>
            {page + 1} / {stories.length}
          </span>
          <button
            className="round"
            aria-label="Next story"
            onClick={() => setPage((page + 1) % 5)}
          >
            <ChevronRight />
          </button>
        </div>
        {!about && (
          <Link className="text-link" href="/about">
            Inside the atelier
          </Link>
        )}
      </div>
    </section>
  );
}
const occasionGifts = {
  Anniversary: { tone: "blush", photo: "box-1", icon: InfinityIcon },
  Birthday: { tone: "champagne", photo: "box-2", icon: Cake },
  "Valentine’s Day": { tone: "rose", photo: "classic-2", icon: Heart },
  "Graduation Day": { tone: "lilac", photo: "classic-3", icon: GraduationCap },
  "Thank You": { tone: "mist", photo: "mini-5", icon: Mail },
  "Just Because": { tone: "sage", photo: "stem-2", icon: Sun },
  Wedding: { tone: "ivory", photo: "grand-2", icon: Gem },
  Congratulations: { tone: "peach", photo: "vase-2", icon: PartyPopper },
} satisfies Record<string, { tone: string; photo: string; icon: LucideIcon }>;

export type OccasionCardData = {
  id: string;
  name: string;
  description?: string;
  image?: string;
  desktopImage?: string;
  phoneImage?: string;
  backgroundColor?: string;
  backgroundGradient?: string;
  textColor?: string;
};


export function Occasions({
  products,
  occasions: configured = [],
}: {
  products: Product[];
  occasions?: OccasionCardData[];
}) {
  const [showAll, setShowAll] = useState(false);

  // Homepage cards come only from occasions configured in the admin panel.
  const occasionNames = Array.from(
    new Set(configured.map((item) => item.name.trim()).filter(Boolean)),
  );

  const visibleOccasions = showAll
    ? occasionNames
    : occasionNames.slice(0, 8);

  const byName = new Map(
    configured.map((item) => [
      item.name.trim().toLocaleLowerCase(),
      item,
    ]),
  );

  return (
    <section
      className="container section"
      aria-labelledby="gifting-occasions-title"
    >
      <div className="section-title">
        <div>
          <p className="eyebrow">Thoughtful gifting</p>
          <h2 id="gifting-occasions-title">Flowers for the occasion</h2>
        </div>

        <Link className="text-link" href="/occasion">
          View all occasions <ArrowUpRight size={15} />
        </Link>
      </div>

      <div className="gifting-grid">
        {visibleOccasions.map((name, index) => {
          const configuredItem = byName.get(
            name.trim().toLocaleLowerCase(),
          );

          const gift = occasionGifts[name as keyof typeof occasionGifts];

          const matches = products.filter((product) =>
            product.occasions.some(
              (item) =>
                item.trim().toLocaleLowerCase() ===
                name.trim().toLocaleLowerCase(),
            ),
          );

          const cover =
            matches.find(
              (product) =>
                product.image ===
                `/images/products/${gift?.photo || ""}.webp`,
            ) ?? matches[0];

          const image =
            configuredItem?.desktopImage ||
            configuredItem?.phoneImage ||
            configuredItem?.image ||
            cover?.image ||
            "";

          const tone =
            gift?.tone ||
            ["blush", "rose", "lilac", "mist", "sage", "ivory", "peach"][
              index % 7
            ];

          const Icon = gift?.icon || Flower2;

          return (
            <Link
              key={configuredItem?.id || name}
              href={"/shop?occasion=" + encodeURIComponent(name)}
              className="gifting-card"
              data-tone={tone}
              style={{
                background:
                  configuredItem?.backgroundGradient ||
                  configuredItem?.backgroundColor ||
                  undefined,
                color: configuredItem?.textColor || undefined,
              }}
            >
              <span className="gifting-art" aria-hidden="true">
                {image && (
                  <picture>
                    {configuredItem?.phoneImage && (
                      <source
                        media="(max-width: 559px)"
                        srcSet={configuredItem.phoneImage}
                      />
                    )}
                    <img
                      src={image}
                      alt=""
                      width={512}
                      height={512}
                      loading="lazy"
                    />
                  </picture>
                )}
              </span>

              <span className="gifting-label">
                <span className="gifting-name">{name}</span>

                {configuredItem?.description && (
                  <span className="gifting-description">
                    {configuredItem.description}
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Show More / Show Less */}
      {occasionNames.length > 8 && (
        <div className="gifting-show-more">
          <button
            type="button"
            className="gifting-toggle"
            onClick={() => setShowAll((prev) => !prev)}
          >
            {showAll ? "Show less" : "Show more"}
            <ArrowUpRight
              size={15}
              className={showAll ? "rotate-180" : ""}
            />
          </button>
        </div>
      )}
    </section>
  );
}

export function Luxury() {
  return (
    <section className="luxury">
      <div>
        <p className="eyebrow">The luxury collection</p>
        <h2>
          Flowers with
          <br />
          <em>presence.</em>
        </h2>
        <p>
          Grand bouquets and sculptural vase arrangements, shaped one bloom at a
          time.
        </p>
        <Link
          className="btn light-outline"
          href="/shop?collection=Luxury%20Collection"
        >
          Explore luxury flowers
        </Link>
      </div>
      <img
        src="/images/brand/studio-arrangement.webp"
        alt="Layered handmade flowers arranged in a plum-coloured vase"
        loading="lazy"
      />
    </section>
  );
}
export { Testimonials } from "./Guestbook";
export { CustomCTA } from "./BespokeFlowers";
export function Motion() {
  useEffect(() => {
    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const obs = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("revealed");
            obs.unobserve(e.target);
          }
        }),
      { threshold: 0.05 },
    );
    document
      .querySelectorAll(
        ".flower-tile,.storybook,.gifting-grid,.luxury,.custom-cta",
      )
      .forEach((e) => obs.observe(e));
    return () => obs.disconnect();
  }, []);
  return null;
}
