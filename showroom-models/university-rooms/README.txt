Put the University Rooms scene files here (.glb, or .gltf together with its .bin and textures).
Энэ хавтсанд "Их сургуулийн өрөө" орон зайн .glb файлуудаа хуулна уу.

- Every .glb here becomes a room of /showroom/university-rooms; the file name is its title.
- Refresh the page and it appears (pnpm dev or pnpm preview, no rebuild needed).
- Optional per-file settings (name, scale, start point, floor height):
  apps/kiosk-web/src/features/showroom/spaces.ts -> SCENE_SETTINGS["university-rooms/<file name>"].
