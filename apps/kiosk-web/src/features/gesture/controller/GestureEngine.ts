import { CalibrationManager } from "../calibration/CalibrationManager";
import { CameraManager } from "../camera/CameraManager";
import { HandTracker, cleanHands } from "../detection/HandTracker";
import { LandmarkProcessor } from "../landmarks/LandmarkProcessor";
import { GestureRecognizer } from "../recognizer/GestureRecognizer";
import { GestureStateMachine } from "../state-machine/GestureStateMachine";
import { CursorController } from "./CursorController";
import { GESTURE_CONFIG, type CameraStatus, type GestureEvent, type GestureListener, type GestureState, type ProcessedHand, type RawHand } from "../types";

/** One frame for the on-screen camera check (landmarks only; nothing is stored). */
export interface GestureDebugFrame {
  raw: RawHand[];
  hands: ProcessedHand[];
  primaryId: number | null;
  state: GestureState;
}

/**
 * Pipeline: Webcam → HandTracker (MediaPipe) → LandmarkProcessor →
 * GestureRecognizer → CursorController → GestureStateMachine → listeners.
 * Everything runs locally in the browser. No frame or landmark is stored or sent.
 */
export class GestureEngine {
  readonly calibration = new CalibrationManager();
  private camera: CameraManager | null = null;
  private tracker = new HandTracker();
  private trackerReady = false;
  private processor = new LandmarkProcessor();
  private recognizer = new GestureRecognizer();
  private cursor = new CursorController(this.calibration);
  readonly machine = new GestureStateMachine();

  private listeners = new Set<GestureListener>();
  private debugListeners = new Set<(f: GestureDebugFrame) => void>();
  private detectErrors = 0;
  private statusListeners = new Set<(s: CameraStatus) => void>();
  private status: CameraStatus = "off";
  private raf = 0;
  private lastDetect = 0;
  private lastVideoTime = -1;
  private running = false;

  on(listener: GestureListener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Per-frame landmarks for the camera check panel. Only computed while someone listens. */
  onDebug(listener: (f: GestureDebugFrame) => void) {
    this.debugListeners.add(listener);
    return () => this.debugListeners.delete(listener);
  }

  /** The live camera stream, for the local preview (never recorded or sent). */
  getStream(): MediaStream | null {
    return this.camera?.stream ?? null;
  }

  onStatus(listener: (s: CameraStatus) => void) {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => this.statusListeners.delete(listener);
  }

  getStatus() {
    return this.status;
  }

  async start() {
    if (this.running || this.status === "requesting" || this.status === "loading-model") return;
    this.camera ??= new CameraManager();
    this.camera.onEnded = () => this.stop("denied");
    this.setStatus("requesting");
    const camStatus = await this.camera.start();
    if (camStatus !== "active") {
      this.setStatus(camStatus);
      return;
    }
    if (!this.trackerReady) {
      this.setStatus("loading-model");
      try {
        await this.tracker.init();
        this.trackerReady = true;
      } catch (err) {
        console.error("[atelier] hand tracker failed to load", err);
        this.camera.stop();
        this.setStatus("error");
        return;
      }
    }
    this.running = true;
    this.setStatus("active");
    this.loop();
  }

  stop(status: CameraStatus = "off") {
    this.running = false;
    this.lastVideoTime = -1;
    cancelAnimationFrame(this.raf);
    this.camera?.stop();
    this.emit(this.machine.reset());
    this.emit([{ type: "cursor", x: 0, y: 0, visible: false, pinch: 0, palmHold: 0 }, { type: "hands", count: 0 }]);
    this.processor.reset();
    this.recognizer.reset();
    this.cursor.reset();
    this.setStatus(status);
  }

  /** Stops everything and frees the hand tracker (used when a newer engine replaces this one). */
  dispose() {
    this.stop();
    this.tracker.close();
    this.trackerReady = false;
    this.listeners.clear();
    this.debugListeners.clear();
    this.statusListeners.clear();
  }

  /** Used by the InteractionController to feed hover info back into the state machine. */
  setHovering(hovering: boolean) {
    const out: GestureEvent[] = [];
    this.machine.setHovering(hovering, out);
    this.emit(out);
  }

  private loop = () => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.loop);
    if (!this.camera?.ready) return;
    // Run the hand tracker once per new camera frame, as soon as it arrives (no fixed
    // timer that could skip frames and add lag). The cap only guards against cameras
    // faster than the tracker can follow.
    const t = this.camera.video.currentTime;
    if (t === this.lastVideoTime) return;
    const now = performance.now();
    if (now - this.lastDetect < 1000 / (GESTURE_CONFIG.detectionHz * 2)) return;
    this.lastVideoTime = t;
    this.lastDetect = now;

    let raw;
    try {
      raw = this.tracker.detect(this.camera.video, now);
      this.detectErrors = 0;
    } catch (err) {
      console.error("[atelier] detection error", err);
      // A GPU delegate that keeps failing (driver / WebGL trouble): switch to the CPU.
      if (++this.detectErrors === 15) void this.tracker.init("CPU").catch(() => this.stop("error"));
      return;
    }
    this.process(raw, now);
  };

  /**
   * Run one frame of landmarks through the pipeline. Used by the camera loop,
   * and by automated tests (synthetic landmarks) when NEXT_PUBLIC_GESTURE_TEST=true.
   */
  process(raw: RawHand[], now: number) {
    const kept = cleanHands(raw);
    const hands = this.processor.process(kept, now);
    const frame = this.recognizer.recognize(hands, now);
    const cursor = frame.primary ? this.cursor.update(frame.primary) : null;
    if (!frame.primary) this.cursor.reset();
    if (frame.primary && this.calibration.isCalibrating) this.calibration.addSample(frame.primary.indexTip);
    const events = this.machine.update(frame, cursor);
    events.unshift({ type: "hands", count: hands.length });
    this.emit(events);
    if (this.debugListeners.size) {
      const f: GestureDebugFrame = { raw: kept, hands, primaryId: frame.primary?.id ?? null, state: this.machine.getState() };
      for (const l of this.debugListeners) l(f);
    }
  }

  private emit(events: GestureEvent[]) {
    for (const e of events) for (const l of this.listeners) l(e);
  }

  private setStatus(s: CameraStatus) {
    this.status = s;
    for (const l of this.statusListeners) l(s);
  }
}

let singleton: GestureEngine | null = null;
/** One engine per page load; the camera is shared by every page. */
export function getGestureEngine() {
  if (!singleton) {
    // After a hot reload in development this module runs again: stop the old engine
    // (its camera and tracker) so two trackers never run side by side and slow everything down.
    const w = window as unknown as { __atelierEngine?: GestureEngine };
    w.__atelierEngine?.dispose();
    singleton = new GestureEngine();
    w.__atelierEngine = singleton;
    if (process.env.NEXT_PUBLIC_GESTURE_TEST === "true") {
      (window as unknown as { __atelierGesture: GestureEngine }).__atelierGesture = singleton;
    }
  }
  return singleton;
}
