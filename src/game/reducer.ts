import { CUSTOMERS_BY_ID, DECOR_BY_ID, WARDROBE_BY_ID } from './content';
import {
  buyDecorItemPure,
  buyWardrobeItemPure,
  completeActiveRequestPure,
  creditConfirmedAdPure,
  deleteRecipeFromGalleryPure,
  equipDecorPure,
  removeDecorPure,
  saveRecipeToGalleryPure,
} from './economy';
import { buildTownRequest, getStoryRequestById } from './requests';
import type { GameAction, OutfitRecipe, SaveState } from './types';
import { createDefaultRecipe, createInitialSaveState } from './validation';

function clampUnit(n: number): number {
  if (!Number.isFinite(n)) return 0.5;
  return Math.max(0, Math.min(1, n));
}

export function gameReducer(state: SaveState, action: GameAction): SaveState {
  switch (action.type) {
    case 'HYDRATE_SAVE':
      return action.state;

    case 'START_REQUEST': {
      const customer = CUSTOMERS_BY_ID[action.customerId];
      if (!customer) return state;

      if (action.kind === 'free') {
        return {
          ...state,
          revision: state.revision + 1,
          activeRequest: null,
          pendingResult: null,
          draft: createDefaultRecipe(customer.id),
        };
      }

      if (action.kind === 'story') {
        const reqId = action.requestId ?? customer.requests[0].id;
        const found = getStoryRequestById(reqId);
        if (!found || found.customer.id !== customer.id) return state;
        return {
          ...state,
          revision: state.revision + 1,
          activeRequest: { kind: 'story', requestId: found.request.id, customerId: customer.id },
          pendingResult: null,
          draft: createDefaultRecipe(customer.id),
        };
      }

      // Town request
      const townReq = state.town.current ?? buildTownRequest(state.town.nextSequence);
      return {
        ...state,
        revision: state.revision + 1,
        activeRequest: { kind: 'town', requestId: townReq.id, customerId: townReq.customerId },
        pendingResult: null,
        draft: createDefaultRecipe(townReq.customerId),
        town: {
          ...state.town,
          current: townReq,
        },
      };
    }

    case 'RESUME_DRAFT': {
      if (!state.draft) return state;
      return state;
    }

    case 'SELECT_ITEM': {
      if (!state.draft) return state;

      if (action.itemId === null) {
        if (action.category === 'accessory') {
          return {
            ...state,
            revision: state.revision + 1,
            draft: { ...state.draft, accessoryId: null },
          };
        }
        if (action.category === 'paint') {
          return {
            ...state,
            revision: state.revision + 1,
            draft: { ...state.draft, paintId: null },
          };
        }
        return state;
      }

      const item = WARDROBE_BY_ID[action.itemId];
      if (!item || item.category !== action.category) return state;

      const isOwned = item.price === 0 || state.ownedIds.includes(item.id);
      const isTryOnAllowed = action.allowTryOnId === item.id;
      if (!isOwned && !isTryOnAllowed) {
        return state;
      }

      const nextDraft: OutfitRecipe = { ...state.draft };
      if (action.category === 'clothes') {
        nextDraft.clothesId = item.id;
        // Preserve matching palette slot index or default to first palette
        const oldClothes = WARDROBE_BY_ID[state.draft.clothesId];
        const oldIdx = Math.max(
          0,
          oldClothes?.palettes?.findIndex((p) => p.id === state.draft?.paletteId) ?? 0,
        );
        const nextPalette = item.palettes?.[oldIdx] ?? item.palettes?.[0];
        nextDraft.paletteId = nextPalette?.id ?? 'lake';
      } else if (action.category === 'hair') {
        nextDraft.hairId = item.id;
      } else if (action.category === 'accessory') {
        nextDraft.accessoryId = item.id;
      } else if (action.category === 'paint') {
        nextDraft.paintId = item.id;
      }

      return {
        ...state,
        revision: state.revision + 1,
        draft: nextDraft,
      };
    }

    case 'SET_PALETTE': {
      if (!state.draft) return state;
      const clothes = WARDROBE_BY_ID[state.draft.clothesId];
      if (!clothes?.palettes?.some((p) => p.id === action.paletteId)) return state;
      return {
        ...state,
        revision: state.revision + 1,
        draft: {
          ...state.draft,
          paletteId: action.paletteId,
        },
      };
    }

    case 'RESTORE_DRAFT': {
      return {
        ...state,
        revision: state.revision + 1,
        draft: { ...action.recipe },
      };
    }

    case 'RESET_LOOK': {
      if (!state.draft) return state;
      return {
        ...state,
        revision: state.revision + 1,
        draft: createDefaultRecipe(state.draft.customerId),
      };
    }

    case 'COMPLETE_REQUEST': {
      if (!state.draft) return state;
      if (!state.activeRequest) {
        // Free styling completion: snapshot without currency reward
        const customer = CUSTOMERS_BY_ID[state.draft.customerId] ?? CUSTOMERS_BY_ID.mira;
        return {
          ...state,
          revision: state.revision + 1,
          pendingResult: {
            requestId: `free-${state.revision + 1}`,
            recipe: { ...state.draft, id: `free-${state.revision + 1}` },
            matchedTags: [],
            earnedCoins: 0,
            feedback: `${customer.name} loves trying this free-style look in the boutique mirror!`,
          },
          draft: null,
        };
      }
      return completeActiveRequestPure(state);
    }

    case 'CLEAR_PENDING_RESULT': {
      if (!state.pendingResult && !state.activeRequest) return state;
      return {
        ...state,
        revision: state.revision + 1,
        pendingResult: null,
        activeRequest: null,
      };
    }

    case 'CREDIT_CONFIRMED_AD': {
      return creditConfirmedAdPure(state, action.placementKey, action.amount ?? 50);
    }

    case 'BUY_ITEM': {
      if (action.kind === 'wardrobe') {
        const res = buyWardrobeItemPure(state, action.itemId);
        return res.ok ? res.state : state;
      }
      const res = buyDecorItemPure(state, action.itemId);
      return res.ok ? res.state : state;
    }

    case 'EQUIP_DECOR': {
      return equipDecorPure(state, action.decorId);
    }

    case 'REMOVE_DECOR': {
      return removeDecorPure(state, action.slot);
    }

    case 'SAVE_RECIPE': {
      return saveRecipeToGalleryPure(state, action.recipe);
    }

    case 'DELETE_RECIPE': {
      return deleteRecipeFromGalleryPure(state, action.recipeId);
    }

    case 'SET_SETTINGS': {
      const next = { ...state.settings, ...action.patch };
      next.musicVolume = clampUnit(next.musicVolume);
      next.sfxVolume = clampUnit(next.sfxVolume);
      return {
        ...state,
        revision: state.revision + 1,
        settings: next,
      };
    }

    case 'LEAVE_STUDIO': {
      // Keep draft and activeRequest intact so player can Resume safely!
      return state;
    }

    case 'RESET_SAVE': {
      const preservedSettings = state.settings;
      const fresh = createInitialSaveState(preservedSettings.reducedMotion);
      return {
        ...fresh,
        settings: preservedSettings,
      };
    }

    default:
      return state;
  }
}

export function getDecorSlotName(decorId: string): string {
  return DECOR_BY_ID[decorId]?.name ?? decorId;
}
