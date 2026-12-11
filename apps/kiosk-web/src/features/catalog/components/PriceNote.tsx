"use client";
import type { Product } from "@/types/catalog";
import { useT } from "@/i18n/useT";
import { FX } from "../fx";

const CURRENCY_LOCALE: Record<string, string> = { USD: "en-US", EUR: "de-DE", JPY: "ja-JP", AED: "en-AE", MNT: "mn-MN" };

/** Where the price comes from: official source and original currency, or a clear "sample price" note. */
export function PriceNote({ product }: { product: Product }) {
  const { t, tx } = useT();
  const s = product.priceSource;
  const original =
    s.amount != null && s.currency && s.currency !== "MNT"
      ? new Intl.NumberFormat(CURRENCY_LOCALE[s.currency], { style: "currency", currency: s.currency, maximumFractionDigits: s.amount % 1 ? 2 : 0 }).format(s.amount)
      : null;
  return (
    <div className="price-note" data-basis={s.basis} data-testid="price-source">
      <div className="price-note__head">
        <span className="price-note__basis">{t(`price.${s.basis}`)}</span>
        {original && <span className="price-note__orig">{original}</span>}
        {product.discontinued && <span className="price-note__tag">{t("product.discontinued")}</span>}
      </div>
      <p>{tx(s.note)}</p>
      {s.sourceName && (
        <p className="price-note__meta">
          {t("price.source")}: {s.sourceName} · {t("price.checked")} {s.checkedAt}
        </p>
      )}
      {original && (
        <p className="price-note__meta price-note__fx">
          {t("price.converted")} {FX.date}. {t("price.excludes")}
        </p>
      )}
    </div>
  );
}
