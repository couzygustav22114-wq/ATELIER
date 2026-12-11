"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart, cartTotal, lineKey } from "@/stores/cart";
import { getProduct } from "@/features/catalog/products";
import { getCategory } from "@/features/catalog/categories";
import { useT } from "@/i18n/useT";
import { ProductThumbnail } from "@/features/viewer/components/ProductThumbnail";

export function CartView() {
  const { t, tx, money } = useT();
  const { items, setQuantity, remove, clear } = useCart();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="page" />;

  return (
    <div className="page" style={{ maxWidth: 1280 }}>
      <h1 className="h-display" style={{ fontSize: "clamp(44px, 4vw, 80px)" }}>{t("cart.title")}</h1>
      {items.length === 0 ? (
        <div className="card info-card" style={{ marginTop: 32 }}>
          <p className="lead">{t("cart.empty")}</p>
          <Link href="/categories" className="btn btn-primary" style={{ marginTop: 16 }}>{t("cart.browse")} →</Link>
        </div>
      ) : (
        <>
          <div style={{ display: "grid", gap: 14, marginTop: 32 }} data-testid="cart-items">
            {items.map((i) => {
              const p = getProduct(i.productId);
              if (!p) return null;
              const v = p.variants.find((x) => x.id === i.variantId) ?? p.variants[0];
              const colour = p.colors?.find((x) => x.id === i.colorId);
              const c = getCategory(p.category)!;
              const key = lineKey(i);
              return (
                <div key={key} className="card cart-row">
                  <ProductThumbnail product={p} color={v.color} accent={c.theme.accent} size={200} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 20 }}>{tx(p.name)}</div>
                    <div style={{ color: "var(--text-muted)", marginTop: 4 }}>{tx(c.name)} · {tx(v.name)}{colour && <> · {t("product.color")}: {tx(colour.name)}</>} · {money(i.unitPrice)}</div>
                    <button type="button" className="btn btn-ghost" style={{ minHeight: 48, marginTop: 10, fontSize: 15 }} onClick={() => remove(key)}>{t("cart.remove")}</button>
                  </div>
                  <div className="qty" aria-label={t("cart.qty")}>
                    <button type="button" aria-label={t("cart.decrease")} onClick={() => setQuantity(key, i.quantity - 1)}>−</button>
                    <output>{i.quantity}</output>
                    <button type="button" aria-label={t("cart.increase")} onClick={() => setQuantity(key, i.quantity + 1)}>+</button>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 22, minWidth: 160, textAlign: "right" }}>{money(i.unitPrice * i.quantity)}</div>
                </div>
              );
            })}
          </div>
          <div className="card info-card" style={{ marginTop: 20, display: "grid", gap: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, fontWeight: 700 }}>
              <span>{t("cart.subtotal")}</span>
              <span data-testid="cart-total">{money(cartTotal(items))}</span>
            </div>
            <p style={{ color: "var(--text-muted)", margin: 0 }}>{t("cart.checkoutSoon")}</p>
            <div style={{ display: "flex", gap: 12 }}>
              <button type="button" className="btn btn-primary" disabled>{t("cart.checkout")}</button>
              <button type="button" className="btn btn-ghost" onClick={clear}>{t("cart.clear")}</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
