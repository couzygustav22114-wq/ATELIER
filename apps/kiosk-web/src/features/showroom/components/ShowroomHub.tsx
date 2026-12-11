"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useT } from "@/i18n/useT";
import { SPACES, type ShowroomSpace } from "../spaces";
import { CardPhoto } from "./CardPhoto";

const PER_ROW = 16;
const STEP = 360 / PER_ROW;
/** Steady turn: one revolution in 28 s. */
const CRUISE = 360 / 28;
/** Unscaled half width / half height of the ring, for "is the cursor near it". */
const RING_RX = 640;
const RING_RY = 440;

/** Two rows of cards round the ring; neighbours (and the card above / below) differ. */
const RING = [0, 1].flatMap((row) =>
  Array.from({ length: PER_ROW }, (_, col) => {
    const k = row === 0 ? col : col + 2;
    return { row, col, space: SPACES[k % SPACES.length], variant: (Math.floor(col / SPACES.length) + row) % 3 };
  }),
);

/**
 * The showroom's space menu, after the owner's reference video: rounded
 * cards on a tilted, slowly turning 3D ring that unfolds from its axis on
 * arrival, with a caption below that types out the space names and deletes
 * them again. The ring slows to a stop as the mouse or the gesture cursor
 * comes near it, and picks up speed again when it moves away. The plain list
 * under the caption is the same menu for keyboard, screen readers and quick
 * pinches.
 */
export function ShowroomHub() {
  const { t, tx, locale } = useT();
  const ringRef = useRef<HTMLDivElement>(null);
  const spinRef = useRef<HTMLDivElement>(null);
  const words = useMemo(() => SPACES.map((s) => tx(s.name)), [tx]);

  // Fit the fixed-size ring (it spans about 1320 × 900 px unscaled) into the stage.
  useEffect(() => {
    const el = ringRef.current;
    if (!el) return;
    const fit = () => el.style.setProperty("--fit", String(Math.min(el.clientWidth / 1320, el.clientHeight / 900, 1.25).toFixed(3)));
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();
    return () => ro.disconnect();
  }, []);

  // Turn the ring. Its speed eases toward a target: full speed far from the
  // cursor, zero over the ring, so it slows down smoothly as the cursor nears.
  useEffect(() => {
    const ring = ringRef.current;
    const spin = spinRef.current;
    if (!ring || !spin) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      spin.style.transform = "rotateY(0deg)";
      return;
    }
    const cursor = document.querySelector<HTMLElement>(".gesture-cursor");
    let px = -1e5;
    let py = -1e5;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      px = e.clientX;
      py = e.clientY;
    };
    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget) px = py = -1e5;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerout", onOut);
    let angle = -150;
    let vel = 190;
    const born = performance.now();
    let last = born;
    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let x = px;
      let y = py;
      if (cursor && cursor.style.opacity === "1") {
        const c = cursor.getBoundingClientRect();
        x = c.left + c.width / 2;
        y = c.top + c.height / 2;
      }
      const b = ring.getBoundingClientRect();
      const fit = parseFloat(ring.style.getPropertyValue("--fit")) || 0.6;
      const d = Math.hypot((x - (b.left + b.width / 2)) / (RING_RX * fit), (y - (b.top + b.height * 0.45)) / (RING_RY * fit));
      const t = Math.min(1, Math.max(0, (d - 0.9) / 0.65));
      const target = CRUISE * t * t * (3 - 2 * t);
      // Unfolding: a long glide down from the fast first turn. Then: stop quickly, restart gently.
      const k = now - born < 2600 && target > 0 ? 1.3 : target < vel ? 4.5 : 1.6;
      vel += (target - vel) * (1 - Math.exp(-dt * k));
      if (Math.abs(vel) < 0.01) vel = 0;
      angle = (angle + vel * dt) % 360;
      spin.style.transform = `rotateY(${angle.toFixed(3)}deg)`;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onOut);
    };
  }, []);

  return (
    <section className="sr-hub" data-testid="showroom-hub">
      <header className="sr-hub__head">
        <p className="eyebrow">{t("nav.showroom")}</p>
        <h1 className="h-display sr-hub__title">{t("showroom.title")}</h1>
        <p className="sr-hub__intro">{t("showroom.intro")}</p>
      </header>

      <div className="sr-ring" ref={ringRef}>
        <div className="sr-ring__fit">
          <div className="sr-ring__tilt">
            <div className="sr-ring__spin" ref={spinRef}>
              {RING.map(({ row, col, space, variant }) => (
                <Link
                  key={`${row}-${col}`}
                  href={`/showroom/${space.slug}`}
                  className="sr-slot"
                  data-row={row}
                  style={{ ["--a" as string]: `${col * STEP}deg`, ["--d" as string]: col * 48 + row * 130, ["--acc" as string]: space.accent } as CSSProperties}
                  aria-hidden
                  tabIndex={-1}
                >
                  <span className="sr-card">
                    <span className="sr-face sr-face--front">
                      <CardPhoto space={space.slug} variant={variant} />
                      <span className="sr-face__label">
                        <b>{tx(space.name)}</b>
                        {space.status === "soon" && <em>{t("showroom.soon")}</em>}
                      </span>
                    </span>
                    <span className="sr-face sr-face--back">
                      <CardPhoto space={space.slug} variant={variant + 1} />
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Typewriter key={locale} words={words} />

      <nav className="sr-menu" aria-label={t("showroom.menu")}>
        {SPACES.map((s, i) => (
          <SpaceLink key={s.slug} space={s} index={i} name={tx(s.name)} state={s.status === "open" ? t("showroom.enter") : t("showroom.soon")} />
        ))}
        <Link href="/showroom/vr" className="lg sr-item sr-item--vr" data-status="open" data-testid="showroom-vr" style={{ ["--acc" as string]: "#b9f27c", ["--i" as string]: SPACES.length } as CSSProperties}>
          <span className="sr-item__n">VR</span>
          <span className="sr-item__name">{t("vr.menu")}</span>
          <span className="sr-item__state">{t("vr.menuState")}</span>
        </Link>
      </nav>
    </section>
  );
}

function SpaceLink({ space, index, name, state }: { space: ShowroomSpace; index: number; name: string; state: string }) {
  return (
    <Link
      href={`/showroom/${space.slug}`}
      className="lg sr-item"
      data-status={space.status}
      data-testid={`space-card-${space.slug}`}
      style={{ ["--acc" as string]: space.accent, ["--i" as string]: index } as CSSProperties}
    >
      <span className="sr-item__n">{String(index + 1).padStart(2, "0")}</span>
      <span className="sr-item__name">{name}</span>
      <span className="sr-item__state">{state}</span>
    </Link>
  );
}

/** Types each word letter by letter, holds it, deletes it, then the next. */
function Typewriter({ words }: { words: string[] }) {
  const [text, setText] = useState("");
  useEffect(() => {
    let w = 0;
    let n = 0;
    let deleting = false;
    let timer = 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setText(words[0]);
      const id = window.setInterval(() => setText(words[(w = (w + 1) % words.length)]), 2600);
      return () => clearInterval(id);
    }
    const tick = () => {
      const word = Array.from(words[w]);
      if (!deleting) {
        n++;
        setText(word.slice(0, n).join(""));
        if (n >= word.length) {
          deleting = true;
          timer = window.setTimeout(tick, 1500);
          return;
        }
        timer = window.setTimeout(tick, 95 + Math.random() * 60);
      } else {
        n--;
        setText(word.slice(0, n).join(""));
        if (n <= 0) {
          deleting = false;
          w = (w + 1) % words.length;
          timer = window.setTimeout(tick, 380);
          return;
        }
        timer = window.setTimeout(tick, 45);
      }
    };
    // Start once the ring has unfolded.
    timer = window.setTimeout(tick, 1300);
    return () => clearTimeout(timer);
  }, [words]);
  return (
    <p className="sr-type" aria-hidden>
      <span>{text}</span>
      <i className="sr-type__caret" />
    </p>
  );
}
