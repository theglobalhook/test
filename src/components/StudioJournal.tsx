"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Fragment, useState } from "react";
import { stories } from "@/lib/copy";
import styles from "./studio-journal.module.css";

const specimens = [
  { src: "/images/products/stem-3.webp", shape: styles.lavender },
  { src: "/images/hero/daisy-pink.webp", shape: styles.daisy },
  { src: "/images/products/stem-1.webp", shape: styles.tulip },
  { src: "/images/hero/daisy-ivory.webp", shape: styles.daisy },
];

export function StudioJournal() {
  const [index, setIndex] = useState(0);
  function turn(step: number) {
    setIndex(current => (current + step + stories.length) % stories.length);
  }

  return (
    <section aria-labelledby="studio-journal-heading" className={styles.journal}>
      <header className={styles.heading}>
        <h2 id="studio-journal-heading">The studio journal</h2>
        <Link href="/about">Inside the atelier <ArrowUpRight size={15} aria-hidden /></Link>
      </header>
      <div className={styles.panel}>
        <div className={styles.nextPocket}>
          <button type="button" onClick={() => turn(1)} aria-label="Next quotation">
            Next <ArrowRight size={16} aria-hidden />
          </button>
        </div>
        <div className={styles.pages} aria-live="polite" aria-atomic="true">
          {stories.map((story, page) => (
            <blockquote key={story.title} className={styles.quote} aria-hidden={page !== index}>
              <p>{story.text.split(/(?<=[.,])\s+/).map((phrase, part) => {
                const flower = specimens[(page + part) % specimens.length];
                return (
                  <Fragment key={part}>
                    {part > 0 && " "}{phrase}
                    {part < specimens.length && <> <span className={styles.sprig} aria-hidden="true">
                      <img src={flower.src} className={flower.shape} alt="" width={64} height={64} />
                    </span></>}
                  </Fragment>
                );
              })}</p>
            </blockquote>
          ))}
        </div>
        <div className={styles.prevPocket}>
          <button type="button" onClick={() => turn(-1)} aria-label="Previous quotation">
            <ArrowLeft size={16} aria-hidden /> Previous
          </button>
        </div>
      </div>
    </section>
  );
}
