"use client";
import { useId, useState } from "react";
import { Flower2, ShieldCheck, Truck } from "lucide-react";
import styles from "./detail.module.css";

const features = [
  {
    icon: Flower2,
    title: "Handmade to keep",
    hint: "Petal by petal",
    detail:
      "Each petal and stem is shaped by hand. You can rearrange your flowers in a new vase, and no fresh blooms are cut.",
  },
  {
    icon: ShieldCheck,
    title: "Secure payment",
    hint: "Your choice of app",
    detail:
      "Choose your UPI app at checkout. You’ll see the amount due before you confirm your payment.",
  },
  {
    icon: Truck,
    title: "Free delivery",
    hint: "With full payment",
    detail:
      "Delivery is free when you pay in full. With the 50% payment option, a ₹70 delivery charge is added.",
  },
];

export function FlowerFeatures() {
  const [open, setOpen] = useState<number | null>(null);
  const id = useId();
  return (
    <section className={styles.features} aria-label="Flower and order details">
      <div className={styles.featureGrid}>
        {features.map(({ icon: Icon, title, hint }, index) => (
          <button
            type="button"
            key={title}
            onClick={() => setOpen(open === index ? null : index)}
            aria-expanded={open === index}
            aria-controls={id}
          >
            <span className={styles.featureIcon}>
              <Icon size={20} strokeWidth={1.65} aria-hidden="true" />
            </span>
            <strong>{title}</strong>
            <small>{hint}</small>
          </button>
        ))}
      </div>
      <div hidden={open === null} className={styles.featureNote} id={id}>
        {open !== null && features[open].detail}
      </div>
    </section>
  );
}
