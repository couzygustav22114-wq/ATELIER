"use client";

import { useEffect, useRef, useState } from "react";
import type { SpaceSlug } from "../spaces";
import { CardArt } from "./CardArt";
import { assetPath } from "@/lib/assetPath";

/** Photos per space in public/showroom/cards/<slug>-<n>.webp (free-licence stock photos, see sources.txt there). */
const PHOTOS = 3;

/**
 * A ring card face: a real photo of the space's kind of place. Falls back to
 * the drawn card if the photo is missing.
 */
export function CardPhoto({ space, variant }: { space: SpaceSlug; variant: number }) {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // An error before hydration never reaches onError: check once mounted.
  useEffect(() => {
    const el = img.current;
    if (el?.complete && el.naturalWidth === 0) setFailed(true);
  }, []);
  if (failed) return <CardArt space={space} variant={variant} />;
  return (
    <img
      ref={img}
      className="sr-art sr-art--photo"
      src={assetPath(`/showroom/cards/${space}-${(variant % PHOTOS) + 1}.webp`)}
      alt=""
      draggable={false}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
