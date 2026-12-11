"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { NAV_ITEMS } from "./navItems";
import { useT } from "@/i18n/useT";

/**
 * Main menu. As the pointer (mouse or gesture cursor) moves along the pill,
 * the item under it swells toward the viewer and its neighbours follow a
 * little, like a magnifying lens (--mag, 0–1, per item).
 */
export function MainNav() {
  const pathname = usePathname();
  const { t } = useT();
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let x: number | null = null;
    const apply = () => {
      raf = 0;
      list.querySelectorAll<HTMLLIElement>(":scope > li").forEach((li) => {
        const a = li.firstElementChild as HTMLElement | null;
        if (!a) return;
        if (x === null) {
          a.style.setProperty("--mag", "0");
          return;
        }
        const r = li.getBoundingClientRect(); // the li is never scaled, so this stays stable
        const d = Math.abs(x - (r.left + r.width / 2));
        const k = Math.max(0, 1 - d / Math.max(150, r.width * 1.1));
        a.style.setProperty("--mag", (k * k * (3 - 2 * k)).toFixed(3));
      });
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      schedule();
    };
    const onLeave = () => {
      x = null;
      schedule();
    };
    list.addEventListener("pointermove", onMove, { passive: true });
    list.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      list.removeEventListener("pointermove", onMove);
      list.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <nav className="main-nav" aria-label={t("nav.mainLabel")}>
      <div className="main-nav__frame">
        <ul ref={listRef}>
          {NAV_ITEMS.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={active ? "page" : undefined} data-nav={item.href}>
                  {t(item.label)}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
