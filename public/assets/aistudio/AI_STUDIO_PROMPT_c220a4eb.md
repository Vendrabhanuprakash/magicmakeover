# Magic Makeover Town — AI Studio Research-Informed Master Build Module (v4.1)
 
## 1. Role and deliverables

Build the complete working MVP of Magic Makeover Town, an original cozy boutique styling game by VBP Games. This file is the sole implementation specification for AI Studio. It consolidates the practical findings from all 14 research areas into build requirements. The older manual is an archive, not an additional prompt. Do not expand the MVP or mix historical content counts. Implement sections 1–13 as a single project; research details explain the requirements, not additional features.

- React + TypeScript + Vite, static HTML5, relative asset URLs, root index.html in the production ZIP.
- Portrait-first 360 × 640 CSS pixels; responsive landscape/tablet and 16:9 desktop iframe. Support mouse, touch and keyboard; touch targets at least 44 × 44 px. No drag required.
- Target initial compressed download under 2 MB (project goal, tighter than the former 5 MB target). Target a playable first customer within 5 seconds on a documented test phone/network and responsive taps within 100 ms where feasible. Aim for stable ≥30 FPS when animating; measure, report device/network and do not claim untested results.
- No backend, AI API, sign-in, real photos, chat, analytics, runtime CDN fetches, external fonts or external art. The standalone build must run offline once loaded. A separately approved Playgama release can use the platform SDK.
- No placeholders, dead controls, missing image sources, copied franchise characters or third-party game artwork. Create original local SVG, icon and synthesized sound assets. Include an asset rights register.
- Deliver a runnable project, README, tests, built dist/ with index.html, production ZIP, and a concise QA report with actual results and unresolved issues.

## 1A. Product positioning and research design rules

**Purpose:** “Every customer has a story. Create a look that celebrates it.” Mix the common genres of creative dress-up, short customer stories and boutique decoration into an original experience, not a copy of a particular game. Build for children and families, primarily ages 8–12, with simple optional adult-assisted access for ages 6–7. Be honest about audience eligibility. Do not make a skin tone, hair texture, body type, gender expression or beauty standard a requirement.

Research findings from the earlier manual directly control how this game is built:

- Market references (Toca Boca World, Avatar World, Jane's Fashion Studio, Beauty Salon and adult-rated Super Stylist) indicate that customization, stories, décor and tactile choices are established genres. They do **not** prove demand, revenue or retention for our game. Do not recreate their characters, interface, artwork, music or specific layouts.
- UNICEF RITEC's child-wellbeing research and self-determination theory support agency, creative expression, mastery, emotional comfort and inclusion as design principles. In code: allow change, undo, free style, clear optional theme cues, warm fictional dialogue and a visible exit.
- The earlier convenience sample of nine public reviews (not representative of all players) included five reports coded as state/ownership problems and three coded as disruptive ads. Treat lost saves, duplicate purchases/rewards, blocked exits and damaging ad flow as P0 release blockers. Repeated dialogue, too few free choices and broken reduced-motion mode are P1 defects.
- Repeat enjoyment is earned by fresh occasions, story chapters, selectable swatches, decorating and the gallery, not by pressure. Every available request can be revisited. No time penalties, energy bars, compulsory streaks, reward escalation, guilt, social ranking, notifications, random prizes, or required ads.

**First visit:** launch directly to the boutique with a clear customer card; one obvious Start Styling action; first tap immediately changes the preview. Teach one control at a time, through real UI rather than a slideshow. Never require an account or a long tutorial. Use one line of customer dialogue, text plus pictogram for tags, and an easy-to-understand Done button. The player should be able to finish the first request without coaching, leave freely and resume reliably.

## 2. Visual system and original assets

Style: Lantern & Thread, a cozy storybook boutique. Use cream #FFF8EC, plum #412C55, teal #397F79, dusty rose #D76F85 and warm gold #F5C76B. Create a warm illustrated shop with fabric shelves, a lantern, mirror and curtain. Clear typography, expressive friendly characters and consistent polished SVG silhouettes.

Use a reusable inline SVG rig, viewBox="0 0 400 500", with a common body shape and anchors: head (200,115), shoulders (145,200)/(255,200), waist (200,280), hips (200,330), feet (165,458)/(235,458). Render room BG → back hair → base body → lower outfit → upper outfit/dress → shoes → face/expression → fantasy paint → front hair → accessories → gentle sparkle effects. Every avatar starts fully clothed; custom outfits replace clothing layers without exposing the body. Use the same anchor system for all characters, item thumbnails, previews and gallery recipes.

Create distinct original faces and hair silhouettes for Mira, Pip and Nia. Every outfit has exactly four curated swatches (60 visual looks from 15 base outfits). Render swatches immediately through SVG fill variables and assign accurate color tags per palette. A single asset registry maps each svgKey to an actual React SVG renderer; never refer to nonexistent sprites. Future WebP/PNG migration is optional, not part of this MVP.

### Art production standards (research 5 and 8)

- Use one consistent storybook visual language: clean slightly rounded plum outlines, controlled texture via SVG patterns, softly rounded panels, natural warm lighting and a quiet cream interior. No generic dashboard, crowded gradients, emoji-as-main-art or heavy 3D effects. Thumbnail artwork must be the actual miniature SVG asset, not a label in a colored square.
- Design silhouettes visibly different at phone sizes: coat, dress, tunic, jumpsuit and festival top/bottom. Use original motifs (cloud embroidery, paper lanterns, garden leaves, patchwork, constellations, woven trim). Each has a recognizably different shape as well as palette; no brand logos.
- The character remains fully clothed in every intermediate render, including missing-layer fallback. No facial retouching or real-makeup instructions. Fantasy paint decals are simple abstract leaves, star dots, flowers and geometric motifs.
- Room art: softly curved window, hanging lantern, fabric bolts, mirror, display shelf, rug and curtain. Keep art behind interactive controls; avoid clutter behind the face. Confirm face and clothing recognition at 360px width and thumbnail scale.
- Build in small batches: first one rig + five starter outfits + one example request, then all three avatars and remaining assets; do not generate hundreds of images. Each svgKey has an original renderer, thumbnail, anchor compatibility, palette variants and rights record. Check SVG clipping and layer visibility on each customer for every item and variant before adding more.
- Add docs/asset-manifest.json and docs/rights-register.csv. Suggested manifest fields: id, category, svgKey, viewBox, layerOrder, anchorMapping, defaultPaletteId, tags, allowedCustomerIds, creator, sourcePath, licenseId. Render by registry, never by a guessed URL.
- If an asset fails validation, preserve a generic fully-clothed safe original SVG in the preview, report the missing ID in the development console and reject the production build. Do not silently ship missing content.

## 3. Data contract

Create src/game/types.ts with these exact field names. Use stable IDs, strict types and one content registry. Validate references and saves; do not generate conflicting schemas in different components.

```ts
export type Tag = 'blue' | 'gold' | 'cozy' | 'floral' | 'playful' | 'star';
export type Category = 'clothes' | 'hair' | 'accessory' | 'paint';
export type Expression = 'smile' | 'curious' | 'delighted';
export type Chapter = 1 | 2 | 3;
export type Screen = 'home' | 'studio' | 'result' | 'shop' | 'gallery';

export interface StoryRequest {
  id: string;
  chapter: Chapter;
  line: string;
  requiredTags: Tag[];             // 2–3 unique tags
  baseCoins: 50 | 100;             // chapter 3 special request = 100
}
export interface Customer {
  id: string;
  name: string;
  role: string;
  skinTone: string;                // hex color; never scored
  baseExpression: Expression;
  defaultHairId: string;
  requests: StoryRequest[];        // exactly 3
}
export interface Palette {
  id: string;
  name: string;
  primary: string;                 // hex color
  accent: string;
  tags: Tag[];
}
export interface WardrobeItem {
  id: string;
  category: Category;
  name: string;
  price: number;                   // 0 = starter; integer coins
  tags: Tag[];                     // motif/style only; accurate across swatches
  svgKey: string;
  palettes?: Palette[];            // exactly 4 for clothes
}
export type DecorSlot = 'window' | 'floor' | 'shelf' | 'wall';
export interface DecorItem {
  id: string;
  name: string;
  slot: DecorSlot;
  price: number;
  svgKey: string;
}
export interface OutfitRecipe {
  id: string;
  customerId: string;
  clothesId: string;
  paletteId: string;
  hairId: string;
  accessoryId: string | null;
  paintId: string | null;
}
export interface TownRequest {
  id: string;                      // "town-" + monotonic sequence
  customerId: string;
  line: string;
  requiredTags: Tag[];
  baseCoins: 50;
}
export interface ActiveRequest {
  kind: 'story' | 'town';
  requestId: string;
  customerId: string;
}
export interface ResultSnapshot {
  requestId: string;
  recipe: OutfitRecipe;
  matchedTags: Tag[];
  earnedCoins: number;
  feedback: string;
}
export interface SaveState {
  version: 1;
  revision: number;
  coins: number;
  ownedIds: string[];              // wardrobe IDs; no duplicates
  completedRequestIds: string[];   // story IDs
  claimedPinKeys: string[];        // "storyRequestId:tag"
  claimedAdRewardIds: string[];
  decorIds: string[];              // purchased decor IDs
  equippedDecor: Partial<Record<DecorSlot, string>>;
  postcardIds: string[];           // customer IDs
  gallery: OutfitRecipe[];
  activeRequest: ActiveRequest | null;
  pendingResult: ResultSnapshot | null; // restore completed screen safely
  draft: OutfitRecipe | null;
  town: { nextSequence: number; lastCompletedSequence: number;
          current: TownRequest | null };
  settings: { muted: boolean; reducedMotion: boolean; musicVolume: number; sfxVolume: number };
}
```

Representative JSON (same exact IDs must exist in the actual registry):

```json
{
  "customer": {
    "id": "mira",
    "name": "Mira",
    "role": "Garden explorer",
    "skinTone": "#A96948",
    "baseExpression": "smile",
    "defaultHairId": "hair-bob",
    "requests": [
      {"id":"mira-1","chapter":1,"line":"I am visiting the lantern garden. Can you make a cozy blue look?","requiredTags":["blue","cozy"],"baseCoins":50},
      {"id":"mira-2","chapter":2,"line":"Help me choose something floral for the garden fair.","requiredTags":["floral","playful"],"baseCoins":50},
      {"id":"mira-3","chapter":3,"line":"The garden is glowing tonight. Let's celebrate with gold, stars and flowers.","requiredTags":["gold","star","floral"],"baseCoins":100}
    ]
  },
  "item": {
    "id":"dress-lantern",
    "category":"clothes",
    "name":"Lantern Dress",
    "price":0,
    "tags":["cozy"],
    "svgKey":"dress-lantern",
    "palettes":[
      {"id":"lake","name":"Lake","primary":"#5385B8","accent":"#EFE9D4","tags":["blue"]},
      {"id":"sun","name":"Sun","primary":"#F5C76B","accent":"#FFF8EC","tags":["gold"]},
      {"id":"rose","name":"Rose","primary":"#D76F85","accent":"#FFF8EC","tags":[]},
      {"id":"forest","name":"Forest","primary":"#397F79","accent":"#FFF8EC","tags":[]}
    ]
  }
}
```

Initial save: 100 coins; all price-zero starter IDs owned; zero completions or claims; empty decor and gallery; pendingResult null; muted false after user gesture, musicVolume 0.25, sfxVolume 0.5 (0–1), reducedMotion from system preference; town.nextSequence = 1, lastCompletedSequence = 0. Persist drafts and pending result transactions. Use the previous valid backup if the latest snapshot is corrupt; reset only with clear confirmation when no valid snapshot can be recovered. Bounded gallery (40 recipes, explicit delete); never store screenshots or raw personal information.

## 4. Content cap and creative replay

Exactly 3 customers (Mira, Pip, Nia), 3 authored story chapters each, 9 story requests total across the six tags. Chapters unfold in order per customer, but allow players to choose between available customers. Each final chapter is a clearly labeled special celebration request, never a random VIP event. Add one original Town Postcard per completed three-chapter story and let players display their permanent stickers in the boutique window.

Exactly 15 base outfits (four palettes each), 6 hair styles, 10 accessories, 4 fantasy paint decals, one decorated boutique room and four decor slots (one purchasable decoration per slot initially). Provide at least 5 free outfits, 3 free hairstyles, 3 free accessories and 2 free face paints. Include a no-accessory/no-paint control. Every authored tag combination has a valid solution with free items; all items usable on every customer.

After the 9 stories, provide optional Town Requests with a deterministic cycling list of original short occasion/story templates and 2–3 clear tags. No time limit, real-world daily streak, countdown, loss, energy system, paywall, gambling or expiring content. The next request is always available, and players can leave or replay any story at any time. Free styling remains available from Home.

### Complete authored story catalog

Implement these nine requests, using the existing exact schema. Per-customer chapter 3 is the 100-coin celebration. All other base rewards are 50. The requested tags must be achievable using the starter selection described below.

| ID | Role / chapter | Request line | Required tags |
|---|---|---|---|
| mira-1 | Garden explorer, 1 | I am visiting the lantern garden. Can you make a cozy blue look? | blue, cozy |
| mira-2 | Garden explorer, 2 | Help me choose something floral for the garden fair. | floral, playful |
| mira-3 | Garden explorer, 3 | The garden is glowing tonight. Let's celebrate with gold, stars and flowers. | gold, star, floral |
| pip-1 | Star cartographer, 1 | I am mapping the moon path. Let's make a blue, starry look. | blue, star |
| pip-2 | Star cartographer, 2 | I need a cozy outfit for my golden telescope trip. | cozy, gold |
| pip-3 | Star cartographer, 3 | Tonight is our sky festival. I want blue, gold and stars. | blue, gold, star |
| nia-1 | Puppet maker, 1 | I am preparing a playful flower puppet for the show. | playful, floral |
| nia-2 | Puppet maker, 2 | Help me make a cozy look with blue colors for my rehearsal. | cozy, blue |
| nia-3 | Puppet maker, 3 | Our final performance is full of stars, flowers and playful patterns! | star, floral, playful |

Use friendly context-aware lines after completion: Mira mentions a garden detail, Pip a constellation, Nia a theater prop. A zero-match result still thanks the player ("What a creative look! Thank you for helping."). Do not call a result wrong. On a matched tag, mention the matching pattern or color in a natural sentence; avoid repeating the same message for every request.

Town Requests (after story completion): deterministic rotating templates, no random reward, e.g. Rainy Market (blue/cozy), Lantern Picnic (gold/floral), Kite Parade (playful/blue), Moon Map (star/cozy), Flower Fair (floral/playful), Golden Stage (gold/star). Cycle customer by sequence and avoid identical adjacent requests. On Home, an optional "Today's theme" card can suggest one of these themes by local date even before all stories finish; this only selects a free-style suggestion, not an extra coin quest. All six themes stay available, regardless of date; date changes cannot grant coins or remove progress.

### Exact initial item catalog

Use stable IDs. For clothes, exactly four named palettes each, including a visibly blue and a visibly gold palette; the other two can suit the garment. Palette blue/gold tags are derived from actual chosen color, never from customer. Base tags describe motif/style only. Hair type and skin tone are never rewarded or scored. Each paid ID uses a fixed price, every free ID is owned at initial save.

| ID | Original shape / motif | Base tags | Coins |
|---|---|---|---:|
| dress-lantern | Lantern Dress, rounded hem and warm cozy trim | cozy | 0 |
| dress-garden | Garden Pinafore, leaf embroidery | floral | 0 |
| outfit-kite | Kite Festival top and trousers, geometric trim | playful | 0 |
| dress-moon | Moon Map dress, constellation stitch | star | 0 |
| outfit-raincoat | Cloud Raincoat with soft boots | cozy | 0 |
| dress-flower | Flower Fair dress with petal-shaped trim | floral | 300 |
| outfit-patchwork | Patchwork tunic and skirt | playful, cozy | 300 |
| outfit-lantern-coat | Lantern Coat and trousers | cozy | 300 |
| dress-constellation | Constellation dress | star | 400 |
| outfit-library | Library cardigan and trousers | cozy | 300 |
| dress-petal | Petal Tier dress | floral | 400 |
| outfit-stage | Stage waistcoat and trousers | playful | 300 |
| dress-kite | Kite Ribbon dress | playful | 300 |
| outfit-moon | Moonwalker jacket and trousers | star | 400 |
| dress-parade | Town Parade dress, star pattern | star, playful | 400 |

Hair (six; all SVG front/back, no gameplay tags): hair-bob, hair-curls, hair-braids are starter; hair-waves, hair-bun, hair-shorthawk are 200 each. Give Mira hair-bob, Pip hair-curls, Nia hair-braids by default.

Accessories (ten; compatible with every outfit): acc-cloud-pin (cozy, free), acc-leaf-clip (floral, free), acc-star-brooch (star, free), acc-ribbon (playful, 200), acc-lantern-bag (gold, 200), acc-blue-scarf (blue, 200), acc-flower-crown (floral, 200), acc-moon-pin (star, 200), acc-knit-hat (cozy, 200), acc-kite-pouch (playful, 200). Paint (four): paint-gold-dots (gold, free), paint-petal-confetti (floral/playful, free), paint-star-motif (star, 200), paint-blue-swirls (blue, 200). Explicit remove actions are free. Do not count remove as another asset.

Decor shop (four items at 150 each): decor-window-lantern (window), decor-patchwork-rug (floor), decor-floral-pot (shelf), decor-star-print (wall). Each is visibly placed in its predefined slot. All purchases are permanent for that local save; optional remove/equip does not refund or charge again.

**Free-reachability test:** enumerate each request against valid combinations of starter outfits, four swatches, free accessories and free paints (including none). All nine must have a valid full-tag solution; if any fail, fix tag compatibility rather than requiring purchase. Example Mira-3: moon dress with gold swatch, leaf clip, gold dots; Pip-3: moon dress blue swatch, star brooch, gold dots. Add a test for every story and rotating template.

## 5. Earn, spend and feedback

- Starter balance 100 coins. Any outfit is valid; Done is always enabled and there is no appearance score or failure.
- Match tags using the union of selected item tags and current clothing palette tags. Intersect with distinct request tags. One Sparkle Pin per distinct match, up to three. Skin tone, face, body shape and personal appearance are never scored.
- First story completion: +50 coins (chapter 3 celebration: +100) and +10 per new matching tag. Store claim keys once; replay may earn any previously unclaimed tag bonus, but never another story base payment.
- Optional generated Town Request: +50 coins and +10 per matched tag once per unique sequence; increment sequence only after completion. Persist last completed sequence and current request so reload/double-click cannot duplicate payment. Free styling has no currency reward.
- Prices: decor 150, paid accessories/hair/paint 200, paid outfits 300 or 400. Swatches come with the outfit; all shop items unlock through ordinary gameplay. Purchase validates balance and existing ownership, deducts once, then persists; no negative coins.
- Postcard unlocked automatically when the customer's three stories are complete. No random prizes. Shop content is optional: requests always remain playable with starter items.
- A 0.6-second skippable curtain reveal leads to a warm theme-specific thank-you. Tiny visual sparkle and original synthesized chimes on taps; audio begins only after player input. Honor mute and reduced motion, provide immediate static feedback, pause sound when hidden or interrupted.

### Economy invariants and acceptance examples

Implement reward and purchase transitions as pure functions (with one serialized save commit). Render Result from a completion snapshot; double-clicking Done, refreshing Result or re-entering the route must not fire reward logic again.

| Scenario | Expected result |
|---|---|
| First Mira-1, zero matched tags | 100 + 50 = 150 coins; thank-you; next chapter unlocked |
| First Mira-1, both matched tags | 100 + 50 + 20 = 170 coins; two pin keys |
| Replay Mira-1 with same tags | No further base or matched-tag coins |
| Replay Mira-1 after a zero-match completion, then match Blue | +10 for the newly earned Blue pin only |
| Chapter 3, three new matched tags | +100 +30 = 130 coins; permanent postcard if all chapters complete |
| Buy 150-coin decoration with 170 coins | Balance 20, one owned item, can equip/remove |
| Attempt existing item purchase / insufficient balance | Reject without changing balance |
| Town order done twice or refresh after success | Single payment; persistent current/next sequence; no duplicate credit |
| Approved rewarded ad success twice for same placement | One valid +50 only; repeated callback ignored |
| Approved rewarded ad canceled or failed | Normal completion coins remain; no bonus; next request works |

Avoid infinite paid content, artificial scarcity, reward acceleration, chance drops, and reminders to keep playing. Player earns useful coins through normal optional creativity; continued session length and later return must never be required to finish the experience.

## 6. Playgama adapter, safe saves and testing

Keep all platform code in src/platform/playgama.ts. Provide a typed adapter with initialize, loadSave, save, showInterstitial, showRewarded and dispose methods. Use three explicit modes:

1. Standalone (default): localStorage with try/catch, validated in-memory fallback, no real ads, external SDK calls or ad UI.
2. Mock (development/test only): explicit developer flag enables a labeled simulated one-second overlay; test success, close, cancel, no-fill, timeout and error cases. Use an isolated test save key. Mock mode and mock credits must never be available in the production build.
3. Playgama (approved release only): use the pinned official @playgama/bridge npm SDK and reviewed playgama-bridge-config.json beside index.html. Initialize and check platform support. Consult the installed SDK types and official API; no invented event strings, placeholder SDK IDs or real SDK access unless platform/child-safety clearance is obtained. If unavailable or ineligible, behave like standalone.

Make the approved platform build use Bridge Platform, Storage and Advertisement only. Use Bridge storage when supported/approved; otherwise try/catch localStorage, then memory. Validate and migrate save data, prefer a single valid highest-revision snapshot, never add two balances together. Save before leaving a request and after completed purchases/rewards; serialize transactions to avoid race conditions. Clearly show when progress cannot persist.

Ad integration is a release feature, not a prerequisite for the playable game. Keep real ads disabled for children, unknown audiences and unapproved placements; do not collect age or identity in this game. Actual eligibility must be established through a compliant platform configuration reviewed by the publisher. Where ads are approved for eligible players:

- Interstitial hook only on Next Customer, never initial load, opening a menu or mid-styling. Use documented support/availability/frequency controls. Do not force ads on every click.
- Optional rewarded placement on Result: clearly labeled "Watch Ad: +50 Bonus Coins", one per completed request. Normal coins are granted immediately, not withheld. In Shop, eligible users may choose an optional temporary cosmetic try-on for the session; all items can be purchased with earned coins.
- Pause gameplay and audio during full-screen ads; restore exactly once on close/error/timeout. Grant reward only on documented SDK rewarded confirmation for the active placement, once, not on click, close or failure. No ads or bonuses claimed on cancellation; never block free progression.
- Do not optimize children's session length or ad exposure. Report aggregate pilot usability and genuine platform metrics only.

Official references for the release adapter: https://github.com/playgama/bridge and https://wiki.playgama.com/playgama/game-requirements/advertising-requirements . Verify SDK-specific events and configuration against the pinned version.

### Implementation architecture and lifecycle

Use this recommended file tree with clear ownership; avoid a single massive App.tsx or ad logic inside components.

```text
index.html
package.json / package-lock.json / tsconfig.json / vite.config.ts
src/
  main.tsx / App.tsx / styles.css
  game/types.ts / content.ts / reducer.ts / selectors.ts
  game/economy.ts / requests.ts / validation.ts / save.ts
  art/CharacterRig.tsx / registry.tsx / BoutiqueRoom.tsx
  features/home / studio / result / shop / gallery / settings
  platform/playgama.ts / storage.ts / mockBridge.ts
  audio/controller.ts
tests/
docs/asset-manifest.json / rights-register.csv / QA.md
README.md
```

- One reducer owns validated persistent game state; component-local state is only for current tab, transient hover/focus, open drawer, animation and one-level/multi-step undo history. Derive coin balance, tags, unlocked chapters and ownership from the store; never duplicate authoritative state in each screen. Copy immutable recipes on save.
- Suggested actions: START_REQUEST, SELECT_ITEM, SET_PALETTE, UNDO, RESET_LOOK, COMPLETE_REQUEST, CREDIT_CONFIRMED_AD, BUY_ITEM, EQUIP_DECOR, REMOVE_DECOR, SAVE_RECIPE, DELETE_RECIPE, SET_SETTINGS, LEAVE_STUDIO, RESET_SAVE. Validate every ID, compatibility and state transition; reject invalid actions safely. A requested temporary try-on in an approved ad mode changes only transient preview/eligibility, not owned IDs.
- Save with bounded schema validation, integer finite nonnegative coins, unique arrays, valid manifest IDs, valid request/chapter links, and a validated backup preceding the latest write. Corrupt JSON or missing ID must not crash. Migrate supported versions; handle unavailable persistence transparently. Save after meaningful actions and on visibilitychange/pagehide where supported; do not rely only on unload.
- Build asset references relative to nested hosting. Use Vite base './'. Separate development-only mock from production through an explicit build flag; do not leak test rewards or dev panels. Do not hard-code any Playgama IDs. Graceful SDK timeout/fail-open to the normal free game; only eligible approved mode has real ad controls.
- No API keys or secrets in the client. Do not add login, database, cookies for tracking, custom analytics, or arbitrary dependencies. Include pinned dependencies and licenses; inspect network in standalone. Avoid unnecessary rerenders: memoize pure SVG asset components, render swatches with SVG properties, lazy-load nonessential shop/gallery view code if helpful, keep initial art light, use transform/opacity and minimal DOM.
- Performance test: measure the named initial compressed payload, time to first usable control, interaction latency and FPS. Review layouts with no cumulative jumps. Offline reload should work after initial load where browser caching supports it; if using an offline cache, only cache approved same-origin game files, never ads. Do not claim full offline behavior in Playgama.

### Audio and motion controller

| Event | Gentle response |
|---|---|
| Start / customer arrival | optional short soft door chime and wave after user gesture |
| Item selection | 100–180 ms subtle visual change, selection outline, quiet original fabric-like tap |
| Paint | stamp immediately, tiny swish, tap alternative, no required drag |
| Finish | 0.6 s skippable curtain, soft original chord, readable thank-you |
| Decor | simple position cue and light click; no screen shake |
| Leave, tab hidden, ad pause | mute/suspend audio and preserve game |

Use original Web Audio synthesis or locally licensed audio; no copyrighted recordings. Offer master Mute and Music/SFX volume controls in Settings using the defined schema; validate values between 0 and 1. Audio must be disabled until a user gesture; autoplay rejection must not break the game. Respect system and in-game reduced motion via static result, no flashing, no excessive effects. Functionality must be identical in silent and reduced-motion mode.

## 7. Five screens

| Screen | Working controls |
|---|---|
| Boutique Home | Customer/story card, Play, Free Style, Shop, Gallery, Town Postcards, Mute/Settings |
| Styling Studio | Responsive SVG preview with outfit swatches, four category tabs, selected state, Undo, Done and exit |
| Result & Reveal | Skippable curtain, matched-theme pins (no failure treatment), coins, save look, optional approved ad, Next Customer and Home |
| Decorate & Shop | Room preview with four slots, prices/ownership, equip/remove owned decor, preview and buy wardrobe items |
| Saved Gallery | Render saved recipes using same rig; preview and delete; no screenshots |

Postcards and settings are accessible drawers/dialogs, not extra screens. All modals have close, keyboard focus and escape; no overflow or invisible buttons at mobile widths. Thumbnail art must match actual selectable assets.

### Detailed responsive UI and interaction contract

Use the same five screens; Settings, postcards and parent information are drawers/dialogs, not additional routes. Avoid a marketing landing page, dashboard, unnecessary badges or instructional text that repeats the visible action.

**Home:** top left small studio/game wordmark, top right balance and mute/settings. Above-fold customer card with character art, one sentence and 2–3 tag chips; strong Start Styling button. Present room preview and smaller Shop, Gallery, Postcards and Free Style controls. Show chapter availability with simple completed/available labels, no progress pressure. Restore an unfinished draft from a Resume button; do not overwrite it silently when opening another request. A visible finish/leave route remains available.

**Studio:** fixed header with back, customer brief, tags and coin balance. Character preview uses upper ~45% portrait area, with actual full figure and current item name. Beneath it, visible four swatches with labels/selected check; category tabs in a fixed row; owned/unowned tiles in a 3-column grid at typical portrait size. Locked tiles show price and deliberate shop link, never auto-open an ad. Keep Undo and Done sticky above safe-area bottom. Change preview instantly on tap. Allow close/back with saved draft; Reset Look uses confirmation when changes exist. In landscape, preview left and controls/grid right, without squashing artwork.

**Result:** show skippable reveal with completed actual rig, short customer response, matched theme icons (not beauty scores), earned coin action already committed, Save Look, Home and Next Customer. If no tags matched, still celebrate completing the request; no red X, failure meter or sad reaction. For duplicate completion show factual "Already saved" where appropriate. Any optional eligible ad control is visually secondary and never required; no development ad controls in production.

**Shop/Decorate:** switch between wardrobe and room tabs within the same screen. Grid shows accurate asset thumbnail, name, fixed coin price or Owned, preview, buy/equip button. Sorting: owned/free first, then category/price. Preview does not deduct. Insufficient funds message gives neutral information and return to play/free style. Confirm spending when appropriate; no ad nags, popovers or impulse timers. Decoration preview shows 4 clear slots with empty/default option and visible equipped state. Equip/remove/undo last appearance change only; purchase remains owned.

**Gallery:** cards render each recipe via the same rig; small customer name, palette label and preview, delete with confirmation. No real photos, public sharing, ratings or exported personal data. Empty state offers Free Style. A deleted gallery card never removes clothing ownership. Postcard drawer shows 3 original customer cards; a completed card can be placed in the window, with progress described factually and no locked purchase.

**Accessibility:** all crucial controls at least 44 × 44 CSS px, clear semantic accessible name, focus rings, input alternatives, contrast target 4.5:1 for normal text and 3:1 for large text, tags use readable text plus icon not color alone, screen-reader status for purchases and saves without repetitive animation announcements. Test portrait 320×568, 360×640, 390×844, tablet, landscape 640×360 and desktop 16:9; safe-area padding, viewport resizing, inner grid scroll (not host-page scroll), no clipping of sticky buttons. Avoid hover-only interactions. Dialogs trap focus only while open, have Escape/close and return focus.

## 8. Implementation order and acceptance

1. Implement schema, registry, deterministic requests, save adapter and pure match/purchase/reward reducers.
2. Implement the SVG rig, all required assets and screens, then connect every action.
3. Add accessible feedback, story postcards, optional Town Requests and resilient save behavior.
4. Add dev-only Mock mode and tests. Keep production SDK code isolated and disabled until approval.
5. Run typecheck/build and test 360×640, 320×568, tablet, landscape and 16:9 iframe sizes. Test keyboard, touch, muted/reduced motion, offline standalone reload and blocked storage.
6. Test new save=100, 0/1/2/3 matching tags, replay/double click no duplicates, special request coins, shop prices, insufficient funds, equip/decor, postcards, gallery, reload during requests, mock success/close/error/duplicate reward, and all five routes. Confirm actual compressed initial size and all asset references.
7. Package the standalone runnable MVP. Produce honest QA results and asset rights register. Do not publish or enable real ads until the ten-person voluntary pilot and platform/child-safety review. Freeze extra art until pilot review.

## 9. QA matrix and production gate

Create automated tests for pure business logic and a manual check sheet. Severity P0: unsafe/unapproved ad behavior, data loss, invalid purchases or rewards, crash, broken navigation or hidden essential controls. P1: poor readability, misleading controls, repetitive content, reduced-motion failures or slow feedback. Resolve P0s before any public release.

| Group | Test cases and evidence required |
|---|---|
| First-use usability | Start without instructions, find customer, select one outfit, change swatch, apply/remove accessory, undo, press Done, explain goal, leave freely |
| Complete content | 3 customers, 9 authored chapters, 15 outfits ×4 palettes, 6 hair, 10 accessories, 4 paint, 4 décor items, all six tags; all IDs unique; all SVGs exist/fit; solved by starters |
| Shop and reward integrity | Unit-test section 5 examples; purchase/duplicate/insufficient funds, equip/remove, reload, request replay, postcard count, one-time coins, Town order sequence |
| State recovery | Refresh in Studio and Result; lose storage access; corrupted latest and valid backup; old save shape; invalid IDs; interrupted write; no silent corruption or accidental duplicate payment |
| Gallery / return | Save/edit via current recipe, render after restart, deleting recipe, restore interrupted draft; reopen story from chapter and voluntary Town request; date change causes no reward or progress loss |
| Mobile / iframe | 320×568, 360×640, 390×844, tablet and 16:9; Android Chrome, iOS Safari, desktop Chrome; real phones required before release; touch and keyboard; background/resume and safe-area clipping |
| Art and access | Fully clothed on every layer change; no flash or overlap; all choices visible; screen-reader labels, focus, tap targets, contrast, mute and reduced motion |
| Network / performance | No runtime third-party requests in standalone; packaged relative URLs work in nested folder; no missing asset; initial size under 2 MB target, named network ready ≤5s target, actual recorded frame and tap response |
| Platform mock | Simulated confirmed reward, fail/close/cancel, duplicate event, unavailable ad, pause, resume, SDK initialization timeout. Tests use isolated save and no actual ads |
| Approved portal release | Verify installed Bridge APIs, exact configuration, supported audience and partner portals, correct orientation, eligibility, ads off when unknown/ineligible, Bridge QA, actual ZIP extracted root index.html, no outside analytics |

Run npm typecheck, test and build scripts. Include a genuine pass/fail/untested report, build identifier, test device/browser, reproduction steps and known limitations. If a real mobile device or platform SDK QA tool is unavailable in AI Studio, state untested and provide manual steps; never invent results.

### Pilot and product improvement (research 14)

After local testing, run one voluntary pilot with 10 consenting adult/guardian proxy testers using neutral instructions, no coaching, optional exit and no recording of personal data. Record only aggregate counts and anonymous observations. Proposed early usability gates: at least 8/10 apply one style unassisted, 7/10 complete a first request, and at least 3/10 voluntarily play for three minutes (25% target rounded up); report Request 2 selection and defects. Idle time does not count. These are internal directional prototype gates, not a claim of child demand, retention or success; a child study needs its own reviewed consent/assent process. Do not force session duration or attempt to keep children online.

Improve in this order: P0 safety/save/crash first, P1 onboarding/mobile next, then art/content variety. Keep original 15-item scope until the pilot passes and an owner approves more art. After improvement, run a fresh comparable pilot. Only use aggregate legitimate portal metrics supplied in an eligible release; do not install custom trackers. If provided, measure cover clicks/impressions, genuine gameplay starts/launches, voluntary return cohorts and quality reports, with denominators and build date. Never manufacture plays, ad views or qualification. Portal thresholds must be confirmed in the actual title dashboard; no promise of revenue.

## 10. Publishing, original rights and asset workflow

The selected commercial platform is Playgama. Build local first, then prepare a separate eligible portal release. Do not integrate additional portals or native app ports in this MVP. Ask Playgama support to confirm in writing: the actual child/family audience, required consent/SDK data practices and cloud storage, approved ad formats, eligibility detection, applicable partner exclusions and content/content-rating requirements. If incompatible, keep the prototype ad-free and seek an eligible alternative with owner approval. This is a release permission issue, not a reason to create a fake age gate. Poki/CrazyGames/Google Play/Apple are only future possibilities; no exclusivity contract or paid promotion is authorized.

Delivery package: production index.html at ZIP root (not dist/index.html inside an extra directory), local asset files, tested relative paths, and the reviewed Playgama config beside index.html for the approved portal version. No arbitrary external ads, Google Analytics or mandatory login. Confirm current Playgama tech and artwork dimensions before upload; the local payload target above is not a promise of portal approval. Record QA and published title progress in GameForge HQ manually after owner review.

### Rights and privacy release checklist (research 13)

- All character designs, motifs, environment, UI icons, sounds, text and marketing art must be original or commercially licensed for redistribution. Keep editable SVG/TSX source, sketch and meaningful human-edit history. Never use recognizable copyrighted characters, logos, ripped assets, famous music, existing brand UI or competitor screenshots as generation references. 
- Maintain docs/rights-register.csv: assetId,path,type,creator,creationDate,source,toolVersion,license,commercialUse,modification,redistribution,attribution,humanEdits,proofLocation,reviewStatus. Use a unique asset ID shared with the manifest. Log AI tool/terms and human changes if applicable; do not claim AI output is automatically copyright-owned. Verify actual licenses and contractor agreements; unknown or failed rights status blocks release. Include dependency and font license notices. Check the game and studio names for potential trademark conflicts before commercial release.
- Keep fictional game data only: no names entered by players, age, address, photos, location, account, camera/microphone, chat, identifiers, behavioral tracking or unsolicited notifications. Parent information drawer explains the real local save behavior, reset/clear data and absence of purchases in the prototype. It must not invite children to supply information.
- Inspect the implemented network flows and hosting/CDN logs, storage and retention, provider SDK disclosures and partner settings. Applicable child privacy requirements (India DPDP, US COPPA including amended rules, and EU GDPR where relevant) must be reviewed against actual data flows by the responsible owner and qualified adviser before publication. Use approved platform eligibility only; no guess based on a label. This prompt cannot certify legal compliance or rights.
- Confirm clear release owner sign-off for rights, privacy, actual platform terms and audience eligibility. No real ads for children or unknown audiences; no live SDK or ads in the standalone pilot.

## 11. Store listing and discovery assets (research 1 and 11)

Once the real MVP works, create a small marketing kit from actual game artwork and actual gameplay. Do not substitute marketing screenshots, animations or fake UI for finishing the game. No extra in-game promotional panels.

- Consistent game title: Magic Makeover Town (subject to name review). One-line pitch: Meet imaginative customers, create outfits for their stories, and decorate your cozy fashion boutique.
- Description: "Meet Mira, Pip and Nia, style original outfits with colorful swatches, celebrate customer stories, collect town postcards and decorate your boutique. Create freely and save your favorite looks." Only describe actual approved features. SEO/metadata title: Magic Makeover Town – Creative Dress-Up Game. Tags: dress-up, fashion, creative, boutique, decoration, family-friendly where accurate and allowed.
- Cover A: one expressive original customer, attractive actual outfit and two authentic style choices. Cover B: inviting boutique with character and clear request. Test readability at small thumbnail size; choose based on adult/guardian understanding, not fake promises. Do not imitate competitor covers or use stock franchise art.
- Prepare four actual screenshot compositions: Boutique Home with customer; Studio with real selection; completed reveal; shop/decor or gallery. Export only genuine rendered gameplay. Prepare an 8–15 second preview concept: arrival → item choice → reveal → decor, understandable without sound. If video capture is not supported, provide capture instructions instead of claiming a video was created.
- Launch sequence: verify platform eligibility and QA; submit actual build and truthful art; request genuine feedback from adult reviewers or permitted family-friendly communities; track genuine aggregate feedback where available; improve one observable issue per release. No fake clicks, artificial plays/ad shows, child-targeted profiling, bought traffic or unverified earning claims.

## 12. Research traceability — why these rules exist

The research archive checked 18 December 2026 is background, not additional implementation scope. The links below preserve the practical evidence behind the design. Do not fetch them from game runtime or copy their proprietary designs. Research observations are not proof of our game's demand, earnings or retention.

| Research area | How this build applies it | Source |
|---|---|---|
| 1. Audience | Simple language, inclusive creative choices, guardian-aware privacy, honest audience classification | [UNICEF RITEC](https://www.unicef.org/innocenti/reports/responsible-innovation-technology-children), [NN/g children UX](https://www.nngroup.com/reports/children-on-the-web/) |
| 2. Game design psychology | Agency, competence, gentle feedback and no appearance ranking or compulsion | [Self-determination study](https://selfdeterminationtheory.org/SDT/documents/2006_RyanRigbyPrzybylski_MandE.pdf), [UNICEF design cards](https://www.unicef.org/childrightsandbusiness/reports/ritec-game-design-features-childrens-well-being-card-deck) |
| 3. Replayability | Three character arcs, town themes, postcard collection, free style, optional deterministic recurring requests | [Toca Boca listing](https://play.google.com/store/apps/details?gl=in&id=com.tocaboca.tocalifeworld), [Avatar World listing](https://play.google.com/store/apps/details?id=com.pazugames.avatarworld), [Jane's Fashion Studio](https://poki.com/en/g/janes-fashion-studio) |
| 4. Player complaints | Save integrity, generous free content, no intrusive ad flow, unique dialogue and motion support | Toca Boca and Avatar World listings, plus [Super Stylist selected public reviews](https://play.google.com/store/apps/details?gl=in&hl=en&id=com.cocoplay.fashion.style); nine-review small sample only |
| 5. Art | Original Lantern & Thread art bible, shared rig, accurate SVG thumbnails, pose-compatible layers | [MDN SVG](https://developer.mozilla.org/en-US/docs/Web/SVG), [MDN image formats](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types) |
| 6. UI/UX | Large touch targets, non-drag alternatives, accessible contrast, mobile and desktop layouts | [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [enhanced target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced) |
| 7. Engineering | Static build, one source of state, small SVG assets, fallback and save validation | [React state](https://react.dev/learn/choosing-the-state-structure), [Vite build](https://vite.dev/guide/build), [storage quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), [Web Vitals](https://web.dev/articles/vitals) |
| 8. Production | Capped catalog, deterministic stories, asset manifest, inspect before scaling | [MDN image formats](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types), [CC licenses](https://creativecommons.org/cc-licenses/) |
| 9. Audio/animation | User-initiated original sound, reduced motion, pause/visibility handling | [MDN autoplay](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay), [reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion) |
| 10. Distribution | Playgama-first, approval, isolated SDK, reviewed game ZIP | [Playgama submission](https://wiki.playgama.com/playgama/submitting-a-game), [technical rules](https://wiki.playgama.com/playgama/game-requirements/technical-requirements), [privacy](https://playgama.com/confidential), [Bridge](https://github.com/playgama/bridge) |
| 11. Marketing | Truthful title/cover/screenshots, authentic preview, adult-facing feedback | [Google title links](https://developers.google.com/search/docs/appearance/title-link), [snippets](https://developers.google.com/search/docs/appearance/snippet), [Playgama submission](https://wiki.playgama.com/playgama/submitting-a-game) |
| 12. Monetization | Earn/spend in normal play; eligible optional rewards and natural-break ads only after approval | [Playgama ad rules](https://wiki.playgama.com/playgama/game-requirements/advertising-requirements), [FTC amendments](https://www.ftc.gov/news-events/news/press-releases/2025/01/ftc-finalizes-changes-childrens-privacy-rule-limiting-companies-ability-monetize-kids-data) |
| 13. Rights/privacy | Rights records, name clearance, local fictional data, release review | [India copyright handbook](https://copyright.gov.in/documents/handbook.html), [US AI copyright report](https://www.copyright.gov/newsnet/2025/1060.html), [FTC COPPA FAQ](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions), [India DPDP Act](https://www.meity.gov.in/static/uploads/2024/02/Digital-Personal-Data-Protection-Act-2023.pdf), [EU GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/) |
| 14. QA | Actual testing, proxy pilot, device matrix, genuine authorized aggregate reporting | [NN/g usability testing](https://media.nngroup.com/media/articles/attachments/Usability-Testing-101_SizeA4.pdf), [Chrome Device Mode](https://developer.chrome.com/docs/devtools/device-mode), [Playgama statistics](https://wiki.playgama.com/playgama/faq/payments-and-statistics) |

## 13. Final delivery contract — do the work in order

Phase A: working app shell, registry and pure tests. Phase B: all capped art and nine customer requests with functional five screens. Phase C: local saving, validated economy, gallery, town templates, audio/motion/accessibility and dev-only mock. Phase D: executable build, device/QA report, manifest, rights register, marketing kit using actual assets and portal-ready ZIP preparation; actual platform integration/ads only in the approved release. Do not start a new feature or expand asset counts before these phases work.

Finish by providing: exact file tree, runnable project, scripts for install/dev/typecheck/test/build, concise README, production dist, ZIP, tested screen captures if supported, measured size, honest QA and release blocker list. If AI Studio cannot output a ZIP or run device/SDK tests, provide actual project files and exact local build commands and mark those checks untested. Never substitute a beautiful but nonfunctional mockup. 

Build the application now. Return working project files, not just a plan, pseudocode or screenshots.
