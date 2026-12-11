"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/stores/cart";
import { getGestureEngine } from "@/features/gesture/controller/GestureEngine";

const IDLE_MS = Number(process.env.NEXT_PUBLIC_KIOSK_IDLE_MS ?? 180_000);

/**
 * Privacy reset: after a period with no hand, pointer or key activity the
 * cart is cleared and the kiosk returns home, so the next visitor never sees
 * the previous visitor's session.
 */
export function KioskSession() {
  const router = useRouter();
  useEffect(() => {
    let timer = 0;
    const reset = () => {
      useCart.getState().clear();
      sessionStorage.clear();
      router.push("/");
      window.scrollTo({ top: 0 });
    };
    const bump = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(reset, IDLE_MS);
    };
    const off = getGestureEngine().on((e) => {
      if (e.type === "hands" && e.count > 0) bump();
    });
    const events = ["pointerdown", "keydown", "wheel"] as const;
    events.forEach((ev) => window.addEventListener(ev, bump, { passive: true }));
    bump();
    return () => {
      off();
      window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, bump));
    };
  }, [router]);
  return null;
}
