"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCheck,
  ChevronRight,
  Feather,
  Mail,
  Send,
} from "lucide-react";
import Link from "next/link";
import { customTypes, inIndiaToday } from "@/lib/model";
import { budgetBands } from "@/lib/bouquet-budget";
import { phone, email } from "@/lib/validation";
import { BouquetMark } from "./BouquetMark";
import { DeliveryCalendar } from "./DeliveryCalendar";
import { OccasionChips } from "./OccasionChips";
import { BriefReceipt } from "./BriefReceipt";
import { FlowerDisplay, shapeOf } from "./Threadwork";
import { PhotoInput } from "./PhotoInput";
import { sendBrief, budgetOf, newDraft, type Draft } from "./brief";
import s from "./studio.module.css";

const labels = ["Shape", "Inspiration", "Budget", "Review"];
const headings = [
  "Choose a bouquet type",
  "What do you have in mind?",
  "What would you like to spend?",
  "Review your bouquet brief",
];
const instructions = [
  "Choose the shape you’d like us to make.",
  "Add a photo and tell us what to keep or change.",
  "Choose a range or enter the amount you have in mind.",
  "Check your details before requesting a quote.",
];
const examples = [
  {
    name: "Change the mix",
    text: "Please keep the wrap, but swap two roses for daisies.",
  },
  {
    name: "Request a shade",
    text: "Could you make the daisies burgundy to match my sister’s sari?",
  },
  {
    name: "Start with a memory",
    text: "Mum loves sunflowers. A small bunch for her desk would be lovely.",
  },
];
const hints: Record<string, string> = {
  mini: "A little hand-tied bunch",
  classic: "A balanced everyday bouquet",
  grand: "A full, generous arrangement",
  vase: "Arranged to sit in a vase",
  single: "One flower in focus",
  box: "A bouquet presented in a box",
};
type Props = {
  piece: string;
  ready: boolean;
  preview?: boolean;
  connectionError: string;
  reconnect: () => Promise<void>;
  profile?: { name?: string; email?: string; phone?: string };
};
export function BouquetStudio({
  piece,
  ready,
  connectionError,
  reconnect,
  profile,
  preview = false,
}: Props) {
  const [d, setD] = useState<Draft>({ ...newDraft }),
    [step, setStep] = useState(0),
    [visited, setVisited] = useState(0),
    [editing, setEditing] = useState(false);
  const [files, setFiles] = useState<File[]>([]),
    [urls, setUrls] = useState<string[]>([]),
    [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState(""),
    [sending, setSending] = useState(false),
    [receipt, finish] = useState<{ id: string } | null>(null);
  const requestKey = useRef("");
  const [example, setExample] = useState<number | null>(null);
  const lock = useRef(false),
    heading = useRef<HTMLHeadingElement>(null),
    shouldFocus = useRef(false),
    alert = useRef<HTMLParagraphElement>(null),
    filled = useRef(false);
  useEffect(() => {
    if (!profile || filled.current || !Object.values(profile).some(Boolean))
      return;
    filled.current = true;
    setD((x) => ({
      ...x,
      name: x.name || profile.name || "",
      email: x.email || profile.email || "",
      phone: x.phone || profile.phone || "",
    }));
  }, [profile]);
  useEffect(() => {
    const next = files.map((f) => URL.createObjectURL(f));
    setUrls(next);
    return () => next.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);
  useEffect(() => {
    if (shouldFocus.current) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView?.({
        block: "nearest",
        behavior: "instant",
      });
      shouldFocus.current = false;
    }
  }, [step, receipt]);
  useEffect(() => {
    if (error) alert.current?.focus({ preventScroll: false });
  }, [error]);
  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setD((x) => ({ ...x, [key]: value }));
    setError("");
  }
  function move(n: number) {
    shouldFocus.current = n !== step;
    setError("");
    setStep(n);
    setVisited((x) => Math.max(x, n));
  }
  function problem(n: number) {
    if (n === 0 && !d.shape) return "Choose a bouquet type to continue.";
    if (n === 1) {
      if (!d.note.trim())
        return "Write a few words about the bouquet you imagine.";
      if (d.note.trim().length > 3500)
        return "Keep your design notes within 3,500 characters.";
    }
    if (n === 2) {
      if (!budgetOf(d))
        return "Choose a budget range or enter a whole rupee amount greater than zero.";
      if (!d.name.trim()) return "Enter your name so we know who to contact.";
      if (!email.safeParse(d.email.trim()).success)
        return "Check your email address.";
      if (!phone.safeParse(d.phone).success)
        return "Check your phone number, including the country code if needed.";
      if (!d.date || d.date < inIndiaToday())
        return "Choose today or a future delivery date.";
      if (
        !/^\d+$/.test(d.quantity) ||
        Number(d.quantity) < 1 ||
        Number(d.quantity) > 100
      )
        return "Choose between 1 and 100 arrangements.";
    }
    return "";
  }
  function navigate(n: number, edit = false) {
    if (lock.current || photoBusy) return;
    if (n > step)
      for (let i = 0; i < n; i++) {
        const e = problem(i);
        if (e) {
          move(i);
          setError(e);
          return;
        }
      }
    setEditing(edit);
    move(n);
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (lock.current || photoBusy) return;
    if (step < 3) {
      navigate(editing ? 3 : step + 1);
      return;
    }
    for (let i = 0; i < 3; i++) {
      const err = problem(i);
      if (err) {
        move(i);
        setError(err);
        return;
      }
    }
    if (!ready) {
      setError("Please wait while the shop connects.");
      return;
    }
    lock.current = true;
    setSending(true);
    setError("");
    try {
      requestKey.current ||= crypto.randomUUID();
      const response = await sendBrief(d, files, piece, requestKey.current);
      shouldFocus.current = true;
      finish(response);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "We couldn’t send your request. Your brief is still here.",
      );
    } finally {
      lock.current = false;
      setSending(false);
    }
  }
  const completed = labels.map((_, index) => index < visited && !problem(index));
  const budget = budgetOf(d);
  function editTo(n: number) {
    navigate(n, true);
  }
  function startAnother() {
    setFiles([]);
    requestKey.current = "";
    setD({ ...newDraft, name: d.name, email: d.email, phone: d.phone });
    setVisited(0);
    setEditing(false);
    setExample(null);
    finish(null);
    move(0);
  }
  return (
    <div className={s.page}>
      <div className={s.layout}>
        <aside className={s.studio}>
          <div className={s.intro}>
            <span className={s.kicker}>
              <i /> Bespoke flowers
            </span>
            <h1>
              Made for <em>you.</em>
            </h1>
            <p>
              From the bend of a stem to the curl of a petal, we shape each
              flower by hand. Tell us what yours should look like.
            </p>
          </div>
          <FlowerDisplay shape={d.shape} />
        </aside>
        <section className={s.panel} aria-label="Custom bouquet request">
          {receipt ? (
            <div className={s.success}>
              <span className={s.seal}>
                <CheckCheck size={36} strokeWidth={1.4} />
              </span>
              <h2 ref={heading} tabIndex={-1}>
                {preview
                  ? "Your preview is complete."
                  : "We’ve received your request."}
              </h2>
              <p>
                {preview
                  ? "Your photos and details stayed in this browser."
                  : "You can follow your request in Profile → Custom requests."}
              </p>
              {!preview && receipt.id && (
                <p className={s.reference}>
                  Request reference <strong>{receipt.id}</strong>
                </p>
              )}
              <dl className={s.receipt}>
                <div>
                  <dt>Bouquet</dt>
                  <dd>{d.shape}</dd>
                </div>
                <div>
                  <dt>Budget</dt>
                  <dd>{budget}</dd>
                </div>
              </dl>
              <ol className={s.nextSteps}>
                <li>
                  <strong>Check your quote</strong>
                  <span>
                    We review your notes and photos, then post the total price
                    and proposed delivery date in Custom requests.
                  </span>
                </li>
                <li>
                  <strong>Pay when you’re ready</strong>
                  <span>
                    Review the quote and pay there. We start making your flowers
                    once payment is confirmed.
                  </span>
                </li>
                <li>
                  <strong>Follow your delivery</strong>
                  <span>
                    Allow about 2–3 days for handmaking before dispatch. Once
                    shipped, you’ll find the tracking details with your order.
                  </span>
                </li>
              </ol>
              <div className={s.finishActions}>
                {!preview && (
                  <Link href="/account?tab=requests" className={s.primary}>
                    View my custom requests <ArrowRight size={17} />
                  </Link>
                )}
                <button
                  type="button"
                  className={s.textButton}
                  onClick={startAnother}
                >
                  Start another brief <ArrowRight size={17} />
                </button>
              </div>
            </div>
          ) : (
            <>
              <nav className={s.progress} aria-label="Bouquet request progress">
                {labels.map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    disabled={i > visited || sending || photoBusy}
                    data-past={completed[i] && i !== step}
                    data-connected={completed[i]}
                    aria-current={i === step ? "step" : undefined}
                    aria-label={`Step ${i + 1}, ${label}${completed[i] && i !== step ? ", completed" : ""}`}
                    onClick={() => navigate(i, step === 3 && i < 3)}
                  >
                    <span>
                      {completed[i] && i !== step ? <Check size={14} aria-hidden strokeWidth={2.3} /> : i + 1}
                    </span>
                    {label}
                  </button>
                ))}
              </nav>
              {step === 0 && (
                <p className={s.bulkInvite}>
                  Ordering for a group or event?{" "}
                  <Link href="/custom/bulk">Enquire about a bulk bouquet order <span aria-hidden="true">↗</span></Link>
                </p>
              )}
              <form onSubmit={submit} aria-busy={sending} noValidate>
                <div className={s.stage} key={step}>
                  <div className={s.stepIntro}>
                    <span className={s.eyebrow}>Step {step + 1} of 4</span>
                    <h2 tabIndex={-1} ref={heading}>
                      {headings[step]}
                    </h2>
                    <p>{instructions[step]}</p>
                  </div>
                  {step === 0 && (
                    <fieldset className={s.shapeGrid}>
                      <legend className={s.sr}>Bouquet type</legend>
                      {customTypes.map((type) => (
                        <label
                          key={type}
                          className={s.shape}
                          data-on={d.shape === type}
                        >
                          <input
                            type="radio"
                            name="bouquet-shape"
                            value={type}
                            checked={d.shape === type}
                            onChange={() => set("shape", type)}
                          />
                          <span className={s.mark}>
                            <BouquetMark type={type} />
                          </span>
                          <span className={s.choiceText}>
                            <strong>{type}</strong>
                            <small>{hints[shapeOf(type)]}</small>
                          </span>
                          <span className={s.radio} aria-hidden="true">
                            {d.shape === type && <Check size={11} />}
                          </span>
                        </label>
                      ))}
                    </fieldset>
                  )}
                  {step === 1 && (
                    <>
                      <PhotoInput
                        files={files}
                        urls={urls}
                        change={(next) => {
                          setFiles(next);
                          setError("");
                        }}
                        pending={setPhotoBusy}
                      />
                      <label className={s.field}>
                        <strong>Your design notes</strong>
                        <textarea
                          rows={4}
                          maxLength={3500}
                          required
                          value={d.note}
                          onChange={(e) => set("note", e.target.value)}
                          placeholder="What caught your eye? What would you like us to change?"
                        />
                      </label>
                      <details className={s.examples}>
                        <summary>
                          <Feather size={15} /> Need a writing example?
                        </summary>
                        <div className={s.exampleTabs}>
                          {examples.map((ex, i) => (
                            <button
                              type="button"
                              aria-pressed={(example ?? 0) === i}
                              onClick={() => setExample(i)}
                              key={ex.name}
                            >
                              {ex.name}
                            </button>
                          ))}
                        </div>
                        <p>“{examples[example ?? 0].text}”</p>
                        <button
                          className={s.textButton}
                          type="button"
                          onClick={() => {
                            const text = examples[example ?? 0].text;
                            set(
                              "note",
                              d.note.trim()
                                ? (d.note.trim() + "\n" + text).slice(0, 3500)
                                : text,
                            );
                          }}
                          disabled={d.note.includes(
                            examples[example ?? 0].text,
                          )}
                        >
                          {d.note.trim()
                            ? "Add to my notes"
                            : "Use this example"}{" "}
                          <ChevronRight size={14} />
                        </button>
                      </details>
                    </>
                  )}
                  {step === 2 && (
                    <>
                      <fieldset className={s.budgetGrid}>
                        <legend className={s.sr}>Budget in rupees</legend>
                        {[...budgetBands, "exact"].map((opt) => (
                          <label
                            className={s.budget}
                            data-on={d.band === opt}
                            key={opt}
                          >
                            <input
                              type="radio"
                              name="budget"
                              value={opt}
                              checked={d.band === opt}
                              onChange={() => set("band", opt)}
                            />
                            <span className={s.radio} aria-hidden="true">
                              {d.band === opt && <Check size={11} />}
                            </span>
                            {opt === "exact" ? "Enter my amount" : opt}
                          </label>
                        ))}
                      </fieldset>
                      {d.band === "exact" && (
                        <label className={s.field}>
                          <strong>Your budget in rupees</strong>
                          <input
                            inputMode="numeric"
                            value={d.exact}
                            placeholder="e.g. 2500"
                            onChange={(e) =>
                              set(
                                "exact",
                                e.target.value.replace(/[₹,\s]/g, ""),
                              )
                            }
                          />
                        </label>
                      )}
                      <h3 className={s.subhead}>Your request details</h3>
                      <div className={s.contactGrid}>
                        <DeliveryCalendar
                          value={d.date}
                          change={(v) => set("date", v)}
                        />
                        <label className={s.field}>
                          <strong>Quantity</strong>
                          <input
                            type="number"
                            required
                            min={1}
                            max={100}
                            value={d.quantity}
                            onChange={(e) => set("quantity", e.target.value)}
                          />
                        </label>
                      </div>
                      <OccasionChips
                        value={d.occasion}
                        change={(v) => set("occasion", v)}
                      />
                      <h3 className={s.subhead}>Where can we reach you?</h3>
                      <div className={s.contactGrid}>
                        {(
                          [
                            ["name", "Your name", "text", "name", 100],
                            ["email", "Email address", "email", "email", 254],
                            ["phone", "Mobile number", "tel", "tel", 22],
                          ] as const
                        ).map(([k, label, type, auto, max]) => (
                          <label className={s.field} key={k}>
                            <strong>{label}</strong>
                            <input
                              type={type}
                              autoComplete={auto}
                              required
                              maxLength={max}
                              value={d[k]}
                              onChange={(e) => set(k, e.target.value)}
                            />
                          </label>
                        ))}
                      </div>
                    </>
                  )}
                  {step === 3 && (
                    <BriefReceipt
                      draft={d}
                      files={files}
                      urls={urls}
                      piece={piece}
                      edit={editTo}
                      disabled={sending}
                    />
                  )}
                </div>
                {step === 3 &&
                  !ready &&
                  (connectionError ? (
                    <p role="alert">
                      {connectionError}{" "}
                      <button
                        type="button"
                        className={s.textButton}
                        onClick={() =>
                          void reconnect().catch(() =>
                            setError(
                              "The shop is still offline. Please try again.",
                            ),
                          )
                        }
                      >
                        Reconnect
                      </button>
                    </p>
                  ) : (
                    <p role="status">Connecting to the shop…</p>
                  ))}
                {error && (
                  <p role="alert" tabIndex={-1} ref={alert} className={s.error}>
                    {error}
                  </p>
                )}
                {step === 3 && (
                  <p className={s.quoteNote}>
                    We’ll confirm the materials and send your quote before you
                    pay.
                  </p>
                )}
                {sending && (
                  <div className={s.transmission} role="status">
                    <span>
                      <Mail size={19} aria-hidden="true" />
                    </span>
                    Sending your notes{files.length ? " and photos" : ""} to The
                    Global Hook…
                  </div>
                )}
                <div className={s.actions}>
                  {step > 0 && (
                    <button
                      type="button"
                      className={s.back}
                      disabled={sending || photoBusy}
                      onClick={() => navigate(editing ? 3 : step - 1)}
                    >
                      <ArrowLeft size={16} />
                      {editing ? "Review" : "Back"}
                    </button>
                  )}
                  <button
                    className={s.primary}
                    type="submit"
                    disabled={sending || photoBusy || (step === 3 && !ready)}
                  >
                    {sending
                      ? "Sending your brief…"
                      : step === 3
                        ? preview
                          ? "Finish preview"
                          : "Send bouquet request"
                        : editing
                          ? "Save changes"
                          : "Continue"}
                    {step === 3 ? <Send size={16} /> : <ArrowRight size={17} />}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
