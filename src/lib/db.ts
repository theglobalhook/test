import "server-only";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import {
  createHash,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { catalogSource, demoCatalogIds } from "./catalog-source";
import type {
  Address,
  CartItem,
  Product,
  Review,
  ShopState,
  User,
} from "./model";

export class Problem extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export const uid = (prefix: string) =>
  prefix + "-" + randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase();
export const now = () => new Date().toISOString();
export const digest = (text: string) =>
  createHash("sha256").update(text).digest("hex");
export const useDemoAccount = () =>
  process.env.TGH_DEMO_ACCOUNT !== "false" &&
  (process.env.TGH_PAYMENT_MODE || "cod") === "demo";
export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + "." + scryptSync(password, salt, 64).toString("hex");
}
export function matches(password: string, stored: string) {
  const [salt, h] = stored.split(".");
  const cmp = scryptSync(password, salt, 64);
  const hash = Buffer.from(h, "hex");
  return cmp.length === hash.length && timingSafeEqual(cmp, hash);
}
const runtime = globalThis as typeof globalThis & { tghSql?: DatabaseSync };
export function db() {
  if (runtime.tghSql) return runtime.tghSql;
  const dir = path.resolve(process.env.TGH_DATA_DIR || "data");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const d = new DatabaseSync(path.join(dir, "studio.sqlite"));
  d.exec(`
    PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, info TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS store_categories (id TEXT PRIMARY KEY, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, description TEXT NOT NULL DEFAULT '', seo TEXT NOT NULL DEFAULT '{}', active INTEGER NOT NULL DEFAULT 1, phone_image TEXT NOT NULL DEFAULT '', desktop_image TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS active_catalog (id TEXT PRIMARY KEY REFERENCES products(id));
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, hash TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', bio TEXT NOT NULL DEFAULT '', avatar TEXT, demo INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id), expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS throttle (key TEXT PRIMARY KEY, tries INTEGER NOT NULL, until INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS cart (owner TEXT NOT NULL, product_id TEXT REFERENCES products(id), qty INTEGER NOT NULL CHECK(qty BETWEEN 1 AND 20), PRIMARY KEY(owner,product_id));
    CREATE TABLE IF NOT EXISTS wishlist (owner TEXT NOT NULL, product_id TEXT REFERENCES products(id), PRIMARY KEY(owner,product_id));
    CREATE TABLE IF NOT EXISTS addresses (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), info TEXT NOT NULL, is_default INTEGER NOT NULL DEFAULT 0);
    CREATE UNIQUE INDEX IF NOT EXISTS one_default ON addresses(user_id) WHERE is_default=1;
    CREATE TABLE IF NOT EXISTS attempts (id TEXT PRIMARY KEY, owner TEXT NOT NULL, request_key TEXT NOT NULL, snapshot TEXT NOT NULL, amount INTEGER NOT NULL, mode TEXT NOT NULL, provider_id TEXT UNIQUE, created TEXT NOT NULL, UNIQUE(owner,request_key));
    CREATE TABLE IF NOT EXISTS demo_captures (id TEXT PRIMARY KEY, attempt_id TEXT UNIQUE NOT NULL REFERENCES attempts(id), signature TEXT NOT NULL, amount INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, owner TEXT NOT NULL, attempt_id TEXT UNIQUE NOT NULL REFERENCES attempts(id), payment_id TEXT UNIQUE NOT NULL, mode TEXT NOT NULL, snapshot TEXT NOT NULL, status TEXT NOT NULL, tracking TEXT NOT NULL DEFAULT '', events TEXT NOT NULL, created TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS order_lines (order_id TEXT REFERENCES orders(id), product_id TEXT REFERENCES products(id), qty INTEGER NOT NULL, PRIMARY KEY(order_id,product_id));
    CREATE INDEX IF NOT EXISTS orders_for_owner ON orders(owner);
    CREATE TABLE IF NOT EXISTS webhook_events (id TEXT PRIMARY KEY, created TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS custom_requests (id TEXT PRIMARY KEY, owner TEXT NOT NULL, request_key TEXT NOT NULL, details TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Awaiting review', quote TEXT NOT NULL DEFAULT '', quote_price INTEGER, quote_date TEXT NOT NULL DEFAULT '', created TEXT NOT NULL, UNIQUE(owner,request_key));
    CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id), product_id TEXT REFERENCES products(id), rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5), title TEXT NOT NULL, body TEXT NOT NULL, created TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS admin_reviews (id TEXT PRIMARY KEY, product_id TEXT NOT NULL, name TEXT NOT NULL, rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5), title TEXT NOT NULL, body TEXT NOT NULL, image TEXT, created TEXT NOT NULL, approved INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, parent TEXT NOT NULL, owner TEXT NOT NULL, kind TEXT NOT NULL, data BLOB NOT NULL);
    CREATE INDEX IF NOT EXISTS media_parent ON media(parent);
    CREATE TABLE IF NOT EXISTS support (id TEXT PRIMARY KEY, owner TEXT NOT NULL, details TEXT NOT NULL, created TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS newsletter (email TEXT PRIMARY KEY, created TEXT NOT NULL);
  `);
  // Migrate older review tables: customers may leave more than one review per delivered product.
  const reviewTable = d.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='reviews'").get() as { sql?: string } | undefined;
  if (reviewTable?.sql && /UNIQUE\s*\(\s*user_id\s*,\s*product_id\s*\)/i.test(reviewTable.sql)) {
    d.exec(`CREATE TABLE reviews_migrated (id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id), product_id TEXT REFERENCES products(id), rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5), title TEXT NOT NULL, body TEXT NOT NULL, created TEXT NOT NULL);
      INSERT INTO reviews_migrated(id,user_id,product_id,rating,title,body,created) SELECT id,user_id,product_id,rating,title,body,created FROM reviews;
      DROP TABLE reviews; ALTER TABLE reviews_migrated RENAME TO reviews;`);
  }
  d.exec("CREATE INDEX IF NOT EXISTS reviews_product_created ON reviews(product_id,created DESC)");
  // Forward-compatible migration for category responsive artwork.
  for (const statement of ["ALTER TABLE store_categories ADD COLUMN phone_image TEXT NOT NULL DEFAULT ''", "ALTER TABLE store_categories ADD COLUMN desktop_image TEXT NOT NULL DEFAULT ''"]) { try { d.exec(statement); } catch {} }
  d.exec("BEGIN IMMEDIATE");
  try {
    if (process.env.TGH_ALLOW_SEED_CATALOG !== "true") {
      const hideDemo = d.prepare("DELETE FROM active_catalog WHERE id=?");
      for (const demoId of demoCatalogIds) hideDemo.run(demoId);
    }
    const insert = d.prepare(
      "INSERT INTO products(id,info) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET info=excluded.info WHERE info<>excluded.info",
    );
    const activate = d.prepare("INSERT OR IGNORE INTO active_catalog(id) VALUES(?)");
    for (const p of catalogSource()) {
      insert.run(p.id, JSON.stringify(p));
      activate.run(p.id);
    }
    d.prepare(
      "INSERT OR IGNORE INTO settings VALUES('demo_signing_key',?)",
    ).run(randomBytes(32).toString("hex"));
    if (
      useDemoAccount() &&
      !d.prepare("SELECT id FROM users WHERE demo=1").get()
    ) {
      d.prepare(
        "INSERT INTO users(id,name,email,hash,demo) VALUES(?,?,?,?,1)",
      ).run(
        "demo-customer",
        "Studio Guest",
        "demo@theglobalhook.test",
        hashPassword("Petals123!"),
      );
    }
    d.exec("COMMIT");
  } catch (error) {
    d.exec("ROLLBACK");
    d.close();
    throw error;
  }
  runtime.tghSql = d;
  return d;
}
export const one = <T>(sql: string, ...args: SQLInputValue[]) =>
  db()
    .prepare(sql)
    .get(...args) as T | undefined;
export const many = <T>(sql: string, ...args: SQLInputValue[]) =>
  db()
    .prepare(sql)
    .all(...args) as T[];
export const run = (sql: string, ...args: SQLInputValue[]) =>
  db()
    .prepare(sql)
    .run(...args);
export function transaction<T>(fn: () => T): T {
  const d = db();
  // Migrate older review tables: customers may leave more than one review per delivered product.
  const reviewTable = d.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='reviews'").get() as { sql?: string } | undefined;
  if (reviewTable?.sql && /UNIQUE\s*\(\s*user_id\s*,\s*product_id\s*\)/i.test(reviewTable.sql)) {
    d.exec(`CREATE TABLE reviews_migrated (id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id), product_id TEXT REFERENCES products(id), rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5), title TEXT NOT NULL, body TEXT NOT NULL, created TEXT NOT NULL);
      INSERT INTO reviews_migrated(id,user_id,product_id,rating,title,body,created) SELECT id,user_id,product_id,rating,title,body,created FROM reviews;
      DROP TABLE reviews; ALTER TABLE reviews_migrated RENAME TO reviews;`);
  }
  d.exec("CREATE INDEX IF NOT EXISTS reviews_product_created ON reviews(product_id,created DESC)");
  // Forward-compatible migration for category responsive artwork.
  for (const statement of ["ALTER TABLE store_categories ADD COLUMN phone_image TEXT NOT NULL DEFAULT ''", "ALTER TABLE store_categories ADD COLUMN desktop_image TEXT NOT NULL DEFAULT ''"]) { try { d.exec(statement); } catch {} }
  d.exec("BEGIN IMMEDIATE");
  try {
    const v = fn();
    d.exec("COMMIT");
    return v;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}
export interface Session {
  owner: string;
  userId: string | null;
  tokenHash: string;
  fresh?: string;
}
export function newSession(userId: string | null = null): Session {
  const raw = randomBytes(32).toString("hex"),
    hash = digest(raw);
  run(
    "INSERT INTO sessions VALUES(?,?,?)",
    hash,
    userId,
    Date.now() + 1000 * 60 * 60 * 24 * 60,
  );
  return {
    owner: userId ? "u:" + userId : "g:" + hash,
    userId,
    tokenHash: hash,
    fresh: raw,
  };
}
export function readSession(raw?: string): Session | null {
  if (!raw || !/^[0-9a-f]{64}$/.test(raw)) return null;
  const hash = digest(raw),
    r = one<{ user_id: string | null }>(
      "SELECT s.user_id FROM sessions s LEFT JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>? AND (u.demo IS NULL OR u.demo=0 OR ?=1)",
      hash,
      Date.now(),
      Number(useDemoAccount()),
    );
  return r
    ? {
        owner: r.user_id ? "u:" + r.user_id : "g:" + hash,
        userId: r.user_id,
        tokenHash: hash,
      }
    : null;
}
export function loginAs(s: Session, id: string): Session {
  return transaction(() => {
    const fresh = newSession(id);
    if (!s.userId) {
      run(
        "INSERT INTO cart SELECT ?,product_id,qty FROM cart WHERE owner=? ON CONFLICT(owner,product_id) DO UPDATE SET qty=MIN(20,cart.qty+excluded.qty)",
        fresh.owner,
        s.owner,
      );
      run(
        "INSERT OR IGNORE INTO wishlist SELECT ?,product_id FROM wishlist WHERE owner=?",
        fresh.owner,
        s.owner,
      );
      run("DELETE FROM cart WHERE owner=?", s.owner);
      run("DELETE FROM wishlist WHERE owner=?", s.owner);
      for (const table of [
        "attempts",
        "orders",
        "custom_requests",
        "media",
        "support",
      ])
        run(
          "UPDATE " + table + " SET owner=? WHERE owner=?",
          fresh.owner,
          s.owner,
        );
    }
    run("DELETE FROM sessions WHERE token=?", s.tokenHash);
    return fresh;
  });
}
export function requireUser(s: Session) {
  if (!s.userId)
    throw new Problem("Sign in to open this part of your account.", 401);
  return s.userId;
}
export function getCatalog(): Product[] {
  return many<{ info: string; sales: number; saves: number }>(`SELECT p.info,
    COALESCE((SELECT SUM(l.qty) FROM order_lines l JOIN orders o ON o.id=l.order_id WHERE l.product_id=p.id AND o.mode IN ('razorpay','partial')),0) AS sales,
    (SELECT COUNT(*) FROM wishlist w WHERE w.product_id=p.id) AS saves FROM products p JOIN active_catalog a ON a.id=p.id`).map(
    (row) => ({ ...JSON.parse(row.info), sales: row.sales, saves: row.saves }),
  ).sort((a,b)=>Number(b.created||0)-Number(a.created||0));
}
export interface StoreCategory { id: string; name: string; slug: string; description: string; seo: { title?: string; description?: string; primaryKeyword?: string; indexing?: string }; active: boolean; phoneImage: string; desktopImage: string }
export function getStoreCategories(): StoreCategory[] {
  return many<{id:string;name:string;slug:string;description:string;seo:string;active:number;phone_image:string;desktop_image:string}>("SELECT id,name,slug,description,seo,active,phone_image,desktop_image FROM store_categories WHERE active=1 ORDER BY rowid DESC").map(r=>({...r,seo:JSON.parse(r.seo || "{}"),active:!!r.active,phoneImage:r.phone_image,desktopImage:r.desktop_image}));
}
export function cachePublishedProduct(product: Product) {
  run("INSERT INTO products(id,info) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET info=excluded.info", product.id, JSON.stringify(product));
  run("INSERT OR IGNORE INTO active_catalog(id) VALUES(?)", product.id);
}
export function getProduct(id: string): Product {
  const r = one<{ info: string }>(
    "SELECT p.info FROM products p JOIN active_catalog a ON a.id=p.id WHERE p.id=?",
    id,
  );
  if (!r) throw new Problem("This flower could not be found.", 404);
  return JSON.parse(r.info);
}
export function publicUser(id: string) {
  return (
    one<User>(
      "SELECT id,name,email,phone,bio,avatar FROM users WHERE id=?",
      id,
    ) ?? null
  );
}
export function addresses(id: string): Address[] {
  return many<{ id: string; info: string; is_default: number }>(
    "SELECT id,info,is_default FROM addresses WHERE user_id=? ORDER BY is_default DESC,rowid DESC",
    id,
  ).map((a) => ({
    ...JSON.parse(a.info),
    id: a.id,
    isDefault: !!a.is_default,
  }));
}
export function state(s: Session): ShopState {
  const cart = many<{ id: string; qty: number; info: string }>(
    "SELECT c.product_id id,c.qty,p.info FROM cart c JOIN products p ON c.product_id=p.id JOIN active_catalog a ON a.id=p.id WHERE c.owner=? ORDER BY c.rowid",
    s.owner,
  ).map((r) => ({
    id: r.id,
    qty: r.qty,
    product: JSON.parse(r.info),
  })) satisfies CartItem[];
  return {
    user: s.userId ? publicUser(s.userId) : null,
    cart,
    addresses: s.userId ? addresses(s.userId) : [],
    wishlist: many<{ id: string }>(
      "SELECT w.product_id id FROM wishlist w JOIN active_catalog a ON a.id=w.product_id WHERE w.owner=? ORDER BY w.rowid DESC",
      s.owner,
    ).map((r) => r.id),
    demoAccount: useDemoAccount(),
  };
}
export function getReviews(productId?: string): Review[] {
  const customer = many<Review>(
    `SELECT r.id,u.name,u.avatar,r.rating,r.title,r.body,r.product_id AS productId,json_extract(p.info,'$.name') AS productName,r.created,
    (SELECT '/api/media/'||m.id FROM media m WHERE m.parent=r.id LIMIT 1) AS image
    FROM reviews r JOIN users u ON u.id=r.user_id JOIN products p ON p.id=r.product_id ${productId ? "WHERE r.product_id=?" : ""} ORDER BY r.created DESC LIMIT 100`,
    ...(productId ? [productId] : []),
  );
  const curated = many<{id:string;name:string;rating:number;title:string;body:string;productId:string;productName:string;created:string;image:string|null}>(
    `SELECT r.id,r.name,r.rating,r.title,r.body,r.product_id AS productId,json_extract(p.info,'$.name') AS productName,r.created,r.image FROM admin_reviews r JOIN products p ON p.id=r.product_id WHERE r.approved=1 ${productId ? "AND r.product_id=?" : ""} ORDER BY r.created DESC LIMIT 100`,
    ...(productId ? [productId] : []),
  ).map(r => ({...r, avatar:null}));
  // node:sqlite returns null-prototype row objects; clone every row before passing it to a Client Component.
  return [...customer.map((row) => ({ ...row, avatar: row.avatar ?? null, verifiedPurchase: true })), ...curated.map((row) => ({ ...row, verifiedPurchase: true }))].sort((a,b)=>b.created.localeCompare(a.created)).slice(0,100);
}
export function eligibleToReview(s: Session, id: string, orderId?: string) {
  return (
    !!s.userId &&
    !!one(
      "SELECT 1 FROM orders o JOIN order_lines l ON o.id=l.order_id WHERE o.owner=? AND o.mode IN ('razorpay','partial','cod') AND o.status='Delivered' AND l.product_id=? AND (? IS NULL OR o.id=?)",
      s.owner,
      id,
      orderId || null,
      orderId || null,
    )
  );
}
export function rateLimit(key: string, max: number, minutes: number) {
  const t = Date.now();
  const row = one<{ tries: number; until: number }>(
    "SELECT tries,until FROM throttle WHERE key=?",
    key,
  );
  if (row && row.until > t && row.tries >= max)
    throw new Problem("Please wait a little before trying again.", 429);
  if (!row || row.until <= t)
    run(
      "INSERT OR REPLACE INTO throttle VALUES(?,1,?)",
      key,
      t + minutes * 60_000,
    );
  else run("UPDATE throttle SET tries=tries+1 WHERE key=?", key);
}
