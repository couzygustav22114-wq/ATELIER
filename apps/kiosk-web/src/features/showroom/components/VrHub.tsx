"use client";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { useT } from "@/i18n/useT";
import { SPACES } from "../spaces";
import { vrSupported } from "../vr";
import { CardPhoto } from "./CardPhoto";

/**
 * "View in VR" (showroom menu): which spaces can be visited with a headset,
 * whether this browser has one, and how to set it up.
 */
export function VrHub() {
  const { t, tx } = useT();
  const [vr, setVr] = useState<"checking" | "yes" | "no">("checking");
  useEffect(() => {
    let live = true;
    void vrSupported().then((ok) => live && setVr(ok ? "yes" : "no"));
    return () => {
      live = false;
    };
  }, []);
  const open = SPACES.filter((s) => s.status === "open");

  return (
    <section className="sr-vr" data-testid="vr-hub">
      <Link href="/showroom" className="sr-back">
        <span aria-hidden>←</span> {t("nav.showroom")}
      </Link>
      <header className="sr-vr__head">
        <p className="eyebrow">VR</p>
        <h1 className="h-display">{t("vr.title")}</h1>
        <p className="sr-vr__intro">{t("vr.intro")}</p>
        <p className="sr-vr__status" data-vr={vr} data-testid="vr-status">
          <i aria-hidden /> {vr === "yes" ? t("vr.ready") : vr === "no" ? t("vr.none") : t("vr.checking")}
        </p>
      </header>

      <h2 className="sr-vr__h2">{t("vr.spaces")}</h2>
      <div className="sr-vr__grid">
        {open.map((s) => (
          <Link
            key={s.slug}
            href={`/showroom/${s.slug}?vr=1`}
            className="lg sr-vr__card"
            style={{ ["--acc" as string]: s.accent } as CSSProperties}
            data-testid={`vr-space-${s.slug}`}
          >
            <span className="sr-vr__photo">
              <CardPhoto space={s.slug} variant={0} />
            </span>
            <span className="sr-vr__name">{tx(s.name)}</span>
            <span className="sr-vr__go">{t("vr.enter")} →</span>
          </Link>
        ))}
      </div>

      <h2 className="sr-vr__h2">{t("vr.howTitle")}</h2>
      <ol className="sr-vr__steps">
        <li>{t("vr.howPc")}</li>
        <li>{t("vr.howQuest")}</li>
        <li>{t("vr.howControls")}</li>
      </ol>
    </section>
  );
}
