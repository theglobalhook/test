"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// Cache during navigation, and use tab-scoped storage for reloads and full-page links.
const cache = new Map<string, number>();
function read(key: string, fallback: number) {
  if (cache.has(key)) return cache.get(key)!;
  try {
    const value = sessionStorage.getItem(key);
    const number = value === null ? fallback : Number(value);
    return Number.isFinite(number) && number >= 0 ? number : fallback;
  } catch { return fallback; }
}
function write(key: string, value: number) {
  cache.set(key, value);
  try { sessionStorage.setItem(key, String(value)); } catch { /* Memory still works. */ }
}
function pageKey(path: string, query: string) {
  const params = new URLSearchParams(query);
  params.sort();
  return path + (params.size ? "?" + params.toString() : "");
}
function shopKey() {
  return "gh:shop-count:" + pageKey(location.pathname, location.search);
}
export function readShopLimit() { return Math.max(12, read(shopKey(), 12)); }
export function saveShopLimit(limit: number) { write(shopKey(), limit); }

export default function ScrollMemory() {
  const path = usePathname();
  const key = pageKey(path, useSearchParams().toString());
  const previous = useRef<{ path: string; key: string } | null>(null);

  useLayoutEffect(() => {
    const original = history.scrollRestoration;
    history.scrollRestoration = "manual";
    return () => { history.scrollRestoration = original; };
  }, []);

  useLayoutEffect(() => {
    // In-page filter and account tab changes keep their own navigation behavior.
    const editInPlace = previous.current?.path === path && previous.current.key !== key &&
      (path === "/shop" || path === "/account");
    previous.current = { path, key };
    const storageKey = "gh:scroll:" + key;
    const target = read(storageKey, 0);
    let restoring = !editInPlace && !location.hash;
    let last = restoring ? target : window.scrollY;
    let frame = 0;
    let settled: ReturnType<typeof setTimeout> | undefined;
    let resize: ResizeObserver | undefined;
    const main = document.getElementById("main");

    function stopRestoring() {
      restoring = false;
      cancelAnimationFrame(frame);
      clearTimeout(settled);
      resize?.disconnect();
    }
    function restore() {
      if (!restoring) return;
      if (location.hash) { stopRestoring(); return; }
      clearTimeout(settled);
      if (Math.abs(window.scrollY - target) > 1) window.scrollTo({ top: target, behavior: "instant" });
      if (Math.abs(window.scrollY - target) <= 1 && !main?.querySelector(".loading")) {
        // Hydrated carousels and fonts can change heights after the first paint.
        settled = setTimeout(stopRestoring, 400);
        last = window.scrollY;
      }
    }
    function record() {
      if (!restoring && location.pathname === path) last = window.scrollY;
    }
    function save() {
      write(storageKey, last);
    }
    function captureLink(event: MouseEvent) {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!link || link.getAttribute("target") === "_blank") return;
      record();
      save();
    }
    function takeControl() {
      if (restoring) { stopRestoring(); last = window.scrollY; }
    }

    if (restoring) {
      window.scrollTo({top: target, behavior: "instant"});
      frame = requestAnimationFrame(restore);
      if (main && typeof ResizeObserver !== "undefined") {
        resize = new ResizeObserver(() => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(restore);
        });
        resize.observe(main);
      }
    }
    window.addEventListener("scroll", record, {passive:true});
    window.addEventListener("pagehide", save);
    document.addEventListener("click", captureLink, true);
    window.addEventListener("hashchange", takeControl);
    for (const name of ["wheel","touchstart","pointerdown","keydown"]) {
      window.addEventListener(name, takeControl, {passive:true, capture:true});
    }
    return () => {
      stopRestoring();
      save();
      window.removeEventListener("scroll", record);
      window.removeEventListener("pagehide", save);
      document.removeEventListener("click", captureLink, true);
      window.removeEventListener("hashchange", takeControl);
      for (const name of ["wheel","touchstart","pointerdown","keydown"]) {
        window.removeEventListener(name, takeControl, true);
      }
    };
  }, [key, path]);
  return null;
}
