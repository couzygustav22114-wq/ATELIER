"use client";
import { create } from "zustand";
import type { CameraStatus, GestureState } from "@/features/gesture/types";

/** Low-frequency gesture status for the UI (per-frame cursor updates bypass React). */
interface GestureUiState {
  status: CameraStatus;
  state: GestureState;
  hands: number;
  calibrating: boolean;
  /** Camera check panel (live view + hand skeleton) is open. */
  preview: boolean;
  set: (patch: Partial<Omit<GestureUiState, "set">>) => void;
}

export const useGestureUi = create<GestureUiState>()((set) => ({
  status: "off",
  state: "WAITING",
  hands: 0,
  calibrating: false,
  preview: false,
  set: (patch) => set(patch),
}));
