# Magic Makeover Town — Lantern & Thread Boutique

An original, cozy 3D dress-up, story, and boutique decoration game by **VBP Games**.

> “Every customer has a story. Create a look that celebrates it.”

## Features

- **Real-Time 3D Characters & Interactive Boutique:** Built with Three.js using a 17-bone skeletal rig, blinking eyes with glossy corneas, volumetric hairstyles, articulated hands, breathing/waving/celebratory animations, `OrbitControls` touch/mouse inspection, smooth cinematic camera transitions, soft shadows, and adjustable `3D Graphics Quality` (`low` / `medium` / `high`).
- **3 Original Customers & 9 Story Chapters:** Style **Mira** (Garden explorer), **Pip** (Star cartographer), and **Nia** (Puppet maker) across three chapters each, culminating in Chapter 3 celebrations and collectible **Town Postcards** displayed on your boutique window.
- **60 Curated 3D Looks + Full Creative Freedom:** 15 outfits with 4 color swatches each and custom fabric prints/normal maps, 6 hairstyles, 10 accessories, and 4 cheek face paints—plus free `None` options and Free Style mode.
- **Boutique Decoration & 3D Lookbook:** Spend earned coins on wardrobe pieces and 4 interactive boutique room decor slots (`window`, `floor`, `shelf`, `wall`), and save up to 40 favorite outfits in your Gallery with offscreen-rendered 3D portraits and an interactive 3D inspector modal.
- **Child-Friendly & Offline-Ready Standalone:** Zero sign-in, zero timers or failure meters, zero external network calls, original Web Audio synthesized chimes, full reduced-motion and keyboard support, and resilient backup save recovery.

## Quick Scripts

```bash
npm install        # Install dependencies
npm run dev        # Start Vite dev server on port 3000
npm run typecheck  # Run TypeScript type verification
npm test           # Run automated business-logic & catalog tests
npm run build      # Build static production bundle into dist/
```

To test the **development-only** Mock Ad Bridge overlay locally (excluded from production builds):

```bash
VITE_PLATFORM_MODE=mock npm run dev
```

## Rigged GLB & Blender Art Pipeline

The live 3D studio loads a real 17-bone rigged binary GLB (`public/models/mira_opt.glb`) with `Idle`, `Wave`, and `Celebrate` skeletal animation clips and toggleable `Outfit_*`, `Hair_*`, and `Acc_*` meshes via `@react-three/fiber` and `@react-three/drei`:

- `scripts/generate_mira_glb.ts` — Generates `public/models/mira_opt.glb` via `GLTFExporter` (`npx tsx scripts/generate_mira_glb.ts`).
- `scripts/blender_export_pipeline.py` — Blender 4.x Python script matching the 17-bone armature (`hips` through `footR`), animation clips, and `.glb` export conventions for artist asset replacements.

## Architecture Overview

- `src/game/` — Pure TypeScript data contract (`types.ts`), catalog (`content.ts`), Town Request & daily theme logic (`requests.ts`), pure reward/purchase/gallery functions (`economy.ts`), schema validation & free-reachability solver (`validation.ts`), serialized backup save manager (`save.ts`), and `gameReducer` (`reducer.ts`).
- `src/features/styling/Character3D.tsx` — `@react-three/fiber` + `@react-three/drei` 3D character & cozy boutique viewport (`useGLTF`, `useAnimations`, `OrbitControls`, `Environment`, `ContactShadows`, swatch material recoloring, and WebGL context-loss recovery).
- `src/three/` — Lazy wrapper (`BoutiqueViewport3D.tsx`), procedural rig/wardrobe/geometry modules used by the GLB generator and thumbnail renderer (`characterRig3D.ts`, `geometryUtils.ts`, `wardrobe3D.ts`), procedural PBR & face-paint textures (`textures.ts`), and shared offscreen Gallery portrait renderer (`thumbnailRenderer.ts`).
- `src/art/` — UI wardrobe tile thumbnails, tag pictograms, and coin icon (`registry.tsx`).
- `src/features/` — Five responsive screens (`home`, `studio`, `result`, `shop`, `gallery`) plus accessible `PostcardsDrawer` and `SettingsDrawer`.
- `src/platform/` — Isolated `playgama.ts` adapter supporting `standalone` (default), `mock` (dev only), and `playgama` (approved release only).
- `src/audio/` — Web Audio synthesized boutique chimes and music loop with visibility/ad pause lifecycle.
- `docs/` — `asset-manifest.json`, `rights-register.csv`, and `QA.md`.
