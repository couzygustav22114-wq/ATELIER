"use client";
import { useEffect, useRef } from "react";
import { useGestureUi } from "@/stores/gesture";
import { useT } from "@/i18n/useT";
import type { StringKey } from "@/i18n/strings";
import { getGestureEngine, type GestureDebugFrame } from "./controller/GestureEngine";
import type { ProcessedHand } from "./types";

const BONES = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
] as const;

function poseKey(h: ProcessedHand): StringKey {
  if (h.isFist) return "gesture.pose.fist";
  if (h.isMiddlePinch) return "gesture.pose.back";
  if (h.isPalm) return "gesture.pose.scroll";
  if (h.isIndexOnly) return "gesture.pose.point";
  return "gesture.pose.hand";
}

/**
 * Camera check: a small mirrored live view with the hand skeleton MediaPipe
 * sees and the gesture it reads, so a visitor (or the owner) can tell at a
 * glance whether tracking works. Local only: nothing is recorded or sent.
 */
export function CameraPreview() {
  const { t } = useT();
  const tRef = useRef(t);
  tRef.current = t;
  const on = useGestureUi((s) => s.preview);
  const status = useGestureUi((s) => s.status);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!on || status !== "active") return;
    const engine = getGestureEngine();
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const stream = engine.getStream();
    if (stream) {
      video.srcObject = stream;
      void video.play().catch(() => {});
    }
    const ctx = canvas.getContext("2d");
    const draw = (f: GestureDebugFrame) => {
      if (!ctx) return;
      const W = (canvas.width = canvas.clientWidth * devicePixelRatio);
      const H = (canvas.height = canvas.clientHeight * devicePixelRatio);
      ctx.clearRect(0, 0, W, H);
      f.raw.forEach((hand, i) => {
        const primary = f.hands[i]?.id === f.primaryId;
        ctx.strokeStyle = primary ? "#9dff6a" : "rgba(255,255,255,0.75)";
        ctx.fillStyle = ctx.strokeStyle;
        ctx.lineWidth = 2.5 * devicePixelRatio;
        ctx.beginPath();
        for (const [a, b] of BONES) {
          ctx.moveTo(hand.landmarks[a].x * W, hand.landmarks[a].y * H);
          ctx.lineTo(hand.landmarks[b].x * W, hand.landmarks[b].y * H);
        }
        ctx.stroke();
        for (const p of hand.landmarks) {
          ctx.beginPath();
          ctx.arc(p.x * W, p.y * H, 3 * devicePixelRatio, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      const label = labelRef.current;
      if (label) {
        const tt = tRef.current;
        if (!f.hands.length) label.textContent = tt("gesture.previewNoHand");
        else if (f.state === "ZOOMING") label.textContent = `✋${f.hands.length} · ${tt("gesture.pose.zoom")}`;
        else {
          const p = f.hands.find((h) => h.id === f.primaryId) ?? f.hands[0];
          label.textContent = `✋${f.hands.length} · ${tt(poseKey(p))}`;
        }
      }
    };
    const off = engine.onDebug(draw);
    return () => {
      off();
      video.srcObject = null;
    };
  }, [on, status]);

  if (!on) return null;
  return (
    <aside className="cam-check" data-gesture-ignore aria-label={t("gesture.preview")} data-testid="camera-preview">
      {status === "active" ? (
        <div className="cam-check__view">
          <video ref={videoRef} muted playsInline />
          <canvas ref={canvasRef} />
        </div>
      ) : (
        <p className="cam-check__off">{t("gesture.previewOff")}</p>
      )}
      <span ref={labelRef} className="cam-check__label">{status === "active" ? t("gesture.previewNoHand") : ""}</span>
    </aside>
  );
}
