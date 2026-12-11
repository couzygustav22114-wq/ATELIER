"use client";
import type { ReactNode } from "react";
import type { PageContent } from "@/i18n/pages";
import { useT } from "@/i18n/useT";
import { FillText, RevealScope, RevealWords } from "@/components/motion/TextMotion";

/**
 * Text page (About, Help, How it works, Showroom). Headings fill in letter by
 * letter and paragraphs rise word by word as they scroll into view.
 */
export function ContentPage({ content, children, footer }: { content: PageContent; children?: ReactNode; footer?: ReactNode }) {
  const { t, tx, locale } = useT();
  return (
    <RevealScope className="page content-page" key={locale}>
      <p className="eyebrow fx-eyebrow" data-reveal>{tx(content.eyebrow)}</p>
      <FillText as="h1" text={tx(content.title)} className="h-display" style={{ fontSize: "clamp(48px, 5vw, 96px)" }} />
      <RevealWords text={tx(content.intro)} className="lead" />
      {children}
      <div className="prose">
        {content.sections.map((s) => (
          <section key={s.heading.en}>
            <FillText text={tx(s.heading)} />
            {s.body.map((b) => <RevealWords key={b.en} text={tx(b)} />)}
          </section>
        ))}
        {content.faq && (
          <section className="faq">
            <FillText text={t("help.faq")} />
            {content.faq.map((f, i) => (
              <details key={f.q.en} className="card fx-rise" data-reveal style={{ ["--i" as string]: i }}>
                <summary>{tx(f.q)}</summary>
                <p>{tx(f.a)}</p>
              </details>
            ))}
          </section>
        )}
      </div>
      {footer}
    </RevealScope>
  );
}
