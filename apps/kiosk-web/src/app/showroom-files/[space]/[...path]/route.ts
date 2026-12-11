import { createReadStream, statSync } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { SCENE_SPACES, sceneRoot } from "@/features/showroom/sceneFiles";

/**
 * Serves the owner's showroom scenes straight from <repo>/showroom-models/,
 * so a GLB dropped into that folder works after a refresh, in dev and in
 * production, without copying it into public/ or rebuilding. Read-only, only
 * model and texture files, and never outside the two scene folders.
 */
export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = {
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".bin": "application/octet-stream",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ktx2": "image/ktx2",
};

export async function GET(req: Request, { params }: { params: Promise<{ space: string; path: string[] }> }) {
  const { space, path: parts } = await params;
  if (!(SCENE_SPACES as readonly string[]).includes(space)) return new Response("Not found", { status: 404 });
  if (!parts.length || parts.some((p) => !p || p === "." || p === ".." || p.startsWith(".") || /[\\/:\0]/.test(p))) return new Response("Not found", { status: 404 });
  const type = TYPES[path.extname(parts[parts.length - 1]).toLowerCase()];
  if (!type) return new Response("Not found", { status: 404 });
  const dir = path.join(/*turbopackIgnore: true*/ sceneRoot(), space);
  const file = path.resolve(/*turbopackIgnore: true*/ dir, ...parts);
  if (!file.startsWith(dir + path.sep)) return new Response("Not found", { status: 404 });
  let size = 0;
  let mtime = 0;
  try {
    const st = statSync(/*turbopackIgnore: true*/ file);
    if (!st.isFile()) throw new Error("not a file");
    size = st.size;
    mtime = st.mtimeMs;
  } catch {
    return new Response("Not found", { status: 404 });
  }
  // A replaced file gets a new tag, so the browser never keeps a stale scene.
  const etag = `"${size.toString(36)}-${Math.round(mtime).toString(36)}"`;
  const headers = { "Content-Type": type, "Cache-Control": "no-cache", ETag: etag };
  if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
  const body = Readable.toWeb(createReadStream(/*turbopackIgnore: true*/ file)) as ReadableStream;
  return new Response(body, { headers: { ...headers, "Content-Length": String(size) } });
}
