"use client";

import Link from "next/link";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import styles from "./luxury-feature.module.css";

export function LuxuryFeature() {
  const player = useRef<HTMLVideoElement>(null);
  const [preference, setPreference] = useState<"auto" | "play" | "pause">("auto");
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = player.current;
    if (!video || failed) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    function sync() {
      if (!video) return;
      const allowed = preference === "play" || (preference === "auto" && !motion.matches);
      if (visible && !document.hidden && allowed) {
        video.play().catch(() => { /* The play button is available if autoplay is restricted. */ });
      } else {
        video.pause();
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .12;
      sync();
    }, { threshold: [0, .12] });
    observer.observe(video);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [preference, failed]);

  function togglePlayback() {
    const video = player.current;
    if (!video) return;
    if (video.paused) {
      setPreference("play");
      video.play().catch(() => setPreference("pause"));
    } else {
      setPreference("pause");
      video.pause();
    }
  }

  return (
    <section className={`container ${styles.feature}`} aria-labelledby="luxury-title">
      <div className={styles.copy}>
        <svg className={styles.thread} viewBox="0 0 420 122" preserveAspectRatio="none"
          aria-hidden="true" focusable="false">
          <path d="M -14 105 C 41 107 96 93 98 57 C 101 22 53 16 57 47 C 62 80 166 88 255 65 C 325 48 381 21 427 -15" />
        </svg>
        <div className={styles.words}>
          <p className={styles.label}>The luxury collection</p>
          <h2 id="luxury-title">Flowers with <em>presence.</em></h2>
          <p className={styles.description}>Grand bouquets and sculptural vase arrangements, shaped one bloom at a time.</p>
        </div>
        <Link href="/shop?collection=Luxury%20Collection" className={styles.explore}>
          <span>Explore luxury flowers</span>
          <i aria-hidden="true"><ArrowUpRight size={21} strokeWidth={1.8} /></i>
        </Link>
      </div>
      <div className={styles.viewer}>
        <video ref={player} muted playsInline loop preload="none"
          poster="/media/luxury/flower-study.webp" aria-label="A camera study of handmade pink and ivory flowers in a plum vase"
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setFailed(true)}>
          <source src="/media/luxury/flower-study.mp4" type="video/mp4" />
          <source src="/media/luxury/flower-study.webm" type="video/webm" />
        </video>
        {!failed && <button type="button" className={styles.playback} onClick={togglePlayback}
          aria-label={playing ? "Pause flower video" : "Play flower video"}>
          {playing ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}
        </button>}
      </div>
    </section>
  );
}
