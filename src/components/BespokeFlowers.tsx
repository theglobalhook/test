"use client";

import Link from "next/link";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { useState, type PointerEvent } from "react";
import journal from "./studio-journal.module.css";
import styles from "./bespoke-flowers.module.css";

const ivory = "/images/hero/daisy-ivory.webp";
const blush = "/images/hero/daisy-pink.webp";
const flowers = [
  { image: ivory, placement: styles.ivory },
  { image: blush, placement: styles.blush },
  { image: "/images/products/stem-3.webp", placement: styles.lavender, cutout: journal.lavender },
  { image: "/images/products/stem-1.webp", placement: styles.tulip, cutout: journal.tulip },
  { image: blush, placement: styles.smallBlush },
  { image: ivory, placement: styles.smallIvory },
];

function clearOffset(element: HTMLElement) {
  element.style.removeProperty("--drift-x");
  element.style.removeProperty("--drift-y");
}

export function CustomCTA() {
  const [paused, setPaused] = useState(false);

  function followPointer(event: PointerEvent<HTMLElement>) {
    if (paused || event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const panel = event.currentTarget;
    const bounds = panel.getBoundingClientRect();
    panel.style.setProperty("--drift-x", ((event.clientX - bounds.left) / bounds.width - 0.5) * 14 + "px");
    panel.style.setProperty("--drift-y", ((event.clientY - bounds.top) / bounds.height - 0.5) * 10 + "px");
  }

  return (
    <section className={styles.panel} aria-labelledby="bespoke-heading" data-paused={paused}
      onPointerMove={followPointer} onPointerLeave={event => clearOffset(event.currentTarget)}>
      <div aria-hidden="true" className={styles.garden}>
        <div className={styles.leftThread} /><div className={styles.rightThread} />
        {flowers.map(flower => (
          <div key={flower.placement} className={`${styles.flower} ${flower.placement}`}>
            <div className={styles.orbit}>
              <img className={flower.cutout} src={flower.image} alt="" width={150} height={150} loading="lazy" />
            </div>
          </div>
        ))}
      </div>
      <div className={styles.copy}>
        <p className={styles.label}>Bespoke flowers</p>
        <h2 id="bespoke-heading">Something made <em>just for you.</em></h2>
        <Link href="/custom" className={styles.order}>
          Create your custom bouquet <span><ArrowUpRight size={18} aria-hidden /></span>
        </Link>
      </div>
      <button type="button" className={styles.motion} aria-label={paused ? "Resume flower motion" : "Pause flower motion"}
        onClick={() => setPaused(value => !value)}>
        {paused ? <Play size={14} aria-hidden /> : <Pause size={14} aria-hidden />}
      </button>
    </section>
  );
}
