"use client";
import { useEffect, useRef } from "react";
import { SWIPE_EVENT, type SwipeDetail } from "./controller/viewerRegistry";

/** Run `handler` when the visitor swipes left or right (also ←/→ keys for staff testing). */
export function useSwipe(handler: (direction: "left" | "right") => void) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const onSwipe = (e: Event) => ref.current((e as CustomEvent<SwipeDetail>).detail.direction);
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowLeft") ref.current("right");
      if (e.key === "ArrowRight") ref.current("left");
    };
    window.addEventListener(SWIPE_EVENT, onSwipe);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(SWIPE_EVENT, onSwipe);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
}
