/** Shared types for the gesture engine. Framework-agnostic: no React here. */

export interface Point2 {
  x: number;
  y: number;
}

export interface RawLandmark {
  x: number;
  y: number;
  z: number;
}

export interface RawHand {
  landmarks: RawLandmark[];
  /** MediaPipe's metric 3D landmarks (metres, hand-centred). Used for pinch and finger checks because they do not change with distance or hand rotation. */
  world?: RawLandmark[];
  handedness: "Left" | "Right";
  score: number;
}

/** A hand after mirroring, smoothing and feature extraction. Coordinates are 0..1 of the camera frame, mirrored like a selfie. */
export interface ProcessedHand {
  /** Stable id of this physical hand while it stays in view (matched by position, not by MediaPipe's Left/Right label, which can flip). */
  id: number;
  handedness: "Left" | "Right";
  score: number;
  /** Hand size in the frame (wrist → middle knuckle). Bigger = closer to the camera. */
  size: number;
  /** Smoothed pointer: the index fingertip while the finger is straight; while the hand closes into a fist, that spot carried by the knuckles. */
  indexTip: Point2;
  wrist: Point2;
  palmCenter: Point2;
  /** Thumb-to-index distance divided by hand size. ~0.15 pinched, ~1 open. */
  pinchRatio: number;
  /** Thumb + index touching. No action of its own (it only keeps Back from firing). */
  isPinching: boolean;
  /** Thumb-to-middle-finger distance divided by hand size. */
  middleRatio: number;
  /** Thumb + middle finger together (Back). */
  isMiddlePinch: boolean;
  /** Hand closed into a fist (index and middle finger curled): mouse button 1 held. */
  isFist: boolean;
  /** 0 = index finger straight … 1 = fist. Drives the cursor ring. */
  grip: number;
  /** Thumb, index and middle finger spread (used for pause). Ring and little finger are ignored. */
  isOpenPalm: boolean;
  /** Index and middle finger straight (the ring and little finger may do anything): scrolls like a mouse wheel. */
  isPalm: boolean;
  /** Index finger extended (any other fingers). */
  isPointing: boolean;
  /** Index finger extended, middle finger curled: the pointing pose that moves the cursor; with both hands it zooms. */
  isIndexOnly: boolean;
}

export interface GestureFrame {
  timestamp: number;
  hands: ProcessedHand[];
  primary: ProcessedHand | null;
  secondary: ProcessedHand | null;
}

export type GestureState =
  | "WAITING"
  | "HAND_DETECTED"
  | "POINTING"
  | "HOVER"
  | "CLICK"
  | "GRABBING"
  | "ROTATING"
  | "ZOOMING"
  | "SCROLLING"
  | "BACK"
  | "PAUSED"
  | "HAND_LOST";

export type GestureEvent =
  | { type: "state"; state: GestureState; previous: GestureState }
  | { type: "cursor"; x: number; y: number; visible: boolean; pinch: number; palmHold: number }
  | { type: "press"; x: number; y: number }
  | { type: "click"; x: number; y: number }
  | { type: "grabStart"; x: number; y: number }
  | { type: "grabMove"; dx: number; dy: number }
  | { type: "grabEnd" }
  | { type: "zoomStart" }
  | { type: "zoom"; factor: number }
  | { type: "zoomEnd" }
  /** Open hand moving up/down, like a mouse wheel. dy = fraction of the viewport height, positive = down. */
  | { type: "scroll"; dy: number }
  /** Thumb + middle finger: like a mouse's Back button. */
  | { type: "back" }
  | { type: "swipe"; direction: "left" | "right" }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "hands"; count: number };

export type GestureListener = (event: GestureEvent) => void;

export type CameraStatus = "off" | "requesting" | "loading-model" | "active" | "denied" | "unavailable" | "error";

/** Tunable thresholds. Defaults were chosen for a webcam ~60–120 cm from the user. */
export const GESTURE_CONFIG = {
  /** Pinch hysteresis: enter below, leave above (ratio of hand size). */
  pinchEnter: 0.3,
  pinchExit: 0.46,
  /** Fist (click): index and middle fingertip closer to the wrist than this (hand sizes) to close; both must stay below the exit value. */
  fistEnter: 1.15,
  fistExit: 1.4,
  /** Same as pinchEnter / pinchExit for thumb + middle finger (Back). */
  middleEnter: 0.3,
  middleExit: 0.46,
  /** Minimum time between two Back gestures. */
  backCooldownMs: 1200,
  /** Back needs the middle fingertip this far from the wrist (hand sizes): a curled middle finger under the thumb (pointing) never counts. */
  backMinReach: 1.2,
  /** Frames the Back pinch must be held (~130 ms) before it fires. */
  backHoldFrames: 4,
  /** Frames an open hand must be seen before it scrolls (so a hand passing through open does not). */
  palmFrames: 3,
  /** Scroll: viewport heights per camera-frame height of hand travel, and the slowest movement that counts. */
  scrollGain: 3.2,
  scrollDeadSpeed: 0.06,
  /** Frames both hands must point (index finger) before two-hand zoom starts. */
  zoomPoseFrames: 3,
  /** A fist held longer than this becomes a grab instead of a click (only away from buttons and links). */
  grabHoldMs: 320,
  /** Movement (screen fraction) during a fist that turns it into a grab early. */
  grabMoveThreshold: 0.045,
  /** A fist that closes on a button or link only becomes a grab after this much movement; otherwise opening the hand clicks, however long it was held. */
  pressMoveThreshold: 0.07,
  /** Minimum time between two clicks. */
  clickCooldownMs: 450,
  /** No hand for this long → HAND_LOST and every active interaction stops. */
  handLossMs: 250,
  /** Open palm held still this long toggles pause. */
  palmHoldMs: 2400,
  palmStillSpeed: 0.25,
  /** Swipe: horizontal travel (frame fraction) within the window. */
  swipeDistance: 0.26,
  swipeWindowMs: 260,
  swipeCooldownMs: 900,
  /** Clamp for per-frame zoom factor. */
  maxZoomStep: 0.12,
  /** Hand-tracking rate (detections per second). */
  detectionHz: 30,
  /** MediaPipe's own defaults (0.5): higher values lost real hands in normal room light. False hands are removed by size and duplicate checks instead. */
  minDetectionConfidence: 0.5,
  minPresenceConfidence: 0.5,
  minTrackingConfidence: 0.5,
  /** Hands smaller than this (wrist → middle knuckle, frame fraction) are people far behind the visitor and are ignored. */
  minHandSize: 0.035,
  /** Two detections whose wrists and knuckles are this close are the same hand seen twice. */
  duplicateDistance: 0.06,
} as const;
