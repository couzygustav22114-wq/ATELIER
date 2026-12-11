"use client";
import { useEffect, useState } from "react";
import type { ProceduralKind } from "@/types/catalog";
import { renderThumbnail } from "../scene/thumbnails";
import { hasWebGL } from "../utilities/webgl";

/** A still image rendered from the product's 3D model (or its product photo when one exists). */
export function ModelThumbnail({ kind, assetUrl, color, accent, image, alt, size = 320, className }: {
  kind: ProceduralKind;
  assetUrl?: string;
  color: string;
  accent: string;
  image?: string;
  alt: string;
  size?: number;
  className?: string;
}) {
  const [src, setSrc] = useState<string | null>(image ?? null);
  useEffect(() => {
    if (image || !hasWebGL()) return;
    let alive = true;
    renderThumbnail(kind, color, accent, size, assetUrl).then((url) => alive && setSrc(url || null));
    return () => {
      alive = false;
    };
  }, [kind, assetUrl, color, accent, image, size]);
  return (
    <span className={`thumb ${className ?? ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt={alt} draggable={false} /> : <span className="thumb__placeholder" aria-hidden />}
    </span>
  );
}
