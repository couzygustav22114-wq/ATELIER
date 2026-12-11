"use client";
import { CATEGORIES } from "../categories";
import { useT } from "@/i18n/useT";
import { ProductShowcase } from "./ProductShowcase";

/** All products in one drifting gallery; the chips in its top bar open each category. */
export function CategoriesIndex() {
  const { t } = useT();
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow reveal" style={{ ["--i" as string]: 0 }}>ATELIER · {String(CATEGORIES.length).padStart(2, "0")}</p>
          <h1 className="h-display reveal" style={{ fontSize: "clamp(48px, 5vw, 96px)", ["--i" as string]: 1 }}>{t("cat.title")}</h1>
          <p className="lead reveal" style={{ ["--i" as string]: 2 }}>{t("cat.intro")}</p>
        </div>
      </div>
      <ProductShowcase />
    </div>
  );
}
