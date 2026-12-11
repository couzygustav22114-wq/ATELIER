"use client";
import { useEffect } from "react";
import { usePreferences } from "@/stores/preferences";

/** Mirrors the persisted theme and language onto <html>. */
export function ThemeSync() {
  const theme = usePreferences((s) => s.theme);
  const locale = usePreferences((s) => s.locale);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}

/** Runs before paint so the saved theme never flashes the wrong mode. */
export const themeBootScript = `var d=document.documentElement;try{var p=JSON.parse(localStorage.getItem('atelier-preferences')||'{}');var t=p.state&&p.state.theme;d.dataset.theme=(t==='light'||t==='night')?t:'night';}catch(e){d.dataset.theme='night';}try{d.dataset.intro=(matchMedia('(prefers-reduced-motion: reduce)').matches||sessionStorage.getItem('atelier-intro-seen')==='1')?'done':'playing';if(d.dataset.intro==='playing')d.dataset.introStage='orb';}catch(e){d.dataset.intro='done';}`;
