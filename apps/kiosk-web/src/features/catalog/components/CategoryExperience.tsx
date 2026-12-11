"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CategorySlug, Product } from "@/types/catalog";
import { CATEGORIES, getCategory } from "../categories";
import { getProductsByCategory, priceFor } from "../products";
import { getPublishedAsset } from "../assets";
import { categoryStyle } from "../categoryStyle";
import { PriceNote } from "./PriceNote";
import { useT } from "@/i18n/useT";
import { useSwipe } from "@/features/gesture/useSwipe";
import { useCart } from "@/stores/cart";
import { usePreferences, type ThemeMode } from "@/stores/preferences";
import { LazyProductViewer } from "@/features/viewer/components/LazyProductViewer";
import { ProductThumbnail } from "@/features/viewer/components/ProductThumbnail";

/** The colour a product is "dressed" in on the stage: its own body colour, else its first variation's. */
function signature(p: Product, fallback: string): string {
  const hex = p.colors?.[0]?.hex ?? p.variants[0]?.color ?? fallback;
  return luminance(hex) < 0.05 ? fallback : hex;
}
function luminance(hex: string): number {
  const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
const inkOn = (hex: string) => (luminance(hex) > 0.4 ? "#0b0d0a" : "#ffffff");
/** Background glow for a chosen body colour; very dark colours are lifted so the glow stays visible. */
function glowFor(hex: string): string {
  const l = luminance(hex);
  if (l >= 0.035) return hex;
  return `color-mix(in srgb, ${hex} 45%, #9aa3ad)`;
}

/**
 * A picked body colour becomes the page's accent: Add to Cart takes exactly
 * that colour, its label a matching deep shade (light colours) or pale tint
 * (dark colours). Accent text and outlines stay readable: near-black is
 * lifted on Night and near-white deepened on Light.
 */
function accentVars(hex: string, theme: ThemeMode): Record<string, string> {
  const l = luminance(hex);
  const ink = l > 0.36 ? `color-mix(in srgb, ${hex} 16%, #070807)` : `color-mix(in srgb, ${hex} 14%, #ffffff)`;
  let line = hex;
  let lineInk = ink;
  if (theme === "night" && l < 0.03) { line = `color-mix(in srgb, ${hex} 30%, #d7dcd4)`; lineInk = "#0b0d0a"; }
  if (theme === "light" && l > 0.7) { line = `color-mix(in srgb, ${hex} 25%, #2f352e)`; lineInk = "#ffffff"; }
  return { "--cat-accent": line, "--cat-accent-text": lineInk, "--buy-bg": hex, "--buy-ink": ink, "--glow": glowFor(hex) };
}

/** Mix two sRGB hex colours (t = share of b). */
function mixHex(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0")}`;
}
/** Floor ring in the picked colour, lifted or deepened only where it would vanish into the page. */
function ringFor(hex: string, theme: ThemeMode): string {
  const l = luminance(hex);
  if (theme === "night" && l < 0.03) return mixHex(hex, "#d7dcd4", 0.7);
  if (theme === "light" && l > 0.7) return mixHex(hex, "#2f352e", 0.6);
  return hex;
}

const SWEEP_IN = 560;
const SWEEP_OUT = 620;
type Sweep = { product: Product; color: string; dir: 1 | -1; phase: "in" | "out" };

/**
 * One category page: 3D viewer (left), product information (right) and the
 * product selector (bottom). Selecting a product updates the model and every
 * piece of information together. Changing product plays a horizontal colour
 * sweep: the next product's colour panel slides across the stage, the
 * product swaps behind it, and the panel slides away.
 */
export function CategoryExperience({ slug }: { slug: CategorySlug }) {
  const category = getCategory(slug)!;
  const products = useMemo(() => getProductsByCategory(slug), [slug]);
  const { t, tx, money } = useT();
  const add = useCart((s) => s.add);

  const [index, setIndex] = useState(0);
  const [variants, setVariants] = useState<Record<string, string>>({});
  const [colors, setColors] = useState<Record<string, string>>({});
  const [sweep, setSweep] = useState<Sweep | null>(null);
  const [dir, setDir] = useState<1 | -1>(1);
  const timers = useRef<number[]>([]);
  const viewerWrap = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  const [toast, setToast] = useState(false);
  const [pulse, setPulse] = useState(0);

  const product = products[index];
  const nextProduct = products[(index + 1) % products.length];
  const variantId = variants[product.id] ?? product.variants[0].id;
  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const price = priceFor(product, variantId);
  const asset = getPublishedAsset(product.id);
  const palette = asset?.recolor ? product.colors : undefined;
  const colorId = palette ? (colors[product.id] ?? palette[0].id) : undefined;
  const colour = palette?.find((c) => c.id === colorId) ?? palette?.[0];
  const bodyColor = palette && colour && colour.id !== palette[0].id ? colour.hex : null;
  const nextColor = signature(nextProduct, category.theme.accent);
  // Once a colour is picked, the background glow and every accent take that colour.
  const theme = usePreferences((s) => s.theme);
  const picked = palette && colour && colors[product.id] ? colour.hex : undefined;
  const pickVars = picked ? accentVars(picked, theme) : undefined;

  const catIdx = CATEGORIES.findIndex((c) => c.slug === slug);
  const prevCat = CATEGORIES[(catIdx - 1 + CATEGORIES.length) % CATEGORIES.length];
  const nextCat = CATEGORIES[(catIdx + 1) % CATEGORIES.length];

  const goTo = (target: number, d: 1 | -1) => {
    const next = (target + products.length) % products.length;
    // Ignore input only while the panel is covering the stage; once it is
    // leaving, a new choice starts a fresh sweep straight away.
    if (next === index || sweep?.phase === "in") return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setDir(d);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIndex(next);
      return;
    }
    const incoming = products[next];
    setSweep({ product: incoming, color: signature(incoming, category.theme.accent), dir: d, phase: "in" });
    timers.current.push(
      window.setTimeout(() => {
        setIndex(next);
        setSweep((sw) => (sw ? { ...sw, phase: "out" } : sw));
      }, SWEEP_IN),
      window.setTimeout(() => setSweep(null), SWEEP_IN + SWEEP_OUT),
    );
  };
  const go = (delta: 1 | -1) => goTo(index + delta, delta);
  useSwipe((d) => go(d === "left" ? 1 : -1));

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Opened from a product card (/categories/<slug>?p=<id>): start on that product.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("p");
    const i = products.findIndex((p) => p.id === id);
    if (i > 0) setIndex(i);
  }, [products]);

  // The model slides in from the side the sweep left from.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const el = viewerWrap.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate(
      [
        { transform: `translateX(${dir * 9}%) scale(0.96)`, opacity: 0, filter: "blur(10px)" },
        { transform: "none", opacity: 1, filter: "blur(0)" },
      ],
      { duration: 900, delay: 80, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" },
    );
  }, [product.id, dir]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(false), 2200);
    return () => clearTimeout(id);
  }, [toast]);

  const addToCart = () => {
    add({ productId: product.id, variantId, colorId: colour?.id, unitPrice: price });
    setToast(true);
    setPulse((p) => p + 1);
  };

  return (
    <div className="cat-scope" data-category={slug} data-tinted={pickVars ? "" : undefined} style={{ ...categoryStyle(category), ...pickVars }}>
      <div className="cat-page">
        <span className="cat-grain" aria-hidden />
        <div className="cat-layout">
          <section className="cat-stage reveal" style={{ ["--i" as string]: 0 }} aria-label={tx(product.name)}>
            <div className="cat-topbar">
              <Link href="/categories" className="chip">← {t("cat.all")}</Link>
              <Link href={`/categories/${prevCat.slug}`} className="chip" aria-label={t("cat.prev")}>‹ {tx(prevCat.name)}</Link>
              <Link href={`/categories/${nextCat.slug}`} className="chip" aria-label={t("cat.next")}>{tx(nextCat.name)} ›</Link>
            </div>
            <div className="stage-index">
              <span className="stage-index__num">{String(index + 1).padStart(2, "0")} / {String(products.length).padStart(2, "0")}</span>
              <span className="meta">{tx(category.name)} · {tx(category.tagline)}</span>
            </div>
            <h2 className="stage-headline" key={`h-${product.id}`} data-dir={dir} aria-hidden>
              {product.brand && <span className="stage-headline__brand">{product.brand}</span>}
              {tx(product.name).replace(product.brand ? `${product.brand} ` : "", "")}
            </h2>
            <div className="stage-viewer" ref={viewerWrap}>
              <LazyProductViewer
                model={product.model}
                asset={asset}
                color={variant.color}
                accent={category.theme.accent}
                modelKey={product.id}
                label={tx(product.name)}
                bodyColor={bodyColor}
                ringColor={picked ? ringFor(picked, theme) : null}
              />
            </div>
            <div className="stage-pager">
              <button type="button" className="stage-pager__btn" onClick={() => go(-1)} aria-label={t("common.previous")}>←</button>
              <div className="stage-pager__dots" role="presentation">
                {products.map((p, i) => (
                  <button key={p.id} type="button" className="stage-pager__dot" aria-current={i === index} aria-label={tx(p.name)} tabIndex={-1} onClick={() => goTo(i, i < index ? -1 : 1)} />
                ))}
              </div>
              <button type="button" className="stage-pager__btn" onClick={() => go(1)} aria-label={t("common.next")}>→</button>
            </div>
            <button
              type="button"
              className="stage-next"
              key={`n-${nextProduct.id}`}
              onClick={() => go(1)}
              aria-label={`${t("common.next")}: ${tx(nextProduct.name)}`}
              style={{ ["--next-c" as string]: nextColor, ["--next-ink" as string]: inkOn(nextColor) }}
            >
              <span className="stage-next__thumb" aria-hidden>
                <ProductThumbnail product={nextProduct} accent={nextColor} size={320} />
              </span>
              <span className="stage-next__label" aria-hidden>
                {t("common.next")} · {String(((index + 1) % products.length) + 1).padStart(2, "0")}
              </span>
            </button>
            {sweep && (
              <div
                key={sweep.product.id}
                className="stage-sweep"
                data-phase={sweep.phase}
                data-dir={sweep.dir}
                style={{ ["--sweep-c" as string]: sweep.color, color: inkOn(sweep.color) }}
                aria-hidden
              >
                <span className="stage-sweep__thumb">
                  <ProductThumbnail product={sweep.product} accent={sweep.color} size={560} />
                </span>
                <span className="stage-sweep__name">{tx(sweep.product.name)}</span>
              </div>
            )}
          </section>

          <aside className="cat-info reveal" style={{ ["--i" as string]: 2 }} aria-live="polite" data-testid="product-info">
            <div className="cat-info__body" key={product.id}>
            <div>
              <div className="eyebrow">
                {product.brand ? `${product.brand} · ` : ""}{product.sku}
                {product.isNew && <> · {t("product.new")}</>}
              </div>
              <h1 data-testid="product-name">{tx(product.name)}</h1>
            </div>
            <div className="cat-info__price" data-testid="product-price">{money(price)}</div>
            <PriceNote product={product} />
            <span className="stock" data-stock={product.stock}>
              {t(`product.${product.stock}`)}
              {product.stock !== "out_of_stock" && ` · ${product.stockQty}`}
            </span>
            <p className="cat-info__desc">{tx(product.description)}</p>

            {(product.variants.length > 1 || !palette) && (
            <div>
              <h3>{t("product.variants")}: {tx(variant.name)}</h3>
              <div className="variant-row" role="radiogroup" aria-label={t("product.variants")}>
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    role="radio"
                    aria-checked={v.id === variantId}
                    className="variant"
                    onClick={() => setVariants((s) => ({ ...s, [product.id]: v.id }))}
                  >
                    <span className="variant__swatch" style={{ background: picked ?? v.color }} />
                    {tx(v.name)}
                  </button>
                ))}
              </div>
            </div>
            )}

            {palette && colour && (
              <div>
                <h3>
                  {t("product.color")}: {tx(colour.name)}
                  {colour.id === palette[0].id && <span className="color-row__orig"> · {t("product.colorOriginal")}</span>}
                </h3>
                <div className="variant-row color-row" role="radiogroup" aria-label={t("product.color")}>
                  {palette.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={c.id === colour.id}
                      aria-label={tx(c.name)}
                      title={tx(c.name)}
                      className="color-swatch"
                      style={{ ["--sw" as string]: c.hex }}
                      onClick={() => setColors((s) => ({ ...s, [product.id]: c.id }))}
                      data-testid={`color-${c.id}`}
                    />
                  ))}
                </div>
                <p className="color-row__note">{t("product.colorNote")}</p>
              </div>
            )}

            <div>
              <h3>{t("product.specs")}</h3>
              <dl className="spec-list">
                {product.specs.map((s) => (
                  <div key={s.label.en} style={{ display: "contents" }}>
                    <dt>{tx(s.label)}</dt>
                    <dd>{tx(s.value)}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div>
              <h3>{t("product.features")}</h3>
              <ul className="feature-list">
                {product.features.map((f) => <li key={f.en}>{tx(f)}</li>)}
              </ul>
            </div>

            </div>

            <button
              key={pulse}
              type="button"
              className={`add-to-cart ${pulse ? "is-added" : ""}`}
              onClick={addToCart}
              disabled={product.stock === "out_of_stock"}
              data-testid="add-to-cart"
            >
              {product.stock === "out_of_stock" ? t("product.out_of_stock") : `${t("product.addToCart")} · ${money(price)}`}
            </button>
          </aside>

          <nav className="cat-selector reveal" style={{ ["--i" as string]: 4 }} aria-label={t("cat.selector")}>
            <button type="button" className="cat-selector__nav" onClick={() => go(-1)} aria-label={t("common.previous")}>‹</button>
            <ol role="tablist" style={{ ["--count" as string]: products.length }}>
              {products.map((p, i) => (
                <li key={p.id}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={i === index}
                    className="product-tile"
                    onClick={() => goTo(i, i < index ? -1 : 1)}
                    data-testid={`product-tile-${p.id}`}
                  >
                    <ProductThumbnail product={p} accent={category.theme.accent} size={168} />
                    <span>
                      <span className="product-tile__name">{tx(p.name)}</span>
                      <span className="product-tile__price" style={{ display: "block" }}>{money(p.price)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" className="cat-selector__nav" onClick={() => go(1)} aria-label={t("common.next")}>›</button>
          </nav>
        </div>
      </div>
      {toast && <div className="toast" role="status">✓ {t("product.added")}: {tx(product.name)}</div>}
    </div>
  );
}
