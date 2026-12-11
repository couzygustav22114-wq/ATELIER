import { LOGO_PATH, LOGO_VIEWBOX } from "./logoPath";

/** The official ATELIER monogram. Inherits colour from `currentColor`. */
export function BrandLogo({ className, title }: { className?: string; title?: string }) {
  return (
    <svg className={className} viewBox={LOGO_VIEWBOX} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} focusable="false">
      {title && <title>{title}</title>}
      <path d={LOGO_PATH} fill="currentColor" fillRule="evenodd" clipRule="evenodd" />
    </svg>
  );
}

/** Circular badge: the monogram inside slowly rotating text (editorial corner mark). */
export function BrandSeal({ text = "ATELIER · TOUCHLESS · 3D SHOPPING · ", className }: { text?: string; className?: string }) {
  return (
    <span className={`seal ${className ?? ""}`} aria-hidden>
      <svg viewBox="0 0 120 120" className="seal__ring">
        <defs>
          <path id="seal-circle" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
        </defs>
        <text>
          <textPath href="#seal-circle" textLength="288">{text}</textPath>
        </text>
      </svg>
      <BrandLogo className="seal__mark" />
    </span>
  );
}
