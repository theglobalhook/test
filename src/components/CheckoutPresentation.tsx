import Link from "next/link";
import {
  Check,
  ChevronDown,
  Flower2,
  MapPin,
  Package,
  PartyPopper,
  Tag,
  Truck,
  Wallet,
} from "lucide-react";
import { money, when, type Order, type Totals } from "@/lib/model";

const stages = [
  { label: "Details", icon: MapPin },
  { label: "UPI payment", icon: Wallet },
  { label: "Confirmation", icon: PartyPopper },
];

export function Steps({
  step,
  detailsHref,
}: {
  step: number;
  detailsHref?: string;
}) {
  return (
    <nav className="flow-steps" aria-label="Checkout progress">
      <ol>
        {stages.map(({ label, icon: Icon }, i) => {
          const content = (
            <>
              <span className="step-disc">
                {i < step ? <Check size={16} /> : <Icon size={16} />}
              </span>
              <b>{label}</b>
            </>
          );

          return (
            <li
              key={label}
              data-past={i < step}
              aria-current={i === step ? "step" : undefined}
            >
              {i === 0 && step === 1 && detailsHref ? (
                <Link
                  href={detailsHref}
                  className="step-label"
                  aria-label="Edit checkout details"
                >
                  {content}
                </Link>
              ) : (
                <div className="step-label">{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function MoneyRows({
  totals,
  beforePayment = false,
  includedInQuote = false,
}: {
  totals: Totals;
  beforePayment?: boolean;
  includedInQuote?: boolean;
}) {
  const productDiscount = Math.max(0, totals.discount || 0);
  const couponDiscount = totals.couponDiscount || 0;
  const payInFullDiscount = totals.payInFullDiscount ?? 0;

  const savings =
    Math.round(
      (productDiscount + couponDiscount + payInFullDiscount) * 100
    ) / 100;

  return (
    <div className="checkout-ticket">
      <dl className="flow-money">
        <div>
          <dt>Item total before discounts</dt>
          <dd>{money(totals.subtotal + productDiscount)}</dd>
        </div>

        {productDiscount > 0 && (
          <div className="ticket-discount">
            <dt>Product discount</dt>
            <dd>−{money(productDiscount)}</dd>
          </div>
        )}

        {couponDiscount > 0 && (
          <div className="ticket-discount">
            <dt>Coupon · {totals.coupon}</dt>
            <dd>−{money(couponDiscount)}</dd>
          </div>
        )}

        {totals.taxConfigured && (
          <div>
            <dt>Tax</dt>
            <dd>{money(totals.tax)}</dd>
          </div>
        )}

        {payInFullDiscount > 0 && (
          <div className="ticket-discount">
            <dt>Pay-in-full discount · 5%</dt>
            <dd>−{money(payInFullDiscount)}</dd>
          </div>
        )}

        <div>
          <dt>Delivery</dt>
          <dd
            data-shipping={totals.shipping ? "fee" : "free"}
          >
            {beforePayment
              ? "By payment plan"
              : totals.shipping
                ? money(totals.shipping)
                : includedInQuote
                  ? "Included in your quote"
                  : "Free"}
          </dd>
        </div>

        <div className="flow-total">
          <dt>{beforePayment ? "Order amount" : "Order total"}</dt>
          <dd>{money(totals.total)}</dd>
        </div>
      </dl>

      {savings > 0 && (
        <p className="ticket-savings">
          <Tag size={15} aria-hidden />
          You save {money(savings)} on this order
        </p>
      )}
    </div>
  );
}

export function OrderTracking({ order }: { order: Order }) {
  const events = order.events || [];

  return (
    <details className="flow-panel flow-tracking" id="tracking">
      <summary>
        <span>
          <Truck size={19} aria-hidden />
          Track your order
        </span>
        <ChevronDown
          size={18}
          className="tracking-chevron"
          aria-hidden
        />
      </summary>

      <div className="tracking-body">
        <ol aria-label="Recorded order updates">
          {events.map((event, index) => (
            <li
              key={event.date + index}
              aria-current={
                index === events.length - 1 ? "step" : undefined
              }
            >
              <span className="tracking-dot" aria-hidden>
                {index === events.length - 1 ? (
                  <Package size={14} />
                ) : (
                  <Check size={13} />
                )}
              </span>

              <div>
                <strong>{event.status}</strong>
                <time dateTime={event.date}>{when(event.date)}</time>
              </div>
            </li>
          ))}
        </ol>

        {!events.length && <p>{order.status}</p>}

        {order.deliveryEstimate && (
          <p>
            <Flower2 size={15} aria-hidden />
            Estimated delivery · {order.deliveryEstimate}
          </p>
        )}

        {order.tracking && (
          <p>Dispatch reference · {order.tracking}</p>
        )}

        <Link
          className="flow-text"
          href={"/contact?order=" + encodeURIComponent(order.id)}
        >
          Order support
        </Link>
      </div>
    </details>
  );
}
