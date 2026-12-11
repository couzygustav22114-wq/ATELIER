Put the interior scene files here (.glb, or .gltf together with its .bin and textures).
Энэ хавтсанд interior орон зайн .glb файлуудаа хуулна уу.

- Every .glb here becomes a hall of /showroom/interior; the file name is its title.
- Refresh the page and it appears (pnpm dev or pnpm preview, no rebuild needed).
- Optional per-file settings (name, scale, start point, floor height):
  apps/kiosk-web/src/features/showroom/spaces.ts -> SCENE_SETTINGS["interior/<file name>"].
