# Magic Makeover Town — QA & Release Readiness Report

**Build Identifier:** Storybook 3D + 2D Visual & UI Upgrade v1.3.0 (`vite build`, `base: './'`, standalone mode)  
**Test Environment:** Node.js v22 (`tsx --test`), TypeScript `tsc --noEmit`, Vite 8.4.4 production build, Python 3.11 syntax check.

## 1. Automated Verification Results

| Check | Status | Evidence / Result |
|---|---|---|
| TypeScript & lint check (`npm run typecheck && npm run lint`) | PASS | 0 errors across `src/`, `scripts/`, and `tests/` |
| Unit & invariant suite (`npm test`) | PASS | 13/13 tests passed (`tests/game.test.ts`), including `graphicsQuality` persistence & fallback validation |
| GLB asset generation (`npx tsx scripts/generate_mira_glb.ts`) | PASS | Generated `public/models/mira_opt.glb` (`2,490.5 KB`) with 17 bones, 3 skeletal clips (`Idle`, `Wave`, `Celebrate`), 15 outfits, 6 hairstyles, and 10 accessories |
| Production build (`npm run build`) | PASS | Built `dist/` with relative `./` URLs (`dist/index.html`), `dist/models/mira_opt.glb`, and code-split `r3f` + `Character3D` chunks |
| Measured compressed JS/CSS payload | PASS | `index.html` (`0.64 kB` gz) + CSS (`8.44 kB` gz) + app (`184.69 kB` gz) + `r3f` (`332.04 kB` gz) + `Character3D` (`10.17 kB` gz) + `three` (`1.07 kB` gz) + runtime/bridge (`0.82 kB` gz) = **~538 kB gzipped** (plus `2.49 MB` `mira_opt.glb`) |
| Catalog & thumbnail registry integrity | PASS | 3 customers, 9 chapters, 15 outfits × 4 palettes, 6 hair, 10 accessories, 4 paint, 4 decor; zero missing keys |
| Free-reachability check | PASS | All 9 story chapters and 6 rotating Town Request templates verified solvable using 0-coin starter items |
| Economy & idempotency invariants | PASS | Verified initial 100 coins, 0/1/2/3 tag rewards, replay pin-only bonus, Ch.3 +100/+30 + postcard, duplicate/broke shop rejection, Town sequence idempotency, bounded 40-look Gallery |
| Save corruption & blocked storage | PASS | Verified corrupt primary falls back to valid backup, highest revision wins without merging balances, blocked storage falls back to session memory |

## 2. 3D Asset & WebGL Architecture

- **Real-Time Rigged GLB Runtime (`@react-three/fiber` + `@react-three/drei`):** `src/features/styling/Character3D.tsx` loads `public/models/mira_opt.glb` via `useGLTF`, clones skeleton + materials safely per viewport instance (`SkeletonUtils.clone`), animates `Idle` / `Wave` / `Celebrate` via `useAnimations`, toggles `Outfit_*` / `Hair_*` / `Acc_*` visibility from React state, updates `ClothPrimary_*` / `ClothAccent_*` colors dynamically on swatch tap without recreating the scene, and swaps customer skin tones, irises, and cheek paints cleanly.
- **WebGL Context Stability & Cozy Studio Lighting:** Uses `dpr={[1, 1.5]}`, `powerPreference: 'default'`, `preserveDrawingBuffer: false`, zero post-processing (no Bloom/SSAO), non-destructive `webglcontextlost` / `webglcontextrestored` listeners, `<ContactShadows frames={1} />`, warm key lighting (`#FFF1D6`), teal/lavender fill (`hemisphereLight`), `<Environment preset="apartment" />` wrapped in an offline/CSP `<Lightformer>` error boundary, damped `OrbitControls`, and `min-height: 360px` viewport sizing across all screens.
- **Artist GLB Pipeline:** `scripts/generate_mira_glb.ts` produces the runtime `public/models/mira_opt.glb` (`GLTFExporter`), and `scripts/blender_export_pipeline.py` documents the matching Blender 4.x armature/NLA conventions.

## 3. Manual & Device Checks (Status & Instructions)

The following checks require real browser/device execution or portal approval and are marked **UNTESTED** in the headless build sandbox:

| Group | Status | Manual Verification Steps |
|---|---|---|
| Real mobile WebGL rendering (`320×568`, `360×640`, `390×844`, `640×360` landscape, tablet) | UNTESTED on physical phones | Open served `dist/` or `npm run dev` on Android Chrome and iOS Safari; verify `OrbitControls` touch rotation/pinch-zoom, smooth `studio-face` camera framing, 3D Graphics Quality tiers (`low`/`medium`/`high`), and zero WebGL context-loss issues. |
| Interactive runtime FPS, <=5s mobile cold load & <=100ms tap latency | UNTESTED on target phone | Profile in Chrome DevTools Device Mode (Mid-tier mobile) and confirm steady frame pacing on Battery (`low`) and Balanced (`medium`) presets. |
| Offline standalone reload | UNTESTED in browser | Load standalone `dist/` once via local HTTP server, toggle Offline in DevTools Network panel, and verify reload and zero third-party network requests. |
| 10-person adult/guardian proxy pilot | UNTESTED | Conduct voluntary uncoached pilot (8/10 apply style, 7/10 complete request 1, 3/10 stay 3+ min) before expanding catalog or enabling portal ads. |
| Playgama SDK & Bridge QA | UNTESTED (Standalone build) | Install `@playgama/bridge` only after written Playgama child/family eligibility clearance, populate `playgama-bridge-config.json`, build with `VITE_PLATFORM_MODE=playgama` and `VITE_PLAYGAMA_ADS_APPROVED=true`, and verify with Playgama Bridge QA tool. |

## 4. Open Release Blockers Before Commercial Portal Publishing

1. Real-device WebGL & mobile viewport QA pass on Android Chrome and iOS Safari.
2. Completion of the 10-person voluntary adult/guardian proxy pilot.
3. Written Playgama child/family audience clearance, COPPA/DPDP/GDPR data-flow sign-off, and trademark clearance on "Magic Makeover Town" / "VBP Games".
