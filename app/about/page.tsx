import Link from "next/link";
import { StoryBook, Motion } from "@/components/home";
import { Crumbs } from "@/components/common";
export const metadata = {
  title: "Inside the atelier",
  description:
    "Explore the materials, gestures and intentions behind The Global Hook’s handmade flowers.",
  alternates: { canonical: "/about" },
};
export default function About() {
  return (
    <>
      <div className="container">
        <Crumbs items={[{ name: "About" }]} />
      </div>
      <section className="about-hero">
        <div>
          <p className="eyebrow">About the atelier</p>
          <h1>
            The art of
            <br />
            <em>keeping flowers.</em>
          </h1>
          <p>
            Our purpose is to give a feeling a form you can hold. In our studio,
            it begins with a strand of chenille and a pair of hands.
          </p>
        </div>
        <img
          src="/images/brand/petal-study.webp"
          alt="A sculpted peach flower with closely interlocked fibres"
        />
      </section>
      <div className="container story-wrap">
        <StoryBook about />
      </div>
      <section className="craft-section container section">
        <figure>
          <img
            src="/images/brand/maker.webp"
            alt="Hand shaping a petal at the studio worktable"
            loading="lazy"
          />
          <figcaption>
            At the worktable · Chenille, wire and hand-shaped petals
          </figcaption>
        </figure>
        <div>
          <p className="eyebrow">Craft & commitment</p>
          <h2>From a single strand</h2>
          {[
            [
              "Our craftsmanship",
              "We bend the wire, shape the petal and build the bloom by hand. Small changes of pressure give each flower its character.",
            ],
            [
              "What makes a piece ours",
              "Soft fibres, deliberate colour pairings and space between stems give our floral pieces their distinctive form.",
            ],
            [
              "Our commitment to you",
              "Each listing describes the material and approximate size. For a personal piece, you can share references and agree the palette, cost and timing with the studio.",
            ],
          ].map(([t, p], i) => (
            <details key={t} open={i === 0}>
              <summary>{t}</summary>
              <p>{p}</p>
            </details>
          ))}
          <Link href="/custom" className="text-link">
            Make a piece with us
          </Link>
        </div>
      </section>
      <Motion />
    </>
  );
}
