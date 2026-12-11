"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePreferences } from "@/stores/preferences";
import { useCart, cartCount } from "@/stores/cart";
import { useT } from "@/i18n/useT";
import { GestureStatusButton } from "@/features/gesture/GestureStatusButton";

export function HeaderTools() {
  const { t, locale } = useT();
  const theme = usePreferences((s) => s.theme);
  const toggleTheme = usePreferences((s) => s.toggleTheme);
  const setLocale = usePreferences((s) => s.setLocale);
  const items = useCart((s) => s.items);
  // Persisted stores hydrate on the client; avoid a server/client mismatch.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const count = mounted ? cartCount(items) : 0;

  return (
    <div className="header-tools">
      <GestureStatusButton />
      <button type="button" className="tool-btn" onClick={() => setLocale(locale === "en" ? "mn" : "en")} aria-label={t("lang.switch")}>
        {mounted ? (locale === "en" ? "EN · МН" : "МН · EN") : "EN · МН"}
      </button>
      <button type="button" className="tool-btn" onClick={toggleTheme} aria-label={t("theme.switch")} data-testid="theme-toggle">
        <span aria-hidden>{mounted && theme === "light" ? "☀" : "☾"}</span>
        <span className="tool-btn__label">{mounted ? (theme === "light" ? t("theme.light") : t("theme.night")) : ""}</span>
      </button>
      <Link href="/cart" className="tool-btn" aria-label={`${t("nav.cart")} (${count})`}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M5 7h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 7Z" />
          <path d="M9 7V6a3 3 0 0 1 6 0v1" />
        </svg>
        <span className="tool-btn__label">{t("nav.cart")}</span>
        <span className="tool-btn__badge" data-testid="cart-count">{count}</span>
      </Link>
    </div>
  );
}
