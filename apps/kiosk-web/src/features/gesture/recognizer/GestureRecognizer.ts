import type { GestureFrame, ProcessedHand } from "../types";

/**
 * Chooses which hand drives the cursor ("primary") and which one only takes
 * part in two-hand zoom ("secondary"). The primary hand is followed by its
 * tracking id, so it stays the same while it is visible and a second hand
 * entering the frame never steals the cursor. A new primary is the hand
 * closest to the camera (the largest), not whichever MediaPipe calls "Right".
 */
export class GestureRecognizer {
  private primaryId: number | null = null;

  recognize(hands: ProcessedHand[], timestamp: number): GestureFrame {
    if (hands.length === 0) {
      this.primaryId = null;
      return { timestamp, hands, primary: null, secondary: null };
    }
    let primary = hands.find((h) => h.id === this.primaryId);
    if (!primary) primary = hands.reduce((a, b) => (b.size > a.size * 1.15 ? b : a));
    this.primaryId = primary.id;
    const secondary = hands.find((h) => h !== primary) ?? null;
    return { timestamp, hands, primary, secondary };
  }

  reset() {
    this.primaryId = null;
  }
}
