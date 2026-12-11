"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Locale } from "@/types/catalog";

export type ThemeMode = "light" | "night";

interface PreferencesState {
  theme: ThemeMode;
  locale: Locale;
  setTheme: (t: ThemeMode) => void;
  toggleTheme: () => void;
  setLocale: (l: Locale) => void;
}

/** Theme and language persist across pages and visits (localStorage). */
export const usePreferences = create<PreferencesState>()(
  persist(
    (set, get) => ({
      theme: "night",
      locale: "en",
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set({ theme: get().theme === "light" ? "night" : "light" }),
      setLocale: (locale) => set({ locale }),
    }),
    {
      name: "atelier-preferences",
      // Ignore corrupted or outdated saved values instead of rendering blank labels.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<PreferencesState>;
        return {
          ...current,
          theme: p.theme === "light" || p.theme === "night" ? p.theme : current.theme,
          locale: p.locale === "en" || p.locale === "mn" ? p.locale : current.locale,
        };
      },
    },
  ),
);
