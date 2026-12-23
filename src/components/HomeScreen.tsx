"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, ShoppingBag, UserRound, X } from "lucide-react";
import { useShop } from "./store";
import styles from "./home-screen.module.css";

const destinations = [
  { name: "Home", href: "/" },
  { name: "Shop", href: "/shop" },
  { name: "Custom", href: "/custom" },
  { name: "Occasion", href: "/occasion" },
  { name: "Bulk Orders", href: "/custom/bulk" },
  { name: "About", href: "/about" },
];

export function StudioNavigation() {
  const pathname = usePathname();
  return <NavigationBar key={pathname} pathname={pathname} />;
}

function NavigationBar({ pathname }: { pathname: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const element = header.current;
    if (!element) return;
    const root = document.documentElement;
    function measure() {
      if (!element) return;
      const height = element.dataset.pinned === "true" ? element.offsetHeight : 0;
      root.style.setProperty("--gh-nav-offset", height + "px");
    }
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(element);
    return () => {
      observer?.disconnect();
      root.style.removeProperty("--gh-nav-offset");
    };
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOutside(event: Event) {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setMenuOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggle.current?.focus();
      }
    }
    function closeOnResize() {
      if (toggle.current && toggle.current.getClientRects().length === 0) setMenuOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeOnResize);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", closeOnResize);
    };
  }, [menuOpen]);

  const { data } = useShop();
  const count = data.cart.reduce((total, item) => total + item.qty, 0);

  return (
    <>
    <header ref={header} data-pinned={!["cart", "checkout", "account", "orders"].includes(pathname.split("/")[1])} className={`${styles.navSpace} ${pathname === "/" ? styles.onSky : ""}`}>
      <div className={styles.navbar}>
        <Link className={styles.logo} href="/" aria-label="The Global Hook home">
          <img src="/images/brand/symbol.webp" alt="" width="34" height="37" />
        </Link>
        <div className={styles.tools}>
          <Link href="/cart" prefetch={pathname !== "/cart"} aria-label={`Shopping bag, ${count} items`} aria-current={pathname === "/cart" ? "page" : undefined}>
            <ShoppingBag aria-hidden size={19} strokeWidth={1.65} />
            {count > 0 && <span className={styles.count}>{count}</span>}
          </Link>
          <Link href="/account" aria-label="Customer profile" aria-current={pathname === "/account" ? "page" : undefined}>
            <UserRound aria-hidden size={19} strokeWidth={1.65} />
          </Link>
          <button className={styles.menuToggle} type="button" ref={toggle}
            aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen}
            aria-controls="storefront-pages" onClick={() => setMenuOpen(open => !open)}>
            {menuOpen ? <X aria-hidden size={21} /> : <Menu aria-hidden size={21} />}
          </button>
        </div>
        <nav id="storefront-pages" data-open={menuOpen} className={styles.links} aria-label="Main navigation">
          {destinations.map(({ name, href }) => {
            const active = pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
            return <Link key={href} href={href} prefetch={active ? false : true} onClick={() => setMenuOpen(false)} aria-current={active ? "page" : undefined}>
              <span className={styles.linkLabel}>{name}
              <svg className={styles.underline} aria-hidden="true" focusable="false">
                <line x1="0" x2="100%" y1="2" y2="2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg></span>
            </Link>;
          })}
        </nav>
      </div>
    </header>
    <div className={styles.trustTicker} data-home={pathname === "/"} aria-label="More than 5,000 orders successfully delivered">
      <div className={styles.tickerTrack}>
        <span>5,000+ orders successfully delivered</span><i aria-hidden="true">✳</i><span>Thoughtful flowers, made to last</span><i aria-hidden="true">✳</i><span>Bulk orders for weddings, events &amp; teams</span><i aria-hidden="true">✳</i>
        <span aria-hidden="true">5,000+ orders successfully delivered</span><i aria-hidden="true">✳</i><span aria-hidden="true">Thoughtful flowers, made to last</span><i aria-hidden="true">✳</i><span aria-hidden="true">Bulk orders for weddings, events &amp; teams</span><i aria-hidden="true">✳</i>
      </div>
    </div>
    </>
  );
}

function Bouquet() {
  return (
    <picture className={styles.foreground}>
      <source media="(max-width: 768px), (max-width: 950px) and (max-height: 500px)" srcSet="/images/home-v2/phone-bouquet.webp" />
      <img src="/images/home-v2/bouquet.webp" fetchPriority="high"
        alt="Hands holding a ribbon-tied bouquet of pink and ivory chenille flowers" />
    </picture>
  );
}

// The bloom tilts toward the pointer. Its inner image floats independently.
function lean(event: React.PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
  const el = event.currentTarget;
  const bounds = el.getBoundingClientRect();
  el.style.setProperty("--lean-x", ((event.clientX - bounds.left) / bounds.width * 8 - 4).toFixed(2) + "px");
  el.style.setProperty("--lean-y", ((event.clientY - bounds.top) / bounds.height * 5 - 2.5).toFixed(2) + "px");
}

export function SkyHero() {
  return (
    <section className={styles.hero} aria-labelledby="campaign-title" onPointerMove={lean} onPointerLeave={e => { e.currentTarget.style.removeProperty("--lean-x"); e.currentTarget.style.removeProperty("--lean-y"); }}>
      <div className={styles.cloudfield} aria-hidden="true">
        <div className={styles.highWind} />
        <div className={styles.lowWind} />
      </div>
      <h1 id="campaign-title" className={styles.wordmark}>
        <svg className={styles.inscription} role="img" aria-label="The Global Hook" viewBox="0 0 1455 136" focusable="false">
          <defs>
            {/* Replace only the first word. GLOBAL HOOK stays in one continuous source image. */}
            <clipPath id="global-hook-words"><rect x="330" width="1125" height="136" /></clipPath>
            <mask id="global-hook-ink" maskUnits="userSpaceOnUse" x="0" y="0" width="1455" height="136" style={{ maskType: "alpha" }}>
              <image href="/images/brand/wordmark-horizontal-ivory.webp" width="1455" height="136" />
            </mask>
            <radialGradient id="hook-sheen"><stop stopColor="#d993a6"/><stop offset=".5" stopColor="#f0bdca"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></radialGradient>
          </defs>
          <g clipPath="url(#global-hook-words)" mask="url(#global-hook-ink)">
            <rect width="1455" height="136" fill="#fff"/>
            <circle className={styles.loopLight} r="40" fill="url(#hook-sheen)">
              <animateMotion dur="9s" repeatCount="indefinite" path="M1173 59 C1137 -20 1045 -13 1045 62 C1045 140 1136 139 1173 59 C1210 -19 1301 -12 1301 61 C1301 138 1211 138 1173 59 Z"/>
            </circle>
          </g>
          {/* A companion THE with fine serifs, drawn on the original cap line and baseline. */}
          <g fill="#fff">
            <path d="M2 3H101L102 20H100Q98 6 86 6H58V107Q58 115 67 116V118H36V116Q45 115 45 107V6H18Q6 6 3 20H1Z"/>
            <path d="M107 3H138V5Q129 6 129 14V56H193V14Q193 6 184 5V3H215V5Q206 6 206 14V107Q206 115 215 116V118H184V116Q193 115 193 107V59H129V107Q129 115 138 116V118H107V116Q116 115 116 107V14Q116 6 107 5Z"/>
            <path d="M225 3H311L312 19H310Q307 6 296 6H247V56H282Q292 56 293 46H295V69H293Q292 59 282 59H247V115H298Q310 115 315 100H317L314 118H225V116Q234 115 234 107V14Q234 6 225 5Z"/>
          </g>
        </svg>
      </h1>
      <Bouquet />
      <img className={`${styles.daisy} ${styles.leftDaisy}`} src="/images/hero/daisy-pink.webp" alt="" />
      <img className={`${styles.daisy} ${styles.rightDaisy}`} src="/images/hero/daisy-ivory.webp" alt="" />
      <div className={styles.baseline}>
        <blockquote className={styles.quote}>
          <span>“A petal shaped by hand,</span>{" "}
          <span>a ribbon drawn around the stems,</span>{" "}
          <span>a little of this afternoon</span>{" "}
          <span>to take home with you.”</span>
        </blockquote>
        <div className={styles.actions}>
          <Link className={styles.shop} href="/shop">Explore collection</Link>
          <Link className={styles.custom} href="/custom/bulk">Bulk orders</Link>
        </div>
      </div>
    </section>
  );
}
