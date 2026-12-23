import { createContext, useContext } from "react";
export const sortOrders = [
  { key: "featured", label: "Featured", match: /feature|recommended/i },
  {
    key: "newest",
    label: "Newest",
    match: /newest|latest|new arrivals|recent/i,
  },
  {
    key: "low",
    label: "Price: low to high",
    match: /low.*high|ascend|cheapest|lowest|^low$/i,
  },
  {
    key: "high",
    label: "Price: high to low",
    match: /high.*low|descend|highest|^high$/i,
  },
  { key: "best", label: "Best selling", match: /best.?sell|popular|^best$/i },
] as const;
export type ExtraSort = (typeof sortOrders)[number]["key"];
export const CatalogOrder = createContext<ExtraSort | null>(null);
export const useCatalogOrder = () => useContext(CatalogOrder);
type Sortable = {
  price: number;
  featured?: number;
  created?: number | string;
  sales?: number;
};
function timestamp(value: number | string | undefined) {
  if (typeof value === "number") return value;
  if (!value) return 0;
  return Number(value) || Date.parse(value) || 0;
}
export function orderShopResults<T>(rows: T, by: ExtraSort | null): T {
  if (
    !by ||
    !Array.isArray(rows) ||
    rows.length < 2 ||
    typeof rows[0]?.price !== "number"
  )
    return rows;
  return [...rows].sort((a: Sortable, b: Sortable) => {
    switch (by) {
      case "low":
        return a.price - b.price;
      case "high":
        return b.price - a.price;
      case "newest":
        return timestamp(b.created) - timestamp(a.created);
      case "best":
        return (
          (b.sales || 0) - (a.sales || 0) ||
          (a.featured ?? 0) - (b.featured ?? 0)
        );
      case "featured":
        return (a.featured ?? 0) - (b.featured ?? 0);
    }
  }) as T;
}
