import type { occasions } from "@/lib/model";
import { OccasionIllustration, type OccasionProp } from "./OccasionIllustration";
import styles from "./occasion-art.module.css";

const keepsakes = {
  Anniversary: { object: "rings", note: ["All these years,", "still you."] },
  Birthday: { object: "balloons", note: ["Go on,", "make a wish."] },
  "Valentine’s Day": { object: "heart", note: ["My heart", "is yours."] },
  "Graduation Day": { object: "cap", note: ["Look at you,", "graduate."] },
  "Thank You": { object: "letter", note: ["You made", "a difference."] },
  "Just Because": { object: "plane", note: ["Saw these,", "thought of you."] },
  Wedding: { object: "cake", note: ["To the two", "of you."] },
  Congratulations: { object: "rosette", note: ["You did it.", "I knew you would."] },
} satisfies Record<(typeof occasions)[number], { object: OccasionProp; note: [string, string] }>;

export function OccasionArt({ name, showNote = false }: { name: keyof typeof keepsakes; showNote?: boolean }) {
  const { object, note } = keepsakes[name];
  return (
    <span className={styles.scene} data-object={object} data-note={showNote} aria-hidden="true">
      {showNote && <span className={styles.note}>{note[0]}<br/><strong>{note[1]}</strong></span>}
      <svg className={styles.prop} viewBox="0 0 154 122" aria-hidden="true" focusable="false">
        <OccasionIllustration prop={object} />
      </svg>
    </span>
  );
}
