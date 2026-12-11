"use client";
import { useEffect, useRef, useState } from "react";
import { useGestureUi } from "@/stores/gesture";
import { getGestureEngine } from "./controller/GestureEngine";
import { useT } from "@/i18n/useT";
import type { StringKey } from "@/i18n/strings";

export const PREVIEW_KEY = "atelier-gesture-preview";

const STATUS_LABEL: Record<string, StringKey> = {
  off: "gesture.off",
  requesting: "gesture.requesting",
  "loading-model": "gesture.loading",
  active: "gesture.active",
  denied: "gesture.denied",
  unavailable: "gesture.unavailable",
  error: "gesture.error",
};

/** Camera / gesture status in the header, with a panel to start, stop and calibrate. */
export function GestureStatusButton() {
  const { t } = useT();
  const status = useGestureUi((s) => s.status);
  const state = useGestureUi((s) => s.state);
  const hands = useGestureUi((s) => s.hands);
  const calibrating = useGestureUi((s) => s.calibrating);
  const preview = useGestureUi((s) => s.preview);
  const set = useGestureUi((s) => s.set);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);

  const engine = () => getGestureEngine();
  const calibrate = () => {
    const e = engine();
    e.calibration.begin();
    set({ calibrating: true });
    setTimeout(() => {
      e.calibration.finish();
      set({ calibrating: false });
    }, 6000);
  };

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <button type="button" className="tool-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} data-testid="gesture-status">
        <span className="status-dot" data-status={status} aria-hidden />
        <span className="tool-btn__label">{t(STATUS_LABEL[status])}</span>
        {status === "active" && <span aria-label="hands">✋{hands}</span>}
      </button>
      {open && (
        <div className="gesture-panel" role="dialog" aria-label={t(STATUS_LABEL[status])}>
          <strong>{t(STATUS_LABEL[status])}</strong>
          {status === "active" && <span className="gesture-panel__state">{state} · {hands} ✋</span>}
          {status === "active" && hands === 0 && <p>{t("gesture.noHand")}</p>}
          {(status === "denied" || status === "unavailable") && <p>{t("gesture.deniedHelp")}</p>}
          <p>{t("gesture.hint")}</p>
          <p>{t("gesture.privacy")}</p>
          {calibrating && <p><strong>{t("gesture.calibrating")}</strong></p>}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-ghost"
              data-testid="camera-preview-toggle"
              onClick={() => {
                set({ preview: !preview });
                localStorage.setItem(PREVIEW_KEY, preview ? "0" : "1");
              }}
            >
              {t(preview ? "gesture.previewHide" : "gesture.preview")}
            </button>
            {status === "active" ? (
              <>
                <button type="button" className="btn btn-ghost" onClick={() => engine().stop()}>{t("gesture.stop")}</button>
                <button type="button" className="btn btn-ghost" onClick={calibrate} disabled={calibrating}>{t("gesture.calibrate")}</button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => void engine().start()} disabled={status === "requesting" || status === "loading-model"}>
                {t("gesture.start")}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
