import { OneEuroFilter } from "./OneEuroFilter";
import { GESTURE_CONFIG, type Point2, type ProcessedHand, type RawHand, type RawLandmark } from "../types";

// MediaPipe hand landmark indices
const WRIST = 0, THUMB_IP = 3, THUMB_TIP = 4, INDEX_MCP = 5, INDEX_PIP = 6, INDEX_TIP = 8;
const MIDDLE_MCP = 9, MIDDLE_PIP = 10, MIDDLE_TIP = 12, PINKY_MCP = 17;
// Only the thumb, index and middle finger are read. The ring and little finger
// are ignored: whatever they do never changes the gesture.

const dist2 = (a: RawLandmark | Point2, b: RawLandmark | Point2) => Math.hypot(a.x - b.x, a.y - b.y);
const dist3 = (a: RawLandmark, b: RawLandmark) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** A new detection belongs to an existing hand if its wrist is within this distance (frame fraction). */
const MATCH_DISTANCE = 0.2;
/** Keep a hand's smoothing state through short detection drop-outs. */
const TRACK_KEEP_MS = 400;
/** Frames the pinch must agree before it starts or ends (filters single noisy frames). */
const PINCH_DEBOUNCE = 2;

interface Track {
  id: number;
  tipX: OneEuroFilter;
  tipY: OneEuroFilter;
  pinching: boolean;
  /** Consecutive frames disagreeing with `pinching`. */
  flip: number;
  middlePinching: boolean;
  middleFlip: number;
  /** Fist (index and middle curled into the palm) = mouse button 1 held. */
  fist: boolean;
  fistFlip: number;
  /** Index reach last frame and its smoothed change per frame (negative = finger curling). */
  prevReach: number | null;
  reachVel: number;
  /** This hand's own straight-finger reach (hands differ), learnt while the finger is straight and still. */
  reachRef: number | null;
  /** Index fingertip relative to the knuckles, in hand sizes, learnt while the hand is open. */
  offset: Point2 | null;
  wrist: Point2;
  lastSeen: number;
}

/**
 * Turns raw MediaPipe landmarks into stable features: mirrored + smoothed
 * pointer, fist (click), thumb + middle (Back), pointing and two-finger
 * (scroll) flags. Only the thumb, index and middle finger are read.
 *
 * Each physical hand is followed by position (not by MediaPipe's Left/Right
 * label, which can flip between frames), so two hands never share smoothing
 * state and the cursor never jumps between them.
 *
 * The pointer is the index fingertip while the finger is straight. When the
 * hand closes into a fist, the last fingertip position is carried along by
 * the knuckles, so clicking does not move the cursor off the button.
 */
export class LandmarkProcessor {
  private tracks: Track[] = [];
  private nextId = 1;

  process(hands: RawHand[], timestamp: number): ProcessedHand[] {
    const mirrored = hands.map((h) => h.landmarks.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z })));

    // Greedy nearest-wrist matching between detections and known hands.
    const pairs: { i: number; t: Track; d: number }[] = [];
    mirrored.forEach((lm, i) => {
      for (const t of this.tracks) {
        const d = dist2(lm[WRIST], t.wrist);
        if (d < MATCH_DISTANCE) pairs.push({ i, t, d });
      }
    });
    pairs.sort((a, b) => a.d - b.d);
    const byHand = new Map<number, Track>();
    const used = new Set<Track>();
    for (const p of pairs) {
      if (byHand.has(p.i) || used.has(p.t)) continue;
      byHand.set(p.i, p.t);
      used.add(p.t);
    }

    const out = hands.map((hand, i) => {
      let t = byHand.get(i);
      if (!t) {
        t = {
          id: this.nextId++,
          // Light smoothing at rest, almost none while the hand moves: the cursor keeps up with the hand.
          tipX: new OneEuroFilter(1.5, 8),
          tipY: new OneEuroFilter(1.5, 8),
          pinching: false,
          flip: 0,
          middlePinching: false,
          middleFlip: 0,
          fist: false,
          fistFlip: 0,
          prevReach: null,
          reachVel: 0,
          reachRef: null,
          offset: null,
          wrist: { x: 0, y: 0 },
          lastSeen: timestamp,
        };
        this.tracks.push(t);
      }
      return this.processHand(hand, mirrored[i], t, timestamp);
    });
    // Forget hands that have been gone for a while.
    this.tracks = this.tracks.filter((t) => timestamp - t.lastSeen <= TRACK_KEEP_MS);
    return out;
  }

  reset() {
    this.tracks = [];
  }

  private processHand(hand: RawHand, lm: RawLandmark[], t: Track, timestamp: number): ProcessedHand {
    if (timestamp - t.lastSeen > 150) {
      // Back after a drop-out: same hand, but start its pinch and smoothing fresh.
      t.pinching = false;
      t.flip = 0;
      t.middlePinching = false;
      t.middleFlip = 0;
      t.fist = false;
      t.fistFlip = 0;
      t.prevReach = null;
      t.reachVel = 0;
      t.reachRef = null;
      t.offset = null;
      t.tipX.reset();
      t.tipY.reset();
    }
    t.wrist = { x: lm[WRIST].x, y: lm[WRIST].y };
    t.lastSeen = timestamp;

    // Pinch and finger checks use MediaPipe's metric 3D landmarks when present:
    // they stay the same at any distance and with the hand turned sideways.
    const w = hand.world && hand.world.length >= 21 ? hand.world : null;
    const d = w ? (a: number, b: number) => dist3(w[a], w[b]) : (a: number, b: number) => dist2(lm[a], lm[b]);
    const unit = Math.max(1e-4, d(WRIST, MIDDLE_MCP));
    const pinchRatio = d(THUMB_TIP, INDEX_TIP) / unit;
    const middleRatio = d(THUMB_TIP, MIDDLE_TIP) / unit;
    const C = GESTURE_CONFIG;
    const extended = (tip: number, pip: number) => d(WRIST, tip) > d(WRIST, pip) * 1.12;
    const indexExt = extended(INDEX_TIP, INDEX_PIP);
    const middleExt = extended(MIDDLE_TIP, MIDDLE_PIP);
    const thumbExt = d(THUMB_TIP, PINKY_MCP) > d(THUMB_IP, PINKY_MCP) * 1.05;
    // How far the middle fingertip reaches from the wrist (hand sizes): ~0.7–1.0 when it is curled
    // into a fist (pointing pose, the thumb often rests on it), ~1.3+ when it meets the thumb in front of the palm.
    const middleReach = d(WRIST, MIDDLE_TIP) / unit;
    // Same for the index finger: ~1.9 pointing straight, ~1.3–1.5 bent to the thumb, below ~1.1 curled into a fist.
    const indexReach = d(WRIST, INDEX_TIP) / unit;

    // Thumb + index (click). If the middle finger is the one touching the thumb, it is the Back gesture instead.
    const wantPinch = t.pinching ? pinchRatio < C.pinchExit : pinchRatio < C.pinchEnter && pinchRatio <= middleRatio;
    if (wantPinch !== t.pinching) {
      t.flip += 1;
      if (t.flip >= PINCH_DEBOUNCE) {
        t.pinching = wantPinch;
        t.flip = 0;
      }
    } else t.flip = 0;
    // Thumb + middle finger (Back): a deliberate pinch in front of the palm, never the pointing fist
    // with the thumb resting on the curled middle finger; held a few frames so it cannot fire by accident.
    const wantMiddle = t.middlePinching
      ? middleRatio < C.middleExit && !t.pinching && middleReach > 1.05
      : middleRatio < C.middleEnter && middleRatio < pinchRatio && pinchRatio > 0.5 && middleReach > C.backMinReach && !t.pinching;
    if (wantMiddle !== t.middlePinching) {
      t.middleFlip += 1;
      if (t.middleFlip >= (wantMiddle ? C.backHoldFrames : PINCH_DEBOUNCE)) {
        t.middlePinching = wantMiddle;
        t.middleFlip = 0;
      }
    } else t.middleFlip = 0;
    // Fist (closing the hand) = mouse button 1: index and middle fingertips curled into the palm.
    // The thumb, ring and little finger can be anywhere.
    const wantFist = t.fist
      ? indexReach < C.fistExit && middleReach < C.fistExit
      : indexReach < C.fistEnter && middleReach < C.fistEnter;
    if (wantFist !== t.fist) {
      t.fistFlip += 1;
      if (t.fistFlip >= PINCH_DEBOUNCE) {
        t.fist = wantFist;
        t.fistFlip = 0;
      }
    } else t.fistFlip = 0;

    const palmCenter = {
      x: (lm[WRIST].x + lm[INDEX_MCP].x + lm[PINKY_MCP].x) / 3,
      y: (lm[WRIST].y + lm[INDEX_MCP].y + lm[PINKY_MCP].y) / 3,
    };

    // Stable pointer = knuckles + the fingertip offset learnt while open.
    const size = Math.max(1e-4, dist2(lm[WRIST], lm[MIDDLE_MCP]));
    const anchor = { x: (lm[INDEX_MCP].x + lm[MIDDLE_MCP].x) / 2, y: (lm[INDEX_MCP].y + lm[MIDDLE_MCP].y) / 2 };
    const live = { x: (lm[INDEX_TIP].x - anchor.x) / size, y: (lm[INDEX_TIP].y - anchor.y) / size };
    const dr = t.prevReach === null ? 0 : indexReach - t.prevReach;
    t.prevReach = indexReach;
    t.reachVel = t.reachVel * 0.5 + dr * 0.5;
    // Straightest the finger has been; it only relaxes slowly while the finger holds still,
    // so even a very slow closing of the hand is seen as bending.
    if (t.reachRef === null || indexReach > t.reachRef) t.reachRef = indexReach;
    else if (Math.abs(t.reachVel) < 0.01 && !t.fist) t.reachRef -= 0.004;
    const bentBy = t.reachRef - indexReach;
    if (!t.offset) t.offset = live;
    else {
      // Index straight → the pointer is the fingertip itself, exactly like a mouse pointer (no lag).
      // The moment the finger starts curling (closing the hand to click), or the hand is a fist or
      // doing Back, the offset is held: the cursor stays on the button that is being pressed.
      const closing = t.reachVel < -0.02;
      const k = t.fist || t.middlePinching || closing ? 0 : clamp01(1 - (bentBy - 0.03) / 0.07);
      t.offset = { x: t.offset.x + (live.x - t.offset.x) * k, y: t.offset.y + (live.y - t.offset.y) * k };
    }
    const pointer = { x: anchor.x + t.offset.x * size, y: anchor.y + t.offset.y * size };

    return {
      id: t.id,
      handedness: hand.handedness,
      score: hand.score,
      size,
      indexTip: { x: t.tipX.filter(pointer.x, timestamp), y: t.tipY.filter(pointer.y, timestamp) },
      wrist: { x: lm[WRIST].x, y: lm[WRIST].y },
      palmCenter,
      pinchRatio,
      isPinching: t.pinching,
      middleRatio,
      isMiddlePinch: t.middlePinching,
      isFist: t.fist,
      grip: t.fist ? 1 : clamp01((1.75 - indexReach) / (1.75 - C.fistEnter)),
      isOpenPalm: indexExt && middleExt && thumbExt && pinchRatio > 0.8 && !t.pinching && !t.fist,
      isPalm: indexExt && middleExt && pinchRatio > 0.6 && middleRatio > 0.6 && !t.pinching && !t.middlePinching && !t.fist,
      isPointing: indexExt,
      isIndexOnly: indexExt && !middleExt && !t.fist,
    };
  }
}
