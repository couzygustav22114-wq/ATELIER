"use client";
import Link from "next/link";
import type { CSSProperties } from "react";
import { useT } from "@/i18n/useT";
import { FillText, RevealScope } from "@/components/motion/TextMotion";
import { getSpace, type SpaceSlug } from "../spaces";

/** Event and Show & Concert: nothing inside yet, only "Coming soon". */
export function ComingSoon({ slug }: { slug: SpaceSlug }) {
  const space = getSpace(slug)!;
  const { t, tx, locale } = useT();
  return (
    <section className="sr-soon" style={{ ["--acc" as string]: space.accent } as CSSProperties} data-testid="coming-soon">
      <Link href="/showroom" className="sr-back">
        <span aria-hidden>←</span> {t("nav.showroom")}
      </Link>
      <RevealScope className="sr-soon__body" key={locale}>
        <p className="eyebrow sr-soon__name">{tx(space.name)}</p>
        <FillText as="h1" text={t("showroom.soon")} className="h-display sr-soon__title" />
      </RevealScope>
    </section>
  );
}
