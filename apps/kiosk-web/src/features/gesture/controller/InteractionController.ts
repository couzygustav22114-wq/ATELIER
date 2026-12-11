import type { GestureEngine } from "./GestureEngine";
import type { GestureEvent } from "../types";
import { BACK_EVENT, mostVisibleViewer, viewerAt, SWIPE_EVENT, type GestureViewerHandle, type SwipeDetail } from "./viewerRegistry";

/** Open-hand scrolling over a 3D view is sent as wheel "notches" of this many pixels (each one zooms or steps once, like a mouse wheel). */
const WHEEL_NOTCH = 60;
/** How far (px) the cursor may wobble outside its current button before losing it. */
const STICKY_PX = 16;
/** Search rings (px) for the nearest button or link when the cursor is over empty space. */
const SNAP_RADII = [14, 28, 42];

const INTERACTIVE =
  'a[href], button:not([disabled]), [role="button"], [role="tab"], [role="radio"], [data-gesture-target], input, select, label';

/**
 * Connects gesture events to the page: moves the virtual cursor, highlights
 * the element under it, clicks on pinch, routes grab/zoom to the 3D viewer
 * under the cursor (or scrolls the page), and broadcasts swipes.
 */
export class InteractionController {
  private cursorEl: HTMLElement | null = null;
  private hoverEl: Element | null = null;
  private pressEl: Element | null = null;
  private grabViewer: GestureViewerHandle | null = null;
  private grabScroll = false;
  private zoomViewer: GestureViewerHandle | null = null;
  private pos = { x: 0, y: 0 };
  private wheelAcc = 0;
  private unsub: () => void;

  constructor(private engine: GestureEngine) {
    this.unsub = engine.on(this.handle);
  }

  setCursorElement(el: HTMLElement | null) {
    this.cursorEl = el;
  }

  dispose() {
    this.unsub();
    this.setHover(null);
    this.setPress(null);
  }

  private handle = (e: GestureEvent) => {
    switch (e.type) {
      case "cursor": {
        this.pos = { x: e.x * innerWidth, y: e.y * innerHeight };
        const c = this.cursorEl;
        if (c) {
          c.style.transform = `translate3d(${this.pos.x}px, ${this.pos.y}px, 0)`;
          c.style.opacity = e.visible ? "1" : "0";
          c.style.setProperty("--pinch", e.pinch.toFixed(2));
          c.style.setProperty("--palm", e.palmHold.toFixed(2));
        }
        if (e.visible && !this.grabViewer && !this.grabScroll) this.updateHover();
        if (!e.visible) this.setHover(null);
        break;
      }
      case "state":
        if (e.state === "HAND_LOST" || e.state === "WAITING" || e.state === "PAUSED" || e.state === "ZOOMING") this.setPress(null);
        if (this.cursorEl) this.cursorEl.dataset.state = e.state;
        document.documentElement.dataset.gestureState = e.state;
        break;
      case "press":
        this.setPress(this.hoverEl);
        break;
      case "click": {
        const x = e.x * innerWidth;
        const y = e.y * innerHeight;
        // A press clicks the element it started on, even if the hand drifted a little since.
        const pressed = this.pressEl?.isConnected ? this.pressEl : null;
        const target = pressed ?? this.interactiveAt(x, y);
        this.setPress(null);
        this.cursorEl?.animate([{ scale: "1" }, { scale: "0.7" }, { scale: "1" }], { duration: 220 });
        if (target instanceof HTMLElement) {
          // No focus(): with no real pointer, the browser would draw a keyboard focus ring that
          // stays on the old menu item and looks like a second selection.
          target.click();
        } else {
          // A pinch on a 3D space (e.g. the showroom floor) walks there.
          viewerAt(document.elementFromPoint(x, y))?.onTap?.(x, y);
        }
        break;
      }
      case "grabStart": {
        this.setPress(null);
        const el = document.elementFromPoint(e.x * innerWidth, e.y * innerHeight);
        this.grabViewer = viewerAt(el);
        this.grabScroll = !this.grabViewer;
        this.grabViewer?.onGrabStart();
        this.setHover(null);
        break;
      }
      case "grabMove":
        if (this.grabViewer) this.grabViewer.onRotate(e.dx, e.dy);
        else if (this.grabScroll) {
          // Grab the page and pull it, like dragging paper.
          const scroller = this.scrollContainer();
          scroller.scrollBy({ top: -e.dy * innerHeight * 1.6, left: 0 });
        }
        break;
      case "grabEnd":
        this.grabViewer?.onGrabEnd();
        this.grabViewer = null;
        this.grabScroll = false;
        break;
      case "zoomStart":
        this.zoomViewer = mostVisibleViewer();
        break;
      case "zoom":
        this.zoomViewer?.onZoom(e.factor);
        break;
      case "zoomEnd":
        this.zoomViewer = null;
        break;
      case "swipe":
        window.dispatchEvent(new CustomEvent<SwipeDetail>(SWIPE_EVENT, { detail: { direction: e.direction } }));
        break;
      case "scroll":
        this.scroll(e.dy * innerHeight);
        break;
      case "back": {
        // A page can handle Back itself (preventDefault); otherwise go to the previous page.
        const ev = new CustomEvent(BACK_EVENT, { cancelable: true });
        window.dispatchEvent(ev);
        if (!ev.defaultPrevented && window.history.length > 1) window.history.back();
        this.flash("←");
        break;
      }
    }
  };

  /** Like a mouse wheel: 3D views get wheel events (zoom, walk), everything else scrolls. */
  private scroll(px: number) {
    const { x, y } = this.pos;
    const el = document.elementFromPoint(x, y);
    if (el?.closest("[data-gesture-viewer]")) {
      this.wheelAcc += px;
      if (Math.abs(this.wheelAcc) >= WHEEL_NOTCH) {
        el.dispatchEvent(new WheelEvent("wheel", { deltaY: this.wheelAcc, deltaMode: 0, clientX: x, clientY: y, bubbles: true, cancelable: true }));
        this.wheelAcc = 0;
      }
      return;
    }
    this.wheelAcc = 0;
    this.scrollContainer().scrollBy({ top: px, left: 0, behavior: "instant" });
  }

  /** A short symbol that pops up at the cursor (e.g. ← for Back). */
  private flash(symbol: string) {
    const f = this.cursorEl?.querySelector<HTMLElement>(".gesture-cursor__flash");
    if (!f) return;
    f.textContent = symbol;
    f.animate(
      [
        { opacity: 0, transform: "translate(-50%, -30%) scale(0.6)" },
        { opacity: 1, transform: "translate(-50%, -110%) scale(1)", offset: 0.25 },
        { opacity: 0, transform: "translate(-50%, -150%) scale(1)" },
      ],
      { duration: 800, easing: "ease-out" },
    );
  }

  private scrollContainer(): Element {
    const el = document.elementFromPoint(this.pos.x, this.pos.y);
    let node: Element | null = el;
    while (node && node !== document.body) {
      const s = getComputedStyle(node);
      if (/(auto|scroll)/.test(s.overflowY) && node.scrollHeight > node.clientHeight) return node;
      node = node.parentElement;
    }
    return document.scrollingElement ?? document.documentElement;
  }

  private interactiveAt(x: number, y: number): Element | null {
    const el = document.elementFromPoint(x, y);
    if (!el || el.closest("[data-gesture-ignore]")) return null;
    return el.closest(INTERACTIVE);
  }

  private updateHover() {
    this.setHover(this.targetNear(this.pos.x, this.pos.y));
  }

  /**
   * The button or link the cursor means. Hand tracking is never pixel-exact,
   * so the cursor keeps its current target while it wobbles just outside it,
   * and snaps to a button or link a few pixels away (e.g. the top menu when
   * the hand is raised past the top edge of the screen).
   */
  private targetNear(x: number, y: number): Element | null {
    const direct = this.interactiveAt(x, y);
    if (direct) return direct;
    const cur = this.hoverEl;
    if (cur?.isConnected) {
      const r = cur.getBoundingClientRect();
      const m = STICKY_PX;
      if (x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m) return cur;
    }
    // Over a 3D view, only snap very close so pinching the scene still rotates or walks.
    const overViewer = !!document.elementFromPoint(x, y)?.closest("[data-gesture-viewer]");
    for (const rad of overViewer ? [12] : SNAP_RADII) {
      let best: Element | null = null;
      let bestD = Infinity;
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const el = this.interactiveAt(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const dx = Math.max(r.left - x, 0, x - r.right);
        const dy = Math.max(r.top - y, 0, y - r.bottom);
        const d = Math.hypot(dx, dy);
        if (d < bestD) {
          bestD = d;
          best = el;
        }
      }
      if (best) return best;
    }
    return null;
  }

  private setPress(el: Element | null) {
    if (el === this.pressEl) return;
    this.pressEl?.removeAttribute("data-gesture-press");
    this.pressEl = el;
    el?.setAttribute("data-gesture-press", "");
  }

  private setHover(el: Element | null) {
    if (el === this.hoverEl) return;
    this.hoverEl?.removeAttribute("data-gesture-hover");
    this.hoverEl = el;
    el?.setAttribute("data-gesture-hover", "");
    this.engine.setHovering(!!el);
  }
}
