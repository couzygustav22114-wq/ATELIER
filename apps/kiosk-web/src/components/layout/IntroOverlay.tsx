"use client";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { useT } from "@/i18n/useT";
import { IntroOrb } from "./IntroOrb";

const KEY = "atelier-intro-seen";
const WORD = "ATELIER";
const GLYPHS = "ATELIER0123456789#/<>*+=ӨҮ";

/**
 * Opening sequence (once per session): black screen → glowing ring and
 * rising drop (IntroOrb) → the monogram glitches
 * in white only → scrambled wordmark resolves → logo and word rise, blur and
 * vanish → the overlay fades, and the page's sections fade in with a stagger.
 * Tap / click / any key skips. Skipped entirely with prefers-reduced-motion.
 */
export function IntroOverlay() {
  const { t } = useT();
  const [phase, setPhase] = useState<"off" | "play" | "exit">("off");
  const [stage, setStage] = useState<"orb" | "logo">("orb");
  const [orbReady, setOrbReady] = useState(false);
  const [word, setWord] = useState(WORD);
  const [pct, setPct] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === "1";
    } catch {}
    if (reduced || seen) {
      root.dataset.intro = "done";
      delete root.dataset.introStage;
      return;
    }
    root.dataset.intro = "playing";
    // While the intro plays, 3D viewers hold off loading (see LazyProductViewer).
    root.dataset.introStage = "orb";
    setPhase("play");
    let raf = 0;
    const tick = (start: number) => () => {
      const t = performance.now() - start;
      setPct(Math.min(100, Math.round((t / 2300) * 100)));
      // Scramble 450–1450 ms, letters lock in left to right.
      const locked = Math.max(0, Math.floor(((t - 450) / 1000) * WORD.length));
      setWord(
        WORD.split("")
          .map((c, i) => (i < locked || t < 450 ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
          .join(""),
      );
      if (t < 1950) raf = requestAnimationFrame(tick(start));
    };
    const finish = () => {
      delete root.dataset.introStage;
      setPhase("exit");
      root.dataset.intro = "exit";
      timers.current.push(window.setTimeout(() => {
        root.dataset.intro = "done";
        setPhase("off");
      }, 700));
      try {
        sessionStorage.setItem(KEY, "1");
      } catch {}
    };
    let done = false;
    const once = () => {
      if (done) return;
      done = true;
      finish();
    };
    // The ring beat ends with "iorb-out"; then the logo glitch plays and ends with "intro-rise".
    let logo = false;
    const startLogo = () => {
      if (logo || done) return;
      logo = true;
      root.dataset.introStage = "logo";
      setStage("logo");
      raf = requestAnimationFrame(tick(performance.now()));
      timers.current.push(window.setTimeout(once, 4000));
    };
    const onEnd = (e: AnimationEvent) => {
      if (e.animationName === "iorb-out") startLogo();
      else if (e.animationName === "intro-rise") once();
    };
    window.addEventListener("animationend", onEnd);
    // Start the ring once the page has loaded and hydrated (black until then, at most 2 s),
    // so its first frames are not eaten by script start-up.
    let orbStarted = false;
    const beginOrb = () => {
      if (orbStarted || done) return;
      orbStarted = true;
      raf = requestAnimationFrame(() => (raf = requestAnimationFrame(() => setOrbReady(true))));
      timers.current.push(window.setTimeout(startLogo, 4300));
    };
    if (document.readyState === "complete") beginOrb();
    else {
      window.addEventListener("load", beginOrb, { once: true });
      timers.current.push(window.setTimeout(beginOrb, 2000));
    }
    const skip = () => {
      timers.current.forEach(clearTimeout);
      cancelAnimationFrame(raf);
      setWord(WORD);
      once();
    };
    window.addEventListener("keydown", skip, { once: true });
    window.addEventListener("pointerdown", skip, { once: true });
    return () => {
      cancelAnimationFrame(raf);
      timers.current.forEach(clearTimeout);
      window.removeEventListener("animationend", onEnd);
      window.removeEventListener("load", beginOrb);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
    };
  }, []);

  if (phase === "off") return null;
  if (stage === "orb")
    return (
      <div className={`intro intro--${phase}`} aria-hidden data-testid="intro">
        {orbReady && <IntroOrb />}
      </div>
    );
  return (
    <div className={`intro intro--${phase}`} aria-hidden data-testid="intro">
      <span className="intro__corner intro__corner--tl">(01) ATELIER</span>
      <span className="intro__corner intro__corner--tr">MN · EN</span>
      <span className="intro__corner intro__corner--bl">{t("intro.caption")}</span>
      <span className="intro__corner intro__corner--br">{String(pct).padStart(3, "0")}%</span>
      <div className="intro__center">
        <div className="intro__logo">
          <BrandLogo className="intro__mark intro__mark--a" />
          <BrandLogo className="intro__mark intro__mark--b" />
          <BrandLogo className="intro__mark intro__mark--main" />
        </div>
        <div className="intro__word">{word}</div>
      </div>
    </div>
  );
}
