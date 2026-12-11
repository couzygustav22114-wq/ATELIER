import { useId, type ReactNode } from "react";
import type { SpaceSlug } from "../spaces";

/**
 * Drawn card faces for the showroom ring, three per space. Used when a card
 * photo (CardPhoto) is missing.
 */
export function CardArt({ space, variant }: { space: SpaceSlug; variant: number }) {
  const id = useId().replace(/[:«»]/g, "");
  const u = (n: string) => `${id}${n}`;
  const url = (n: string) => `url(#${u(n)})`;
  const v = variant % 3;
  let body: ReactNode;

  if (space === "university-rooms" && v === 0) {
    // Operating theatre: round surgical lamp over the table.
    body = (
      <>
        <defs>
          <linearGradient id={u("bg")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9e9f2" /><stop offset="1" stopColor="#a9c7d8" /></linearGradient>
          <radialGradient id={u("lamp")} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#ffffff" /><stop offset=".7" stopColor="#eef6fb" /><stop offset="1" stopColor="#b9cfdc" /></radialGradient>
          <linearGradient id={u("beam")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity=".7" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></linearGradient>
        </defs>
        <rect width="120" height="160" fill={url("bg")} />
        <path d="M0 122h120v38H0Z" fill="#7fa6bb" />
        <path d="M60 0v26" stroke="#8aa3b3" strokeWidth="3" />
        <path d="M60 26l-14 14" stroke="#8aa3b3" strokeWidth="3" />
        <path d="M32 58h56l22 64H10Z" fill={url("beam")} />
        <ellipse cx="46" cy="50" rx="20" ry="9" fill="#9fb8c7" />
        <ellipse cx="46" cy="48" rx="18" ry="7" fill={url("lamp")} />
        <rect x="22" y="104" width="76" height="8" rx="3" fill="#2f5d73" />
        <rect x="56" y="112" width="8" height="24" fill="#5d7f90" />
        <rect x="42" y="134" width="36" height="5" rx="2" fill="#4a6b7c" />
        <rect x="26" y="98" width="68" height="7" rx="3" fill="#e9f3f8" />
      </>
    );
  } else if (space === "university-rooms" && v === 1) {
    // Lecture hall: tiered rows facing the board.
    body = (
      <>
        <defs>
          <linearGradient id={u("bg")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#172a40" /><stop offset="1" stopColor="#0d1828" /></linearGradient>
          <linearGradient id={u("board")} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2f5a4a" /><stop offset="1" stopColor="#1d3d31" /></linearGradient>
        </defs>
        <rect width="120" height="160" fill={url("bg")} />
        <rect x="18" y="20" width="84" height="44" rx="2" fill={url("board")} stroke="#8db8e6" strokeWidth="2.5" />
        <path d="M28 34h30M28 42h44M28 50h22" stroke="#d8efe4" strokeWidth="2" strokeLinecap="round" opacity=".8" />
        <circle cx="84" cy="44" r="9" fill="none" stroke="#d8efe4" strokeWidth="2" opacity=".8" />
        {[0, 1, 2, 3].map((r) => (
          <g key={r}>
            <rect x={8 - r * 2} y={84 + r * 18} width={104 + r * 4} height="7" rx="2" fill="#8db8e6" opacity={0.95 - r * 0.15} />
            <rect x={8 - r * 2} y={91 + r * 18} width={104 + r * 4} height="9" fill="#24425f" />
          </g>
        ))}
      </>
    );
  } else if (space === "university-rooms") {
    // Library: shelves of books under a tall window.
    body = (
      <>
        <defs>
          <linearGradient id={u("bg")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#efe7da" /><stop offset="1" stopColor="#d8cbb5" /></linearGradient>
          <linearGradient id={u("win")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bcd8f0" /><stop offset="1" stopColor="#eef6fd" /></linearGradient>
        </defs>
        <rect width="120" height="160" fill={url("bg")} />
        <path d="M44 66V30a16 16 0 0 1 32 0v36Z" fill={url("win")} stroke="#b7a68a" strokeWidth="2" />
        <path d="M60 14v52M44 42h32" stroke="#b7a68a" strokeWidth="1.5" />
        {[78, 104, 130].map((y, r) => (
          <g key={y}>
            <rect x="10" y={y + 18} width="100" height="4" fill="#6b4e33" />
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
              <rect key={i} x={13 + i * 8} y={y + 2 + ((i * 7 + r * 3) % 5)} width="6" height={16 - ((i * 7 + r * 3) % 5)} rx="1" fill={["#10233a", "#8db8e6", "#a54a3a", "#d9b66f", "#3f6b58"][(i + r * 2) % 5]} />
            ))}
          </g>
        ))}
      </>
    );
  } else if (space === "interior" && v === 0) {
    body = (
      <>
        <defs>
          <linearGradient id={u("sky")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bcd8ea" /><stop offset="1" stopColor="#f6fbff" /></linearGradient>
          <linearGradient id={u("fl")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c49a6c" /><stop offset="1" stopColor="#9b744d" /></linearGradient>
        </defs>
        <rect width="120" height="160" fill="#efe7dc" />
        <rect x="58" y="18" width="46" height="76" fill={url("sky")} />
        <path d="M81 18v76M58 56h46" stroke="#efe7dc" strokeWidth="3" />
        <rect x="58" y="18" width="46" height="76" fill="none" stroke="#d8ccbb" strokeWidth="2" />
        <path d="M0 118h120v42H0Z" fill={url("fl")} />
        <rect x="10" y="98" width="62" height="26" rx="8" fill="#8fc7b0" />
        <rect x="14" y="88" width="54" height="16" rx="7" fill="#a9d6c3" />
        <rect x="16" y="123" width="4" height="8" fill="#5a4630" />
        <rect x="62" y="123" width="4" height="8" fill="#5a4630" />
        <rect x="88" y="112" width="14" height="16" rx="2" fill="#d6c2a6" />
        <circle cx="95" cy="104" r="9" fill="#4f7a5c" />
        <circle cx="89" cy="96" r="7" fill="#5f8d6a" />
        <circle cx="101" cy="95" r="6" fill="#3f6a4d" />
      </>
    );
  } else if (space === "interior" && v === 1) {
    body = (
      <>
        <defs>
          <linearGradient id={u("bg")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d2924" /><stop offset="1" stopColor="#33443a" /></linearGradient>
          <radialGradient id={u("glow")} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#ffe2a8" stopOpacity=".85" /><stop offset="1" stopColor="#ffe2a8" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="120" height="160" fill={url("bg")} />
        <circle cx="78" cy="58" r="40" fill={url("glow")} />
        <path d="M22 150V60q0-34 52-30" fill="none" stroke="#d9cdb8" strokeWidth="3" />
        <path d="M66 32l22 0 6 18H60Z" fill="#efe3c9" />
        <rect x="14" y="148" width="18" height="4" rx="2" fill="#d9cdb8" />
        <path d="M44 150v-30q0-14 16-14h22q16 0 16 14v30Z" fill="#c48b5e" />
        <rect x="40" y="122" width="62" height="16" rx="7" fill="#d79c6c" />
        <path d="M0 152h120v8H0Z" fill="#141b17" />
      </>
    );
  } else if (space === "interior") {
    body = (
      <>
        <rect width="120" height="160" fill="#e4dccd" />
        {[48, 88, 128].map((y) => <rect key={y} x="12" y={y} width="96" height="5" rx="1" fill="#8a6f4d" />)}
        <path d="M24 48c-6-10-6-22 4-26 10 4 10 16 4 26Z" fill="#8fc7b0" />
        <rect x="46" y="22" width="7" height="26" fill="#3e5c4f" />
        <rect x="55" y="26" width="6" height="22" fill="#c48b5e" />
        <rect x="63" y="20" width="8" height="28" fill="#2d2a26" />
        <circle cx="90" cy="38" r="10" fill="#efe3c9" />
        <rect x="20" y="66" width="26" height="22" rx="3" fill="#d9cdb8" />
        <path d="M66 88c0-16 8-24 16-24s16 8 16 24Z" fill="#a9825a" />
        <rect x="22" y="104" width="10" height="24" fill="#5f8d6a" />
        <rect x="34" y="108" width="8" height="20" fill="#d6c2a6" />
        <ellipse cx="80" cy="118" rx="14" ry="10" fill="#8fc7b0" />
      </>
    );
  } else if (space === "event" && v === 0) {
    const bits = [[18, 30, "#ffd27a"], [92, 24, "#ff8fb8"], [40, 60, "#8be0ff"], [84, 70, "#ffd27a"], [22, 96, "#ff8fb8"], [100, 104, "#b9ff8a"], [58, 40, "#ffffff"], [64, 92, "#8be0ff"]] as const;
    body = (
      <>
        <defs>
          <linearGradient id={u("bg")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1e1440" /><stop offset="1" stopColor="#47308f" /></linearGradient>
          <linearGradient id={u("beam")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity=".5" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></linearGradient>
        </defs>
        <rect width="120" height="160" fill={url("bg")} />
        <path d="M30 0h10l30 160H10Z" fill={url("beam")} />
        <path d="M84 0h10l16 160H54Z" fill={url("beam")} opacity=".7" />
        {bits.map(([x, y, c], i) => <rect key={i} x={x} y={y} width="6" height="3" rx="1" fill={c} transform={`rotate(${i * 37} ${x} ${y})`} />)}
        <rect x="0" y="138" width="120" height="22" fill="#140d2c" />
      </>
    );
  } else if (space === "event" && v === 1) {
    const xs = [10, 26, 42, 58, 74, 90, 106];
    body = (
      <>
        <defs>
          <radialGradient id={u("bulb")} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff3c4" /><stop offset=".35" stopColor="#ffd27a" stopOpacity=".9" /><stop offset="1" stopColor="#ffd27a" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="120" height="160" fill="#120c2a" />
        <path d="M0 30Q60 70 120 30" fill="none" stroke="#5b4a8f" strokeWidth="1.2" />
        <path d="M0 78Q60 118 120 78" fill="none" stroke="#5b4a8f" strokeWidth="1.2" />
        {xs.map((x) => {
          const t = x / 120;
          const y1 = 30 + 4 * 20 * t * (1 - t) * 2;
          const y2 = 78 + 4 * 20 * t * (1 - t) * 2;
          return (
            <g key={x}>
              <circle cx={x} cy={y1 + 4} r="9" fill={url("bulb")} />
              <circle cx={x} cy={y2 + 4} r="9" fill={url("bulb")} />
            </g>
          );
        })}
        <rect x="18" y="124" width="84" height="5" rx="2" fill="#a98bff" />
        <rect x="30" y="134" width="60" height="4" rx="2" fill="#5b4a8f" />
      </>
    );
  } else if (space === "event") {
    body = (
      <>
        <defs>
          <linearGradient id={u("bg")} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7b5cff" /><stop offset="1" stopColor="#ff7ab2" /></linearGradient>
        </defs>
        <rect width="120" height="160" fill={url("bg")} />
        {[[36, 54, "#ffd27a"], [70, 42, "#ffffff"], [92, 70, "#8be0ff"], [54, 84, "#ff4f8f"]].map(([x, y, c], i) => (
          <g key={i}>
            <path d={`M${x} ${Number(y) + 20}q-4 30 4 60`} fill="none" stroke="#ffffff" strokeOpacity=".6" strokeWidth=".8" />
            <ellipse cx={x} cy={y} rx="14" ry="18" fill={c as string} />
            <ellipse cx={Number(x) - 5} cy={Number(y) - 7} rx="3" ry="5" fill="#ffffff" opacity=".45" />
          </g>
        ))}
      </>
    );
  } else if (space === "concert" && v === 0) {
    body = (
      <>
        <defs>
          <linearGradient id={u("pink")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff6b9a" stopOpacity=".75" /><stop offset="1" stopColor="#ff6b9a" stopOpacity="0" /></linearGradient>
          <linearGradient id={u("blue")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6bb8ff" stopOpacity=".7" /><stop offset="1" stopColor="#6bb8ff" stopOpacity="0" /></linearGradient>
        </defs>
        <rect width="120" height="160" fill="#0d0612" />
        <path d="M20 0h8l40 130H0Z" fill={url("pink")} />
        <path d="M92 0h8l20 130H52Z" fill={url("blue")} />
        <path d="M56 0h8l24 130H32Z" fill={url("pink")} opacity=".6" />
        {Array.from({ length: 9 }, (_, i) => (
          <g key={i} fill="#000000">
            <circle cx={6 + i * 13.5} cy={136 + (i % 2) * 3} r="6" />
            <rect x={i * 13.5} y={140 + (i % 2) * 3} width="13" height="24" rx="5" />
          </g>
        ))}
      </>
    );
  } else if (space === "concert" && v === 1) {
    body = (
      <>
        <defs>
          <linearGradient id={u("bg")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3d0f22" /><stop offset="1" stopColor="#14050b" /></linearGradient>
          <radialGradient id={u("halo")} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#ff6b9a" stopOpacity=".55" /><stop offset="1" stopColor="#ff6b9a" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="120" height="160" fill={url("bg")} />
        <circle cx="60" cy="50" r="44" fill={url("halo")} />
        <rect x="46" y="26" width="28" height="44" rx="14" fill="#cfc6cc" />
        {[36, 44, 52, 60].map((y) => <path key={y} d={`M48 ${y}h24`} stroke="#8c7f88" strokeWidth="1.2" />)}
        <rect x="56" y="70" width="8" height="12" fill="#2a2228" />
        <path d="M60 82v62M44 146h32" stroke="#cfc6cc" strokeWidth="3" strokeLinecap="round" />
      </>
    );
  } else {
    const hs = [30, 58, 42, 84, 66, 100, 52, 76, 36];
    body = (
      <>
        <defs>
          <linearGradient id={u("bar")} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ff6b9a" /><stop offset="1" stopColor="#ffb36b" /></linearGradient>
        </defs>
        <rect width="120" height="160" fill="#1a0a1f" />
        <circle cx="60" cy="70" r="46" fill="none" stroke="#ff6b9a" strokeOpacity=".35" strokeWidth="1.5" />
        <circle cx="60" cy="70" r="30" fill="none" stroke="#ffb36b" strokeOpacity=".25" strokeWidth="1.5" />
        {hs.map((h, i) => <rect key={i} x={10 + i * 11.4} y={140 - h} width="7" height={h} rx="3" fill={url("bar")} />)}
      </>
    );
  }

  return (
    <svg className="sr-art" viewBox="0 0 120 160" preserveAspectRatio="xMidYMid slice" aria-hidden focusable="false">
      {body}
    </svg>
  );
}
