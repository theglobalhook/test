export const categories = [
  "Mini Bouquet",
  "Classic Bouquet",
  "Grand Flowers",
  "Vase Luxury Arrangement",
  "Single Stems",
  "Flower Gift Box",
] as const;
export const occasions = [
  "Anniversary", "Birthday", "Valentine’s Day", "Graduation Day",
  "Thank You", "Just Because", "Wedding", "Congratulations",
] as const;
export const collections = [
  "New Arrivals",
  "Bestsellers",
  "Trending Now",
  "Customer Favorites",
  "Luxury Collection",
] as const;
export const customTypes = [
  "Mini Bouquet",
  "Classic Bouquet",
  "Grand Bouquet",
  "Vase Arrangement",
  "Single Stems",
  "Gift Box",
] as const;
export const palettes = [
  { name: "Rose garden", color: "#cc8799" },
  { name: "Warm ivory", color: "#ede4cf" },
  { name: "Peach light", color: "#e7ad88" },
  { name: "Lilac haze", color: "#ae9ab9" },
  { name: "Wild meadow", color: "#91a689" },
  { name: "Deep plum", color: "#6e2c43" },
];
export type Category = (typeof categories)[number];
export interface Product {
  id: string;
  name: string;
  subtitle?: string;
  video?: string;
  steps?: { text: string; media?: string }[];
  comboPrices?: number[];
  comboPieces?: number[];
  category: string;
  flower: string;
  color: string;
  image: string;
  gallery: { src: string; label: string }[];
  price: number;
  original: number;
  size: string;
  materials: string;
  description: string;
  occasions: string[];
  created: number;
  featured: number;
  luxury: boolean;
  availability: "Made to order" | "By request";
  sales: number;
  saves: number;
  seo?: { title?: string; h1?: string; description?: string; primaryKeyword?: string; secondaryKeywords?: string[]; searchIntent?: string; canonicalUrl?: string; indexing?: string; imageAlt?: string; socialImage?: string; ogTitle?: string; ogDescription?: string };
}
export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  bio: string;
  avatar: string | null;
}
export interface Address {
  id: string;
  label: string;
  name: string;
  phone: string;
  alternate: string;
  house: string;
  street: string;
  landmark: string;
  city: string;
  state: string;
  pin: string;
  country: string;
  isDefault: boolean;
}
export interface CartItem {
  id: string;
  qty: number;
  product: Product;
}
export interface ShopState {
  user: User | null;
  cart: CartItem[];
  wishlist: string[];
  addresses: Address[];
  demoAccount: boolean;
}
export interface Review {
  id: string;
  name: string;
  avatar: string | null;
  rating: number;
  title: string;
  body: string;
  productId: string;
  productName: string;
  created: string;
  image: string | null;
  verifiedPurchase?: boolean;
}
export interface Line {
  customRequestId?: string;
  id: string;
  name: string;
  image: string;
  category: string;
  color: string;
  qty: number;
  price: number;
  original: number;
}
export interface Totals {
  coupon?: string; couponDiscount?: number; payInFullDiscount?: number;
  original: number;
  discount: number;
  subtotal: number;
  shipping: number;
  tax: number;
  taxConfigured: boolean;
  total: number;
}
export interface Order {
  settlement?: import("./checkout-model").Settlement; firstName?: string; lastName?: string;
  id: string;
  created: string;
  status: string;
  paymentMode: string;
  paymentId: string;
  paidOnline?: number;
  dueOnDelivery?: number;
  address: Address;
  name: string;
  email: string;
  items: Line[];
  totals: Totals;
  tracking: string;
  deliveryEstimate?: string;
  events: { status: string; date: string }[];
}
export interface CustomRequest {
  orderId?: string; orderStatus?: string;
  id: string;
  status: string;
  created: string;
  details: Record<string, string>;
  images: string[];
  quote: string;
  quotePrice: number | null;
  quoteDate: string;
}
export function money(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: Number.isInteger(n) ? 0 : 2,
  }).format(n);
}
export function discount(p: { price: number; original: number }) {
  return p.original > p.price
    ? Math.round((1 - p.price / p.original) * 100)
    : 0;
}
export function when(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(date));
}
export function inIndiaToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export const blankAddress = {
  id: "",
  label: "Home",
  name: "",
  phone: "",
  alternate: "",
  house: "",
  street: "",
  landmark: "",
  city: "",
  state: "",
  pin: "",
  country: "India",
  isDefault: false,
} satisfies Address;
export function collectionProducts(
  products: Product[],
  group: string,
): Product[] {
  const items = [...products];
  if (group === "Luxury Collection")
    return items
      .filter((p) => p.luxury)
      .sort((a, b) => a.featured - b.featured);
  if (group === "Bestsellers")
    return items.sort((a, b) => b.sales - a.sales || a.featured - b.featured);
  if (group === "Customer Favorites")
    return items.sort((a, b) => b.saves - a.saves || a.featured - b.featured);
  if (group === "New Arrivals")
    return items.sort((a, b) => b.created - a.created);
  if (group === "Trending Now")
    return items.sort(
      (a, b) =>
        b.sales + b.saves - (a.sales + a.saves) || a.featured - b.featured,
    );
  return items.sort((a, b) => a.featured - b.featured);
}
