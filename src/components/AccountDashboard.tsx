"use client";

import { AccountTabRow } from "./AccountTabRow";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowUpRight, BookOpen, ChevronRight, Flower2, Heart, HelpCircle,
  MapPin, MessageCircle, ShoppingBag, UserRound,
} from "lucide-react";
import { ProductCard, Empty } from "./common";
import { StateBoundary, useShop } from "./store";
import { StoreAddress } from "./StoreAddress";
import type { CustomRequest, Product } from "@/lib/model";
import { OrderHistory } from "./OrderHistory";
import s from "./account-dashboard.module.css";

const sections = [
  { key: "profile", label: "My profile", icon: UserRound },
  { key: "addresses", label: "Addresses", icon: MapPin },
  { key: "wishlist", label: "Wishlist", icon: Heart },
  { key: "orders", label: "Orders", icon: ShoppingBag },
  { key: "requests", label: "Custom requests", icon: Flower2 },
] as const;

const supportLinks = [
  { href: "/contact", text: "Contact the store", icon: MessageCircle },
  { href: "/policies", text: "Store policies", icon: BookOpen },
  { href: "/policies/returns", text: "Returns & refunds", icon: BookOpen },
  { href: "/faq", text: "FAQ", icon: HelpCircle },
];

function StoreHelp() {
  return (
    <aside className={s.support} aria-label="Store information">
      <div className={s.location}>
        <MapPin size={22} strokeWidth={1.5} aria-hidden />
        <div><h2>The Global Hook</h2><StoreAddress /></div>
      </div>
      <nav aria-label="Store help" className={s.supportLinks}>
        {supportLinks.map(({ href, text, icon: Icon }) => (
          <Link href={href} key={href}><Icon size={16} aria-hidden />{text}<ArrowUpRight size={14} aria-hidden /></Link>
        ))}
      </nav>
    </aside>
  );
}

function AddressSummary() {
  const { data } = useShop();
  const address = data.addresses.find(item => item.isDefault);
  return (
    <aside className={s.addressNote}>
      <MapPin size={23} strokeWidth={1.4} aria-hidden />
      <h3>Default delivery address</h3>
      {address ? (
        <address><strong>{address.name}</strong><br />
          {[address.house, address.street, address.landmark].filter(Boolean).join(", ")}<br />
          {address.city}, {address.state} {address.pin}
        </address>
      ) : <p>Choose a default address to use at checkout.</p>}
      <Link href="/account?tab=addresses">{address ? "Manage addresses" : "Add an address"}<ChevronRight size={15} aria-hidden /></Link>
    </aside>
  );
}

function Wishlist({ products }: { products: Product[] }) {
  const { data } = useShop();
  const byId = new Map(products.map(p => [p.id, p]));
  const saved = data.wishlist.flatMap(id => byId.get(id) ?? []);
  return (
    <section>
      <div className={s.panelHeading}>
        <h2>My wishlist</h2>
        <span>{saved.length} saved {saved.length === 1 ? "piece" : "pieces"}</span>
      </div>
      {saved.length ? (
        <div className={s.wishes}>{saved.map(p => <ProductCard p={p} key={p.id} />)}</div>
      ) : (
        <Empty title="Save a flower you love" href="/shop" label="Explore flowers">
          Tap the heart on a flower to keep it here.
        </Empty>
      )}
    </section>
  );
}

type Props = {
  tab: string;
  products: Product[];
  profile: ReactNode;
  addresses: ReactNode;
  requests: ReactNode;
};
export function AccountDashboard({ tab, products, profile, addresses, requests }: Props) {
  const { data } = useShop();
  const active = sections.find(section => section.key === tab)?.key ?? "profile";
  const name = data.user?.name.trim();
  return (
    <div className={s.page}>
      <StateBoundary>
        <header className={s.header}>
          <div className={s.greeting}>
            <p>Customer account</p>
            <h1>{name ? <>Hello, <em>{name}</em></> : "Your account"}</h1>
          </div>
          <AccountTabRow active={active}>
            {sections.map(({ key, label, icon: Icon }) => (
              <Link href={"/account?tab=" + key} scroll={false} key={key}
                aria-current={active === key ? "page" : undefined}>
                <Icon size={17} strokeWidth={1.65} aria-hidden />{label}
              </Link>
            ))}
          </AccountTabRow>
        </header>
        <div className={s.panel} key={(data.user?.id || "guest") + active}>
          {active === "orders" && <OrderHistory />}
          {active === "wishlist" && <Wishlist products={products} />}
          {active === "requests" && requests}
          {active === "addresses" && addresses}
          {active === "profile" && (data.user
            ? <div className={s.profileGrid}>{profile}<AddressSummary /></div>
            : profile)}
        </div>
        <StoreHelp />
      </StateBoundary>
    </div>
  );
}

const requestGroups = ["All requests", "Under review", "Quoted", "Ordered", "Closed"] as const;
type RequestGroup = (typeof requestGroups)[number];
function requestGroup(request: CustomRequest): RequestGroup {
  if (/cancelled|canceled|declined|rejected/i.test(request.status)) return "Closed";
  if (("orderId" in request && request.orderId) || /^(paid|payment received|in production|dispatched|delivered)$/i.test(request.status)) return "Ordered";
  if (request.quotePrice != null) return "Quoted";
  return "Under review";
}
export function RequestBrowser({ rows, children }: { rows: CustomRequest[]; children: (r: CustomRequest) => ReactNode }) {
  const [active, select] = useState<RequestGroup>("All requests");
  const visible = rows.filter(r => active === "All requests" || requestGroup(r) === active);
  return (
    <div className={s.orderLayout}>
      <div className={s.filters} role="group" aria-label="Filter custom requests">
        {requestGroups.map(group => {
          const count = group === "All requests" ? rows.length : rows.filter(r => requestGroup(r) === group).length;
          if (group === "Closed" && !count && active !== group) return null;
          return <button type="button" key={group} aria-pressed={group === active} onClick={() => select(group)}>
            <span>{group}</span><b>{count}</b>
          </button>;
        })}
      </div>
      <div>{visible.length ? visible.map(children) : (
        <div className={s.noMatch}><Flower2 size={28} aria-hidden /><h3>No requests in this group</h3>
          <button className="text-link" onClick={() => select("All requests")}>Show all requests</button>
        </div>
      )}</div>
    </div>
  );
}
