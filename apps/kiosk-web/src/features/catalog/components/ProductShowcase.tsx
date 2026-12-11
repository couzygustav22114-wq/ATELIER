"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import type { Category, Product } from "@/types/catalog";
import { CATEGORIES, getCategory } from "../categories";
import { PRODUCTS, getProductsByCategory } from "../products";
import { categoryStyle } from "../categoryStyle";
import { useT } from "@/i18n/useT";
import { ProductThumbnail } from "@/features/viewer/components/ProductThumbnail";
import { BorderLight } from "@/components/ui/BorderLight";

type Item = { kind: "product"; product: Product } | { kind: "category"; category: Category };

const COLUMNS = 4;
/** Columns drift at different speeds as the page scrolls (depth), and slowly on their own. */
const DEPTH = [0.12, -0.08, 0.2, -0.04];

/** Mix the categories so neighbouring cards differ; each category gets one text card after its second product. */
function buildColumns(): Item[][] {
  const lists: Item[][] = CATEGORIES.map((c) => {
    const items: Item[] = getProductsByCategory(c.slug).map((product) => ({ kind: "product", product }));
    items.splice(Math.min(2, items.length), 0, { kind: "category", category: c });
    return items;
  });
  const order: Item[] = [];
  for (let k = 0; order.length < lists.reduce((n, l) => n + l.length, 0); k++) {
    for (const l of lists) if (l[k]) order.push(l[k]);
  }
  const cols: Item[][] = Array.from({ length: COLUMNS }, () => []);
  order.forEach((item, i) => cols[i % COLUMNS].push(item));
  return cols;
}

/**
 * "All products" showcase at the top of the Categories page, after the
 * owner's reference video: on arrival the product cards rise into the frame
 * column by column, then the columns drift up and down at different speeds
 * (faster or slower as the page scrolls). Hovering, or pointing with the
 * gesture cursor, pauses the drift; every card opens its product.
 */
export function ProductShowcase() {
  const { t, tx, money } = useT();
  const cols = useMemo(buildColumns, []);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        el.style.setProperty("--sy", String(Math.round(window.scrollY)));
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const card = (item: Item, row: number, copy: number) => {
    const hidden = copy === 1;
    if (item.kind === "category") {
      const c = item.category;
      return (
        <Link
          key={`c-${c.slug}-${copy}`}
          href={`/categories/${c.slug}`}
          className="sc-card sc-card--text cat-scope"
          data-category={c.slug}
          style={{ ...categoryStyle(c), ["--r" as string]: row }}
          aria-hidden={hidden || undefined}
          tabIndex={hidden ? -1 : undefined}
        >
          <span className="sc-card__k">{String(CATEGORIES.indexOf(c) + 1).padStart(2, "0")} · {tx(c.name)}</span>
          <span className="sc-card__quote">{tx(c.tagline)}</span>
          <span className="sc-card__go" aria-hidden>↘</span>
        </Link>
      );
    }
    const p = item.product;
    const c = getCategory(p.category)!;
    return (
      <Link
        key={`p-${p.id}-${copy}`}
        href={`/categories/${p.category}?p=${p.id}`}
        className={`sc-card sc-card--product cat-scope ${row % 3 === 0 ? "sc-card--tall" : ""}`}
        data-category={p.category}
        style={{ ...categoryStyle(c), ["--r" as string]: row }}
        aria-hidden={hidden || undefined}
        tabIndex={hidden ? -1 : undefined}
        data-testid={hidden ? undefined : `showcase-${p.id}`}
      >
        <ProductThumbnail product={p} accent={c.theme.accent} alt={hidden ? "" : tx(p.name)} size={360} />
        <span className="sc-card__meta">
          <span className="sc-card__cat">{tx(c.name)}</span>
          <span className="sc-card__name">{tx(p.name)}</span>
          <span className="sc-card__price">{money(p.price)}</span>
        </span>
      </Link>
    );
  };

  return (
    <section className="showcase" ref={ref} aria-label={t("cat.showcase")} data-testid="product-showcase">
      <div className="showcase__bar">
        <span className="showcase__tag">ATELIER · {PRODUCTS.length} {t("cat.products")}</span>
        <div className="showcase__cats">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/categories/${c.slug}`} className="chip sc-chip cat-scope" data-category={c.slug} style={categoryStyle(c)} data-testid={`category-card-${c.slug}`}>
              {tx(c.name)}
            </Link>
          ))}
        </div>
      </div>
      <div className="showcase__cols">
        {cols.map((col, ci) => (
          <div key={ci} className="sc-col" data-dir={ci % 2 ? "down" : "up"} style={{ ["--c" as string]: ci, ["--k" as string]: DEPTH[ci] }}>
            <div className="sc-col__track">
              {col.map((item, ri) => card(item, ri, 0))}
              {col.map((item, ri) => card(item, ri, 1))}
            </div>
          </div>
        ))}
      </div>
      <div className="showcase__foot">
        <span className="showcase__word">ATELIER</span>
        <p>{t("cat.showcaseNote")}</p>
      </div>
      <BorderLight duration={12} />
    </section>
  );
}
