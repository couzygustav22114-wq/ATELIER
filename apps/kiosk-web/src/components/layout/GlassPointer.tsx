"use client";
import { useEffect } from "react";

const GLASS = ".lg, .card, .tool-btn, .chip, .btn, .product-tile, .variant, .cat-card, .main-nav a, .cat-selector__nav, .viewer__controls button, .stage-pager button";

/**
 * Liquid-glass highlight: tracks the pointer (mouse, touch or the gesture
 * cursor's synthetic events) over glass surfaces and moves their specular
 * highlight via --mx / --my.
 */
export function GlassPointer() {
  useEffect(() => {
    let last: HTMLElement | null = null;
    const onMove = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.(GLASS) as HTMLElement | null;
      if (last && last !== el) last.style.removeProperty("--mx");
      last = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  return null;
}
