import type { StringKey } from "@/i18n/strings";

/** The six main customer-facing sections, in order. */
export const NAV_ITEMS: { href: string; label: StringKey }[] = [
  { href: "/", label: "nav.home" },
  { href: "/categories", label: "nav.categories" },
  { href: "/showroom", label: "nav.showroom" },
  { href: "/how-it-works", label: "nav.how" },
  { href: "/about", label: "nav.about" },
  { href: "/help", label: "nav.help" },
];
