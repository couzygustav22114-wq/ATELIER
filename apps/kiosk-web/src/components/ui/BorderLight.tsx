"use client";

import { useEffect, useRef, type CSSProperties } from "react";

type Props = {
  /** Seconds per lap. */
  duration?: number;
  /** Start offset in seconds (negative = already part-way round), so several lights don't move in step. */
  delay?: number;
  /** Corner radius to follow; default reads the parent's own border radius. "pill" = half the height. */
  radius?: number | "pill";
};

/**
 * "Traveling light" (after the owner's reference): a comet of light that runs
 * clockwise round its parent's rounded border. Put it as the last child of a
 * positioned element. Four dashes of one rounded-rect path (pathLength 100)
 * share a head, longest and faintest first, so they read as a fading tail;
 * a short faint lead runs ahead of the head. The glow is two wide, faint
 * strokes rather than a CSS blur filter, which had to be redrawn every frame.
 * Hidden under prefers-reduced-motion (CSS).
 */
export function BorderLight({ duration = 6, delay = 0, radius }: Props) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = ref.current;
    const host = svg?.parentElement;
    if (!svg || !host) return;
    const update = () => {
      const cs = getComputedStyle(host);
      const w = host.offsetWidth;
      const h = host.offsetHeight;
      const bw = parseFloat(cs.borderTopWidth) || 0;
      // A clipping host would cut the light in half on its border, so there it runs just inside.
      const clips = cs.overflow !== "visible" || cs.overflowX !== "visible";
      const inset = clips ? 0 : -bw;
      let r: number;
      if (radius === "pill") r = h / 2;
      else if (typeof radius === "number") r = radius;
      else {
        const raw = cs.borderTopLeftRadius;
        r = parseFloat(raw) || 0;
        if (raw.trim().endsWith("%")) r = (r / 100) * Math.min(w, h);
      }
      r = Math.min(r - (clips ? bw : 0), (h + 2 * -inset) / 2, (w + 2 * -inset) / 2);
      // An absolutely placed <svg> keeps its 300×150 default unless sized explicitly.
      svg.style.left = svg.style.top = `${inset}px`;
      svg.style.width = svg.style.height = `calc(100% + ${-2 * inset}px)`;
      svg.style.setProperty("--bl-r", `${Math.max(0, r - 0.75)}px`);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(host);
    return () => ro.disconnect();
  }, [radius]);

  const style = { "--bl-dur": `${duration}s`, "--bl-delay": `${delay}s` } as CSSProperties;
  return (
    <svg ref={ref} className="border-light" style={style} aria-hidden focusable="false">
      <rect className="border-light__g2" pathLength={100} />
      <rect className="border-light__g1" pathLength={100} />
      <rect className="border-light__t1" pathLength={100} />
      <rect className="border-light__t2" pathLength={100} />
      <rect className="border-light__t3" pathLength={100} />
      <rect className="border-light__lead" pathLength={100} />
      <rect className="border-light__head" pathLength={100} />
    </svg>
  );
}
