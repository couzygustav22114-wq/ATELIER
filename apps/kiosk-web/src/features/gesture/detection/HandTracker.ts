import type { HandLandmarker as HandLandmarkerType } from "@mediapipe/tasks-vision";
import { GESTURE_CONFIG as C, type RawHand, type RawLandmark } from "../types";
import { assetPath } from "@/lib/assetPath";

/** Served from /public so the kiosk does not depend on a CDN (see scripts/copy-runtime-assets.mjs). */
const WASM_PATH = assetPath("/mediapipe/wasm");
const MODEL_PATH = assetPath("/mediapipe/hand_landmarker.task");

const WRIST = 0, INDEX_MCP = 5, MIDDLE_MCP = 9;
const d2 = (a: RawLandmark, b: RawLandmark) => Math.hypot(a.x - b.x, a.y - b.y);
export const handSize = (lm: RawLandmark[]) => d2(lm[WRIST], lm[MIDDLE_MCP]);

/**
 * Keeps only real, nearby hands: drops low-confidence and far-away (tiny)
 * detections, merges the same hand found twice, and keeps at most the two
 * largest (closest) hands. Exported for tests.
 */
export function cleanHands(hands: RawHand[]): RawHand[] {
  const ok = hands
    .filter((h) => h.score >= C.minDetectionConfidence && h.landmarks.length >= 21 && handSize(h.landmarks) >= C.minHandSize)
    .sort((a, b) => handSize(b.landmarks) - handSize(a.landmarks));
  const kept: RawHand[] = [];
  for (const h of ok) {
    const dup = kept.some((k) => {
      const near = Math.max(d2(k.landmarks[WRIST], h.landmarks[WRIST]), d2(k.landmarks[INDEX_MCP], h.landmarks[INDEX_MCP]));
      return near < Math.max(C.duplicateDistance, handSize(k.landmarks) * 0.45);
    });
    if (!dup) kept.push(h);
    if (kept.length === 2) break;
  }
  return kept;
}

/** Thin wrapper over MediaPipe Tasks Vision Hand Landmarker (21 landmarks per hand, up to two hands). */
export class HandTracker {
  private landmarker: HandLandmarkerType | null = null;
  private lastTimestamp = -1;

  async init(only?: "CPU") {
    const { FilesetResolver, HandLandmarker } = await import("@mediapipe/tasks-vision");
    const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
    const options = (delegate: "GPU" | "CPU") => ({
      baseOptions: { modelAssetPath: MODEL_PATH, delegate },
      runningMode: "VIDEO" as const,
      numHands: 2,
      minHandDetectionConfidence: C.minDetectionConfidence,
      minHandPresenceConfidence: C.minPresenceConfidence,
      minTrackingConfidence: C.minTrackingConfidence,
    });
    const old = this.landmarker;
    this.landmarker = null;
    old?.close();
    if (only === "CPU") {
      this.landmarker = await HandLandmarker.createFromOptions(fileset, options("CPU"));
      return;
    }
    try {
      this.landmarker = await HandLandmarker.createFromOptions(fileset, options("GPU"));
    } catch {
      // Some kiosks lack a usable WebGL2 context for the GPU delegate.
      this.landmarker = await HandLandmarker.createFromOptions(fileset, options("CPU"));
    }
  }

  detect(video: HTMLVideoElement, timestamp: number): RawHand[] {
    if (!this.landmarker) return [];
    // MediaPipe requires strictly increasing timestamps.
    const ts = timestamp <= this.lastTimestamp ? this.lastTimestamp + 1 : timestamp;
    this.lastTimestamp = ts;
    const result = this.landmarker.detectForVideo(video, ts);
    const hands = result.landmarks.map((landmarks, i) => {
      const cat = result.handedness[i]?.[0];
      return {
        landmarks,
        world: result.worldLandmarks?.[i],
        handedness: (cat?.categoryName === "Left" ? "Left" : "Right") as RawHand["handedness"],
        score: cat?.score ?? 0,
      };
    });
    // GestureEngine.process runs cleanHands, so synthetic test hands go through the same filter.
    return hands;
  }

  close() {
    this.landmarker?.close();
    this.landmarker = null;
  }
}
