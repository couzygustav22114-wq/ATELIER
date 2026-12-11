"use client";
import { useEffect, useRef, useState } from "react";
import type { ModelRef } from "@/types/catalog";
import type { ProductAsset } from "@/types/assets";
import { ViewerScene } from "../scene/ViewerScene";
import { hasWebGL } from "../utilities/webgl";
import { registerGestureViewer } from "@/features/gesture/controller/viewerRegistry";
import { useT } from "@/i18n/useT";

interface Props {
  model: ModelRef;
  asset?: ProductAsset;
  color: string;
  accent: string;
  /** Changes when the product changes, to trigger the loading state. */
  modelKey: string;
  className?: string;
  showControls?: boolean;
  label?: string;
  /** Body colour preview (sRGB hex); null or absent shows the model's own colours. */
  bodyColor?: string | null;
  /** Floor ring colour (the picked body colour); defaults to the accent. */
  ringColor?: string | null;
}

/**
 * Interactive 3D product viewer. Gesture input (grab-rotate, two-hand zoom)
 * arrives through the viewer registry; a pointer drag works as a staff /
 * development fallback only.
 */
export default function ProductViewer({ model, asset, color, accent, modelKey, className, showControls = true, label, bodyColor = null, ringColor = null }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<ViewerScene | null>(null);
  const [loading, setLoading] = useState(true);
  const [usingDemo, setUsingDemo] = useState(!asset);
  const [failed, setFailed] = useState(false);
  const [grabbing, setGrabbing] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const { t } = useT();

  // Create the scene once.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (!hasWebGL()) {
      setWebgl(false);
      return;
    }
    const scene = new ViewerScene(host, { stage: "", accent });
    sceneRef.current = scene;
    const unregister = registerGestureViewer({
      element: host,
      onGrabStart: () => {
        scene.grabStart();
        setGrabbing(true);
      },
      onRotate: (dx, dy) => scene.rotateBy(dx, dy),
      onGrabEnd: () => {
        scene.grabEnd();
        setGrabbing(false);
      },
      onZoom: (f) => scene.zoomBy(f),
    });

    // Fallback pointer input (not the primary interaction).
    let last: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      last = { x: e.clientX, y: e.clientY };
      host.setPointerCapture(e.pointerId);
      scene.grabStart();
    };
    const move = (e: PointerEvent) => {
      if (!last) return;
      scene.rotateBy((e.clientX - last.x) / innerWidth, (e.clientY - last.y) / innerHeight);
      last = { x: e.clientX, y: e.clientY };
    };
    const up = () => {
      if (!last) return;
      last = null;
      scene.grabEnd();
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      scene.zoomBy(e.deltaY < 0 ? 1.06 : 1 / 1.06);
    };
    host.addEventListener("pointerdown", down);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerup", up);
    host.addEventListener("pointercancel", up);
    host.addEventListener("wheel", wheel, { passive: false });
    return () => {
      unregister();
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", up);
      host.removeEventListener("wheel", wheel);
      scene.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneRef.current?.setStyle({ stage: "", accent });
  }, [accent]);

  useEffect(() => {
    sceneRef.current?.setBodyColor(bodyColor);
  }, [bodyColor]);

  useEffect(() => {
    sceneRef.current?.setRingColor(ringColor ?? accent);
  }, [ringColor, accent]);

  // Show the loading state only when the product itself changes.
  useEffect(() => {
    setLoading(true);
  }, [modelKey]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    let cancelled = false;
    const started = performance.now();
    scene.setModel(model, color, accent, asset).then((res) => {
      if (cancelled) return;
      setUsingDemo(res.source === "procedural");
      setFailed(res.failed);
      // Keep the loader visible briefly so the transition reads as intentional.
      const wait = Math.max(0, 280 - (performance.now() - started));
      setTimeout(() => !cancelled && setLoading(false), wait);
    });
    return () => {
      cancelled = true;
    };
  }, [model, color, accent, asset, modelKey]);

  if (!webgl) {
    return (
      <div className={`viewer viewer--fallback ${className ?? ""}`}>
        <p>{t("viewer.noWebgl")}</p>
      </div>
    );
  }

  return (
    <div className={`viewer ${grabbing ? "is-grabbing" : ""} ${className ?? ""}`} aria-label={label} role="img">
      <div ref={hostRef} className="viewer__canvas" data-gesture-viewer />
      {loading && (
        <div className="viewer__loading" aria-live="polite">
          <span className="viewer__spinner" />
          <span>{t("viewer.loading")}</span>
        </div>
      )}
      {(usingDemo || failed) && (
        <span className="viewer__badge" title={t("viewer.demo")}>
          {failed ? t("viewer.assetFailed") : t("viewer.demo")}
        </span>
      )}
      {showControls && (
        <div className="viewer__controls">
          <button type="button" aria-label={t("viewer.zoomOut")} onClick={() => sceneRef.current?.zoomBy(1 / 1.2)}>−</button>
          <button type="button" aria-label={t("viewer.reset")} onClick={() => sceneRef.current?.resetView()}>⟲</button>
          <button type="button" aria-label={t("viewer.zoomIn")} onClick={() => sceneRef.current?.zoomBy(1.2)}>+</button>
        </div>
      )}
      <span className="viewer__hint">{t("viewer.hint")}</span>
    </div>
  );
}
