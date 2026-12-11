// Copies runtime decoders into public/ so the kiosk works fully offline
// (no CDN): the MediaPipe WASM runtime, plus Three.js Draco and KTX2 (Basis)
// decoders. Runs automatically before `dev` and `build`.
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const copies = [
  ["node_modules/@mediapipe/tasks-vision/wasm", "public/mediapipe/wasm"],
  ["node_modules/three/examples/jsm/libs/draco/gltf", "public/decoders/draco"],
  ["node_modules/three/examples/jsm/libs/basis", "public/decoders/basis"],
];
for (const [from, to] of copies) {
  const src = join(root, from);
  if (!existsSync(src)) {
    console.warn(`[atelier] ${from} not found; skipping`);
    continue;
  }
  mkdirSync(join(root, to), { recursive: true });
  cpSync(src, join(root, to), { recursive: true });
}
console.log("[atelier] runtime decoders copied to public/");
