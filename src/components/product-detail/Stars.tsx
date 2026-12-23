import styles from "./detail.module.css";

export function Stars({ score }: { score: number }) {
  return (
    <span aria-hidden="true" className={styles.stars}>
      <span>★★★★★</span>
      <span style={{ width: Math.min(100, Math.max(0, score * 20)) + "%" }}>
        ★★★★★
      </span>
    </span>
  );
}
