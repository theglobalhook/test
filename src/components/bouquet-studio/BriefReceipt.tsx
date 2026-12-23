import { PenLine } from "lucide-react";
import { type Draft, budgetOf } from "./brief";
import { displayDate } from "./DeliveryCalendar";
import s from "./studio.module.css";
export function BriefReceipt({
  draft: d,
  files,
  urls,
  piece,
  edit,
  disabled,
}: {
  draft: Draft;
  files: File[];
  urls: string[];
  piece: string;
  edit: (n: number) => void;
  disabled: boolean;
}) {
  const button = (n: number, name: string) => (
    <button
      className={s.receiptEdit}
      type="button"
      aria-label={name}
      disabled={disabled}
      onClick={() => edit(n)}
    >
      <PenLine size={13} /> Edit
    </button>
  );
  const rows = (pairs: string[][]) => (
    <dl className={s.billRows}>
      {pairs.map(([label, v]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <article className={s.bill} aria-label="Bouquet request slip">
      <header>
        <span>The Global Hook</span>
        <h3>Custom bouquet brief</h3>
      </header>
      <section>
        <h4>Arrangement {button(0, "Edit bouquet type")}</h4>
        {rows([
          ["Bouquet", d.shape],
          ...(piece ? [["Inspired by", piece]] : []),
        ])}
      </section>
      <section>
        <h4>Design notes {button(1, "Edit inspiration")}</h4>
        <p>{d.note}</p>
        {files.length > 0 && (
          <ul className={s.billPhotos}>
            {files.map((f, i) => (
              <li key={i}>
                {urls[i] && <img src={urls[i]} alt="" />}
                <span>{f.name}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h4>Request details {button(2, "Edit budget and contact")}</h4>
        {rows([
          ["Budget", budgetOf(d)],
          ["Quantity", d.quantity],
          ["Occasion", d.occasion || "Unspecified"],
          ["Preferred delivery", displayDate(d.date)],
        ])}
      </section>
      <section>
        <h4>Contact</h4>
        {rows([
          ["Name", d.name],
          ["Email", d.email],
          ["Phone", d.phone],
        ])}
      </section>
      <div className={s.billTotal}>
        <span>Due today</span>
        <strong>₹0</strong>
      </div>
    </article>
  );
}
