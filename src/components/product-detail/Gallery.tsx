"use client";
import { useRef, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import styles from "./detail.module.css";

export type FlowerPhoto = { src: string; label: string };
export function Gallery({
  name,
  photos,
}: {
  name: string;
  photos: FlowerPhoto[];
}) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(1);
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const photo = photos[active] || photos[0];
  const thumbnails = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tray = thumbnails.current,
      thumb = tray?.children[active];
    if (!tray || !thumb) return;
    const bounds = tray.getBoundingClientRect(),
      selected = thumb.getBoundingClientRect();
    const delta =
      selected.left < bounds.left
        ? selected.left - bounds.left
        : selected.right > bounds.right
          ? selected.right - bounds.right
          : 0;
    if (delta)
      tray.scrollBy({
        left: delta,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }, [active]);
  if (!photo) return null;
  function step(n: number) {
    setActive((i) => (i + n + photos.length) % photos.length);
    setZoom(1);
  }
  function open() {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    setZoom(1);
    dialog.current?.showModal();
  }
  return (
    <div className={styles.gallery}>
      <div
        className={styles.photo}
        role="group"
        aria-label="Product photo gallery"
        onKeyDown={(e) => {
          if (photos.length < 2 || !["ArrowLeft", "ArrowRight"].includes(e.key))
            return;
          e.preventDefault();
          step(e.key === "ArrowLeft" ? -1 : 1);
        }}
      >
        <button
          type="button"
          className={styles.photoOpen}
          aria-label={"Enlarge " + name + " " + photo.label}
          onClick={open}
          onTouchStart={(e) => {
            const t = e.touches[0];
            start.current = { x: t.clientX, y: t.clientY };
            swiped.current = false;
          }}
          onTouchEnd={(e) => {
            const t = e.changedTouches[0],
              s = start.current;
            start.current = null;
            if (!s || photos.length < 2) return;
            const dx = t.clientX - s.x;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(t.clientY - s.y)) {
              swiped.current = true;
              step(dx < 0 ? 1 : -1);
            }
          }}
          onTouchCancel={() => {
            start.current = null;
            swiped.current = false;
          }}
        >
          <img
            key={photo.src}
            src={photo.src}
            alt={name + " – " + photo.label}
            width={800}
            height={900}
            fetchPriority="high"
          />
          <span className={styles.expand}>
            <Expand size={17} />
          </span>
        </button>
        {photos.length > 1 && (
          <>
            <button
              type="button"
              className={styles.photoPrev}
              aria-label="Previous product photo"
              onClick={() => step(-1)}
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.photoNext}
              aria-label="Next product photo"
              onClick={() => step(1)}
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
            <span className={styles.visuallyHidden} role="status">
              Photo {active + 1} of {photos.length}, {photo.label}
            </span>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div
          ref={thumbnails}
          className={styles.thumbs}
          aria-label="Product photographs"
        >
          {photos.map((image, i) => (
            <button
              type="button"
              key={image.src}
              aria-pressed={active === i}
              aria-label={"Show " + image.label}
              onClick={() => setActive(i)}
            >
              <img src={image.src} alt="" width={76} height={76} />
              <span>{image.label}</span>
            </button>
          ))}
        </div>
      )}
      <dialog
        className={styles.lightbox}
        ref={dialog}
        aria-label={name + " photographs"}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        onKeyDown={(e) => {
          if ((e.target as HTMLElement).tagName === "INPUT") return;
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
      >
        <div className={styles.lightboxHead}>
          <strong>{name}</strong>
          <button
            type="button"
            aria-label="Close enlarged image"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className={styles.zoomStage}>
          <img
            src={photo.src}
            alt={name + " – " + photo.label}
            style={{ width: zoom * 100 + "%" }}
          />
        </div>
        <div className={styles.lightboxFoot}>
          {photos.length > 1 && (
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => step(-1)}
            >
              <ChevronLeft />
            </button>
          )}
          <label>
            Zoom{" "}
            <input
              aria-label="Image zoom"
              type="range"
              min="1"
              max="2.5"
              step=".25"
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
            />
          </label>
          {photos.length > 1 && (
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => step(1)}
            >
              <ChevronRight />
            </button>
          )}
        </div>
      </dialog>
    </div>
  );
}
