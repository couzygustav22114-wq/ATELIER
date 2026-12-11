import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { SCENE_SETTINGS, type SceneAsset, type SpaceSlug } from "./spaces";
import publicSite from "../../../public-site.json";
import { assetPath } from "@/lib/assetPath";

/** Scenes left out of the public website (their licence does not allow sharing the file). */
const PUBLIC_EXCLUDE = new Set<string>(process.env.NEXT_PUBLIC_SITE === "pages" ? publicSite.excludeScenes : []);

/** Scene folders the owner fills: <repo>/showroom-models/<university-rooms|interior>/. */
export const SCENE_SPACES = ["university-rooms", "interior"] as const;

/** Server only: the showroom-models folder at the repository root. (The ignore
 * comments keep the build from bundling the whole project for these runtime reads.) */
export function sceneRoot(): string {
  const candidates = [path.resolve(process.cwd(), "..", "..", "showroom-models"), path.resolve(process.cwd(), "showroom-models")];
  return candidates.find((p) => existsSync(/*turbopackIgnore: true*/ p)) ?? candidates[0];
}

/** Server only: the GLB / glTF scenes in showroom-models/<slug>/ (read on every visit, no rebuild needed). */
export function listScenes(slug: SpaceSlug): SceneAsset[] {
  const dir = path.join(/*turbopackIgnore: true*/ sceneRoot(), slug);
  let files: string[] = [];
  try {
    files = readdirSync(/*turbopackIgnore: true*/ dir).filter((f) => /\.(glb|gltf)$/i.test(f) && !f.startsWith(".") && statSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ dir, f)).isFile());
  } catch {
    return [];
  }
  return files
    .filter((file) => !PUBLIC_EXCLUDE.has(`${slug}/${file}`))
    .sort((a, b) => a.localeCompare(b))
    .map((file) => {
      const id = `${slug}/${file}`;
      const raw = file.replace(/\.(glb|gltf)$/i, "").replace(/\s*\(\d+\)$/, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
      // "hintze_hall" and "APARTMENT INTERIOR" read as "Hintze Hall" and "Apartment Interior"; mixed case stays as typed.
      const title = raw === raw.toLowerCase() || raw === raw.toUpperCase() ? raw.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, sp: string, c: string) => sp + c.toUpperCase()) : raw;
      return {
        id,
        url: assetPath(`/showroom-files/${slug}/${encodeURIComponent(file)}`),
        name: { en: title, mn: title },
        ...SCENE_SETTINGS[id],
      };
    });
}
