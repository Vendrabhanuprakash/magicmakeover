import { CUSTOMERS_BY_ID, WARDROBE_BY_ID } from './content';
import { collectRecipeTags } from './economy';
import { getStoryRequestById } from './requests';
import type { OutfitRecipe, SaveState, Tag } from './types';

export function getActiveRequestDetails(state: SaveState): {
  kind: 'story' | 'town' | 'free';
  requestId: string;
  customerName: string;
  customerRole: string;
  line: string;
  requiredTags: Tag[];
  isCelebration: boolean;
} {
  const customerId = state.draft?.customerId ?? state.activeRequest?.customerId ?? 'mira';
  const customer = CUSTOMERS_BY_ID[customerId] ?? CUSTOMERS_BY_ID.mira;

  if (!state.activeRequest) {
    return {
      kind: 'free',
      requestId: 'free',
      customerName: customer.name,
      customerRole: customer.role,
      line: `Free styling with ${customer.name}. Mix any colors, silhouettes and patterns you like!`,
      requiredTags: [],
      isCelebration: false,
    };
  }

  if (state.activeRequest.kind === 'story') {
    const info = getStoryRequestById(state.activeRequest.requestId);
    if (info) {
      return {
        kind: 'story',
        requestId: info.request.id,
        customerName: info.customer.name,
        customerRole: info.customer.role,
        line: info.request.line,
        requiredTags: info.request.requiredTags,
        isCelebration: info.request.chapter === 3,
      };
    }
  }

  if (state.activeRequest.kind === 'town' && state.town.current) {
    return {
      kind: 'town',
      requestId: state.town.current.id,
      customerName: customer.name,
      customerRole: customer.role,
      line: state.town.current.line,
      requiredTags: state.town.current.requiredTags,
      isCelebration: false,
    };
  }

  return {
    kind: 'free',
    requestId: 'free',
    customerName: customer.name,
    customerRole: customer.role,
    line: `Free styling with ${customer.name}.`,
    requiredTags: [],
    isCelebration: false,
  };
}

export function getDraftTags(draft: OutfitRecipe | null): Tag[] {
  if (!draft) return [];
  return collectRecipeTags(draft);
}

export function getCurrentPaletteName(draft: OutfitRecipe | null): string {
  if (!draft) return '';
  const item = WARDROBE_BY_ID[draft.clothesId];
  const palette = item?.palettes?.find((p) => p.id === draft.paletteId) ?? item?.palettes?.[0];
  return palette?.name ?? '';
}

export function isItemOwned(state: SaveState, itemId: string): boolean {
  const item = WARDROBE_BY_ID[itemId];
  if (!item) return false;
  return item.price === 0 || state.ownedIds.includes(itemId);
}
