import type { LocalizedText } from "@/types/catalog";

/**
 * 3D Showroom spaces. University Rooms and Interior are walkable: every .glb / .gltf
 * file placed in showroom-models/<slug>/ at the repository root becomes a
 * scene of that space (listed and served by the server on each visit, so a
 * new file shows up after a page refresh). Event and Show & Concert are not
 * open yet and only say "Coming soon".
 *
 * Optional per-file settings go in SCENE_SETTINGS, keyed "<slug>/<file name>".
 * This registry stands in for the asset table of the admin module.
 */
export type SpaceSlug = "university-rooms" | "interior" | "event" | "concert";
export type WalkableSlug = "university-rooms" | "interior";

export interface ShowroomSpace {
  slug: SpaceSlug;
  name: LocalizedText;
  tagline: LocalizedText;
  /** open: walkable 3D space; soon: "Coming soon" page only. */
  status: "open" | "soon";
  accent: string;
  /** Darker partner colour for card art and gradients. */
  deep: string;
}

const L = (en: string, mn: string): LocalizedText => ({ en, mn });

export const SPACES: ShowroomSpace[] = [
  { slug: "university-rooms", name: L("University Rooms", "Их сургуулийн өрөө"), tagline: L("Walk through the rooms", "Өрөөнүүдээр алхан үзээрэй"), status: "open", accent: "#8db8e6", deep: "#10233a" },
  { slug: "interior", name: L("Interior", "Интерьер"), tagline: L("Step inside the rooms", "Өрөө тасалгаагаар зочлоорой"), status: "open", accent: "#8fc7b0", deep: "#123329" },
  { slug: "event", name: L("Event", "Арга хэмжээ"), tagline: L("Coming soon", "Тун удахгүй"), status: "soon", accent: "#a98bff", deep: "#1e1440" },
  { slug: "concert", name: L("Show & Concert", "Шоу & Концерт"), tagline: L("Coming soon", "Тун удахгүй"), status: "soon", accent: "#ff6b9a", deep: "#3d0f22" },
];

export const getSpace = (slug: string) => SPACES.find((s) => s.slug === slug);

/** Old addresses that now live under another name (Museum became University Rooms). */
export const MOVED_SPACES: Record<string, SpaceSlug> = { museum: "university-rooms" };

/** A walkable scene: one GLB file of a space. Lengths are in metres. */
export interface SceneAsset {
  /** "<slug>/<file name>" */
  id: string;
  url: string;
  name: LocalizedText;
  /** Model units → metres. Left out: guessed from the model's size (cm and mm are detected). */
  scale?: number;
  /** Start position [x, z] in metres (after scaling) and view direction in degrees. Left out: the most open spot. */
  spawn?: [number, number];
  yawDeg?: number;
  /** Floor height in metres, when the automatic floor detection picks the wrong level. */
  floorY?: number;
  /** Eye height above the floor, default 1.6 m. */
  eyeHeight?: number;
  /** Mesh, node or material names (or parts of them) that do not count as walls or floor, e.g. ["sky"]. */
  ignore?: string[];
}

export type SceneSettings = Partial<Omit<SceneAsset, "id" | "url">>;

/** Per-file settings, e.g. "university-rooms/lab.glb": { name: { en: "Lab", mn: "Лаборатори" }, scale: 0.01 }. */
export const SCENE_SETTINGS: Record<string, SceneSettings> = {
  "university-rooms/charite_university_hospital_-_operating_room.glb": { name: L("Charité operating room", "Charité хагалгааны өрөө") },
};
