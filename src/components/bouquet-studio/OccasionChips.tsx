import { type CSSProperties } from "react";
import { Check } from "lucide-react";
import { occasions } from "@/lib/model";
import { chipArt } from "@/components/shop-controls/ChipArt";
import chip from "@/components/shop-controls/shop-controls.module.css";
import s from "./studio.module.css";
export function OccasionChips({
  value,
  change,
}: {
  value: string;
  change: (v: string) => void;
}) {
  return (
    <fieldset className={s.occasions}>
      <legend>
        Occasion <small>Optional</small>
      </legend>
      <div className={chip.chips}>
        {[...occasions, "Other"].map((label) => {
          const [Icon, bg, ink, fill] = chipArt(label, false),
            active = value === label;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              className={chip.chip}
              style={
                {
                  "--tint": bg,
                  "--chip-ink": ink,
                  "--icon-fill": fill,
                } as CSSProperties
              }
              onClick={() => change(active ? "" : label)}
            >
              <span aria-hidden="true" className={chip.chipArt}>
                <Icon size={16} strokeWidth={1.65} />
              </span>
              {label}
              {active && <Check size={12} className={chip.picked} />}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
