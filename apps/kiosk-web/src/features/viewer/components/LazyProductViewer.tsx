"use client";
import dynamic from "next/dynamic";
import { useEffect, useState, type ComponentProps } from "react";
import type ProductViewerType from "./ProductViewer";

const placeholder = (
  <div className="viewer">
    <div className="viewer__loading"><span className="viewer__spinner" /></div>
  </div>
);

/** Three.js is loaded only on pages that show a viewer, and only in the browser. */
const ProductViewer = dynamic(() => import("./ProductViewer"), { ssr: false, loading: () => placeholder });

/**
 * True once the opening sequence has handed over (html[data-intro-stage] is
 * gone; it is "orb" then "logo" while the intro plays). Loading three.js and
 * a model blocks the main thread for a second or more, which made the ring
 * and the logo glitch stutter, so viewers load while the overlay fades out.
 */
export function useAfterIntro() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    let idle = 0;
    // After a menu change, let the new page paint and start its entrance first.
    const go = () => {
      const ric = window.requestIdleCallback;
      idle = ric ? ric(() => setReady(true), { timeout: 300 }) : window.setTimeout(() => setReady(true), 120);
    };
    const cancel = () => (window.cancelIdleCallback ? window.cancelIdleCallback(idle) : clearTimeout(idle));
    if (root.dataset.introStage === undefined) {
      go();
      return cancel;
    }
    const mo = new MutationObserver(() => {
      if (root.dataset.introStage === undefined) {
        mo.disconnect();
        go();
      }
    });
    mo.observe(root, { attributes: true, attributeFilter: ["data-intro-stage"] });
    return () => {
      mo.disconnect();
      cancel();
    };
  }, []);
  return ready;
}

export function LazyProductViewer(props: ComponentProps<typeof ProductViewerType>) {
  return useAfterIntro() ? <ProductViewer {...props} /> : placeholder;
}
