import styles from "./route-loading.module.css";

export default function Loading() {
  return (
    <div className={"loading " + styles.pending} role="status" aria-live="polite">
      <p>Loading page…</p>
      <div className={styles.line} aria-hidden="true" />
    </div>
  );
}
