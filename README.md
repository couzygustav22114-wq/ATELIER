# ATELIER — touchless 3D shopping demo

**Live demo: https://couzygustav22114-wq.github.io/ATELIER/**

ATELIER is a web shop you control with your hands. A webcam follows your hand in the browser
(MediaPipe Hand Landmarker), and simple gestures work like a mouse: point to move the cursor,
close your hand to click, keep it closed and move to turn a 3D product. Products from six
categories are shown as real-time 3D models (Three.js), and the 3D Showroom lets you walk
through rooms on screen or in a VR headset (WebXR).

Everything runs in the browser. Camera frames never leave the device: nothing is recorded,
uploaded or stored, and there is no face recognition.

## Try it

1. Open **https://couzygustav22114-wq.github.io/ATELIER/** in Chrome or Edge on a computer with a webcam.
2. Press **Gestures off** in the top bar and allow the camera.
3. Raise your hand 60–120 cm from the screen, in good light.

| Gesture | Action (like a mouse) |
|---|---|
| Index finger up | the cursor sits on your fingertip |
| Close your hand (fist), then open it | click (left mouse button) |
| Keep the hand closed and move it | drag: turn a product, look around a room |
| Thumb + middle finger together | Back |
| Index + middle finger up, hand up / down | scroll (mouse wheel); over a 3D view it zooms or walks |
| Both index fingers (or both fists) apart / together | zoom in / out |
| Quick sideways hand movement | next / previous product |

Only the thumb, index and middle finger are read; the ring and little finger can do anything.
**Camera check** in the gesture menu shows what the camera sees and which gesture it reads.
Mouse, touch and keyboard work too.

VR: open the site in the Meta Quest browser, go to **3D Showroom → View in VR**.

## Монгол товч заавар

**Онлайнаар үзэх:** https://couzygustav22114-wq.github.io/ATELIER/ хаягийг Chrome эсвэл Edge-ээр нээгээд, дээд цэсний
**Gestures off** товчийг дарж камерт зөвшөөрөл өгнө. Долоовор хуруугаараа курсор хөдөлгөж, гараа атгаад
дэлгэхэд товшино. Бусад дохиог "How It Works" хуудаснаас үзнэ үү.

**Өөрийн компьютер дээр ажиллуулах:**

1. [Node.js](https://nodejs.org) 22 эсвэл түүнээс шинэ хувилбар суулгана.
2. Кодыг татна: `git clone https://github.com/couzygustav22114-wq/ATELIER.git atelier`
   (эсвэл GitHub дээр **Code → Download ZIP**).
3. Хавтсандаа терминал нээгээд: `npm i -g pnpm@10.28.0`, дараа нь `pnpm install`.
4. `pnpm dev` гэж ажиллуулаад хөтөч дээр http://localhost:3000 нээнэ.

## Run it on your own computer

```bash
git clone https://github.com/couzygustav22114-wq/ATELIER.git atelier
cd atelier
npm i -g pnpm@10.28.0        # or `corepack enable` on Node 22/24
pnpm install
pnpm dev                     # http://localhost:3000
```

| Command | What it does |
|---|---|
| `pnpm dev` | development server on http://localhost:3000 |
| `pnpm preview` | production build + server (much faster than dev) |
| `pnpm dev:vr` | dev server over HTTPS, so a VR headset on the same network can open it |
| `pnpm build:pages` | static website in `apps/kiosk-web/out` (what GitHub Pages serves) |
| `pnpm typecheck` | TypeScript check |

`predev` / `prebuild` copy the MediaPipe WASM runtime and the Draco/Basis decoders from `node_modules`
into `apps/kiosk-web/public`, so the site needs no CDN. The hand model (`public/mediapipe/hand_landmarker.task`)
is included. Copy `.env.example` to `apps/kiosk-web/.env.local` to change kiosk settings.

## Publishing (GitHub Pages)

`.github/workflows/pages.yml` builds the static site (`pnpm build:pages`) and publishes it on every push to
`main`. To publish your own copy: fork the repository, then **Settings → Pages → Build and deployment →
Source: GitHub Actions**, and push (or run the workflow from the **Actions** tab).

The static build copies the showroom scenes from `showroom-models/` into the site. A few files whose licence
does not allow sharing them are not in this repository (`apps/kiosk-web/public-site.json`); the products that
use them are left out of the public site.

## What is in it

- Home, Categories (six categories: jewelry, automotive, food & grocery, fashion, footwear, lifestyle),
  3D Showroom, How It Works, About, Help, cart. English / Монгол, Light / Night.
- 3D product viewer: GLB (Meshopt, Draco, KTX2), studio lighting, body colour switching, gesture rotate and zoom.
- 3D Showroom: a ring menu of spaces, walkable rooms (click or point at the floor to walk there, minimap,
  keyboard, on-screen pad) and a VR mode (WebXR: controller or hand teleport, snap turn).
- Gesture engine (`apps/kiosk-web/src/features/gesture`):
  `CameraManager → HandTracker (MediaPipe) → LandmarkProcessor → GestureRecognizer → CursorController →
  GestureStateMachine → InteractionController`. Thresholds live in `features/gesture/types.ts`.
- Prices come from official sources with the date checked, converted to MNT (`features/catalog/fx.ts`).
  They are for illustration only; nothing can be bought.

## Project layout

```
apps/kiosk-web/            Next.js 16 app (React 19, Three.js, MediaPipe)
  src/app/                 pages
  src/features/            catalog, gesture, viewer, showroom, cart
  public/models/owner/     optimised product models (+ thumbs/)
  scripts/                 runtime asset copy, static website build
showroom-models/           walkable scenes (one folder per space; every .glb becomes a room)
incoming-models/           where new raw models go before optimisation
tests/e2e/verify.mjs       end-to-end checks (Playwright)
```

## 3D models

Models are never referenced from React components: each product's model comes from the asset registry
(`src/features/catalog/assets.ts`), which records creator, source and licence for every file.
Creators and licences are listed in [CREDITS.md](CREDITS.md).

Adding a model: put the `.glb` in `incoming-models/<category>/`, optimise it with
`npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp --texture-size 1024 --palette false`,
copy it to `apps/kiosk-web/public/models/owner/<category>/` and add a record to `ASSETS` in `assets.ts`.
Showroom rooms: drop a `.glb` into `showroom-models/<university-rooms|interior>/` and refresh.

## Kiosk camera setup (administrator)

A web page cannot approve the browser's camera prompt, so on a kiosk the permission is granted when the device is set up:

1. Serve the app over HTTPS (or `http://localhost` on the kiosk itself).
2. Windows 11 Pro → Settings → Accounts → Other users → *Set up a kiosk* (Assigned Access) → Microsoft Edge,
   *digital sign / interactive display*, start URL = the ATELIER URL.
3. Edge policies: `VideoCaptureAllowedUrls` = the ATELIER origin; `AudioCaptureAllowed` = disabled.
4. Set `NEXT_PUBLIC_KIOSK_MODE=true` so the camera starts automatically.
5. Mount a 1080p webcam above the screen; visitors stand 60–120 cm away. Use *Calibrate* in the gesture panel once per kiosk.

The cart lives in `sessionStorage` and is cleared after `NEXT_PUBLIC_KIOSK_IDLE_MS` of inactivity.

## Tests

`tests/e2e/verify.mjs` checks navigation, every category, 3D loading, Light/Night, the cart, the showroom and VR pages,
and the gesture pipeline by feeding synthetic hand landmarks through the real engine (fist click on menus and cards,
slow closing hand, drag-rotate, Back, scroll, two-hand zoom, hand loss, ignored extra hands and fingers).

```bash
NEXT_PUBLIC_GESTURE_TEST=true pnpm dev
pnpm add -Dw playwright && node tests/e2e/verify.mjs
```

## Roadmap

API (NestJS, PostgreSQL/Prisma), S3 model storage, admin dashboard with a 3D asset module, QPay payments.
