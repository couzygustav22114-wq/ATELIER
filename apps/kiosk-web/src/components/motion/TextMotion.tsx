"use client";
import { Fragment, useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

/**
 * Text motion for content pages (after the owner's "text motion" reference):
 *  - FillText: each letter first appears as an outline, then its fill slides
 *    in from both sides in two halves, letter after letter, with a thin
 *    line sweeping through.
 *  - RevealWords: words rise out of a blur one after another.
 * Both start when they scroll into view (see useRevealOnView). Screen readers
 * get the plain text; the split letters and words are hidden from them.
 */

const v = (n: number) => ({ ["--i" as string]: n }) as CSSProperties;

export function FillText({ text, as: Tag = "h2", className, style }: { text: string; as?: ElementType; className?: string; style?: CSSProperties }) {
  let n = 0;
  const words = text.split(" ");
  return (
    <Tag className={`fx-fill ${className ?? ""}`} style={style} aria-label={text} data-reveal>
      {words.map((w, wi) => (
        <Fragment key={wi}>
          <span className="fx-word" aria-hidden>
            {Array.from(w).map((ch, ci) => (
              <span key={ci} className="fx-ch" data-ch={ch} style={v(n++)}>
                {ch}
              </span>
            ))}
          </span>
          {wi < words.length - 1 && " "}
        </Fragment>
      ))}
    </Tag>
  );
}

export function RevealWords({ text, as: Tag = "p", className, style }: { text: string; as?: ElementType; className?: string; style?: CSSProperties }) {
  const words = text.split(" ");
  return (
    <Tag className={`fx-words ${className ?? ""}`} style={style} data-reveal>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="fx-w" style={v(i)}>{w}</span>
          {i < words.length - 1 && " "}
        </Fragment>
      ))}
    </Tag>
  );
}

/** Marks every [data-reveal] element under the root with data-in once it is on screen. */
export function RevealScope({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      items.forEach((el) => (el.dataset.in = "1"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.in = "1";
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  });
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
