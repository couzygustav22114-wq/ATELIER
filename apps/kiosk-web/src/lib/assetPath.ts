/**
 * Where the site is served from: "" at a domain root (pnpm dev, a kiosk), or
 * "/<repo>" when GitHub Pages serves it from a project path. Next.js adds it
 * to links and its own files; files in public/ that code loads by URL go
 * through assetPath().
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** A public/ file URL that works under the base path, e.g. assetPath("/models/a.glb"). */
export function assetPath(path: string): string {
  return BASE_PATH + path;
}
