// Global Hook product page: shared shop cards.
"use client";
import { Crumbs, Empty, ProductCard, Field } from "../common";
const renderGlobalHookFlower: (product: import("@/lib/model").Product, index: number, products: import("@/lib/model").Product[]) => import("react").ReactNode = (p) => (
              <ProductCard key={p.id} p={p} />
            );
export function RelatedShopFlowers({items,className}: {items: import("@/lib/model").Product[];className:string}) {
  return <div className={[className, "product-grid"].filter(Boolean).join(" ")}>{items.map(renderGlobalHookFlower)}</div>;
}
