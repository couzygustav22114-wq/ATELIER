import type { Point2 } from "../types";

export interface CalibrationRegion {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

const STORAGE_KEY = "atelier-gesture-calibration";
/** The comfortable reach area inside the camera frame mapped to the full screen. */
/** Starts a little below the top of the frame, so the top menu is reachable without lifting the hand out of view. */
export const DEFAULT_REGION: CalibrationRegion = { minX: 0.15, maxX: 0.85, minY: 0.15, maxY: 0.74 };

/**
 * Stores the part of the camera frame that maps to the full screen. Calibrating
 * records the fingertip range while the user reaches for each corner.
 */
export class CalibrationManager {
  private region: CalibrationRegion = DEFAULT_REGION;
  private samples: Point2[] | null = null;

  constructor() {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) this.region = { ...DEFAULT_REGION, ...JSON.parse(saved) };
    } catch {
      this.region = DEFAULT_REGION;
    }
  }

  getRegion() {
    return this.region;
  }

  get isCalibrating() {
    return this.samples !== null;
  }

  begin() {
    this.samples = [];
  }

  addSample(p: Point2) {
    this.samples?.push(p);
  }

  /** Finish calibration. Returns false (and keeps the old region) if the reach was too small. */
  finish(): boolean {
    const s = this.samples;
    this.samples = null;
    if (!s || s.length < 20) return false;
    const xs = s.map((p) => p.x).sort((a, b) => a - b);
    const ys = s.map((p) => p.y).sort((a, b) => a - b);
    const q = (arr: number[], f: number) => arr[Math.floor((arr.length - 1) * f)];
    const region = { minX: q(xs, 0.03), maxX: q(xs, 0.97), minY: q(ys, 0.03), maxY: q(ys, 0.97) };
    if (region.maxX - region.minX < 0.2 || region.maxY - region.minY < 0.15) return false;
    this.region = region;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(region));
    return true;
  }

  reset() {
    this.region = DEFAULT_REGION;
    window.localStorage.removeItem(STORAGE_KEY);
  }
}
