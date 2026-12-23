"use client";
import { OccasionArt } from "./OccasionArt";
import { ProductCarousel } from "./ProductCarousel";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  categories,
  occasions,
  type Product,
} from "@/lib/model";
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
  const filters = [
    { label: "Classic Bouquet", category: "Classic Bouquet" },

    { label: "Flower Gift Box", category: "Flower Gift Box" },
    { label: "Grand Flower", category: "Grand Flowers" },
    { label: "Mini Bouquet", category: "Mini Bouquet" },
    { label: "Single Stem", category: "Single Stems" },
    { label: "Vase Luxury", category: "Vase Luxury Arrangement" },
  ];
  const [active, setActive] = useState<string>("Classic Bouquet");
  const selected = filters.find((filter) => filter.label === active) || filters[0];
  const sorted = selected.category
    ? products.filter((product) => product.category === selected.category).sort((a, b) => a.featured - b.featured)
    : [...products].sort((a, b) => a.featured - b.featured);
  return (
    <section className="container section discovery" id="collection">
      <div className="section-title">
        <div>
          <p className="eyebrow">The flower shop</p>
          <h2>Shop by collection</h2>
        </div>
        <Link
          className="text-link"
          href={selected.category ? "/shop?category=" + encodeURIComponent(selected.category) : "/shop"}
        >
          View all flowers
        </Link>
      </div>
      <div className="tabbar" aria-label="Flower collections">
        {filters.map(({ label }) => (
          <button
            key={label}
            aria-pressed={active === label}
            className={active === label ? "on" : ""}
            onClick={() => setActive(label)}
          >
            {label}
          </button>
        ))}
      </div>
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
    theme: "mini", title: "Mini bouquets", detail: "Little hand-tied posies for small celebrations.",
    button: "Shop minis", image: "mini-1", alt: "Pink rose posy wrapped in blush paper",
  },
  "Classic Bouquet": {
    theme: "classic", title: "Classic bouquets", detail: "Full bunches, tied with ribbon.",
    button: "Shop classics", image: "classic-3", alt: "Lilac and ivory anemones with a lilac ribbon",
  },
  "Grand Flowers": {
    theme: "grand", title: "Grand flowers", detail: "Generous armfuls of bloom.",
    button: "Shop grand", image: "grand-1", alt: "Large, trailing bouquet in rose, apricot and wine",
  },
  "Vase Luxury Arrangement": {
    theme: "vase", title: "Luxury vases", detail: "Arranged and ready to display.",
    button: "Shop vases", image: "vase-3", alt: "Blossoming branches arranged in a round ivory vase",
  },
  "Single Stems": {
    theme: "stem", title: "Single stems", detail: "One flower at a time.",
    button: "Shop stems", image: "stem-2", alt: "One long-stemmed ivory daisy with a golden centre",
  },
  "Flower Gift Box": {
    theme: "gift", title: "Flower gift boxes", detail: "A floral keepsake, already boxed and tied.",
    button: "Shop boxes", image: "box-5", alt: "Apricot tulips and daisies in a sage ribboned box",
  },
} satisfies Record<(typeof categories)[number], {
  theme: string; title: string; detail: string; button: string; image: string; alt: string;
}>;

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
          {categories.map(category => {
            const card = flowerTypeCards[category];
            return (
              <article key={category} className={`flower-tile flower-${card.theme}`}>
                <div className="flower-tile-copy">
                  <h3>{card.title}</h3>
                  <p>{card.detail}</p>
                </div>
                <div className="flower-print">
                  <img src={`/images/products/${card.image}.webp`} alt={card.alt}
                    width={512} height={512} loading="lazy" />
                </div>
                <Link className="flower-shop" href={"/shop?category=" + encodeURIComponent(category)}
                  aria-label={`Shop ${card.title.toLowerCase()}`}>
                  {card.button}<ArrowUpRight aria-hidden size={16} strokeWidth={1.7} />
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
const occasionTones = {
  Anniversary: "blush",
  Birthday: "champagne",
  "Valentine’s Day": "rose",
  "Graduation Day": "lilac",
  "Thank You": "mist",
  "Just Because": "sage",
  Wedding: "ivory",
  Congratulations: "peach",
} satisfies Record<(typeof occasions)[number], string>;



export function Occasions({
  items = [],
}: {
  items?: {
    id?: string;
    name: string;
    image?: string;
    desktopImage?: string;
    phoneImage?: string;
  }[];
}) {
  const [showAll, setShowAll] = useState(false);

  const names = items.length
    ? items.map((item) => item.name)
    : [...occasions];

  const visibleNames = showAll ? names : names.slice(0, 8);

  const imageByName = new Map(
    items.map((item) => [
      item.name,
      item.desktopImage || item.image || item.phoneImage || "",
    ]),
  );

  const tones = [
    "blush",
    "champagne",
    "rose",
    "lilac",
    "mist",
    "sage",
    "ivory",
    "peach",
  ];

  return (
    <section
      className="container section occasion-section"
      aria-labelledby="gifting-occasions-title"
    >
      <div className="section-title occasion-heading">
        <div>
          <p className="eyebrow">THOUGHTFUL GIFTING</p>
          <h2 id="gifting-occasions-title">
            Every moment deserves <em>flowers.</em>
          </h2>
          <p className="occasion-intro">
            From little celebrations to life's most meaningful moments,
            find flowers that say it beautifully.
          </p>
        </div>

        <Link className="text-link occasion-view-all" href="/shop">
          Explore all flowers
          <ArrowUpRight size={15} />
        </Link>
      </div>

      <div className="occasion-editorial-grid">
        {visibleNames.map((name, index) => {
          const image = imageByName.get(name);
          const tone =
            (occasionTones as Record<string, string>)[name] ||
            tones[index % tones.length];

          return (
            <Link
              key={name}
              href={"/shop?occasion=" + encodeURIComponent(name)}
              className={`occasion-editorial-card ${
                index === 0 ? "occasion-featured" : ""
              }`}
              data-tone={tone}
            >
              <div className="occasion-editorial-image">
                {image ? (
                  <img src={image} alt="" loading="lazy" />
                ) : (
                  <OccasionArt
                    name={name as (typeof occasions)[number]}
                  />
                )}

                <span className="occasion-number">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <span className="occasion-arrow" aria-hidden="true">
                  <ArrowUpRight size={19} strokeWidth={1.5} />
                </span>
              </div>

              <div className="occasion-editorial-copy">
                <span className="occasion-kicker">
                  FLOWERS FOR THE MOMENT
                </span>
                <h3>{name}</h3>
                <span className="occasion-discover">
                  Discover collection
                  <ArrowUpRight size={14} />
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {names.length > 8 && (
        <div className="occasion-load-wrap">
          <button
            className="occasion-load-more"
            type="button"
            onClick={() => setShowAll((value) => !value)}
          >
            {showAll ? "Show less" : "Discover more occasions"}
            <ArrowUpRight size={15} />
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
