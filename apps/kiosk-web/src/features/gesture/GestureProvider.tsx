"use client";
import { useEffect, useRef } from "react";
import { getGestureEngine } from "./controller/GestureEngine";
import { InteractionController } from "./controller/InteractionController";
import { useGestureUi } from "@/stores/gesture";
import { useT } from "@/i18n/useT";
import { CameraPreview } from "./CameraPreview";
import { PREVIEW_KEY } from "./GestureStatusButton";

const AUTOSTART_KEY = "atelier-gesture-autostart";

/**
 * Mounts the gesture engine once for the whole app and renders the virtual
 * cursor. On kiosks (NEXT_PUBLIC_KIOSK_MODE=true) or after a visitor has
 * enabled gestures once, the camera starts automatically.
 */
export function GestureProvider() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const set = useGestureUi((s) => s.set);
  const state = useGestureUi((s) => s.state);
  const status = useGestureUi((s) => s.status);
  const { t } = useT();

  useEffect(() => {
    const engine = getGestureEngine();
    const controller = new InteractionController(engine);
    controller.setCursorElement(cursorRef.current);
    const offStatus = engine.onStatus((s) => {
      set({ status: s });
      if (s === "active") localStorage.setItem(AUTOSTART_KEY, "1");
    });
    let lastHands = -1;
    const offEvents = engine.on((e) => {
      if (e.type === "state") set({ state: e.state });
      if (e.type === "hands" && e.count !== lastHands) {
        lastHands = e.count;
        set({ hands: e.count });
      }
    });
    if (localStorage.getItem(PREVIEW_KEY) === "1") set({ preview: true });
    const kiosk = process.env.NEXT_PUBLIC_KIOSK_MODE === "true";
    if (kiosk || localStorage.getItem(AUTOSTART_KEY) === "1") void engine.start();

    const onHide = () => {
      if (document.visibilityState === "hidden" && engine.getStatus() === "active") engine.stop();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", () => engine.stop());
    return () => {
      offStatus();
      offEvents();
      controller.dispose();
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [set]);

  return (
    <>
      <div ref={cursorRef} className="gesture-cursor" aria-hidden data-state="WAITING">
        <span className="gesture-cursor__ring" />
        <span className="gesture-cursor__dot" />
        <span className="gesture-cursor__flash" />
        <svg className="gesture-cursor__palm" viewBox="0 0 48 48">
          <circle cx="24" cy="24" r="21" pathLength="1" />
        </svg>
      </div>
      <CameraPreview />
      {status === "active" && state === "PAUSED" && (
        <div className="gesture-banner" role="status">
          {t("gesture.paused")}
        </div>
      )}
    </>
  );
}
