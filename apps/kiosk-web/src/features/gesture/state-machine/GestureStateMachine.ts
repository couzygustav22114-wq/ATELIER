import { GESTURE_CONFIG as C, type GestureEvent, type GestureFrame, type GestureState, type Point2 } from "../types";

/**
 * Formal gesture state machine. Input: one recognised frame plus the cursor
 * position. Output: a list of high-level events. Holds no DOM or business
 * logic; the InteractionController decides what the events do.
 *
 * Works like a mouse. Only the thumb, index and middle finger count:
 *   index finger            → moves the cursor              (mouse movement)
 *   close the hand (fist)   → click when it opens again     (button 1)
 *   fist, hold and move     → drag: rotate / look around    (button 1 drag)
 *   thumb + middle pinch    → Back                          (Back button)
 *   index + middle up/down  → scroll                        (wheel)
 *   two index fingers (or two fists) apart / together → zoom in / out
 *
 *   WAITING → HAND_DETECTED → POINTING ⇄ HOVER
 *   POINTING/HOVER --short fist--> CLICK → POINTING
 *   HOVER --fist of any length, hand still--> CLICK (press on a button)
 *   POINTING --held fist--> GRABBING → ROTATING → (open) POINTING
 *   POINTING/HOVER --thumb + middle--> BACK → POINTING
 *   POINTING/HOVER --index + middle up--> SCROLLING → (fingers close) POINTING
 *   any --two fists or two pointing hands--> ZOOMING → POINTING
 *   any --still open palm--> PAUSED --still open palm--> POINTING
 *   any --hand gone--> HAND_LOST → WAITING
 */
export class GestureStateMachine {
  private state: GestureState = "WAITING";
  private hovering = false;

  private lostSince: number | null = null;
  /** Mouse button 1 is down (the hand is closed into a fist). */
  private pinchActive = false;
  /** A new fist only counts after the previous one was opened. */
  private pinchArmed = true;
  private pinchStart = 0;
  private pinchStartPos: Point2 = { x: 0, y: 0 };
  /** The current fist closed over an interactive element. */
  private pressOnTarget = false;
  private lastCursor: Point2 | null = null;
  private lastClick = 0;

  private zoomPrevDist = 0;
  private zoomPoseFrames = 0;

  private backArmed = true;
  private lastBack = 0;

  private palmFrames = 0;
  private notPalmFrames = 0;
  private scrollCursor: Point2 | null = null;
  private scrollPrevY: number | null = null;
  private scrollVel = 0;

  private palmSince: number | null = null;
  private palmArmed = true;
  private lastPalmPos: Point2 | null = null;

  private swipeTrail: { t: number; x: number; y: number }[] = [];
  private lastSwipe = 0;

  getState() {
    return this.state;
  }

  /** Called by the InteractionController when the cursor is over an interactive element. */
  setHovering(hovering: boolean, out: GestureEvent[]) {
    this.hovering = hovering;
    if (this.state === "POINTING" && hovering) this.go("HOVER", out);
    else if (this.state === "HOVER" && !hovering) this.go("POINTING", out);
  }

  update(frame: GestureFrame, cursor: Point2 | null): GestureEvent[] {
    const out: GestureEvent[] = [];
    const now = frame.timestamp;
    const hand = frame.primary;

    // ── Hand loss: stop everything safely ──
    if (!hand || !cursor) {
      if (this.state === "WAITING" || this.state === "HAND_LOST") {
        if (this.state === "HAND_LOST" && this.lostSince && now - this.lostSince > 800) this.go("WAITING", out);
        return out;
      }
      this.lostSince ??= now;
      if (now - this.lostSince >= C.handLossMs) {
        this.endActive(out);
        this.resetTransient();
        out.push({ type: "cursor", x: 0, y: 0, visible: false, pinch: 0, palmHold: 0 });
        this.go("HAND_LOST", out);
      }
      return out;
    }
    this.lostSince = null;
    if (this.state === "WAITING" || this.state === "HAND_LOST") {
      this.go("HAND_DETECTED", out);
      this.go("POINTING", out);
    }

    // ── Pause / resume with a still open palm ──
    const palmHold = this.updatePalm(hand.isOpenPalm, hand.palmCenter, now, out);
    if (this.state === "PAUSED") {
      out.push({ type: "cursor", x: cursor.x, y: cursor.y, visible: true, pinch: 0, palmHold });
      this.lastCursor = cursor;
      return out;
    }

    // ── Two-hand zoom: both hands closed into fists, or both pointing with the index finger ──
    const second = frame.secondary;
    const bothPinch = !!second && hand.isFist && second.isFist;
    const bothPoint = !!second && hand.isIndexOnly && second.isIndexOnly;
    this.zoomPoseFrames = bothPoint ? this.zoomPoseFrames + 1 : 0;
    const zooming = second && (bothPinch || (bothPoint && (this.state === "ZOOMING" || this.zoomPoseFrames >= C.zoomPoseFrames)));
    if (second && zooming) {
      const d = Math.hypot(hand.indexTip.x - second.indexTip.x, hand.indexTip.y - second.indexTip.y);
      if (this.state !== "ZOOMING") {
        this.endActive(out);
        this.endScroll();
        this.pinchActive = false;
        this.go("ZOOMING", out);
        out.push({ type: "zoomStart" });
      } else if (this.zoomPrevDist > 0) {
        const raw = d / this.zoomPrevDist;
        const factor = Math.min(1 + C.maxZoomStep, Math.max(1 - C.maxZoomStep, raw));
        if (Math.abs(factor - 1) > 0.002) out.push({ type: "zoom", factor });
      }
      this.zoomPrevDist = d;
      this.pinchArmed = false;
      out.push({ type: "cursor", x: cursor.x, y: cursor.y, visible: true, pinch: 1, palmHold: 0 });
      this.lastCursor = cursor;
      return out;
    }
    if (this.state === "ZOOMING") {
      out.push({ type: "zoomEnd" });
      this.zoomPrevDist = 0;
      this.go(this.hovering ? "HOVER" : "POINTING", out);
    }

    const busy = this.pinchActive || this.state === "GRABBING" || this.state === "ROTATING";

    // ── Back: thumb + middle finger ──
    if (hand.isMiddlePinch && !busy) {
      if (this.backArmed && now - this.lastBack >= C.backCooldownMs) {
        this.backArmed = false;
        this.lastBack = now;
        this.endScroll();
        this.go("BACK", out);
        out.push({ type: "back" });
      }
    } else if (!hand.isMiddlePinch) this.backArmed = true;

    // ── Scroll: index + middle finger up, hand moving up / down, like a mouse wheel ──
    if (!busy) {
      this.palmFrames = hand.isPalm ? this.palmFrames + 1 : 0;
      this.notPalmFrames = hand.isPalm ? 0 : this.notPalmFrames + 1;
      if (this.state !== "SCROLLING" && this.palmFrames >= C.palmFrames) {
        this.scrollCursor = this.lastCursor ?? cursor;
        this.scrollPrevY = hand.palmCenter.y;
        this.scrollVel = 0;
        this.go("SCROLLING", out);
      } else if (this.state === "SCROLLING" && this.notPalmFrames >= 2) {
        this.endScroll();
        this.go(this.hovering ? "HOVER" : "POINTING", out);
      }
    }
    if (this.state === "SCROLLING") {
      const y = hand.palmCenter.y;
      const dy = this.scrollPrevY === null ? 0 : y - this.scrollPrevY;
      this.scrollPrevY = y;
      // Light smoothing, then a dead zone so a hand held still does not creep.
      this.scrollVel += (dy - this.scrollVel) * 0.5;
      const speed = Math.abs(this.scrollVel) * C.detectionHz;
      if (speed > C.scrollDeadSpeed) {
        out.push({ type: "scroll", dy: this.scrollVel * C.scrollGain });
        // A hand that scrolled is not asking to pause.
        this.palmArmed = false;
        this.palmSince = null;
      }
      this.detectSwipe(hand.wrist, now, out);
      const at = this.scrollCursor ?? cursor;
      out.push({ type: "cursor", x: at.x, y: at.y, visible: true, pinch: 0, palmHold });
      return out;
    }

    // ── Fist = mouse button 1: click vs grab ──
    if (hand.isFist) {
      if (!this.pinchActive && this.pinchArmed) {
        this.pinchActive = true;
        this.pinchArmed = false;
        this.pinchStart = now;
        this.pinchStartPos = { ...cursor };
        // A fist that closes on a button or link is a press: opening the hand clicks
        // that element, however long it was held, unless the hand really moves.
        this.pressOnTarget = this.hovering;
        if (this.pressOnTarget) out.push({ type: "press", x: cursor.x, y: cursor.y });
      }
      if (this.pinchActive) {
        const grabbing = this.state === "GRABBING" || this.state === "ROTATING";
        const moved = Math.hypot(cursor.x - this.pinchStartPos.x, cursor.y - this.pinchStartPos.y);
        const startGrab = this.pressOnTarget
          ? moved > C.pressMoveThreshold
          : now - this.pinchStart >= C.grabHoldMs || moved > C.grabMoveThreshold;
        if (!grabbing && startGrab) {
          this.pressOnTarget = false;
          this.go("GRABBING", out);
          out.push({ type: "grabStart", x: this.pinchStartPos.x, y: this.pinchStartPos.y });
        } else if (grabbing && this.lastCursor) {
          const dx = cursor.x - this.lastCursor.x;
          const dy = cursor.y - this.lastCursor.y;
          if (Math.abs(dx) + Math.abs(dy) > 0.0008) {
            if (this.state === "GRABBING") this.go("ROTATING", out);
            out.push({ type: "grabMove", dx, dy });
          }
        }
      }
    } else {
      if (this.pinchActive) {
        if (this.state === "GRABBING" || this.state === "ROTATING") {
          out.push({ type: "grabEnd" });
        } else if (now - this.lastClick >= C.clickCooldownMs) {
          this.lastClick = now;
          this.go("CLICK", out);
          out.push({ type: "click", x: this.pinchStartPos.x, y: this.pinchStartPos.y });
        }
        this.pinchActive = false;
        this.pressOnTarget = false;
      }
      this.pinchArmed = true;
      if (this.state !== "POINTING" && this.state !== "HOVER" && !(this.state === "BACK" && hand.isMiddlePinch)) {
        this.go(this.hovering ? "HOVER" : "POINTING", out);
      }
      this.detectSwipe(hand.wrist, now, out);
    }

    out.push({ type: "cursor", x: cursor.x, y: cursor.y, visible: true, pinch: hand.grip, palmHold });
    this.lastCursor = cursor;
    return out;
  }

  /** Forcefully end everything, e.g. when the camera stops. */
  reset(): GestureEvent[] {
    const out: GestureEvent[] = [];
    this.endActive(out);
    this.resetTransient();
    this.go("WAITING", out);
    return out;
  }

  private endScroll() {
    this.palmFrames = 0;
    this.notPalmFrames = 0;
    this.scrollCursor = null;
    this.scrollPrevY = null;
    this.scrollVel = 0;
  }

  private updatePalm(open: boolean, pos: Point2, now: number, out: GestureEvent[]): number {
    const busy = this.state === "GRABBING" || this.state === "ROTATING" || this.state === "ZOOMING";
    if (!open || busy) {
      this.palmSince = null;
      if (!open) this.palmArmed = true;
      this.lastPalmPos = null;
      return 0;
    }
    // The palm must be held still; a moving open hand is just a hand moving.
    if (this.lastPalmPos) {
      const speed = Math.hypot(pos.x - this.lastPalmPos.x, pos.y - this.lastPalmPos.y) * C.detectionHz;
      if (speed > C.palmStillSpeed) this.palmSince = now;
    }
    this.lastPalmPos = pos;
    if (!this.palmArmed) return 0;
    this.palmSince ??= now;
    const held = (now - this.palmSince) / C.palmHoldMs;
    if (held >= 1) {
      this.palmArmed = false;
      this.palmSince = null;
      if (this.state === "PAUSED") {
        this.go("POINTING", out);
        out.push({ type: "resume" });
      } else {
        this.endActive(out);
        this.endScroll();
        this.go("PAUSED", out);
        out.push({ type: "pause" });
      }
      return 0;
    }
    // Only show the progress ring after a short delay to avoid flicker.
    return held > 0.25 ? held : 0;
  }

  private detectSwipe(wrist: Point2, now: number, out: GestureEvent[]) {
    this.swipeTrail.push({ t: now, x: wrist.x, y: wrist.y });
    while (this.swipeTrail.length && now - this.swipeTrail[0].t > C.swipeWindowMs) this.swipeTrail.shift();
    if (now - this.lastSwipe < C.swipeCooldownMs || this.swipeTrail.length < 3) return;
    const first = this.swipeTrail[0];
    const dx = wrist.x - first.x;
    const dy = wrist.y - first.y;
    if (Math.abs(dx) > C.swipeDistance && Math.abs(dy) < Math.abs(dx) * 0.6) {
      this.lastSwipe = now;
      this.swipeTrail = [];
      out.push({ type: "swipe", direction: dx > 0 ? "right" : "left" });
    }
  }

  private endActive(out: GestureEvent[]) {
    if (this.state === "GRABBING" || this.state === "ROTATING") out.push({ type: "grabEnd" });
    if (this.state === "ZOOMING") out.push({ type: "zoomEnd" });
  }

  private resetTransient() {
    this.pinchActive = false;
    this.pressOnTarget = false;
    this.pinchArmed = true;
    this.zoomPrevDist = 0;
    this.zoomPoseFrames = 0;
    this.backArmed = true;
    this.endScroll();
    this.palmSince = null;
    this.palmArmed = true;
    this.lastCursor = null;
    this.swipeTrail = [];
    this.hovering = false;
  }

  private go(next: GestureState, out: GestureEvent[]) {
    if (next === this.state) return;
    const previous = this.state;
    this.state = next;
    out.push({ type: "state", state: next, previous });
  }
}
