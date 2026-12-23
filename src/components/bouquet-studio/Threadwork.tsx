"use client";
import { useState } from "react";
import { Pause, Play } from "lucide-react";
import s from "./studio.module.css";

const pieces = [
  ["mini", "mini", "Mini Bouquet"],
  ["classic", "classic", "Classic Bouquet"],
  ["grand", "grand", "Grand Bouquet"],
  ["vase", "vase", "Vase Arrangement"],
  ["single", "stem", "Single Stems"],
  ["box", "box", "Gift Box"],
] as const;
function example(value: string) {
  return (
    pieces.find(([shape]) => value.toLowerCase().includes(shape)) ?? pieces[1]
  );
}
export function shapeOf(value: string) {
  return example(value)[0];
}
export function FlowerDisplay({ shape }: { shape: string }) {
  const [, piece, name] = example(shape),
    [paused, setPaused] = useState(false);
  return (
    <figure className={s.flowerDisplay} data-paused={paused}>
      <div className={s.photoWindow} key={shape || "making"}>
        <img
          className={s.flowerMain}
          data-making={!shape}
          src={
            shape
              ? `/images/products/${piece}-1.webp`
              : "/images/brand/maker.webp"
          }
          alt={
            shape
              ? name + " with hand-shaped petals and stems"
              : "Hands bending a blush chenille petal around a flower head"
          }
        />
        <span className={s.flowerInset}>
          <img
            src={`/images/products/${piece}-1-detail.webp`}
            alt="Close-up of the handmade petals"
          />
        </span>
      </div>
      <figcaption>
        <span>
          {shape ? (
            <>
              {name} <i>·</i> Petal detail
            </>
          ) : (
            "Shaping a petal by hand"
          )}
        </span>
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? "Play flower motion" : "Pause flower motion"}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
      </figcaption>
    </figure>
  );
}
