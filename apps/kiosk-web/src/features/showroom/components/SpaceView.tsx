"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { useT } from "@/i18n/useT";
import { usePreferences } from "@/stores/preferences";
import { useAfterIntro } from "@/features/viewer/components/LazyProductViewer";
import { hasWebGL } from "@/features/viewer/utilities/webgl";
import { registerGestureViewer, SWIPE_EVENT, type SwipeDetail } from "@/features/gesture/controller/viewerRegistry";
import type { LoadStage, Pose, WalkScene, WalkSource } from "../walk/WalkScene";
import { getSpace, type SceneAsset, type WalkableSlug } from "../spaces";
import { vrSupported } from "../vr";

type Pad = "forward" | "back" | "left" | "right";
const PAD_VECTOR: Record<Pad, [number, number, number]> = { forward: [1, 0, 0], back: [-1, 0, 0], left: [0, 0, 1], right: [0, 0, -1] };

/**
 * A walkable showroom space (University Rooms, Interior): the GLB scenes found in
 * showroom-models/<slug>/, or a placeholder hall until there are any.
 * Three.js loads only after the intro and only on this page.
 */
export function SpaceView({ slug, scenes }: { slug: WalkableSlug; scenes: SceneAsset[] }) {
  const space = getSpace(slug)!;
  const { t, tx } = useT();
  const theme = usePreferences((s) => s.theme);
  const themeRef = useRef(theme);
  const after = useAfterIntro();
  const hostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const mapBase = useRef<{ img: HTMLCanvasElement; x0: number; z0: number; scale: number } | null>(null);
  const [engine, setEngine] = useState<WalkScene | null>(null);
  const [webgl, setWebgl] = useState(true);
  const [sel, setSel] = useState(0);
  const [demo, setDemo] = useState(scenes.length === 0);
  const [failed, setFailed] = useState(false);
  const [load, setLoad] = useState<{ stage: LoadStage | "ready"; p: number }>({ stage: "download", p: 0 });
  // VR: is a headset available, is the VR card open (VR button, or arriving from /showroom/vr), are we in VR.
  const [vr, setVr] = useState<"checking" | "yes" | "no">("checking");
  const [vrCard, setVrCard] = useState(false);
  const [inVR, setInVR] = useState(false);
  const [vrError, setVrError] = useState(false);

  useEffect(() => {
    let live = true;
    void vrSupported().then((ok) => live && setVr(ok ? "yes" : "no"));
    if (new URLSearchParams(window.location.search).get("vr") === "1") setVrCard(true);
    return () => {
      live = false;
    };
  }, []);

  const enterVR = async () => {
    if (!engine) return;
    setVrError(false);
    try {
      const ok = await engine.enterVR(() => setInVR(false));
      if (ok) {
        setInVR(true);
        setVrCard(false);
      }
    } catch (err) {
      console.warn("[atelier] VR failed", err);
      setVrError(true);
    }
  };

  // ── Engine and input ──
  useEffect(() => {
    if (!after) return;
    const host = hostRef.current;
    if (!host) return;
    if (!hasWebGL()) {
      setWebgl(false);
      return;
    }
    let stop = false;
    let cleanup = () => {};
    import("../walk/WalkScene").then(({ WalkScene }) => {
      if (stop) return;
      const walk = new WalkScene(host, themeRef.current);
      // Development only: lets the scene be inspected from the browser console.
      if (process.env.NODE_ENV !== "production") (window as unknown as { __atelierWalk?: WalkScene }).__atelierWalk = walk;
      const unregister = registerGestureViewer({
        element: host,
        onGrabStart: () => {},
        onRotate: (dx, dy) => walk.look(dx, dy),
        onGrabEnd: () => {},
        onZoom: (f) => walk.zoom(f),
        onTap: (x, y) => walk.tapAt(x, y),
      });
      // Mouse / touch: drag to look around, a click (no drag) walks there.
      let start: { x: number; y: number } | null = null;
      let last = { x: 0, y: 0 };
      let dragged = false;
      const down = (e: PointerEvent) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        start = last = { x: e.clientX, y: e.clientY };
        dragged = false;
        host.setPointerCapture(e.pointerId);
      };
      const move = (e: PointerEvent) => {
        if (!start) return;
        if (!dragged && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) dragged = true;
        if (dragged) walk.look((e.clientX - last.x) / host.clientWidth, (e.clientY - last.y) / host.clientHeight);
        last = { x: e.clientX, y: e.clientY };
      };
      const up = (e: PointerEvent) => {
        if (!start) return;
        if (!dragged && e.type === "pointerup") walk.tapAt(e.clientX, e.clientY);
        start = null;
      };
      const wheel = (e: WheelEvent) => {
        e.preventDefault();
        walk.zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.004));
      };
      const swipe = (e: Event) => walk.turn((e as CustomEvent<SwipeDetail>).detail.direction === "left" ? "right" : "left");
      host.addEventListener("pointerdown", down);
      host.addEventListener("pointermove", move);
      host.addEventListener("pointerup", up);
      host.addEventListener("pointercancel", up);
      host.addEventListener("wheel", wheel, { passive: false });
      window.addEventListener(SWIPE_EVENT, swipe);
      cleanup = () => {
        unregister();
        host.removeEventListener("pointerdown", down);
        host.removeEventListener("pointermove", move);
        host.removeEventListener("pointerup", up);
        host.removeEventListener("pointercancel", up);
        host.removeEventListener("wheel", wheel);
        window.removeEventListener(SWIPE_EVENT, swipe);
        walk.dispose();
      };
      setEngine(walk);
    });
    return () => {
      stop = true;
      cleanup();
      setEngine(null);
    };
  }, [after]);

  useEffect(() => {
    themeRef.current = theme;
    engine?.setTheme(theme);
  }, [theme, engine]);

  // ── Minimap ──
  const drawMarker = useCallback((p: Pose) => {
    const cv = mapRef.current;
    const base = mapBase.current;
    if (!cv || !base) return;
    cv.dataset.pose = `${p.x.toFixed(2)},${p.z.toFixed(2)}`;
    const g = cv.getContext("2d")!;
    g.clearRect(0, 0, cv.width, cv.height);
    g.drawImage(base.img, 0, 0);
    const mx = (p.x - base.x0) * base.scale;
    const my = (p.z - base.z0) * base.scale;
    // View cone, then the visitor.
    const dir = Math.atan2(-Math.cos(p.yaw), -Math.sin(p.yaw));
    const grad = g.createRadialGradient(mx, my, 0, mx, my, 34);
    grad.addColorStop(0, `${space.accent}cc`);
    grad.addColorStop(1, `${space.accent}00`);
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(mx, my);
    g.arc(mx, my, 34, dir - 0.6, dir + 0.6);
    g.closePath();
    g.fill();
    g.fillStyle = "#ffffff";
    g.strokeStyle = space.accent;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(mx, my, 4.5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }, [space.accent]);

  const buildMap = useCallback(() => {
    const grid = engine?.navGrid;
    const cv = mapRef.current;
    if (!grid || !cv) return;
    // Crop to the walkable area.
    let i0 = grid.w, i1 = 0, k0 = grid.h, k1 = 0;
    for (let k = 0; k < grid.h; k++)
      for (let i = 0; i < grid.w; i++)
        if (grid.free[k * grid.w + i]) {
          i0 = Math.min(i0, i); i1 = Math.max(i1, i);
          k0 = Math.min(k0, k); k1 = Math.max(k1, k);
        }
    if (i0 > i1) return;
    const pad = 6;
    i0 = Math.max(0, i0 - pad); k0 = Math.max(0, k0 - pad);
    i1 = Math.min(grid.w - 1, i1 + pad); k1 = Math.min(grid.h - 1, k1 + pad);
    const cw = i1 - i0 + 1, ch = k1 - k0 + 1;
    const MAX = 176;
    const s = Math.min(MAX / cw, MAX / ch);
    cv.width = Math.round(cw * s);
    cv.height = Math.round(ch * s);
    const raw = document.createElement("canvas");
    raw.width = cw;
    raw.height = ch;
    const rg = raw.getContext("2d")!;
    const img = rg.createImageData(cw, ch);
    const light = themeRef.current === "light";
    for (let k = 0; k < ch; k++)
      for (let i = 0; i < cw; i++) {
        const o = (k * cw + i) * 4;
        const free = grid.free[(k + k0) * grid.w + (i + i0)];
        img.data[o] = img.data[o + 1] = img.data[o + 2] = light ? 20 : 255;
        img.data[o + 3] = free ? (light ? 70 : 92) : 0;
      }
    rg.putImageData(img, 0, 0);
    const scaled = document.createElement("canvas");
    scaled.width = cv.width;
    scaled.height = cv.height;
    const sg = scaled.getContext("2d")!;
    sg.imageSmoothingEnabled = true;
    sg.drawImage(raw, 0, 0, cv.width, cv.height);
    mapBase.current = { img: scaled, x0: grid.minX + i0 * grid.cell, z0: grid.minZ + k0 * grid.cell, scale: s / grid.cell };
    engine.onPose(drawMarker);
  }, [engine, drawMarker]);

  const onMapClick = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    const base = mapBase.current;
    const cv = mapRef.current;
    if (!base || !cv || !engine) return;
    const r = cv.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * cv.width;
    const y = ((e.clientY - r.top) / r.height) * cv.height;
    engine.walkTo(base.x0 + x / base.scale, base.z0 + y / base.scale);
  };

  // ── Scene loading ──
  useEffect(() => {
    if (!engine) return;
    let cancelled = false;
    const asset = scenes[sel];
    const source: WalkSource = !demo && asset ? { kind: "glb", asset } : { kind: "demo", space: slug === "interior" ? "interior" : "hall" };
    setLoad({ stage: source.kind === "glb" ? "download" : "prepare", p: 0 });
    mapBase.current = null;
    engine
      .load(source, space.accent, (stage, p) => {
        if (!cancelled) setLoad({ stage, p });
      })
      .then(() => {
        if (cancelled) return;
        setLoad({ stage: "ready", p: 1 });
        buildMap();
      })
      .catch((err) => {
        console.warn("[atelier] showroom scene failed", asset?.url, err);
        if (cancelled) return;
        setFailed(true);
        setDemo(true);
      });
    return () => {
      cancelled = true;
      engine.onPose(null);
    };
    // buildMap changes with the engine only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, sel, demo, scenes, slug, space.accent]);

  // Rebuild the map colours when the theme changes.
  useEffect(() => {
    if (load.stage === "ready") buildMap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);

  // ── On-screen pad: hold to keep walking / turning, a tap (or pinch) takes one step ──
  const held = useRef<{ timer: number; long: boolean } | null>(null);
  const padDown = (kind: Pad) => (e: ReactPointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const h = { timer: 0, long: false };
    h.timer = window.setTimeout(() => {
      h.long = true;
      engine?.setPad(...PAD_VECTOR[kind]);
    }, 220);
    held.current = h;
  };
  const padUp = () => {
    if (!held.current) return;
    clearTimeout(held.current.timer);
    if (held.current.long) engine?.setPad(0, 0, 0);
  };
  const padClick = (kind: Pad) => () => {
    const h = held.current;
    held.current = null;
    if (h?.long) return;
    engine?.nudge(kind);
  };
  const padBtn = (kind: Pad, label: string, glyph: string) => (
    <button
      type="button"
      className={`sr-pad__btn sr-pad__btn--${kind}`}
      aria-label={label}
      title={label}
      onPointerDown={padDown(kind)}
      onPointerUp={padUp}
      onPointerLeave={padUp}
      onPointerCancel={padUp}
      onClick={padClick(kind)}
      data-testid={`walk-${kind}`}
    >
      <span aria-hidden>{glyph}</span>
    </button>
  );

  const ready = load.stage === "ready";
  const pct = Math.round(load.p * 100);
  const style = { ["--acc" as string]: space.accent, ["--deep" as string]: space.deep } as CSSProperties;

  return (
    <section className="sr-space" style={style} data-space={slug}>
      <div className="sr-space__view">
        <div ref={hostRef} className="sr-space__canvas" data-gesture-viewer role="img" aria-label={`${tx(space.name)} · ${t("showroom.view")}`} data-testid="walk-view" data-ready={ready ? "1" : undefined} />

        <header className="sr-space__head">
          <Link href="/showroom" className="sr-back" data-testid="showroom-back">
            <span aria-hidden>←</span> {t("nav.showroom")}
          </Link>
          <h1 className="h-display sr-space__title">{tx(space.name)}</h1>
          {scenes.length > 1 && !demo && (
            <div className="sr-scenes" role="tablist" aria-label={t("showroom.scenes")}>
              {scenes.map((s, i) => (
                <button key={s.id} type="button" role="tab" aria-selected={i === sel} className="chip sr-scenes__chip" onClick={() => setSel(i)}>
                  {tx(s.name)}
                </button>
              ))}
            </div>
          )}
          <button type="button" className="sr-vr-btn" onClick={() => setVrCard((o) => !o)} aria-expanded={vrCard} data-testid="walk-vr" data-vr={vr}>
            <span aria-hidden>VR</span> {t("vr.menu")}
          </button>
        </header>

        {(demo || failed) && ready && (
          <p className="sr-note" data-testid="walk-placeholder">
            {failed ? t("showroom.failed") : t("showroom.placeholder")}
          </p>
        )}

        {!webgl && <p className="sr-note sr-note--center">{t("showroom.noWebgl")}</p>}

        {webgl && !ready && (
          <div className="sr-loading" role="status">
            <span className="sr-loading__label">{load.stage === "download" ? t("showroom.loading") : t("showroom.preparing")}</span>
            <span className="sr-loading__bar"><i style={{ width: `${Math.max(4, pct)}%` }} /></span>
            <span className="sr-loading__pct">{pct}%</span>
          </div>
        )}

        {vrCard && !inVR && ready && (
          <div className="sr-vr-card lg" role="dialog" aria-label={t("vr.menu")} data-testid="vr-card">
            <strong className="sr-vr-card__title">{t("vr.menu")}</strong>
            <p>{vrError ? t("vr.failed") : vr === "yes" ? t("vr.ready") : vr === "no" ? t("vr.none") : t("vr.checking")}</p>
            <div className="sr-vr-card__actions">
              {vr === "yes" && (
                <button type="button" className="btn btn-primary" onClick={enterVR} disabled={!ready} data-testid="vr-enter">
                  {t("vr.enter")}
                </button>
              )}
              {vr === "no" && (
                <Link href="/showroom/vr" className="btn btn-ghost">
                  {t("vr.setup")}
                </Link>
              )}
              <button type="button" className="btn btn-ghost" onClick={() => setVrCard(false)}>
                {t("vr.close")}
              </button>
            </div>
          </div>
        )}

        {inVR && (
          <div className="sr-vr-card lg" role="status" data-testid="vr-active">
            <p>{t("vr.inVr")}</p>
            <div className="sr-vr-card__actions">
              <button type="button" className="btn btn-primary" onClick={() => engine?.exitVR()}>
                {t("vr.exit")}
              </button>
            </div>
          </div>
        )}

        <canvas ref={mapRef} className="sr-map" hidden={!ready} onClick={onMapClick} aria-label={t("showroom.map")} title={t("showroom.map")} data-testid="walk-map" />

        <p className="sr-hint" hidden={!ready}>
          <span className="sr-hint__mouse">{t("showroom.hintMouse")}</span>
          <span className="sr-hint__gesture">{t("showroom.hintGesture")}</span>
        </p>

        <div className="sr-pad" hidden={!ready}>
          {padBtn("forward", t("showroom.forward"), "↑")}
          {padBtn("left", t("showroom.left"), "↺")}
          {padBtn("back", t("showroom.backward"), "↓")}
          {padBtn("right", t("showroom.right"), "↻")}
        </div>
      </div>
    </section>
  );
}
