
"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  Star,
  UserRound,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { when, type Review } from "@/lib/model";

type Note = Pick<
  Review,
  "id" | "name" | "avatar" | "title" | "body" | "rating"
> &
  Partial<Pick<Review, "created" | "productId" | "productName">> & {
    images?: string[];
  };

const sampleMessages = new Map<string, string>([
  ["sample-1", "Kept the ribbon"],
  ["sample-3", "So delicate"],
  ["sample-6", "Her favourite"],
  ["sample-8", "Took one home"],
]);

const exampleNoteData: Array<[string, string, string]> = [
  [
    "Mira",
    "A little bit of spring",
    "The little daisies sit beside my mum’s favourite books. She sends me a photo every time she rearranges them.",
  ],
  [
    "Aarav",
    "She kept the ribbon",
    "I picked the rose bouquet for our anniversary. The ribbon went into our memory box and the flowers stayed on the table.",
  ],
  [
    "Tara",
    "Just the right blue",
    "My sister loves tiny blue flowers. The forget-me-nots were the first thing she unpacked in her new flat.",
  ],
  [
    "Dev",
    "Worth a closer look",
    "Up close you can see how each petal curls. I keep turning the vase to find a new favourite angle.",
  ],
  [
    "Leena",
    "A sunny windowsill",
    "One golden stem was all my desk needed. It catches my eye every morning when I open the curtains.",
  ],
  [
    "Isha",
    "Made for her",
    "My friend carried the posy at her ceremony. Now it lives beside her wedding photograph.",
  ],
  [
    "Rohan",
    "Her favourite colour",
    "The dusty pink was just right. My mum tried the bouquet in three places before settling on the hall table.",
  ],
  [
    "Kabir",
    "A small thank you",
    "We gave a stem to the teacher who ran our art club. She tucked it straight into the jar with her brushes.",
  ],
  [
    "Anya",
    "Something to take home",
    "We split the bunch after dinner so everyone could take a flower home. I kept the little cream rose.",
  ],
  [
    "Neil",
    "First flowers in the flat",
    "Our kitchen was still full of boxes when we put these on the sill. It was the first corner that felt like ours.",
  ],
];

const exampleNotes: Note[] = exampleNoteData.map(
  ([name, title, body], i) => ({
    id: `sample-${i}`,
    name,
    title,
    body,
    rating: 5,
    avatar: `/images/guestbook/photos/profile-${i + 1}.webp`,
  })
);

/**
 * Keeps server and browser inline style values identical.
 * Prevents floating-point hydration mismatches.
 */
function getPortraitPosition(
  angle: number
): CSSProperties {
  const radians = (angle * Math.PI) / 180;

  const left = (50 + 50 * Math.cos(radians)).toFixed(3);
  const top = (50 + 50 * Math.sin(radians)).toFixed(3);

  return {
    left: `${left}%`,
    top: `${top}%`,
  };
}

function Portrait({ note }: { note: Note }) {
  if (note.avatar) {
    return (
      <img
        src={note.avatar}
        alt=""
        width={80}
        height={80}
      />
    );
  }

  const initials = note.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("");

  return <span aria-hidden="true">{initials}</span>;
}

export function Testimonials({
  reviews,
  demo = false,
}: {
  reviews: Review[];
  demo?: boolean;
}) {
  const sample = reviews.length === 0 && demo;

  const notes: Note[] = sample ? exampleNotes : reviews;

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  const root = useRef<HTMLElement>(null);

  const count = notes.length;
  const selected = count ? index % count : 0;
  const active = count ? notes[selected] : undefined;

  const running =
    !paused &&
    !reduced &&
    onScreen &&
    tabVisible;

  useEffect(() => {
    const query = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const syncMotion = () => {
      setReduced(query.matches);
    };

    const syncTab = () => {
      setTabVisible(!document.hidden);
    };

    syncMotion();
    syncTab();

    query.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncTab);

    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            ([entry]) => {
              setOnScreen(entry.isIntersecting);
            },
            { threshold: 0 }
          );

    if (observer && root.current) {
      observer.observe(root.current);
    } else {
      setOnScreen(true);
    }

    return () => {
      observer?.disconnect();
      query.removeEventListener("change", syncMotion);
      document.removeEventListener(
        "visibilitychange",
        syncTab
      );
    };
  }, []);

  useEffect(() => {
    if (!running || count < 2) return;

    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1) % count);
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [count, selected, running]);

  // Keep the selected index valid when the review list changes.
  useEffect(() => {
    if (count === 0) {
      setIndex(0);
    } else if (index >= count) {
      setIndex(0);
    }
  }, [count, index]);

  const capacity = 10;

  const groupStart = Math.min(
    Math.floor(selected / capacity) * capacity,
    Math.max(0, count - capacity)
  );

  const group = notes.slice(
    groupStart,
    groupStart + capacity
  );

  const outerCount = Math.round(group.length * 0.6);

  const rings = [
    group.slice(0, outerCount),
    group.slice(outerCount),
  ];

  return (
    <section
      ref={root}
      className="container section guestbook"
      aria-labelledby="guestbook-heading"
      data-running={running}
    >
      <div className="guestbook-left">
        <p className="eyebrow">In your words</p>

        <h2 id="guestbook-heading">
          Reviews from our customers
        </h2>

        <p className="guestbook-intro">
          Share a review about the
          flowers from your delivered order.
        </p>

        <div className="guestbook-paper">
          <div className="guestbook-portrait">
            {active ? (
              <Portrait note={active} />
            ) : (
              <UserRound size={27} aria-hidden />
            )}
          </div>

          {active ? (
            <div
              className="guestbook-note"
              aria-live={running ? "off" : "polite"}
              aria-atomic="true"
            >
              <div
                key={active.id}
                className="guestbook-ink"
              >
                <div
                  className="guestbook-stars"
                  aria-label={`${active.rating} out of five stars`}
                >
                  {Array.from(
                    { length: active.rating },
                    (_, i) => (
                      <Star
                        key={i}
                        size={13}
                        fill="currentColor"
                        aria-hidden
                      />
                    )
                  )}
                </div>

                {active.title && (
                  <h3>{active.title}</h3>
                )}

                <blockquote>
                  “{active.body}”
                </blockquote>

                {!!active.images?.length && (
                  <div className="guestbook-review-images">
                    {active.images
                      .slice(0, 4)
                      .map((src, i) => (
                        <img
                          key={`${src}-${i}`}
                          src={src}
                          alt={`Customer flower photo ${i + 1}`}
                          loading="lazy"
                        />
                      ))}
                  </div>
                )}

                <strong>{active.name}</strong>

                
              </div>
            </div>
          ) : (
            <div className="guestbook-empty">
              <h3>Our guestbook is open</h3>

              <p>
                Share a note about the flowers from your
                delivered order.
              </p>

              <Link href="/account?tab=orders">
                Visit my orders
              </Link>
            </div>
          )}

          {count > 1 && (
            <div className="guestbook-controls">
              <button
                type="button"
                aria-label="Previous review"
                onClick={() =>
                  setIndex(
                    (selected + count - 1) % count
                  )
                }
              >
                <ArrowLeft size={17} />
              </button>

              <button
                type="button"
                aria-label="Next review"
                onClick={() =>
                  setIndex((selected + 1) % count)
                }
              >
                <ArrowRight size={17} />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="guestbook-sky">
        {rings.map((members, ring) => (
          <div
            key={ring}
            className={`guestbook-ring gb-ring-${ring}`}
          >
            {members.map((person, i) => {
              const slot =
                ring === 0 ? i : outerCount + i;

              const angle =
                (ring === 0 ? -108 : -58) +
                (360 * i) / members.length;

              const style = getPortraitPosition(angle);

              return (
                <div
                  className="guestbook-point"
                  key={person.id}
                  style={style}
                >
                  <div className="guestbook-upright">
                    <button
                      type="button"
                      className="guestbook-face"
                      aria-label={`Read review by ${person.name}`}
                      aria-pressed={
                        selected === groupStart + slot
                      }
                      onClick={() =>
                        setIndex(groupStart + slot)
                      }
                    >
                      <Portrait note={person} />
                    </button>

                    {(slot === 1 ||
                      slot === 3 ||
                      slot === 6 ||
                      slot === 8) && (
                      <span
                        className="guestbook-message"
                        aria-hidden="true"
                      >
                        {(sample &&
                          sampleMessages.get(person.id)) ||
                          person.title ||
                          person.body}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ))}

        {!reduced && (
          <button
            className="guestbook-pause"
            type="button"
            onClick={() => setPaused((value) => !value)}
            aria-label={
              paused
                ? "Resume floral motion"
                : "Pause floral motion"
            }
          >
            {paused ? (
              <Play size={15} />
            ) : (
              <Pause size={15} />
            )}
          </button>
        )}
      </div>
    </section>
  );
}
