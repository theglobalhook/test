import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { categories, type Product } from "./model";
import { seedProducts } from "./seed";
export const demoCatalogIds = seedProducts.map((product) => product.id);

const text = z.string().trim().min(1);
const imageFile = text
  .regex(/^\/images\/products\/[a-zA-Z0-9_/-]+\.(webp|jpe?g|png)$/)
  .refine(
    (src) => existsSync(path.join(process.cwd(), "public", src)),
    "Product photograph is missing in public/images/products.",
  );
const listing = z
  .object({
    id: text.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    name: text,
    category: z.enum(categories),
    flower: text,
    color: text,
    image: imageFile,
    gallery: z.array(z.object({ src: imageFile, label: text })).min(1),
    price: z.number().int().positive(),
    original: z.number().int().positive(),
    size: text,
    materials: text,
    description: text,
    occasions: z.array(z.string().trim().min(1).max(100)).max(20),
    created: z.number(),
    featured: z.number().int(),
    luxury: z.boolean(),
    availability: z.enum(["Made to order", "By request"]),
  })
  .refine(
    (p) => p.original >= p.price,
    "The comparison price must cover the selling price.",
  );
export function catalogSource(): Product[] {
  const file = process.env.TGH_CATALOG_PATH;
  if (!file) {
    // Never expose sample/demo products unless explicitly enabled by the operator.
    if (process.env.TGH_ALLOW_SEED_CATALOG !== "true") return [];
    return seedProducts;
  }
  const rows = z
    .array(listing)
    .parse(JSON.parse(readFileSync(path.resolve(file), "utf8")));
  if (new Set(rows.map((p) => p.id)).size !== rows.length)
    throw Error("The catalogue contains duplicate product IDs.");
  return rows.map((p) => ({ ...p, sales: 0, saves: 0 }));
}
