"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ShoppingBag, UserRound, Menu, X, Send, Instagram } from "lucide-react";
import { categories } from "@/lib/model";
import { policyTitles } from "@/lib/copy";
import { api, useShop } from "./store";
const links = [
  ["Home", "/"],
  ["Shop", "/shop"],
  ["Custom", "/custom"],
  ["About", "/about"],
];
export function BrandSeal({ id = "mast-seal" }: { id?: string }) {
  return (
    <span className="brand-seal" aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <defs>
          <path
            id={id}
            d="M50,50 m-39,0 a39,39 0 1,1 78,0 a39,39 0 1,1 -78,0"
          />
        </defs>
        <g>
          <text>
            <textPath href={"#" + id} textLength="244" lengthAdjust="spacing">
              THE GLOBAL HOOK · FLOWERS THAT LAST ·{" "}
            </textPath>
          </text>
        </g>
      </svg>
      <img alt="" src="/images/hero/daisy-pink.webp" />
      <b>TGH</b>
    </span>
  );
}
export function Header() {
  const path = usePathname(),
    { data } = useShop(),
    [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") setMenu(false);
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  const total = data.cart.reduce((n, c) => n + c.qty, 0);
  const nav = links.map(([name, href]) => {
    const active = href === "/" ? path === "/" : path.startsWith(href);
    return (
      <Link
        key={href}
        className={active ? "active" : ""}
        aria-current={active ? "page" : undefined}
        href={href}
        onClick={() => setMenu(false)}
      >
        {name}
      </Link>
    );
  });
  return (
    <>
      {path === "/" && (
        <div className="masthead">
          <span>Handcrafted with love</span>
          <i />
          <BrandSeal />
          <i />
          <span>Flowers that last</span>
        </div>
      )}
      <header className="nav-wrap">
        <div className="navbar">
          <Link
            href="/"
            className="nav-brand"
            aria-label="The Global Hook home"
          >
            <img
              className="nav-symbol"
              src="/images/brand/symbol.webp"
              alt=""
            />
            <img
              className="nav-wordmark"
              src="/images/brand/wordmark-horizontal-plum.webp"
              alt="The Global Hook"
            />
          </Link>
          <nav aria-label="Main navigation" className="desktop-nav">
            {nav}
          </nav>
          <div className="nav-tools">
            <Link
              className={
                "icon-link " + (path.startsWith("/cart") ? "chosen" : "")
              }
              href="/cart"
              aria-label={"Shopping bag, " + total + " items"}
            >
              <ShoppingBag />
              <span className="bag-count">{total}</span>
            </Link>
            <Link
              className="icon-link profile-link"
              href="/account"
              aria-label="Customer profile"
            >
              <UserRound />
            </Link>
            <button
              className="mobile-toggle"
              aria-label={menu ? "Close menu" : "Open menu"}
              aria-expanded={menu}
              aria-controls="mobile-menu"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {menu && (
          <nav
            id="mobile-menu"
            className="mobile-nav"
            aria-label="Mobile navigation"
          >
            {nav}
          </nav>
        )}
      </header>
    </>
  );
}
export function Newsletter() {
  const [email, setEmail] = useState(""),
    [sent, setSent] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <section className="newsletter">
      <div>
        <h2>Letters from The Global Hook</h2>
        <p>
          Discover new creations, thoughtful gifting ideas, and little things
          worth remembering.
        </p>
      </div>
      {sent ? (
        <p className="newsletter-done" role="status">
          Your email is on our mailing list. Thank you.
        </p>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              await api("newsletter", { email });
              setSent(true);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="sr-only" htmlFor="letter-email">
            Email address
          </label>
          <input
            id="letter-email"
            type="email"
            placeholder="Your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <button aria-label="Subscribe to store updates" disabled={busy}>
            <Send size={20} />
          </button>
          {error && <span role="alert">{error}</span>}
        </form>
      )}
    </section>
  );
}
export function Footer({
  contact,
  instagram,
  pinterest,
}: {
  contact: string;
  instagram: string;
  pinterest: string;
}) {
  return (
    <footer>
      <Newsletter />
      <div className="footer-content">
        <div className="footer-brand">
          <img alt="The Global Hook" src="/images/brand/wordmark-ivory.webp" />
          <p>
            Hand-shaped flowers for gifts, keepsakes and the spaces we call
            home.
          </p>
        </div>
        <div>
          <h3>Explore</h3>
          <Link href="/shop">Shop all flowers</Link>
          {categories.map((c) => (
            <Link key={c} href={"/shop?category=" + encodeURIComponent(c)}>
              {c}
            </Link>
          ))}
        </div>
        <div>
          <h3>Our store</h3>
          <Link href="/about">Our story</Link>
          <Link href="/custom">Custom orders</Link>
          <Link href="/account?tab=orders">Track an order</Link>
          <Link href="/faq">Frequently asked questions</Link>
          <Link href="/contact">Contact the store</Link>
          {contact && <a href={"mailto:" + contact}>{contact}</a>}
          {instagram && (
            <a href={instagram} rel="noreferrer" target="_blank">
              <Instagram size={14} /> Instagram
            </a>
          )}
          {pinterest && (
            <a href={pinterest} rel="noreferrer" target="_blank">
              Pinterest
            </a>
          )}
        </div>
        <div>
          <h3>Policies</h3>
          {Object.entries(policyTitles).map(([k, t]) => (
            <Link key={k} href={"/policies/" + k}>
              {t}
            </Link>
          ))}
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getUTCFullYear()} The Global Hook</span>
        <span>Prepaid online payments · INR ₹</span>
      </div>
    </footer>
  );
}
