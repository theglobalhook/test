"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Check, X } from "lucide-react";
import type { ShopState } from "@/lib/model";
export async function api<T>(path: string, body?: unknown): Promise<T> {
  const form = typeof FormData !== "undefined" && body instanceof FormData;
  let r: Response;
  try {
    r = await fetch("/api/" + path, {
      method: body === undefined ? "GET" : "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers:
        body === undefined || form
          ? {}
          : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    });
  } catch {
    throw Error(
      "The studio is unreachable. Check your connection and try again.",
    );
  }
  const out = await r
    .json()
    .catch(() => ({ error: "The server could not read this request." }));
  if (!r.ok) throw Error(out.error || "Please try again.");
  return out as T;
}
interface Store {
  data: ShopState;
  ready: boolean;
  loadingError: string;
  refresh: () => Promise<void>;
  mutate: (path: string, body: unknown) => Promise<ShopState>;
  notify: (text: string) => void;
  add: (id: string, qty?: number) => Promise<boolean>;
  wish: (id: string) => Promise<void>;
}
const empty: ShopState = {
  user: null,
  cart: [],
  wishlist: [],
  addresses: [],
  demoAccount: false,
};
const Context = createContext<Store | null>(null);
export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<ShopState>(empty),
    [ready, setReady] = useState(false),
    [loadingError, setError] = useState(""),
    [notice, setNotice] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    initial = useRef<Promise<ShopState> | null>(null),
    queue = useRef<Promise<unknown>>(Promise.resolve());
  const notify = useCallback((msg: string) => {
    setNotice(msg);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(""), 3900);
  }, []);
  const refresh = useCallback(async () => {
    const v = await api<ShopState>("state");
    setData(v);
    setReady(true);
    setError("");
  }, []);
  useEffect(() => {
    let active = true;
    if (!initial.current) initial.current = api<ShopState>("state");
    initial.current
      .then((v) => {
        if (active) {
          setData(v);
          setReady(true);
        }
      })
      .catch((e) => {
        initial.current = null;
        if (active) setError(e.message);
      });
    const sync = (e: StorageEvent) => {
      if (e.key === "tgh-sync") refresh().catch(() => {});
    };
    window.addEventListener("storage", sync);
    return () => {
      active = false;
      window.removeEventListener("storage", sync);
    };
  }, [refresh]);
  const mutate = useCallback((path: string, body: unknown) => {
    const job = queue.current
      .catch(() => {})
      .then(async () => {
        await initial.current;
        const next = await api<ShopState>(path, body);
        setData(next);
        setReady(true);
        try {
          localStorage.setItem("tgh-sync", String(Date.now()));
        } catch {}
        return next;
      });
    queue.current = job;
    return job;
  }, []);
  async function add(id: string, qty = 1) {
    try {
      await mutate("cart", { id, qty, mode: "add" });
      notify("Added to your bag");
      return true;
    } catch (e) {
      notify((e as Error).message);
      return false;
    }
  }
  async function wish(id: string) {
    const saved = !data.wishlist.includes(id);
    try {
      await mutate("wishlist", { id, saved });
      notify(saved ? "Saved to your wishlist" : "Removed from your wishlist");
    } catch (e) {
      notify((e as Error).message);
    }
  }
  return (
    <Context.Provider
      value={{ data, ready, loadingError, refresh, mutate, notify, add, wish }}
    >
      {children}
      <div
        className={"toast " + (notice ? "show" : "")}
        role="status"
        aria-live="polite"
      >
        {notice && (
          <>
            <Check size={16} />
            {notice}
            <button aria-label="Dismiss message" onClick={() => setNotice("")}>
              <X size={15} />
            </button>
          </>
        )}
      </div>
    </Context.Provider>
  );
}
export function useShop() {
  const store = useContext(Context);
  if (!store) throw Error("Store unavailable");
  return store;
}
export function StateBoundary({ children }: { children: React.ReactNode }) {
  const { ready, loadingError, refresh, notify } = useShop();
  if (loadingError && !ready)
    return (
      <div className="empty">
        <p>{loadingError}</p>
        <button
          className="btn outline"
          onClick={() => refresh().catch((e) => notify(e.message))}
        >
          Try again
        </button>
      </div>
    );
  if (!ready)
    return (
      <div className="loading" role="status">
        <span />
        Opening your studio…
      </div>
    );
  return <>{children}</>;
}
