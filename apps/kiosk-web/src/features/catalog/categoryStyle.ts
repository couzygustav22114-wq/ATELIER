import type { CSSProperties } from "react";
import type { Category } from "@/types/catalog";

/** CSS custom properties that theme a subtree for one category (both modes). */
export function categoryStyle(c: Category): CSSProperties {
  const { theme } = c;
  const vars: Record<string, string> = {
    "--cat-accent": theme.accent,
    "--cat-accent-text": theme.accentText,
    "--cat-secondary": theme.secondary,
  };
  for (const [mode, prefix] of [["light", "l"], ["night", "n"]] as const) {
    const p = theme[mode];
    vars[`--cat-${prefix}-bg1`] = p.bg1;
    vars[`--cat-${prefix}-bg2`] = p.bg2;
    vars[`--cat-${prefix}-bg3`] = p.bg3;
    vars[`--cat-${prefix}-surface`] = p.surface;
    vars[`--cat-${prefix}-text`] = p.text;
    vars[`--cat-${prefix}-muted`] = p.muted;
    vars[`--cat-${prefix}-stage`] = p.stage;
  }
  return vars as CSSProperties;
}
