"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export function ProductCarousel({ children, label = "Products" }: { children: ReactNode; label?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const id = useId();
  const [ends, setEnds] = useState({ first: true, last: true });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    function update() {
      if (!el) return;
      const first = el.scrollLeft <= 2;
      const last = el.scrollWidth - el.clientWidth - el.scrollLeft <= 2;
      setEnds(old => old.first === first && old.last === last ? old : { first, last });
    }
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(update);
    observer?.observe(el);
    for (const child of el.children) observer?.observe(child);
    el.addEventListener("scroll", update, { passive: true });
    update();
    return () => { observer?.disconnect(); el.removeEventListener("scroll", update); };
  }, [children]);

  function step(direction: number) {
    const el = track.current;
    if (!el) return;
    const left = el.getBoundingClientRect().left;
    const offsets = Array.from(el.children, card => card.getBoundingClientRect().left - left);
    const delta = direction > 0 ? offsets.find(x => x > 2) : offsets.reverse().find(x => x < -2);
    if (delta !== undefined) el.scrollBy({
      left: delta, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return <div className="tgh-carousel">
    <div id={id} ref={track} className="tgh-track" role="region" aria-label={label} tabIndex={0}>{children}</div>
    {!(ends.first && ends.last) && <div className="tgh-controls">
      <button type="button" aria-label="Previous products" aria-controls={id} disabled={ends.first}
        onClick={() => step(-1)}><ChevronLeft aria-hidden size={18} /></button>
      <button type="button" aria-label="Next products" aria-controls={id} disabled={ends.last}
        onClick={() => step(1)}><ChevronRight aria-hidden size={18} /></button>
    </div>}
  </div>;
}
