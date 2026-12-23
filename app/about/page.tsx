import { storefrontMeta } from "@/lib/storefront-meta";
import Link from "next/link";
import "./studio-story.css";

export const metadata = storefrontMeta(
  "Our story",
  "Meet The Global Hook, an Indian handmade flower studio. Follow a chenille stem from the first bend to a bouquet made for someone you love.",
  "/about",
);

function Garden() {
  return (
    <div className="ghs-garden">
      <input className="ghs-motion-check ghs-visually-hidden" type="checkbox" id="ghs-still" aria-label="Pause flower motion throughout the page" />
      <div className="ghs-plate" role="img" aria-label="Coral poppy, plum anemone, blush flower and sage sprigs, each shaped from fuzzy chenille.">
        <div className="ghs-specimen ghs-back-sprig"><i /><b /></div>
        <div className="ghs-specimen ghs-blush"><i /><b /></div>
        <div className="ghs-specimen ghs-poppy"><i /><b /></div>
        <div className="ghs-specimen ghs-front-sprig"><i /><b /></div>
        <div className="ghs-specimen ghs-anemone"><i /><b /></div>
      </div>
      <label htmlFor="ghs-still" className="ghs-motion-label">
        <span className="ghs-when-running" aria-hidden="true">Ⅱ</span><span className="ghs-when-still" aria-hidden="true">▷</span>
        <span className="ghs-when-running">Pause garden</span><span className="ghs-when-still">Play garden</span>
      </label>
    </div>
  );
}

export default function AboutPage() {
  return (
    <article className="gh-story">
      <header className="ghs-hero">
        <div className="ghs-hero-copy">
          <p className="ghs-kicker">About The Global Hook</p>
          <h1>A garden,<br /><em>made by hand.</em></h1>
          <p className="ghs-lead">Run your thumb down one of our stems. You can feel the little ridge where someone wrapped a leaf into place. That’s where our story begins.</p>
          <a className="ghs-read" href="#ghs-studio-story">Follow a stem <span aria-hidden="true">↓</span></a>
        </div>
        <Garden />
      </header>

      <section id="ghs-studio-story" className="ghs-letter" aria-labelledby="ghs-studio">
        <p className="ghs-kicker">Our studio in India</p>
        <h2 id="ghs-studio">A garden with room for <em>one more flower.</em></h2>
        <p>Our ambition is to build India’s largest collection of handmade flowers. It sounds grand. At the worktable, it usually comes down to a small question. Could we curl the edge of this <span className="ghs-inline-flower" aria-hidden="true" /> poppy a little further? Could we make a daisy small enough to tuck inside a letter?</p>
        <p>That’s how our collection grows. Someone asks for a flower they remember, and we find a way to make it, right down to the smallest stem.</p>
      </section>

      <section className="ghs-commission" aria-labelledby="ghs-personal">
        <div className="ghs-pressing" role="img" aria-label="A bouquet of coral poppy, blush garden rose and plum anemone with a leafy sprig.">
          <div className="ghs-specimen ghs-front-sprig"><i /><b /></div>
          <div className="ghs-specimen ghs-blush"><i /><b /></div>
          <div className="ghs-specimen ghs-poppy"><i /><b /></div>
          <div className="ghs-specimen ghs-anemone"><i /><b /></div>
        </div>
        <div className="ghs-commission-copy">
          <p className="ghs-kicker">Made for someone</p>
          <h2 id="ghs-personal">What colour was <em>her sari?</em></h2>
          <p>Imagine you’re choosing flowers for your mum. You could start with her favourite bloom. Or you could send us a photograph of the marigold border on the sari she wore to your graduation. Now we have a shade of orange, an occasion, and a person to make for.</p>
          <p>Bring a photograph, a colour, or a half-formed idea. Together we can choose the flowers, the size, and which stem gets to stand a little taller.</p>
          <Link href="/custom" className="ghs-link">Create a custom bouquet <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      <section className="ghs-keepsake" aria-labelledby="ghs-keeping">
        <div className="ghs-keepsake-copy">
          <p className="ghs-kicker">After the occasion</p>
          <h2 id="ghs-keeping">The day passes.<br /><em>The flowers stay.</em></h2>
          <p>Fresh flowers bring their own pleasure as they open and change. When you want to keep the bouquet itself, chenille gives you that choice. The blooms are shaped from fibre, so there’s no flower to cut and no vase water to change.</p>
          <p>When the wrapping comes off, put one stem by your books. Give another to the person who took the photographs. A little of that day can live in two homes.</p>
          <Link href="/shop" className="ghs-shop">Explore the collection <span aria-hidden="true">↗</span></Link>
        </div>
      </section>
    </article>
  );
}
