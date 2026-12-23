
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  CheckCheck,
  ClipboardList,
  Flower2,
  MapPin,
  Package,
  PackageX,
  Truck,
  RotateCcw,
} from "lucide-react";

import { api } from "./store";
import { Empty, ErrorText } from "./common";
import { money, when, type Order } from "@/lib/model";
import s from "./account-dashboard.module.css";

// Keep these statuses identical to the admin panel.
const filters = [
  { key: "all", label: "All orders", icon: ClipboardList },
  { key: "order-placed", label: "Order Placed", icon: ClipboardList },
  { key: "confirmed", label: "Confirmed", icon: CheckCheck },
  { key: "processing", label: "Processing", icon: Flower2 },
  { key: "packed", label: "Packed", icon: Package },
  { key: "dispatched", label: "Dispatched", icon: Package },
  { key: "out-for-delivery", label: "Out for Delivery", icon: Truck },
  { key: "delivered", label: "Delivered", icon: CheckCheck },
  { key: "cancelled", label: "Cancelled", icon: PackageX },
  { key: "return-requested", label: "Return Requested", icon: RotateCcw },
  { key: "returned", label: "Returned", icon: PackageX },
] as const;

type Filter = (typeof filters)[number]["key"];

// Normalize status names for reliable matching.
function statusKey(status: string): string {
  return status.trim().toLowerCase().replace(/\s+/g, "-");
}

function OrderCard({ order }: { order: Order }) {
  const stage = statusKey(order.status);

  const quantity = order.items.reduce(
    (sum, item) => sum + item.qty,
    0
  );

  const destination = [
    order.address?.city,
    order.address?.state,
  ].filter(Boolean).join(", ");

  const delivered = order.events
    ?.filter(event => statusKey(event.status) === "delivered" ||
                      statusKey(event.status) === "arrived")
    .at(-1);

  const StatusIcon =
    filters.find(f => f.key === stage)?.icon ?? Package;

  return (
    <article className={s.order} aria-label={"Order " + order.id}>

      {/* Order heading */}
      <header className={s.orderHead}>
        <div>
          <p className={s.smallLabel}>Order number</p>
          <h3>{order.id}</h3>
        </div>

        <span className={s.status} data-stage={stage}>
          <StatusIcon size={15} aria-hidden />
          {order.status}
        </span>
      </header>

      {/* Order information */}
      <div className={s.route}>
        <div>
          <span>Placed on</span>
          <b>{when(order.created)}</b>
        </div>

        {destination && (
          <div>
            <span>Deliver to</span>
            <b>
              <MapPin size={13} aria-hidden />
              {destination}
            </b>
          </div>
        )}

        {delivered ? (
          <div>
            <span>Delivered on</span>
            <b>{when(delivered.date)}</b>
          </div>
        ) : order.deliveryEstimate &&
            !["cancelled", "returned", "delivered"].includes(stage) ? (
          <div>
            <span>Estimated arrival</span>
            <b>{order.deliveryEstimate}</b>
          </div>
        ) : null}
      </div>

      {/* Products */}
      <ul className={s.items}>
        {order.items.map((line, index) => (
          <li key={line.id + "-" + index}>
            <img
              src={line.image}
              alt=""
              width={62}
              height={68}
              loading="lazy"
            />

            <div>
              <h4>{line.name}</h4>
              <p>
                {[line.color, "Qty " + line.qty]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>

            <b>{money(line.price * line.qty)}</b>
          </li>
        ))}
      </ul>

      {/* Tracking */}
      {order.tracking && (
        <p className={s.tracking}>
          <Truck size={15} aria-hidden />
          {order.tracking}
        </p>
      )}

      {/* Footer */}
      <footer className={s.orderFoot}>
        <div>
          <span>
            Total · {quantity} {quantity === 1 ? "item" : "items"}
          </span>
          <strong>{money(order.totals.total)}</strong>
        </div>

        <Link
          href={"/orders/" + encodeURIComponent(order.id)}
          aria-label={"View details for order " + order.id}
        >
          View order
          <ArrowUpRight size={15} aria-hidden />
        </Link>
      </footer>
    </article>
  );
}

export function OrderHistory() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let current = true;

    setError("");

    api<Order[]>("orders")
      .then(result => {
        if (current) setOrders(result);
      })
      .catch((err: Error) => {
        if (current) setError(err.message);
      });

    return () => {
      current = false;
    };
  }, [retry]);

  // Filter using the exact admin order status.
  const visible =
    orders?.filter(order => {
      return (
        filter === "all" ||
        statusKey(order.status) === filter
      );
    }) ?? [];

  // Calculate individual status counts.
  function getCount(key: Filter) {
    if (!orders) return "–";

    if (key === "all") return orders.length;

    return orders.filter(
      order => statusKey(order.status) === key
    ).length;
  }

  return (
    <section>
      <div className={s.panelHeading}>
        <h2>My orders</h2>

        {orders && (
          <span aria-live="polite">
            {visible.length}{" "}
            {visible.length === 1 ? "order" : "orders"}
          </span>
        )}
      </div>

      <div className={s.orderLayout}>

        {/* Order status tabs */}
        <div
          className={s.filters}
          role="group"
          aria-label="Filter orders by status"
        >
          {filters.map(({ key, label, icon: Icon }) => {
            const count = getCount(key);

            // Hide empty status tabs, but always keep All orders.
            if (
              key !== "all" &&
              count === 0 &&
              filter !== key
            ) {
              return null;
            }

            return (
              <button
                type="button"
                key={key}
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                <Icon size={16} aria-hidden />

                <span>{label}</span>

                <b>{count}</b>
              </button>
            );
          })}
        </div>

        {/* Order results */}
        <div className={s.orderList}>
          {error ? (
            <div>
              <ErrorText text={error} />

              <button
                className="text-link"
                onClick={() => setRetry(n => n + 1)}
              >
                Try again
              </button>
            </div>
          ) : !orders ? (
            <p role="status">Loading orders…</p>
          ) : visible.length ? (
            visible.map(order => (
              <OrderCard order={order} key={order.id} />
            ))
          ) : orders.length ? (
            <div className={s.noMatch}>
              <Package
                size={28}
                strokeWidth={1.3}
                aria-hidden
              />

              <h3>No orders in this group</h3>

              <button
                className="text-link"
                onClick={() => setFilter("all")}
              >
                Show all orders
              </button>
            </div>
          ) : (
            <Empty
              title="Your first order starts here"
              href="/shop"
              label="Explore flowers"
            >
              Once you place an order, you can follow it here.
            </Empty>
          )}
        </div>
      </div>
    </section>
  );
}
