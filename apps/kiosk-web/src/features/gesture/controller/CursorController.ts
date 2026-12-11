import type { CalibrationManager } from "../calibration/CalibrationManager";
import type { ProcessedHand, Point2 } from "../types";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Maps the smoothed fingertip into screen space (0..1) through the calibrated
 * region. While the hand is closing into a fist, movement is damped so the
 * act of clicking does not drag the cursor off its target.
 */
export class CursorController {
  private pos: Point2 | null = null;

  constructor(private calibration: CalibrationManager) {}

  update(hand: ProcessedHand): Point2 {
    const r = this.calibration.getRegion();
    const target = {
      x: clamp01((hand.indexTip.x - r.minX) / (r.maxX - r.minX)),
      y: clamp01((hand.indexTip.y - r.minY) / (r.maxY - r.minY)),
    };
    if (!this.pos) {
      this.pos = target;
      return target;
    }
    // Index straight → full follow; curling towards a fist → some damping.
    // (The pointer itself already ignores the finger curling, so a light damping is enough.)
    const follow = hand.isFist ? 0.85 : 1 - 0.5 * Math.min(1, Math.max(0, (hand.grip - 0.3) / 0.7));
    this.pos = { x: this.pos.x + (target.x - this.pos.x) * follow, y: this.pos.y + (target.y - this.pos.y) * follow };
    return this.pos;
  }

  current() {
    return this.pos;
  }

  reset() {
    this.pos = null;
  }
}
