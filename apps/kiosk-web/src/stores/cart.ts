"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface CartItem {
  productId: string;
  variantId: string;
  /** Body colour chosen in the 3D preview, when the product offers colours. */
  colorId?: string;
  quantity: number;
  /** Price shown when added. Display only: the server re-prices at checkout. */
  unitPrice: number;
}

interface CartState {
  items: CartItem[];
  lastAddedAt: number;
  add: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

const MAX_QTY = 10;
/** One cart line per product + variation + colour. */
export const lineKey = (i: Pick<CartItem, "productId" | "variantId" | "colorId">) => `${i.productId}|${i.variantId}|${i.colorId ?? ""}`;

/**
 * Kiosk cart. Stored in sessionStorage (not localStorage) and cleared by the
 * idle-reset so the next customer never sees a previous customer's cart.
 */
export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      lastAddedAt: 0,
      add: (item, quantity = 1) => {
        const items = get().items;
        const key = lineKey(item);
        const existing = items.find((i) => lineKey(i) === key);
        set({
          lastAddedAt: Date.now(),
          items: existing
            ? items.map((i) =>
                lineKey(i) === key
                  ? { ...i, quantity: Math.min(MAX_QTY, i.quantity + quantity) }
                  : i,
              )
            : [...items, { ...item, quantity: Math.min(MAX_QTY, quantity) }],
        });
      },
      setQuantity: (key, quantity) =>
        set({
          items: get()
            .items.map((i) => (lineKey(i) === key ? { ...i, quantity: Math.min(MAX_QTY, quantity) } : i))
            .filter((i) => i.quantity > 0),
        }),
      remove: (key) => set({ items: get().items.filter((i) => lineKey(i) !== key) }),
      clear: () => set({ items: [] }),
    }),
    { name: "atelier-cart", storage: createJSONStorage(() => sessionStorage) },
  ),
);

export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity, 0);
export const cartTotal = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity * i.unitPrice, 0);
