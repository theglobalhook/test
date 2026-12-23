"use client";
import { useState, useId } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, useShop } from "@/components/store";
import { Check, Package, Truck } from "lucide-react";
import styles from "./detail.module.css";

const steps = [
  {
    name: "Order placed",
    Icon: Check,
    detail:
      "Your order confirmation includes an order number and tracking updates.",
  },
  {
    name: "Packed",
    Icon: Package,
    detail: "Allow two days for the studio to prepare and wrap your flowers.",
  },
  {
    name: "Delivery",
    Icon: Truck,
    detail: "Allow a further two days in transit. Timing can vary by PIN code.",
  },
];
export function Delivery({
  dates,
  productId,
}: {
  dates: string[];
  productId: string;
}) {
  const { ready } = useShop(),
    router = useRouter();
  const [finding, setFinding] = useState(false),
    [message, setMessage] = useState("");
  async function findOrder() {
    if (finding || !ready) return;
    setFinding(true);
    setMessage("");
    try {
      const orders =
        await api<{ id: string; items: { id: string }[] }[]>("orders");
      const match = orders.find((order) =>
        order.items.some((item) => item.id === productId),
      );
      if (match)
        router.push("/orders/" + encodeURIComponent(match.id) + "#tracking");
      else
        setMessage(
          "No order for this flower was found in this browser or account.",
        );
    } catch {
      setMessage(
        "Order lookup is unavailable. You can also open your order confirmation.",
      );
    } finally {
      setFinding(false);
    }
  }
  const [active, select] = useState(2);
  const detailId = useId();
  return (
    <section
      className={styles.delivery}
      aria-label="Estimated delivery timeline"
    >
      <h2>
        Delivery expected by <strong>{dates[2]}</strong>
      </h2>
      <ol className={styles.rail}>
        {steps.map(({ name, Icon }, i) => (
          <li key={name}>
            <button
              type="button"
              aria-pressed={active === i}
              aria-controls={detailId}
              onClick={() => select(i)}
            >
              <span className={styles.node} aria-hidden="true">
                <Icon size={16} aria-hidden="true" />
              </span>
              <strong>{name}</strong>
              <small>{i === 0 ? "Today" : dates[i]}</small>
            </button>
          </li>
        ))}
      </ol>
      <p id={detailId} aria-live="polite">
        {steps[active].detail}
      </p>
      {active === 0 && (
        <div className={styles.lookup}>
          <button
            type="button"
            className={styles.textLink}
            disabled={finding || !ready}
            onClick={findOrder}
          >
            {finding ? "Finding your order…" : "Track my order"}
          </button>
          {message && (
            <p role="status">
              {message} <Link href="/account?tab=orders">My orders</Link>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
