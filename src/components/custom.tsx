"use client";
import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { Crumbs, ErrorText, Field } from "./common";
import { api } from "./store";

export function CustomStudio({ piece = "" }: { piece?: string }) {
  const [step, setStep] = useState(0),
    [occasion, setOccasion] = useState(""),
    [description, setDescription] = useState(
      piece ? `Inspired by ${piece}.` : "",
    ),
    [additional, setAdditional] = useState(""),
    [name, setName] = useState(""),
    [phone, setPhone] = useState(""),
    [file, setFile] = useState<File | null>(null),
    [preview, setPreview] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [sent, setSent] = useState("");
  const input = useRef<HTMLInputElement>(null);
  function choose(f?: File) {
    if (!f) return;
    setError("");
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
      f.size > 4 * 1024 * 1024
    ) {
      setError("Choose one JPG, PNG or WebP image under 4 MB.");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("name", name);
      form.set("phone", phone);
      form.set("occasion", occasion);
      form.set("description", description);
      form.set("additionalDetails", additional);
      form.set("requestKey", crypto.randomUUID());
      if (file) form.append("images", file);
      const result = await api<{ id: string }>("custom/create", form);
      setSent(result.id);
    } catch (e) {
      setError((e as Error).message || "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  if (sent)
    return (
      <div className="container custom-page">
        <div className="custom-form">
          <p className="eyebrow">Request received</p>
          <h1>Thank you for sharing your idea.</h1>
          <p>
            Your custom flower request reference is <strong>{sent}</strong>. Our
            studio will review the details and contact you.
          </p>
        </div>
      </div>
    );
  return (
    <div className="container custom-page">
      <Crumbs items={[{ name: "Custom flower studio" }]} />
      <div className="custom-layout">
        <aside className="custom-side">
          <p className="eyebrow">The custom flower studio</p>
          <h1>
            Share Your <em>Custom Designs.</em>
          </h1>
         
          <figure>
            <img
              src="/images/brand/maker.webp"
              alt="A maker shaping a blush chenille flower by hand"
            />
            <figcaption>At the worktable · The Global Hook</figcaption>
          </figure>
          <details>
            <summary>How a custom order works</summary>
            <p>
              Share your occasion and design brief. Our studio will review it
              and contact you to discuss the arrangement, price and timing.
            </p>
          </details>
        </aside>
        <section className="custom-form">
          <p className="eyebrow">Your custom design</p>
      
          {step === 0 ? (
            <div className="form-grid">
              <Field label="Occasion" wide>
                <input
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  maxLength={100}
                  placeholder="Enter your occasion (optional)"
                />
              </Field>
              <Field
                label="Describe the flowers or design you have in mind"
                wide
              >
                <textarea
                  required
                  minLength={5}
                  maxLength={2500}
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell us about the flowers, colours, mood, size or memory you want to capture…"
                />
              </Field>
              <Field label="Additional details (optional)" wide>
                <textarea
                  maxLength={2500}
                  rows={3}
                  value={additional}
                  onChange={(e) => setAdditional(e.target.value)}
                  placeholder="Anything else we should know?"
                />
              </Field>
              <div className="wide">
                <label className="field-label">
                  One reference image 
                </label>
                <button
                  type="button"
                  className="upload-drop"
                  onClick={() => input.current?.click()}
                  aria-label="Choose one reference image"
                >
                  <ImagePlus />{" "}
                  <span>
                    <strong>
                      {file ? file.name : "Add a reference image"}
                    </strong>
                    <small
                      style={{ display: "block", marginTop: 5, opacity: 0.75 }}
                    >
                      Click to browse · Optional · One image only
                    </small>
                  </span>
                </button>
                <input
                  ref={input}
                  className="sr-only"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => choose(e.target.files?.[0])}
                />
                {preview && (
                  <div className="upload-previews">
                    <img src={preview} alt="Your design reference" />
                    <button
                      type="button"
                      aria-label="Remove reference image"
                      onClick={() => {
                        URL.revokeObjectURL(preview);
                        setPreview("");
                        setFile(null);
                        if (input.current) input.current.value = "";
                      }}
                    >
                      <X />
                    </button>
                  </div>
                )}
                <p className="fine">
                  JPG, PNG or WebP · Up to 4 MB · One image maximum
                </p>
              </div>
              <div className="wide">
                <ErrorText text={error} />
                <button
                  type="button"
                  className="btn solid"
                  disabled={description.trim().length < 5}
                  onClick={() => {
                    setError("");
                    setStep(1);
                  }}
                >
                  Continue to your details
                </button>
              </div>
            </div>
          ) : (
            <form className="form-grid" onSubmit={submit}>
              <Field label="Your name" wide>
                <input
                  required
                  maxLength={100}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label="Phone number" wide>
                <input
                  required
                  type="tel"
                  autoComplete="tel"
                  maxLength={22}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91"
                />
              </Field>
              <div className="wide">
                <ErrorText text={error} />
                <button
                  type="button"
                  className="btn outline"
                  onClick={() => setStep(0)}
                >
                  Back to design
                </button>{" "}
                <button className="btn solid" disabled={busy}>
                  {busy ? "Sending request…" : "Send my request"}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
