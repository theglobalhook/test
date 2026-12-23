// Small screen-print style compositions. Each silhouette uses a highlight,
// a middle tone and an offset shadow, like layers of coloured paper.
export type OccasionProp = "rings" | "balloons" | "heart" | "cap" | "letter" | "plane" | "cake" | "rosette";

function Balloon({x,y,angle,face,shade}: {x:number; y:number; angle:number; face:string; shade:string}) {
  return <g transform={`translate(${x} ${y}) rotate(${angle})`}>
    <path d="M-3 25C-4 43 8 54 4 75" fill="none" stroke="#896969" strokeWidth="1.4"/>
    <path d="M-3 25C-13 22-24 9-23-4c1-15 10-24 23-24S24-15 22 0C20 12 9 23-3 25Z" fill={face}/>
    <path d="M-3 25C7 17 18-3 12-24 32-12 22 17-3 25Z" fill={shade}/>
    <path d="m-3 24-3 5 7-1-2-4" fill={shade}/>
    <path d="M-16-6q1-10 9-15" fill="none" stroke="#fff7e8" opacity=".78" strokeWidth="3" strokeLinecap="round"/>
  </g>;
}

export function OccasionIllustration({ prop }: { prop: OccasionProp }) {
  switch(prop) {
    case "rings":
      return <g transform="rotate(-14 78 66)" fill="none">
        <ellipse cx="62" cy="70" rx="34" ry="23" stroke="#b86d55" strokeWidth="12"/>
        <ellipse cx="61" cy="67" rx="34" ry="23" stroke="#eba884" strokeWidth="7"/>
        <ellipse cx="94" cy="59" rx="27" ry="33" transform="rotate(30 94 59)" stroke="#af8555" strokeWidth="10"/>
        <ellipse cx="93" cy="57" rx="27" ry="33" transform="rotate(30 93 57)" stroke="#f0c97b" strokeWidth="6"/>
        <path d="M56 44q19-1 31 12" stroke="#f1b397" strokeWidth="7" strokeLinecap="round"/>
        <path d="m104 25 5-8 10 1 6 9-13 8Z" fill="#fff5dd" stroke="#ab8058" strokeWidth="1.5"/>
        <path d="m109 18 3 17 7-17m-14 8 19 1" stroke="#c4a77c" strokeWidth="1.2"/>
      </g>;
    case "balloons":
      return <><Balloon x={75} y={41} angle={-8} face="#aa647c" shade="#86506a"/>
        <Balloon x={48} y={63} angle={-19} face="#e49c97" shade="#cd777d"/>
        <Balloon x={99} y={62} angle={18} face="#f3cc80" shade="#dba761"/></>;
    case "heart":
      return <g transform="rotate(8 80 58)">
        <path d="M73 91q3 14-9 29l13-4 5 7q7-13 4-33Z" fill="#bc727b"/>
        <path d="M78 97C55 82 26 60 31 39c5-23 32-26 46-5 12-24 43-23 49-2 8 24-22 53-48 65Z" fill="#e5929f"/>
        <path d="M78 97 77 34c12-24 43-23 49-2 8 24-22 53-48 65Z" fill="#bf637e"/>
        <path d="M40 41q3-16 19-15" fill="none" stroke="#fad4ce" strokeWidth="3" strokeLinecap="round"/>
      </g>;
    case "cap":
      return <g transform="rotate(-9 80 60)">
        <path d="M44 54v26q32 24 67-1V54Z" fill="#635d80"/>
        <path d="M79 74v17q18 0 32-12V54Z" fill="#4e4868"/>
        <path d="m14 50 65-29 66 29-66 30Z" fill="#8780a6"/>
        <path d="m14 50 65 25 66-25-66 30Z" fill="#585173"/>
        <path d="m78 50 48 9v30" fill="none" stroke="#dfb469" strokeWidth="2.8"/>
        <ellipse cx="78" cy="49" rx="4" ry="2.8" fill="#c3b7d5"/>
        <path d="m126 82-5 17 10 1Z" fill="#e5b45e"/><circle cx="126" cy="82" r="3.3" fill="#bb8b49"/>
      </g>;
    case "letter":
      return <g transform="rotate(-9 79 69)">
        <path d="m26 49 51-28 54 28v51H26Z" fill="#7ba9a0"/>
        <rect x="36" y="31" width="83" height="57" rx="2" fill="#fff5e2"/>
        <path d="M47 43h33m-33 6h23" fill="none" stroke="#d5bfa2" strokeWidth="2"/>
        <path d="m26 49 51 28 54-28v52H26Z" fill="#a6cabe"/>
        <path d="m26 101 51-36 54 36Z" fill="#bfdbcd"/>
        <circle cx="78" cy="72" r="10" fill="#aa606e"/><circle cx="78" cy="72" r="7" fill="none" stroke="#dc9e9e"/>
      </g>;
    case "plane":
      return <g transform="rotate(-7 78 66)">
        <path d="m16 65 117-41-46 83-23-25-17 13-1-23Z" fill="#ebb6a4"/>
        <path d="m16 65 117-41-87 48Z" fill="#ffe4d3"/>
        <path d="m46 72 87-48-71 55-15 16Z" fill="#cb897d"/>
        <path d="m62 79 71-55-46 83Z" fill="#efbca7"/>
        <path d="m47 95 15-16 6 7Z" fill="#af776b"/>
      </g>;
    case "cake":
      return <g>
        <path d="M78 98h7v12l16 4H62l16-4Z" fill="#bca373"/>
        <ellipse cx="81" cy="98" rx="48" ry="6" fill="#dfc794"/>
        <path d="M40 69q40-8 82 0v25q-41 11-82 0Z" fill="#e8c9a4"/>
        <ellipse cx="81" cy="69" rx="41" ry="6.5" fill="#fff7df"/>
        <path d="M40 70q10 15 20 4 11 13 21 1 12 12 21-2 12 10 20-3" fill="none" stroke="#fff2d6" strokeWidth="3"/>
        <path d="M56 46q24-7 50 0v20q-24 7-50 0Z" fill="#efdcc0"/>
        <ellipse cx="81" cy="46" rx="25" ry="5" fill="#fff9e9"/>
        <path d="M74 47q16-8 18-24" fill="none" stroke="#738c72" strokeWidth="2"/>
        <path d="M87 36q-12-2-11-12 11 1 11 12Zm2-4q0-11 10-14 2 10-10 14Z" fill="#93ac8f"/>
        <path d="M75 46q-9-7-5-11 5-2 8 5 5-8 9-3 3 5-12 9Z" fill="#d99799"/>
      </g>;
    case "rosette":
      return <g transform="rotate(12 80 66)">
        <path d="m54 65 18 3-2 47-10-10-10 6Zm28 4 20-5 12 43-13-4-6 12Z" fill="#b66b79"/>
        <path d="m70 69-7 37m28-35 10 32" stroke="#e8a7a6" fill="none" strokeWidth="2"/>
        <path d="m80 16 8 5 9-1 4 8 9 3v9l6 7-4 8 2 9-8 5-3 9-9 1-7 6-8-4-9 3-6-7-9-2-2-9-7-6 3-9-3-9 7-6 2-9 9-2 6-7 9 2Z" fill="#d59b64"/>
        <circle cx="80" cy="50" r="25" fill="#efc789"/><circle cx="80" cy="50" r="21" fill="none" stroke="#d5a871"/>
        <path d="m80 36 4 9 10 2-8 7 2 10-8-5-9 5 2-10-8-7 11-2Z" fill="#fff2c8"/>
      </g>;
  }
}
