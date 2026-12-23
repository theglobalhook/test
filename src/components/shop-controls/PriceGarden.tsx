import styles from "./shop-controls.module.css";

type Bloom = "daisy" | "rose" | "tulip" | "lavender" | "poppy";
type Plant = readonly [Bloom, string, string, number];
const border: Plant[] = [
  ["daisy", "#fff4cb", "#ffc43b", 35],
  ["tulip", "#ffb08f", "#d76553", 43],
  ["lavender", "#a38cdd", "#7669b0", 49],
  ["rose", "#fda4b4", "#ce577c", 41],
  ["poppy", "#ff977f", "#764c56", 35],
  ["daisy", "#fff5ff", "#eca449", 47],
  ["tulip", "#ffc565", "#ec9442", 40],
  ["rose", "#ffa2be", "#c64b7f", 52],
  ["lavender", "#ae9ce7", "#8874c7", 42],
  ["poppy", "#ffb0aa", "#855264", 37],
  ["daisy", "#ffec98", "#e8a141", 46],
  ["tulip", "#e9a6de", "#ad67b7", 44],
  ["rose", "#ffb69f", "#da735b", 36],
  ["lavender", "#afa0ec", "#8c76be", 49],
  ["daisy", "#fff4d6", "#e9a03c", 40],
];

function Blossom({
  kind,
  petals,
  center,
}: {
  kind: Bloom;
  petals: string;
  center: string;
}) {
  switch (kind) {
    case "daisy":
      return (
        <g>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
            <ellipse
              key={angle}
              cy="-5"
              rx="2.55"
              ry="4.4"
              fill={petals}
              stroke="#c09b60"
              strokeWidth=".45"
              transform={"rotate(" + angle + ")"}
            />
          ))}
          <circle r="3.2" fill={center} />
          <circle cx="-.8" cy="-.9" r=".7" fill="#fff1a0" />
        </g>
      );
    case "rose":
      return (
        <g
          fill={petals}
          stroke={center}
          strokeWidth=".9"
          strokeLinejoin="round"
        >
          <path d="M0 8C-5 8-9 4-9 0c0-3 2-5 4-5 0-3 4-4 7-3 4-1 6 1 6 4 4 2 2 10-3 11Z" />
          <path d="M-7-2q2-4 6-2 5-3 6 2 0 5-6 5-3-1-2-4 2-3 5-1" fill="none" />
          <path d="M-6 4q4 4 9 1" fill="none" />
        </g>
      );
    case "tulip":
      return (
        <g>
          <path
            d="M-8-7q5 1 7 4l2-7 4 7 4-4C10 2 7 8 1 8-5 8-9 2-8-7Z"
            fill={petals}
          />
          <path
            d="M-6-3q2 8 7 10 5-4 6-11"
            fill="none"
            stroke={center}
            strokeWidth="1.2"
          />
        </g>
      );
    case "lavender":
      return (
        <g>
          <path d="M0 8 1-12" stroke="#557951" strokeWidth="1.3" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={"translate(0 " + -i * 4 + ")"}>
              <ellipse
                cx="-2"
                cy="3"
                rx="2.25"
                ry="3.5"
                transform="rotate(-30 -2 3)"
                fill={petals}
              />
              <ellipse
                cx="2"
                cy="1"
                rx="2"
                ry="3"
                transform="rotate(30 2 1)"
                fill={center}
              />
            </g>
          ))}
        </g>
      );
    case "poppy":
      return (
        <g fill={petals}>
          <path d="M-1 2C-11 4-12-6-6-7q5-3 7 2 7-6 10 0 3 7-8 9-5 7-10 1Z" />
          <path
            d="M-7-4q1 4 5 5m9-5Q6-1 2 1"
            fill="none"
            stroke="#da7068"
            strokeWidth="1"
          />
          <circle cy="2" r="2.7" fill={center} />
          <circle cx="-.8" cy="1.2" r=".65" fill="#ffc85b" />
        </g>
      );
  }
}

export function PriceGarden({
  low,
  high,
  max,
}: {
  low: number;
  high: number;
  max: number;
}) {
  return (
    <div className={styles.garden} aria-hidden="true">
      {border.map(([kind, petals, center, height], i) => {
        const point = (i * max) / (border.length - 1);
        const x = i % 2 ? 17 : 12,
          y = 65 - height;
        return (
          <svg
            key={i}
            viewBox="0 0 30 68"
            focusable="false"
            preserveAspectRatio="xMidYMax meet"
            className={styles.plant}
            data-in={max > 0 && low <= point && point <= high}
          >
            <g
              fill="none"
              stroke="#8da677"
              strokeWidth="1.15"
              strokeLinecap="round"
            >
              <path d="M2 66q0-4-1-6m3 6q0-6 3-9m18 9q0-4 3-6" />
            </g>
            <path
              d={"M15 66Q" + (x - 3) + " 48 " + x + " " + y}
              fill="none"
              stroke="#5e8458"
              strokeWidth="1.65"
              strokeLinecap="round"
            />
            <path d="M15 56q-8-1-10-11 8 1 10 11Z" fill="#89aa76" />
            <path d="M14 48q1-8 10-13-1 11-10 13Z" fill="#689267" />
            <g
              transform={
                "translate(" +
                x +
                " " +
                y +
                ") rotate(" +
                (i % 2 ? 6 : -7) +
                ")"
              }
            >
              <Blossom kind={kind} petals={petals} center={center} />
            </g>
          </svg>
        );
      })}
    </div>
  );
}
