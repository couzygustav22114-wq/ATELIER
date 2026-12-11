"use client";
import { useEffect, useRef } from "react";

/**
 * Background behind every page, after the owner's wallpaper: black (Night) or
 * white (Light) above, with a lime-to-green glow rising from the bottom centre
 * that breathes slowly. A slight pointer parallax follows the mouse or the
 * gesture cursor. Colours are in redesign.css. Motion stops when
 * prefers-reduced-motion is set.
 */
export function AmbientBackground() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let tx = 0, ty = 0, x = 0, y = 0;
    const onMove = (e: PointerEvent) => {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
      if (!raf) raf = requestAnimationFrame(step);
    };
    const step = () => {
      x += (tx - x) * 0.06;
      y += (ty - y) * 0.06;
      el.style.setProperty("--px", x.toFixed(4));
      el.style.setProperty("--py", y.toFixed(4));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(step) : 0;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div className="ambient" aria-hidden ref={ref}>
      <span className="amb amb--bottom" />
      <div className="ambient__grain" />
    </div>
  );
}
