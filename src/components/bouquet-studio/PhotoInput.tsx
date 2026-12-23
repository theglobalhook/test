"use client";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, RefreshCw, X } from "lucide-react";
import s from "./studio.module.css";

type Props = {
  files: File[];
  urls: string[];
  change: (files: File[]) => void;
  pending: (checking: boolean) => void;
};
export function PhotoInput({ files, urls, change, pending }: Props) {
  const input = useRef<HTMLInputElement>(null),
    replaceAt = useRef<number | null>(null),
    generation = useRef(0),
    depth = useRef(0);
  const [drag, setDrag] = useState(false),
    [error, setError] = useState(""),
    [checking, setChecking] = useState(false);
  useEffect(
    () => () => {
      generation.current++;
    },
    [],
  );
  function browse(index: number | null) {
    replaceAt.current = index;
    if (input.current) {
      input.current.multiple = index === null;
      input.current.click();
    }
  }
  async function select(incoming: File[], index: number | null) {
    if (!incoming.length || checking) return;
    const next = [...files];
    const batch = index === null ? incoming : incoming.slice(0, 1);
    setError("");
    if (index === null && next.length + batch.length > 4) {
      setError(
        "You can add up to four reference photos. Remove one to make room.",
      );
      return;
    }
    const token = ++generation.current;
    setChecking(true);
    pending(true);
    try {
      for (const photo of batch) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(photo.type))
          throw Error("Choose a JPG, PNG or WebP photo.");
        if (!photo.size || photo.size > 4 * 1024 * 1024)
          throw Error("Each reference photo must be 4 MB or smaller.");
        const object = URL.createObjectURL(photo);
        try {
          const img = new Image();
          img.src = object;
          try {
            await img.decode();
          } catch {
            throw Error("This photo could not be opened. Try another image.");
          }
          if (img.naturalWidth * img.naturalHeight > 36000000)
            throw Error("Choose a photo under 36 megapixels.");
        } finally {
          URL.revokeObjectURL(object);
        }
        if (index === null) next.push(photo);
        else next[index] = photo;
      }
      if (token === generation.current) change(next);
    } catch (e) {
      if (token === generation.current)
        setError(
          e instanceof Error ? e.message : "Please choose another photo.",
        );
    } finally {
      if (token === generation.current) {
        setChecking(false);
        pending(false);
      }
    }
  }
  return (
    <div className={s.uploadGroup}>
      <div className={s.labelLine}>
        <strong>Reference photos</strong>
        <small>Optional</small>
      </div>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept="image/jpeg,image/png,image/webp"
        aria-label="Reference photos"
        onChange={(e) => {
          void select(Array.from(e.target.files ?? []), replaceAt.current);
          e.target.value = "";
        }}
      />
      <div
        className={s.drop}
        data-drag={drag}
        aria-busy={checking}
        onDragEnter={(e) => {
          e.preventDefault();
          depth.current++;
          setDrag(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => {
          e.preventDefault();
          if (--depth.current <= 0) setDrag(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          depth.current = 0;
          setDrag(false);
          void select(Array.from(e.dataTransfer.files), null);
        }}
      >
        {files.map((file, i) => (
          <div key={i} className={s.uploaded}>
            {urls[i] && <img src={urls[i]} alt={`Reference ${i + 1}`} />}
            <div>
              <strong>{file.name}</strong>
              <small>{Math.max(1, Math.round(file.size / 1024))} KB</small>
              <button
                type="button"
                disabled={checking}
                onClick={() => browse(i)}
                aria-label={`Replace ${file.name}`}
              >
                <RefreshCw size={14} /> Replace
              </button>
            </div>
            <button
              type="button"
              disabled={checking}
              className={s.remove}
              aria-label={`Remove ${file.name}`}
              onClick={() => {
                setError("");
                change(files.filter((_, j) => j !== i));
              }}
            >
              <X size={17} />
            </button>
          </div>
        ))}
        {!files.length ? (
          <button
            className={s.uploadButton}
            type="button"
            disabled={checking}
            onClick={() => browse(null)}
          >
            <ImagePlus size={26} strokeWidth={1.5} />
            <strong>
              {checking
                ? "Opening photos…"
                : drag
                  ? "Drop your references here"
                  : "Choose reference photos"}
            </strong>
            <small>Up to 4 photos · JPG, PNG or WebP · 4 MB each</small>
          </button>
        ) : (
          <div className={s.photoActions}>
            <small>{files.length} of 4 photos</small>
            {files.length < 4 && (
              <button
                className={s.textButton}
                type="button"
                disabled={checking}
                onClick={() => browse(null)}
              >
                <ImagePlus size={15} />
                Add photos
              </button>
            )}
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className={s.error}>
          {error}
        </p>
      )}
    </div>
  );
}
