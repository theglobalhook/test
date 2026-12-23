"use client";

import { useEffect, useRef, type ReactNode } from "react";
import s from "./account-dashboard.module.css";

export function AccountTabRow({ active, children }: { active: string; children: ReactNode }) {
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const row = nav.current;
    if (!row) return;
    function revealSelection() {
      if (!row || row.scrollWidth <= row.clientWidth) return;
      const selected = row.querySelector<HTMLElement>('[aria-current="page"]');
      if (!selected) return;
      const item = selected.getBoundingClientRect();
      const bounds = row.getBoundingClientRect();
      const padding = 6;
      if (item.right > bounds.right - padding) row.scrollLeft += item.right - bounds.right + padding;
      else if (item.left < bounds.left + padding) row.scrollLeft += item.left - bounds.left - padding;
    }
    revealSelection();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", revealSelection);
      return () => window.removeEventListener("resize", revealSelection);
    }
    const observer = new ResizeObserver(revealSelection);
    observer.observe(row);
    return () => observer.disconnect();
  }, [active]);
  return <nav className={s.tabs} aria-label="Account navigation" ref={nav}>{children}</nav>;
}
