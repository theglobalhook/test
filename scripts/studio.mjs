import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdirSync, writeFileSync, chmodSync } from "node:fs";
import path from "node:path";
for (const f of [".env.local", ".env"])
  if (existsSync(f)) process.loadEnvFile(f);
const [cmd = "help", id = "", ...args] = process.argv.slice(2);
const usage = `The Global Hook · Store order desk

npm run studio -- export-catalog ./data/catalog.json
npm run studio -- requests
npm run studio -- request BLOOM-ID
npm run studio -- images BLOOM-ID ./reference-exports
npm run studio -- quote BLOOM-ID 2000 2027-02-10 "Cream tulips with rose ribbon"
npm run studio -- orders
npm run studio -- order TGH-ID
npm run studio -- advance TGH-ID "Handmade preparation"
npm run studio -- advance TGH-ID "Ready for dispatch"
npm run studio -- advance TGH-ID Shipped "Carrier and tracking number"
npm run studio -- advance TGH-ID "Out for delivery"
npm run studio -- advance TGH-ID Delivered
npm run studio -- messages
npm run studio -- subscribers
`;
const file = path.resolve(process.env.TGH_DATA_DIR || "data", "studio.sqlite");
let db;
try {
  if (cmd === "help") {
    console.log(usage);
  } else {
    if (!existsSync(file))
      throw Error(
        "Start the shop and open it once to initialise the local database.",
      );
    db = new DatabaseSync(file);
    db.exec("PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON");
    const table = (s, ...values) => console.table(db.prepare(s).all(...values));
    const request = () => {
      const r = db.prepare("SELECT * FROM custom_requests WHERE id=?").get(id);
      if (!r) throw Error("Custom request not found.");
      return r;
    };
    const order = () => {
      const r = db.prepare("SELECT * FROM orders WHERE id=?").get(id);
      if (!r) throw Error("Order not found.");
      return r;
    };
    switch (cmd) {
      case "export-catalog": {
        if (!id) throw Error("Choose a new JSON output path.");
        const products = db
          .prepare(
            "SELECT p.info FROM products p JOIN active_catalog a ON a.id=p.id ORDER BY p.rowid",
          )
          .all()
          .map((r) => JSON.parse(r.info));
        writeFileSync(
          path.resolve(id),
          JSON.stringify(products, null, 2) + "\n",
          { flag: "wx", mode: 0o600 },
        );
        console.log(products.length + " editable catalogue records exported.");
        break;
      }
      case "requests":
        table(
          "SELECT id,status,json_extract(details,'$.name') name,json_extract(details,'$.bouquetType') arrangement,created FROM custom_requests ORDER BY created DESC",
        );
        break;
      case "request": {
        const r = request();
        console.log(
          JSON.stringify(
            {
              id: r.id,
              status: r.status,
              created: r.created,
              details: JSON.parse(r.details),
              quote: r.quote,
              quotePrice: r.quote_price,
              quoteDate: r.quote_date,
              images: db.prepare("SELECT id FROM media WHERE parent=?").all(id),
            },
            null,
            2,
          ),
        );
        break;
      }
      case "images": {
        request();
        if (!args[0]) throw Error("Provide a private output directory.");
        const target = path.resolve(args[0]);
        const publicDir = path.resolve("public");
        if (target === publicDir || target.startsWith(publicDir + path.sep))
          throw Error(
            "Choose a folder outside public for private reference images.",
          );
        mkdirSync(target, { recursive: true, mode: 0o700 });
        const images = db
          .prepare("SELECT id,data FROM media WHERE parent=? AND kind='custom'")
          .all(id);
        for (const m of images) {
          const dest = path.join(target, m.id + ".webp");
          writeFileSync(dest, m.data, { mode: 0o600 });
          chmodSync(dest, 0o600);
        }
        console.log(images.length + " reference images exported to " + target);
        break;
      }
      case "quote": {
        const [price, date, ...notes] = args,
          amount = Number(price),
          note = notes.join(" ").trim();
        if (
          !Number.isSafeInteger(amount) ||
          amount <= 0 ||
          amount > 10_000_000 ||
          !/^\d{4}-\d{2}-\d{2}$/.test(date || "") ||
          !Date.parse(date) ||
          !new Date(date).toISOString().startsWith(date) ||
          date <
            new Intl.DateTimeFormat("en-CA", {
              timeZone: "Asia/Kolkata",
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
            }).format(new Date()) ||
          !note
        )
          throw Error(
            "Supply a positive whole-rupee price, a valid future date and the proposal.",
          );
        const v = db
          .prepare(
            "UPDATE custom_requests SET status='Quote ready',quote=?,quote_price=?,quote_date=? WHERE id=? AND status IN ('Awaiting review','Quote ready')",
          )
          .run(note, amount, date, id);
        if (!v.changes)
          throw Error(
            "This request is missing, accepted, or already in payment.",
          );
        console.log("Quote saved for " + id);
        break;
      }
      case "orders":
        table(
          "SELECT id,status,mode,created FROM orders ORDER BY created DESC",
        );
        break;
      case "order": {
        const r = order();
        console.log(
          JSON.stringify(
            {
              id: r.id,
              status: r.status,
              payment: r.mode,
              created: r.created,
              tracking: r.tracking,
              events: JSON.parse(r.events),
              ...JSON.parse(r.snapshot),
            },
            null,
            2,
          ),
        );
        break;
      }
      case "advance": {
        const [next, tracking = ""] = args,
          stages = [
            "Order placed",
            "Handmade preparation",
            "Ready for dispatch",
            "Shipped",
            "Out for delivery",
            "Delivered",
          ];
        const r = order();
        if (
          next === "Shipped" &&
          JSON.parse(r.snapshot).customRequestId &&
          !tracking.trim()
        )
          throw Error(
            "Enter the carrier and tracking reference for this custom order.",
          );
        if (stages[stages.indexOf(r.status) + 1] !== next || !next)
          throw Error(
            "The next stage is " +
              (stages[stages.indexOf(r.status) + 1] || "already complete") +
              ".",
          );
        const v = db
          .prepare(
            "UPDATE orders SET status=?,tracking=?,events=? WHERE id=? AND status=?",
          )
          .run(
            next,
            tracking || r.tracking,
            JSON.stringify([
              ...JSON.parse(r.events),
              { status: next, date: new Date().toISOString() },
            ]),
            id,
            r.status,
          );
        if (!v.changes) throw Error("The order has changed. Open it again.");
        console.log("Order updated to " + next);
        break;
      }
      case "messages":
        for (const r of db
          .prepare(
            "SELECT id,details,created FROM support ORDER BY created DESC",
          )
          .all())
          console.log(
            JSON.stringify({
              id: r.id,
              ...JSON.parse(r.details),
              created: r.created,
            }),
          );
        break;
      case "subscribers":
        table("SELECT email,created FROM newsletter ORDER BY created DESC");
        break;
      default:
        throw Error(usage);
    }
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  db?.close();
}
