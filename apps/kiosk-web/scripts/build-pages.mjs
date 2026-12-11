// Builds the public website: a static copy of ATELIER for GitHub Pages
// (out/ folder). Run from apps/kiosk-web: `pnpm build:pages`.
//
// The showroom scenes are served by a route in dev / `pnpm start`; a static
// host has no server, so for this build they are copied into public/ and that
// route is set aside while Next.js exports the pages.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const app = join(dirname(fileURLToPath(import.meta.url)), "..");
const scenes = join(app, "..", "..", "showroom-models");
const { excludeScenes, excludeFiles } = JSON.parse(readFileSync(join(app, "public-site.json"), "utf8"));
const route = join(app, "src", "app", "showroom-files");
const parked = join(app, ".showroom-files-route");
const sceneOut = join(app, "public", "showroom-files");

rmSync(sceneOut, { recursive: true, force: true });
for (const space of ["university-rooms", "interior"]) {
  const dir = join(scenes, space);
  if (!existsSync(dir)) continue;
  for (const file of readdirSync(dir)) {
    if (!/\.(glb|gltf|bin|png|jpe?g|webp|ktx2)$/i.test(file) || excludeScenes.includes(`${space}/${file}`)) continue;
    if (!statSync(join(dir, file)).isFile()) continue;
    mkdirSync(join(sceneOut, space), { recursive: true });
    cpSync(join(dir, file), join(sceneOut, space, file));
  }
}

if (existsSync(route)) renameSync(route, parked);
try {
  execSync("next build", { cwd: app, stdio: "inherit", env: { ...process.env, NEXT_PUBLIC_SITE: "pages" } });
} finally {
  if (existsSync(parked)) renameSync(parked, route);
  rmSync(sceneOut, { recursive: true, force: true });
}
for (const file of excludeFiles) rmSync(join(app, "out", file), { force: true });
// GitHub Pages: serve the _next folder as is.
writeFileSync(join(app, "out", ".nojekyll"), "");
console.log("[atelier] public website ready in apps/kiosk-web/out");
