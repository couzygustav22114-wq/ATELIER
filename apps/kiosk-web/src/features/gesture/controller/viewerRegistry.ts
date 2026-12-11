/**
 * Lets 3D viewers receive gesture input without knowing about the gesture
 * engine, and lets the engine reach viewers without knowing about Three.js.
 */
export interface GestureViewerHandle {
  element: HTMLElement;
  onGrabStart(): void;
  onRotate(dx: number, dy: number): void;
  onGrabEnd(): void;
  onZoom(factor: number): void;
  /** A pinch on the viewer itself (not on a button in it), in page pixels. */
  onTap?(x: number, y: number): void;
}

const viewers = new Set<GestureViewerHandle>();

export function registerGestureViewer(handle: GestureViewerHandle) {
  viewers.add(handle);
  return () => viewers.delete(handle);
}

export function viewerAt(el: Element | null): GestureViewerHandle | null {
  const host = el?.closest("[data-gesture-viewer]");
  if (!host) return null;
  for (const v of viewers) if (v.element === host || v.element.contains(host)) return v;
  return null;
}

/** The viewer with the largest visible area — the target for two-hand zoom. */
export function mostVisibleViewer(): GestureViewerHandle | null {
  let best: GestureViewerHandle | null = null;
  let bestArea = 0;
  for (const v of viewers) {
    const r = v.element.getBoundingClientRect();
    const w = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0));
    const h = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
    if (w * h > bestArea) {
      bestArea = w * h;
      best = v;
    }
  }
  return best;
}

export const SWIPE_EVENT = "atelier:swipe";
/** Fired on window for the Back gesture (thumb + middle finger). Call preventDefault() to handle it yourself. */
export const BACK_EVENT = "atelier:back";
export type SwipeDetail = { direction: "left" | "right" };
