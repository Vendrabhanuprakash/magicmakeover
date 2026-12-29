import {
  CUSTOMERS,
  CUSTOMERS_BY_ID,
  DECOR_BY_ID,
  DECOR_ITEMS,
  STARTER_ITEM_IDS,
  TOWN_TEMPLATES,
  WARDROBE_BY_ID,
  WARDROBE_ITEMS,
} from './content';
import { matchRequestTags } from './economy';
import { buildTownRequest, getStoryRequestById } from './requests';
import type {
  ActiveRequest,
  DecorSlot,
  OutfitRecipe,
  ResultSnapshot,
  SaveState,
  Tag,
} from './types';

export function getSystemReducedMotion(): boolean {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }
  return false;
}

export function createInitialSaveState(reducedMotion = getSystemReducedMotion()): SaveState {
  return {
    version: 1,
    revision: 0,
    coins: 100,
    ownedIds: [...STARTER_ITEM_IDS],
    completedRequestIds: [],
    claimedPinKeys: [],
    claimedAdRewardIds: [],
    decorIds: [],
    equippedDecor: {},
    postcardIds: [],
    gallery: [],
    activeRequest: null,
    pendingResult: null,
    draft: null,
    town: {
      nextSequence: 1,
      lastCompletedSequence: 0,
      current: null,
    },
    settings: {
      muted: false,
      reducedMotion,
      musicVolume: 0.25,
      sfxVolume: 0.5,
      graphicsQuality: 'medium',
    },
  };
}

export function createDefaultRecipe(customerId: string): OutfitRecipe {
  const customer = CUSTOMERS_BY_ID[customerId] ?? CUSTOMERS[0];
  const defaultClothes = WARDROBE_BY_ID['dress-lantern'] ?? WARDROBE_ITEMS[0];
  const defaultPalette = defaultClothes.palettes?.[0]?.id ?? 'lake';
  const defaultHair = WARDROBE_BY_ID[customer.defaultHairId]?.id ?? 'hair-bob';
  return {
    id: `draft-${customer.id}`,
    customerId: customer.id,
    clothesId: defaultClothes.id,
    paletteId: defaultPalette,
    hairId: defaultHair,
    accessoryId: null,
    paintId: null,
  };
}

function clampUnit(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

function uniqueValidIds(arr: unknown, validSet: Set<string>): string[] {
  if (!Array.isArray(arr)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of arr) {
    if (typeof item === 'string' && validSet.has(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

export function sanitizeRecipe(raw: unknown): OutfitRecipe | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const customerId =
    typeof r.customerId === 'string' && CUSTOMERS_BY_ID[r.customerId] ? r.customerId : 'mira';
  const clothesItem =
    typeof r.clothesId === 'string' && WARDROBE_BY_ID[r.clothesId]?.category === 'clothes'
      ? WARDROBE_BY_ID[r.clothesId]
      : WARDROBE_BY_ID['dress-lantern'];
  const paletteId =
    typeof r.paletteId === 'string' && clothesItem.palettes?.some((p) => p.id === r.paletteId)
      ? r.paletteId
      : clothesItem.palettes?.[0]?.id ?? 'lake';
  const hairId =
    typeof r.hairId === 'string' && WARDROBE_BY_ID[r.hairId]?.category === 'hair'
      ? r.hairId
      : CUSTOMERS_BY_ID[customerId].defaultHairId;
  const accessoryId =
    typeof r.accessoryId === 'string' && WARDROBE_BY_ID[r.accessoryId]?.category === 'accessory'
      ? r.accessoryId
      : null;
  const paintId =
    typeof r.paintId === 'string' && WARDROBE_BY_ID[r.paintId]?.category === 'paint'
      ? r.paintId
      : null;

  return {
    id: typeof r.id === 'string' && r.id ? r.id : `look-${customerId}`,
    customerId,
    clothesId: clothesItem.id,
    paletteId,
    hairId,
    accessoryId,
    paintId,
  };
}

export function validateAndMigrateSave(raw: unknown): SaveState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const data = raw as Record<string, unknown>;

  // Version check (supports v1 and clean legacy/unversioned objects with valid coins)
  const version = data.version === undefined ? 1 : data.version;
  if (version !== 1) {
    return null;
  }

  if (typeof data.coins !== 'number' || !Number.isInteger(data.coins) || !Number.isFinite(data.coins) || data.coins < 0) {
    return null;
  }

  const wardrobeSet = new Set(WARDROBE_ITEMS.map((i) => i.id));
  const decorSet = new Set(DECOR_ITEMS.map((d) => d.id));
  const customerSet = new Set(CUSTOMERS.map((c) => c.id));
  const storyIdSet = new Set(CUSTOMERS.flatMap((c) => c.requests.map((r) => r.id)));

  const ownedSet = new Set<string>([
    ...STARTER_ITEM_IDS,
    ...uniqueValidIds(data.ownedIds, wardrobeSet),
  ]);

  const completedRequestIds = uniqueValidIds(data.completedRequestIds, storyIdSet);
  const decorIds = uniqueValidIds(data.decorIds, decorSet);

  const claimedPinKeys: string[] = [];
  if (Array.isArray(data.claimedPinKeys)) {
    const pinSeen = new Set<string>();
    const validTags = new Set<Tag>(['blue', 'gold', 'cozy', 'floral', 'playful', 'star']);
    for (const k of data.claimedPinKeys) {
      if (typeof k === 'string') {
        const [reqId, tag] = k.split(':');
        if (storyIdSet.has(reqId) && validTags.has(tag as Tag) && !pinSeen.has(k)) {
          pinSeen.add(k);
          claimedPinKeys.push(k);
        }
      }
    }
  }

  const claimedAdRewardIds: string[] = [];
  if (Array.isArray(data.claimedAdRewardIds)) {
    const adSeen = new Set<string>();
    for (const k of data.claimedAdRewardIds) {
      if (typeof k === 'string' && k.length > 0 && !adSeen.has(k)) {
        adSeen.add(k);
        claimedAdRewardIds.push(k);
      }
    }
  }

  const equippedDecor: Partial<Record<DecorSlot, string>> = {};
  if (data.equippedDecor && typeof data.equippedDecor === 'object') {
    const eq = data.equippedDecor as Record<string, unknown>;
    (['window', 'floor', 'shelf', 'wall'] as DecorSlot[]).forEach((slot) => {
      const id = eq[slot];
      if (typeof id === 'string' && decorIds.includes(id) && DECOR_BY_ID[id]?.slot === slot) {
        equippedDecor[slot] = id;
      }
    });
  }

  const postcardSet = new Set<string>(uniqueValidIds(data.postcardIds, customerSet));
  for (const c of CUSTOMERS) {
    if (c.requests.every((r) => completedRequestIds.includes(r.id))) {
      postcardSet.add(c.id);
    }
  }

  const gallery: OutfitRecipe[] = [];
  if (Array.isArray(data.gallery)) {
    const seenIds = new Set<string>();
    for (const entry of data.gallery) {
      const clean = sanitizeRecipe(entry);
      if (clean && !seenIds.has(clean.id)) {
        seenIds.add(clean.id);
        gallery.push(clean);
      }
      if (gallery.length >= 40) break;
    }
  }

  let activeRequest: ActiveRequest | null = null;
  if (data.activeRequest && typeof data.activeRequest === 'object') {
    const ar = data.activeRequest as Record<string, unknown>;
    if (
      (ar.kind === 'story' || ar.kind === 'town') &&
      typeof ar.requestId === 'string' &&
      typeof ar.customerId === 'string' &&
      customerSet.has(ar.customerId)
    ) {
      if (ar.kind === 'story' && getStoryRequestById(ar.requestId)) {
        activeRequest = { kind: 'story', requestId: ar.requestId, customerId: ar.customerId };
      } else if (ar.kind === 'town' && /^town-\d+$/.test(ar.requestId)) {
        activeRequest = { kind: 'town', requestId: ar.requestId, customerId: ar.customerId };
      }
    }
  }

  let pendingResult: ResultSnapshot | null = null;
  if (data.pendingResult && typeof data.pendingResult === 'object') {
    const pr = data.pendingResult as Record<string, unknown>;
    const cleanRecipe = sanitizeRecipe(pr.recipe);
    if (
      typeof pr.requestId === 'string' &&
      cleanRecipe &&
      Array.isArray(pr.matchedTags) &&
      typeof pr.earnedCoins === 'number' &&
      Number.isFinite(pr.earnedCoins) &&
      pr.earnedCoins >= 0 &&
      typeof pr.feedback === 'string'
    ) {
      const validTags = new Set<Tag>(['blue', 'gold', 'cozy', 'floral', 'playful', 'star']);
      const matchedTags = pr.matchedTags.filter((t): t is Tag => typeof t === 'string' && validTags.has(t as Tag));
      pendingResult = {
        requestId: pr.requestId,
        recipe: cleanRecipe,
        matchedTags,
        earnedCoins: Math.floor(pr.earnedCoins),
        feedback: pr.feedback,
      };
    }
  }

  const draft = data.draft ? sanitizeRecipe(data.draft) : null;

  const rawTown = data.town && typeof data.town === 'object' ? (data.town as Record<string, unknown>) : {};
  const lastCompletedSequence =
    typeof rawTown.lastCompletedSequence === 'number' &&
    Number.isInteger(rawTown.lastCompletedSequence) &&
    rawTown.lastCompletedSequence >= 0
      ? rawTown.lastCompletedSequence
      : 0;
  const nextSequence =
    typeof rawTown.nextSequence === 'number' &&
    Number.isInteger(rawTown.nextSequence) &&
    rawTown.nextSequence >= Math.max(1, lastCompletedSequence + 1)
      ? rawTown.nextSequence
      : lastCompletedSequence + 1;

  const currentTown = buildTownRequest(nextSequence);

  const rawSettings =
    data.settings && typeof data.settings === 'object' ? (data.settings as Record<string, unknown>) : {};

  const revision =
    typeof data.revision === 'number' && Number.isInteger(data.revision) && data.revision >= 0
      ? data.revision
      : 0;

  return {
    version: 1,
    revision,
    coins: data.coins,
    ownedIds: Array.from(ownedSet),
    completedRequestIds,
    claimedPinKeys,
    claimedAdRewardIds,
    decorIds,
    equippedDecor,
    postcardIds: Array.from(postcardSet),
    gallery,
    activeRequest,
    pendingResult,
    draft,
    town: {
      nextSequence,
      lastCompletedSequence,
      current: rawTown.current ? currentTown : null,
    },
    settings: {
      muted: typeof rawSettings.muted === 'boolean' ? rawSettings.muted : false,
      reducedMotion:
        typeof rawSettings.reducedMotion === 'boolean'
          ? rawSettings.reducedMotion
          : getSystemReducedMotion(),
      musicVolume: clampUnit(rawSettings.musicVolume, 0.25),
      sfxVolume: clampUnit(rawSettings.sfxVolume, 0.5),
      graphicsQuality:
        rawSettings.graphicsQuality === 'low' ||
        rawSettings.graphicsQuality === 'medium' ||
        rawSettings.graphicsQuality === 'high'
          ? rawSettings.graphicsQuality
          : 'medium',
    },
  };
}

export function checkCatalogIntegrity(): string[] {
  const errors: string[] = [];
  if (CUSTOMERS.length !== 3) errors.push(`Expected 3 customers, found ${CUSTOMERS.length}`);
  const clothes = WARDROBE_ITEMS.filter((i) => i.category === 'clothes');
  const hair = WARDROBE_ITEMS.filter((i) => i.category === 'hair');
  const acc = WARDROBE_ITEMS.filter((i) => i.category === 'accessory');
  const paint = WARDROBE_ITEMS.filter((i) => i.category === 'paint');
  if (clothes.length !== 15) errors.push(`Expected 15 clothes, found ${clothes.length}`);
  if (hair.length !== 6) errors.push(`Expected 6 hair, found ${hair.length}`);
  if (acc.length !== 10) errors.push(`Expected 10 accessories, found ${acc.length}`);
  if (paint.length !== 4) errors.push(`Expected 4 paints, found ${paint.length}`);
  if (DECOR_ITEMS.length !== 4) errors.push(`Expected 4 decor items, found ${DECOR_ITEMS.length}`);

  const seenIds = new Set<string>();
  for (const item of WARDROBE_ITEMS) {
    if (seenIds.has(item.id)) errors.push(`Duplicate wardrobe ID: ${item.id}`);
    seenIds.add(item.id);
    if (item.category === 'clothes') {
      if (!item.palettes || item.palettes.length !== 4) {
        errors.push(`Outfit ${item.id} must have exactly 4 palettes`);
      } else {
        const hasBlue = item.palettes.some((p) => p.tags.includes('blue'));
        const hasGold = item.palettes.some((p) => p.tags.includes('gold'));
        if (!hasBlue || !hasGold) {
          errors.push(`Outfit ${item.id} must include blue and gold palettes`);
        }
      }
    }
  }
  return errors;
}

export function findStarterSolution(requiredTags: Tag[]): OutfitRecipe | null {
  const starterClothes = WARDROBE_ITEMS.filter((i) => i.category === 'clothes' && i.price === 0);
  const starterAccs: Array<string | null> = [
    null,
    ...WARDROBE_ITEMS.filter((i) => i.category === 'accessory' && i.price === 0).map((i) => i.id),
  ];
  const starterPaints: Array<string | null> = [
    null,
    ...WARDROBE_ITEMS.filter((i) => i.category === 'paint' && i.price === 0).map((i) => i.id),
  ];

  for (const clothes of starterClothes) {
    for (const palette of clothes.palettes ?? []) {
      for (const accId of starterAccs) {
        for (const paintId of starterPaints) {
          const recipe: OutfitRecipe = {
            id: 'test',
            customerId: 'mira',
            clothesId: clothes.id,
            paletteId: palette.id,
            hairId: 'hair-bob',
            accessoryId: accId,
            paintId,
          };
          const matched = matchRequestTags(requiredTags, recipe);
          if (matched.length === requiredTags.length) {
            return recipe;
          }
        }
      }
    }
  }
  return null;
}

export function checkFreeReachability(): string[] {
  const failures: string[] = [];
  for (const c of CUSTOMERS) {
    for (const req of c.requests) {
      if (!findStarterSolution(req.requiredTags)) {
        failures.push(`Story ${req.id} (${req.requiredTags.join(', ')}) has no starter solution`);
      }
    }
  }
  for (const tpl of TOWN_TEMPLATES) {
    if (!findStarterSolution(tpl.requiredTags)) {
      failures.push(`Town template ${tpl.key} (${tpl.requiredTags.join(', ')}) has no starter solution`);
    }
  }
  return failures;
}
