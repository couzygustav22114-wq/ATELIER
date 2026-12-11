import type { Currency } from "@/types/catalog";

/**
 * Official Bank of Mongolia (Mongolbank) reference rates used to convert
 * published foreign-currency prices into tögrög. AED is pegged to USD at
 * 3.6725, so its rate is derived from the USD rate.
 *
 * Converted prices exclude import duty, excise, VAT, shipping and dealer
 * margins in Mongolia, so they are reference prices, not quotes.
 * Update `date` and `rates` together when refreshing prices.
 */
export const FX = {
  source: "Mongolbank official rate",
  sourceUrl: "https://www.mongolbank.mn",
  date: "2026-12-09",
  rates: {
    MNT: 1,
    USD: 3615.83,
    EUR: 3927.88,
    JPY: 22.43,
    AED: 3615.83 / 3.6725,
  } satisfies Record<Currency, number>,
} as const;

/** Convert to MNT and round to the nearest 1,000 ₮. */
export function toMnt(amount: number, currency: Currency): number {
  return Math.round((amount * FX.rates[currency]) / 1000) * 1000;
}
