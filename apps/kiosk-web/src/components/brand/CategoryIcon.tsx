import type { CategorySlug } from "@/types/catalog";

/** Simple line icons, one per category. They inherit currentColor. */
const PATHS: Record<CategorySlug, React.ReactNode> = {
  jewelry: (
    <>
      <path d="M17 13h14l5 6-12 15L12 19z" />
      <path d="M12 19h24M20 13l-3 6 7 15 7-15-3-6" />
    </>
  ),
  automotive: (
    <>
      <path d="M6 30v-5l4-8c.7-1.3 2-2 3.4-2h21.2c1.4 0 2.7.7 3.4 2l4 8v5" />
      <path d="M4 30h40v4a2 2 0 0 1-2 2h-3M9 36H6a2 2 0 0 1-2-2v-4M17 36h14M10 23h28" />
      <circle cx="13" cy="36" r="4" />
      <circle cx="35" cy="36" r="4" />
    </>
  ),
  "food-grocery": (
    <>
      <path d="M8 22h32a16 16 0 0 1-32 0z" />
      <path d="M6 22h36M18 16c0-3 3-3 3-6M25 16c0-3 3-3 3-6" />
    </>
  ),
  fashion: (
    <>
      <path d="M24 12a3.5 3.5 0 1 1 3.5 3.5c-1.6 0-3.5 1-3.5 3v1" />
      <path d="M24 19.5 6 33a2 2 0 0 0 1.2 3.6h33.6A2 2 0 0 0 42 33z" />
    </>
  ),
  footwear: (
    <>
      <path d="M5 33V17c0-1.1.9-2 2-2h6l3 5h4l4-3 4 6c3 4 8 4.5 12 6 2 .8 3 2.2 3 4v2H5z" />
      <path d="M5 33h38M15 23l3-2M19 27l3-2" />
    </>
  ),
  lifestyle: (
    <>
      <rect x="14" y="6" width="20" height="36" rx="4" />
      <path d="M21 10h6M22 37h4" />
    </>
  ),
};

export function CategoryIcon({ slug, className }: { slug: CategorySlug; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[slug]}
    </svg>
  );
}
