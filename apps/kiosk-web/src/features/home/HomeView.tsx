"use client";
import Link from "next/link";
import { CATEGORIES } from "@/features/catalog/categories";
import { PRODUCTS } from "@/features/catalog/products";
import { categoryStyle } from "@/features/catalog/categoryStyle";
import { getPublishedAsset } from "@/features/catalog/assets";
import { useT } from "@/i18n/useT";
import { useGestureUi } from "@/stores/gesture";
import { LazyProductViewer } from "@/features/viewer/components/LazyProductViewer";
import { CategoryIcon } from "@/components/brand/CategoryIcon";
import { BorderLight } from "@/components/ui/BorderLight";

const HERO = PRODUCTS.find((p) => p.id === "au-mercedes-amg-g63")!;

export function HomeView() {
  const { t, tx, money } = useT();
  const status = useGestureUi((s) => s.status);

  return (
    <div className="page">
      <section className="hero">
        <div>
          <h1 className="h-display hero__title" aria-label="ATELIER">
            {"ATELIER".split("").map((c, i) => (
              <span key={i} className="ch" style={{ ["--i" as string]: i }} aria-hidden>{c}</span>
            ))}
            <span className="ch ch--dot" style={{ ["--i" as string]: 7 }} aria-hidden>.</span>
          </h1>
          <p className="hero__tag reveal" style={{ ["--i" as string]: 3 }}>{t("home.tagline")}</p>
          <p className="lead reveal" style={{ ["--i" as string]: 4 }}>{t("home.intro")}</p>
          <div className="hero__actions reveal" style={{ ["--i" as string]: 5 }}>
            <Link href="/categories" className="btn btn-primary">{t("home.cta")} →</Link>
            <Link href="/showroom" className="btn btn-ghost">{t("home.cta2")}</Link>
          </div>
          <div className="card status-card reveal" style={{ ["--i" as string]: 6 }}>
            <span className="status-dot" data-status={status} />
            <span>{t("gesture.hint")}</span>
          </div>
        </div>
        <div className="hero__stage reveal-fade" style={{ ["--i" as string]: 2 }}>
          <div className="hero__glass" aria-hidden>
            <span className="hero__glass-sheen" />
          </div>
          <LazyProductViewer model={HERO.model} asset={getPublishedAsset(HERO.id)} color={HERO.variants[0].color} accent="#A7F000" modelKey={HERO.id} label={tx(HERO.name)} showControls={false} />
          <ul className="callouts" aria-hidden>
            {HERO.specs.slice(0, 3).map((sp, i) => (
              <li key={sp.label.en} className="callout" style={{ ["--i" as string]: i, ["--x" as string]: ["4%", "60%", "6%"][i], ["--y" as string]: ["14%", "10%", "68%"][i], ["--len" as string]: ["70px", "48px", "90px"][i] }}>
                <span className="callout__dot" />
                <span className="callout__line" />
                <span className="callout__label lg">
                  <small>{tx(sp.label)}</small>
                  {tx(sp.value)}
                </span>
              </li>
            ))}
          </ul>
          <Link href={`/categories/${HERO.category}`} className="best-card">
            <span className="meta best-card__k">{t("home.featured")}</span>
            <span className="best-card__name">{tx(HERO.name)}</span>
            <span className="best-card__price">{money(HERO.price)}</span>
            <span className="best-card__go" aria-hidden>→</span>
          </Link>
          <BorderLight duration={10} delay={-3} />
        </div>
      </section>

      <section className="section reveal" style={{ ["--i" as string]: 7 }}>
        <h2>{t("home.featuredCats")}</h2>
        <div className="grid-3">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/categories/${c.slug}`} className="card product-card cat-scope cat-link" data-category={c.slug} style={{ ...categoryStyle(c), gridTemplateColumns: "88px 1fr", alignItems: "center" }}>
              <span className="cat-link__icon"><CategoryIcon slug={c.slug} /></span>
              <span>
                <span className="product-card__name" style={{ display: "block", fontSize: 22 }}>{tx(c.name)}</span>
                <span className="product-card__meta">{tx(c.tagline)}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>{t("home.why")}</h2>
        <div className="grid-3">
          {(["1", "2", "3"] as const).map((n) => (
            <div key={n} className="card info-card">
              <h3>{t(`home.why${n}t`)}</h3>
              <p>{t(`home.why${n}`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section card info-card">
        <h2 style={{ marginBottom: 12 }}>{t("home.tech")}</h2>
        <p className="lead" style={{ maxWidth: "80ch" }}>{t("home.techBody")}</p>
        <p style={{ marginTop: 18 }}><Link href="/how-it-works" className="btn btn-ghost">{t("nav.how")} →</Link></p>
      </section>

      <section className="section">
        <p className="lead">{t("home.help")} <Link href="/help" style={{ color: "var(--accent-strong)", fontWeight: 700 }}>{t("nav.help")} →</Link></p>
      </section>
    </div>
  );
}
