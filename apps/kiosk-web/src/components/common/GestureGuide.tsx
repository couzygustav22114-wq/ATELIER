"use client";
import { GESTURES } from "@/i18n/pages";
import { useT } from "@/i18n/useT";

const ICONS: Record<string, React.ReactNode> = {
  point: <><path d="M44 78V40a6 6 0 0 1 12 0v24" /><path d="M56 56h4a6 6 0 0 1 6 6v16" /><circle cx="50" cy="20" r="6" className="pulse" /></>,
  fist: <><path d="M32 50a6 6 0 0 1 12 0a6 6 0 0 1 12 0a6 6 0 0 1 12 0v12c0 10-8 16-18 16s-18-6-18-16z" /><path d="M32 62h17a5 5 0 0 0 0-10h-5" /><circle cx="50" cy="24" r="6" className="pulse" /></>,
  grab: <><path d="M34 40a5 5 0 0 1 10 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0v10c0 8-7 13-15 13s-15-5-15-13z" /><path d="M34 50h14a4 4 0 0 0 0-8h-4" /><path d="M20 76c10 8 50 8 60 0" /><path d="M74 70l6 6-8 2" /></>,
  back: <><path d="M62 34l-14 14 14 14" /><path d="M48 48h30" /><path d="M30 26v44" opacity=".5" /></>,
  scroll: <><path d="M44 70V32M58 70V34" /><path d="M24 30l-6-8-6 8M24 70l-6 8-6-8" /><path d="M18 22v56" opacity=".5" /></>,
  zoom: <><path d="M18 50h20M62 50h20" /><path d="M24 44l-6 6 6 6M76 44l6 6-6 6" /><circle cx="50" cy="50" r="10" /></>,
  swipe: <><path d="M16 50h68" /><path d="M72 40l12 10-12 10" /><path d="M30 30c10-6 30-6 40 0" opacity=".5" /></>,
};

/** Visual demonstrations of the gestures (How It Works). */
export function GestureGuide() {
  const { tx } = useT();
  return (
    <div className="gesture-demo section" style={{ marginTop: 40 }}>
      {GESTURES.map((g) => (
        <div key={g.id} className="card info-card">
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            {ICONS[g.id]}
          </svg>
          <h3>{tx(g.name)}</h3>
          <p>{tx(g.how)}</p>
        </div>
      ))}
    </div>
  );
}
