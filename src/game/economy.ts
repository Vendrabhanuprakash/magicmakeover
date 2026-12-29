import { CUSTOMERS_BY_ID, DECOR_BY_ID, WARDROBE_BY_ID } from './content';
import { buildCustomerFeedback, buildTownRequest, getStoryRequestById } from './requests';
import type {
  DecorSlot,
  OutfitRecipe,
  ResultSnapshot,
  SaveState,
  Tag,
} from './types';

export function collectRecipeTags(recipe: OutfitRecipe): Tag[] {
  const tagSet = new Set<Tag>();
  const clothes = WARDROBE_BY_ID[recipe.clothesId];
  if (clothes) {
    for (const tag of clothes.tags) tagSet.add(tag);
    const palette = clothes.palettes?.find((p) => p.id === recipe.paletteId) ?? clothes.palettes?.[0];
    if (palette) {
      for (const tag of palette.tags) tagSet.add(tag);
    }
  }
  if (recipe.accessoryId) {
    const acc = WARDROBE_BY_ID[recipe.accessoryId];
    if (acc) {
      for (const tag of acc.tags) tagSet.add(tag);
    }
  }
  if (recipe.paintId) {
    const paint = WARDROBE_BY_ID[recipe.paintId];
    if (paint) {
      for (const tag of paint.tags) tagSet.add(tag);
    }
  }
  return Array.from(tagSet);
}

export function matchRequestTags(requiredTags: Tag[], recipe: OutfitRecipe): Tag[] {
  const activeTags = new Set(collectRecipeTags(recipe));
  const seen = new Set<Tag>();
  const matched: Tag[] = [];
  for (const tag of requiredTags) {
    if (activeTags.has(tag) && !seen.has(tag)) {
      seen.add(tag);
      matched.push(tag);
    }
  }
  return matched;
}

export function completeActiveRequestPure(state: SaveState): SaveState {
  if (!state.activeRequest || !state.draft) {
    return state;
  }

  // Idempotency guard: if a pendingResult already exists for this exact request, do not pay again
  if (state.pendingResult && state.pendingResult.requestId === state.activeRequest.requestId) {
    return state;
  }

  const recipe: OutfitRecipe = {
    ...state.draft,
    id: `look-${state.activeRequest.requestId}-${state.revision + 1}`,
  };

  if (state.activeRequest.kind === 'story') {
    const storyInfo = getStoryRequestById(state.activeRequest.requestId);
    if (!storyInfo) return state;

    const { customer, request } = storyInfo;
    const matchedTags = matchRequestTags(request.requiredTags, recipe);
    const isFirstCompletion = !state.completedRequestIds.includes(request.id);
    let earnedCoins = isFirstCompletion ? request.baseCoins : 0;

    const nextClaimedPins = [...state.claimedPinKeys];
    for (const tag of matchedTags) {
      const pinKey = `${request.id}:${tag}`;
      if (!nextClaimedPins.includes(pinKey)) {
        nextClaimedPins.push(pinKey);
        earnedCoins += 10;
      }
    }

    const nextCompleted = isFirstCompletion
      ? [...state.completedRequestIds, request.id]
      : state.completedRequestIds;

    // Unlock permanent postcard automatically when all 3 chapters of this customer are complete
    const customerComplete = customer.requests.every((r) => nextCompleted.includes(r.id));
    const nextPostcards =
      customerComplete && !state.postcardIds.includes(customer.id)
        ? [...state.postcardIds, customer.id]
        : state.postcardIds;

    const snapshot: ResultSnapshot = {
      requestId: request.id,
      recipe,
      matchedTags,
      earnedCoins,
      feedback: buildCustomerFeedback(customer.id, request.id, matchedTags),
    };

    return {
      ...state,
      revision: state.revision + 1,
      coins: state.coins + earnedCoins,
      completedRequestIds: nextCompleted,
      claimedPinKeys: nextClaimedPins,
      postcardIds: nextPostcards,
      pendingResult: snapshot,
      draft: null,
    };
  }

  // Town Request completion
  const currentTown = state.town.current;
  if (!currentTown || currentTown.id !== state.activeRequest.requestId) {
    return state;
  }

  const seqMatch = /^town-(\d+)$/.exec(currentTown.id);
  const seq = seqMatch ? Number(seqMatch[1]) : state.town.nextSequence;
  if (seq <= state.town.lastCompletedSequence) {
    // Already credited for this sequence
    return state;
  }

  const matchedTags = matchRequestTags(currentTown.requiredTags, recipe);
  const earnedCoins = currentTown.baseCoins + matchedTags.length * 10;

  const snapshot: ResultSnapshot = {
    requestId: currentTown.id,
    recipe,
    matchedTags,
    earnedCoins,
    feedback: buildCustomerFeedback(currentTown.customerId, currentTown.id, matchedTags),
  };

  const nextSeq = seq + 1;
  return {
    ...state,
    revision: state.revision + 1,
    coins: state.coins + earnedCoins,
    pendingResult: snapshot,
    draft: null,
    town: {
      nextSequence: nextSeq,
      lastCompletedSequence: seq,
      current: buildTownRequest(nextSeq),
    },
  };
}

export function buyWardrobeItemPure(state: SaveState, itemId: string): { state: SaveState; ok: boolean; reason?: string } {
  const item = WARDROBE_BY_ID[itemId];
  if (!item) {
    return { state, ok: false, reason: 'Item not found.' };
  }
  if (state.ownedIds.includes(itemId) || item.price === 0) {
    return { state, ok: false, reason: 'Already owned.' };
  }
  if (state.coins < item.price) {
    return { state, ok: false, reason: 'Not enough coins yet.' };
  }
  return {
    ok: true,
    state: {
      ...state,
      revision: state.revision + 1,
      coins: state.coins - item.price,
      ownedIds: [...state.ownedIds, itemId],
    },
  };
}

export function buyDecorItemPure(state: SaveState, decorId: string): { state: SaveState; ok: boolean; reason?: string } {
  const decor = DECOR_BY_ID[decorId];
  if (!decor) {
    return { state, ok: false, reason: 'Decoration not found.' };
  }
  if (state.decorIds.includes(decorId)) {
    return { state, ok: false, reason: 'Already owned.' };
  }
  if (state.coins < decor.price) {
    return { state, ok: false, reason: 'Not enough coins yet.' };
  }
  return {
    ok: true,
    state: {
      ...state,
      revision: state.revision + 1,
      coins: state.coins - decor.price,
      decorIds: [...state.decorIds, decorId],
      equippedDecor: {
        ...state.equippedDecor,
        [decor.slot]: decorId,
      },
    },
  };
}

export function equipDecorPure(state: SaveState, decorId: string): SaveState {
  const decor = DECOR_BY_ID[decorId];
  if (!decor || !state.decorIds.includes(decorId)) return state;
  if (state.equippedDecor[decor.slot] === decorId) return state;
  return {
    ...state,
    revision: state.revision + 1,
    equippedDecor: {
      ...state.equippedDecor,
      [decor.slot]: decorId,
    },
  };
}

export function removeDecorPure(state: SaveState, slot: DecorSlot): SaveState {
  if (!state.equippedDecor[slot]) return state;
  const nextEquipped = { ...state.equippedDecor };
  delete nextEquipped[slot];
  return {
    ...state,
    revision: state.revision + 1,
    equippedDecor: nextEquipped,
  };
}

export function creditConfirmedAdPure(state: SaveState, placementKey: string, amount = 50): SaveState {
  if (!placementKey || state.claimedAdRewardIds.includes(placementKey)) {
    return state;
  }
  const safeAmount = Number.isInteger(amount) && amount > 0 ? amount : 50;
  return {
    ...state,
    revision: state.revision + 1,
    coins: state.coins + safeAmount,
    claimedAdRewardIds: [...state.claimedAdRewardIds, placementKey],
  };
}

export const MAX_GALLERY_RECIPES = 40;

export function saveRecipeToGalleryPure(state: SaveState, recipe: OutfitRecipe): SaveState {
  // Validate references
  if (!CUSTOMERS_BY_ID[recipe.customerId] || !WARDROBE_BY_ID[recipe.clothesId]) {
    return state;
  }
  const copy: OutfitRecipe = {
    id: recipe.id || `gallery-${state.revision + 1}-${Date.now()}`,
    customerId: recipe.customerId,
    clothesId: recipe.clothesId,
    paletteId: recipe.paletteId,
    hairId: recipe.hairId,
    accessoryId: recipe.accessoryId,
    paintId: recipe.paintId,
  };
  const deduped = state.gallery.filter((r) => r.id !== copy.id);
  const nextGallery = [copy, ...deduped].slice(0, MAX_GALLERY_RECIPES);
  return {
    ...state,
    revision: state.revision + 1,
    gallery: nextGallery,
  };
}

export function deleteRecipeFromGalleryPure(state: SaveState, recipeId: string): SaveState {
  const nextGallery = state.gallery.filter((r) => r.id !== recipeId);
  if (nextGallery.length === state.gallery.length) return state;
  return {
    ...state,
    revision: state.revision + 1,
    gallery: nextGallery,
  };
}
