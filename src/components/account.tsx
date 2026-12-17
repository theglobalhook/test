"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Heart,
  MapPin,
  ShoppingBag,
  Flower2,
  UserRound,
  Plus,
  ImagePlus,
  LogOut,
} from "lucide-react";
import { AddressFields, AddressText } from "./addresses";
import { Crumbs, Empty, ErrorText, Field, ProductCard } from "./common";
import { api, StateBoundary, useShop } from "./store";
import {
  blankAddress,
  money,
  when,
  type Address,
  type CustomRequest,
  type Order,
  type Product,
  type User,
} from "@/lib/model";
const tabs = [
  { v: "profile", name: "My profile", Icon: UserRound },
  { v: "addresses", name: "Addresses", Icon: MapPin },
  { v: "wishlist", name: "Wishlist", Icon: Heart },
  { v: "orders", name: "Orders", Icon: ShoppingBag },
  { v: "requests", name: "Custom requests", Icon: Flower2 },
];
function AuthForm() {
  const { mutate } = useShop(),
    [error, fail] = useState(""),
    [busy, work] = useState(false);
  async function signIn() {
    fail(""); work(true);
    try {
      const { auth, googleProvider } = await import("@/lib/firebase-client");
      const { signInWithPopup } = await import("firebase/auth");
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken(true);
      await mutate("auth/google", { idToken });
    } catch (e) { fail((e as Error).message || "Google sign-in could not be completed."); }
    finally { work(false); }
  }
  return (
    <section className="auth-panel">
      <p className="eyebrow">Studio account</p>
      <h2>Welcome to the studio</h2>
      <p>Sign in securely with Google to save your addresses, keep your favourite flowers and follow your orders.</p>
      <div className="form-grid">
        <div className="wide">
          <ErrorText text={error} />
          <button type="button" disabled={busy} className="btn solid" onClick={signIn}>
            {busy ? "Connecting to Google…" : "Continue with Google"}
          </button>
        </div>
      </div>
    </section>
  );
}

function Profile({ user }: { user: User }) {
  const { mutate, notify } = useShop(),
    [form, set] = useState({ ...user, password: "" }),
    [busy, work] = useState(false),
    [error, fail] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    work(true);
    fail("");
    try {
      await mutate("account/profile", form);
      set({ ...form, password: "" });
      notify("Profile saved");
    } catch (e) {
      fail((e as Error).message);
    } finally {
      work(false);
    }
  }
  return (
    <section className="account-section">
      <h2>My profile</h2>
      <div className="profile-photo">
        {user.avatar ? (
          <img src={user.avatar} alt="Your profile" />
        ) : (
          <span>{user.name.slice(0, 1)}</span>
        )}
        <label className="text-link">
          <ImagePlus size={15} />
          Change photo
          <input
            type="file"
            className="sr-only"
            accept="image/jpeg,image/webp,image/png"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              const f = new FormData();
              f.append("images", file);
              try {
                await mutate("account/avatar", f);
                notify("Profile photo saved");
              } catch (e) {
                fail((e as Error).message);
              }
            }}
          />
        </label>
      </div>
      <form onSubmit={submit} className="form-grid">
        <Field label="Full name">
          <input
            required
            value={form.name}
            onChange={(e) => set({ ...form, name: e.target.value })}
          />
        </Field>
        <Field label="Phone number">
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => set({ ...form, phone: e.target.value })}
          />
        </Field>
        <Field label="Email address" wide>
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => set({ ...form, email: e.target.value })}
          />
        </Field>
        {form.email !== user.email && (
          <Field label="Current password to change your email" wide>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={form.password}
              onChange={(e) => set({ ...form, password: e.target.value })}
            />
          </Field>
        )}
        <Field label="About you (optional)" wide>
          <textarea
            maxLength={400}
            value={form.bio}
            onChange={(e) => set({ ...form, bio: e.target.value })}
          />
        </Field>
        <div className="wide">
          <ErrorText text={error} />
          <button disabled={busy} className="btn solid">
            Save profile
          </button>
        </div>
      </form>
    </section>
  );
}
function Addresses() {
  const { data, mutate, notify } = useShop(),
    [edit, setEdit] = useState<Address | null>(null),
    [error, fail] = useState(""),
    [busy, work] = useState(false),
    [deleting, remove] = useState("");
  async function action(path: string, p: unknown) {
    fail("");
    work(true);
    try {
      await mutate("addresses/" + path, p);
      setEdit(null);
      remove("");
      notify("Address book updated");
    } catch (e) {
      fail((e as Error).message);
    } finally {
      work(false);
    }
  }
  return (
    <section className="account-section">
      <div className="section-title">
        <h2>My addresses</h2>
        {!edit && (
          <button
            className="text-link"
            onClick={() =>
              setEdit({
                ...blankAddress,
                name: data.user?.name || "",
                phone: data.user?.phone || "",
              })
            }
          >
            <Plus size={14} />
            Add address
          </button>
        )}
      </div>
      <ErrorText text={error} />
      {edit ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            action("save", edit);
          }}
        >
          <AddressFields value={edit} change={setEdit} allowDefault />
          <div className="form-actions">
            <button
              type="button"
              className="text-link"
              onClick={() => setEdit(null)}
            >
              Cancel
            </button>
            <button disabled={busy} className="btn solid">
              Save address
            </button>
          </div>
        </form>
      ) : data.addresses.length ? (
        <div className="addresses-grid">
          {data.addresses.map((a) => (
            <article key={a.id} className="address-card">
              <p className="eyebrow">
                {a.label}
                {a.isDefault ? " · Default" : ""}
              </p>
              <AddressText a={a} />
              <div className="inline-actions">
                <button className="text-link" onClick={() => setEdit(a)}>
                  Edit
                </button>
                {!a.isDefault && (
                  <button
                    disabled={busy}
                    className="text-link"
                    onClick={() => action("default", { id: a.id })}
                  >
                    Make default
                  </button>
                )}
                <button className="text-link" onClick={() => remove(a.id)}>
                  Delete
                </button>
              </div>
              {deleting === a.id && (
                <div className="inline-actions">
                  <b>Delete this address?</b>
                  <button className="text-link" onClick={() => remove("")}>
                    Keep
                  </button>
                  <button
                    className="text-link"
                    disabled={busy}
                    onClick={() => action("delete", { id: a.id })}
                  >
                    Confirm
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <Empty title="Your address book is empty">
          Save a delivery address to use it at checkout.
        </Empty>
      )}
    </section>
  );
}
function OrderList() {
  const [rows, set] = useState<Order[] | null>(null),
    [error, fail] = useState(""),
    [retry, load] = useState(0);
  useEffect(() => {
    let live = true;
    fail("");
    api<Order[]>("orders")
      .then((v) => {
        if (live) set(v);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [retry]);
  return (
    <section className="account-section">
      <h2>My orders</h2>
      {error ? (
        <>
          <ErrorText text={error} />
          <button className="text-link" onClick={() => load(retry + 1)}>
            Try again
          </button>
        </>
      ) : !rows ? (
        <p className="loading">Loading orders…</p>
      ) : rows.length ? (
        rows.map((o) => (
          <Link className="history-row" key={o.id} href={"/orders/" + o.id}>
            <img src={o.items[0].image} alt="" />
            <div>
              <span className="meta">
                {when(o.created)} · {o.status}
              </span>
              <h3>
                {o.items[0].name}
                {o.items.length > 1 ? " and more" : ""}
              </h3>
              <small>{o.id}</small>
            </div>
            <b>{money(o.totals.total)}</b>
          </Link>
        ))
      ) : (
        <Empty
          title="Your first order starts here"
          href="/shop"
          label="Explore flowers"
        >
          Confirmed orders and their tracking history will appear here.
        </Empty>
      )}
    </section>
  );
}
function CustomList() {
  const [rows, set] = useState<CustomRequest[] | null>(null),
    [error, fail] = useState(""),
    [retry, load] = useState(0),
    [busy, work] = useState("");
  useEffect(() => {
    let live = true;
    fail("");
    api<CustomRequest[]>("custom")
      .then((v) => {
        if (live) set(v);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [retry]);
  return (
    <section className="account-section">
      <div className="section-title">
        <h2>Custom requests</h2>
        <Link href="/custom" className="text-link">
          New brief
        </Link>
      </div>
      <ErrorText text={error} />
      {error && !rows ? (
        <button className="text-link" onClick={() => load(retry + 1)}>
          Try again
        </button>
      ) : !rows ? (
        <p className="loading">Opening your briefs…</p>
      ) : rows.length ? (
        rows.map((r) => (
          <details className="custom-record" key={r.id}>
            <summary>
              <small>
                {r.status} · {when(r.created)}
              </small>
              <strong>
                {r.details.bouquetType} in {r.details.palette}
              </strong>
              <span>{r.id}</span>
            </summary>
            <dl className="record-details">
              {[
                ["Flowers", r.details.flower],
                ["Size", r.details.size],
                ["Occasion", r.details.occasion],
                ["Budget", r.details.budget],
                ["Quantity", r.details.quantity],
                ["Preferred date", r.details.date],
                [
                  "Contact",
                  r.details.name +
                    " · " +
                    r.details.email +
                    " · " +
                    r.details.phone,
                ],
                ["Instructions", r.details.instructions || "None supplied"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            {!!r.images.length && (
              <div className="request-photos">
                {r.images.map((img, i) => (
                  <a key={img} href={img} target="_blank" rel="noreferrer">
                    <img src={img} alt={"Reference " + (i + 1)} />
                  </a>
                ))}
              </div>
            )}
            {r.quotePrice !== null && (
              <div className="brief-summary">
                <div>
                  <b>Studio quote · {money(r.quotePrice)}</b>
                  <p>
                    {r.quote}{" "}
                    {r.quoteDate && "Proposed date " + r.quoteDate + "."}
                  </p>
                  {r.status === "Quote ready" && (
                    <button
                      className="btn solid"
                      disabled={busy === r.id}
                      onClick={async () => {
                        work(r.id);
                        try {
                          await api("custom/accept", { id: r.id });
                          load((n) => n + 1);
                        } catch (e) {
                          fail((e as Error).message);
                        } finally {
                          work("");
                        }
                      }}
                    >
                      Accept quote
                    </button>
                  )}
                </div>
              </div>
            )}
          </details>
        ))
      ) : (
        <Empty
          title="A brief of your own"
          href="/custom"
          label="Create a custom bouquet"
        >
          Your saved designs, references and studio quotes will appear here.
        </Empty>
      )}
    </section>
  );
}
export function Account({
  tab,
  products,
}: {
  tab: string;
  products: Product[];
}) {
  const { data, mutate, notify } = useShop(),
    active = tabs.some((t) => t.v === tab) ? tab : "profile";
  return (
    <div className="container account-page">
      <Crumbs items={[{ name: "Account" }]} />
      <p className="eyebrow">Customer account</p>
      <h1>{data.user ? "Your studio account" : "My account"}</h1>
      <StateBoundary>
        <div className="account-layout">
          <aside className="account-nav">
            {tabs.map(({ v, name, Icon }) => (
              <Link
                key={v}
                aria-current={active === v ? "page" : undefined}
                className={active === v ? "active" : ""}
                href={"/account?tab=" + v}
              >
                <Icon size={17} />
                {name}
              </Link>
            ))}
            <div className="aside-links">
              <Link href="/contact">Contact the studio</Link>
              <Link href="/faq">FAQ</Link>
              <Link href="/policies">Studio policies</Link>
              {data.user && (
                <button
                  className="text-link"
                  onClick={async () => {
                    try {
                      await mutate("auth/logout", {});
                      notify("Signed out");
                    } catch (e) {
                      notify((e as Error).message);
                    }
                  }}
                >
                  <LogOut size={15} />
                  Sign out
                </button>
              )}
            </div>
          </aside>
          <div key={(data.user?.id || "guest") + active}>
            {active === "wishlist" ? (
              <section className="account-section">
                <h2>My wishlist</h2>
                {data.wishlist.length ? (
                  <div className="wishlist-grid">
                    {data.wishlist.map((id) => {
                      const p = products.find((x) => x.id === id);
                      return p ? <ProductCard key={id} p={p} /> : null;
                    })}
                  </div>
                ) : (
                  <Empty
                    title="Save a flower you love"
                    href="/shop"
                    label="Explore collection"
                  >
                    Tap the heart on a piece to keep it here.
                  </Empty>
                )}
              </section>
            ) : active === "orders" ? (
              <OrderList />
            ) : active === "requests" ? (
              <CustomList />
            ) : !data.user ? (
              <AuthForm />
            ) : active === "addresses" ? (
              <Addresses />
            ) : (
              <Profile user={data.user} />
            )}
          </div>
        </div>
      </StateBoundary>
    </div>
  );
}
