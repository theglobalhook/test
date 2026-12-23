import { shapeOf } from "./Threadwork";
export function BouquetMark({ type }: { type: string }) {
  const shape = shapeOf(type);
  const dots =
    shape === "single"
      ? [[20, 12, 4]]
      : shape === "mini"
        ? [
            [15, 16, 3],
            [23, 12, 4],
            [28, 18, 3],
          ]
        : shape === "grand" || shape === "box"
          ? [
              [9, 15, 3],
              [15, 11, 3],
              [20, 7, 4],
              [27, 11, 3],
              [31, 16, 3],
              [19, 17, 4],
              [24, 18, 3],
            ]
          : [
              [12, 15, 3],
              [19, 9, 4],
              [26, 13, 3],
              [29, 18, 3],
              [19, 17, 4],
            ];
  return (
    <svg
      viewBox="0 0 40 40"
      width="38"
      height="38"
      fill="none"
      aria-hidden="true"
    >
      {dots.map(([x, y, r], i) => (
        <g key={i}>
          <path
            d={`M20 34Q21 24 ${x} ${y}`}
            stroke="#667359"
            strokeWidth="1.5"
          />
          <g transform={"translate(" + x + " " + y + ")"}>
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse
                key={a}
                cy={-r * 0.58}
                rx={r * 0.58}
                ry={r * 0.83}
                transform={"rotate(" + a + ")"}
                fill={["#e5abb6", "#efcf94", "#ce8f9e"][i % 3]}
                stroke="#975e6d"
                strokeWidth=".48"
              />
            ))}
            <circle r={r * 0.4} fill="#d6a557" />
          </g>
        </g>
      ))}
      {shape === "vase" ? (
        <path
          d="M14 24h13q-2 3 0 7 4 7-7 7-9 0-6-7 2-4 0-7Z"
          fill="#dbbeb0"
          stroke="#956f64"
        />
      ) : shape === "box" ? (
        <path d="M9 23h23l-2 12H11Z" fill="#dec2b6" stroke="#987269" />
      ) : (
        <path
          d="M20 28c-10-7-10 2 0 0 10-7 10 2 0 0m0 0-5 7m5-7 5 6"
          stroke="#a56b80"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
