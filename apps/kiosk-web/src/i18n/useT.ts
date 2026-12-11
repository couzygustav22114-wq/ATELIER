"use client";
import { useCallback } from "react";
import { usePreferences } from "@/stores/preferences";
import type { LocalizedText } from "@/types/catalog";
import { STRINGS, type StringKey } from "./strings";

export function useT() {
  const locale = usePreferences((s) => s.locale);
  const t = useCallback((key: StringKey) => STRINGS[key][locale], [locale]);
  const tx = useCallback((text: LocalizedText) => (locale === "mn" && text.mn ? text.mn : text.en), [locale]);
  const money = useCallback(
    (amount: number) => `${new Intl.NumberFormat(locale === "mn" ? "mn-MN" : "en-US").format(amount)} ₮`,
    [locale],
  );
  return { t, tx, money, locale };
}
