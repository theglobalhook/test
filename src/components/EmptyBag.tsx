import Link from "next/link";
import styles from "./empty-bag.module.css";

export function EmptyBag() {
  return <div className={"empty " + styles.bag}>
    <svg className={styles.flower} viewBox="0 0 72 82" stroke="currentColor" fill="none"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M29 72V28c0-7 3-12 9-12 5 0 8 4 8 9" />
      <path d="M29 57c-7-1-12-7-13-15 8 2 13 7 13 15Zm0-9c2-7 6-11 12-13-1 7-5 12-12 13Z" />
      <g className={styles.bloom}>
        <path d="M46 24c-6 1-10 5-12 12 3 1 7-1 10-5-1 5 0 9 2 11 3-2 5-7 4-12 3 4 6 6 9 6-1-7-6-12-13-12Z" />
        <path d="M41 25c2-1 3-3 4-5 3 2 5 4 5 6" />
      </g>
      <path className={styles.nearPetal} d="M55 43q4 1 5 6-5-1-5-6Z" />
      <path className={styles.farPetal} d="M50 51q2 4-1 8-3-4 1-8Z" />
    </svg>
    <h2>Your bag is waiting for flowers</h2>
    <Link className={styles.explore} href="/shop">Explore collection <span aria-hidden="true">↗</span></Link>
  </div>;
}
