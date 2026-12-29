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

export type GraphicsQuality = 'low' | 'medium' | 'high';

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
  town: {
    nextSequence: number;
    lastCompletedSequence: number;
    current: TownRequest | null;
  };
  settings: {
    muted: boolean;
    reducedMotion: boolean;
    musicVolume: number;
    sfxVolume: number;
    graphicsQuality?: GraphicsQuality;
  };
}

export interface TownTemplate {
  key: string;
  title: string;
  line: string;
  requiredTags: Tag[];
}

export interface PostcardInfo {
  customerId: string;
  title: string;
  subtitle: string;
  message: string;
  accentColor: string;
}

export type GameAction =
  | {
      type: 'START_REQUEST';
      kind: 'story' | 'town' | 'free';
      customerId: string;
      requestId?: string;
      preserveDraft?: boolean;
    }
  | {
      type: 'RESUME_DRAFT';
    }
  | {
      type: 'SELECT_ITEM';
      category: Category;
      itemId: string | null;
      allowTryOnId?: string | null;
    }
  | {
      type: 'SET_PALETTE';
      paletteId: string;
    }
  | {
      type: 'RESTORE_DRAFT';
      recipe: OutfitRecipe;
    }
  | {
      type: 'RESET_LOOK';
    }
  | {
      type: 'COMPLETE_REQUEST';
    }
  | {
      type: 'CLEAR_PENDING_RESULT';
    }
  | {
      type: 'CREDIT_CONFIRMED_AD';
      placementKey: string;
      amount?: number;
    }
  | {
      type: 'BUY_ITEM';
      itemId: string;
      kind: 'wardrobe' | 'decor';
    }
  | {
      type: 'EQUIP_DECOR';
      decorId: string;
    }
  | {
      type: 'REMOVE_DECOR';
      slot: DecorSlot;
    }
  | {
      type: 'SAVE_RECIPE';
      recipe: OutfitRecipe;
    }
  | {
      type: 'DELETE_RECIPE';
      recipeId: string;
    }
  | {
      type: 'SET_SETTINGS';
      patch: Partial<SaveState['settings']>;
    }
  | {
      type: 'LEAVE_STUDIO';
    }
  | {
      type: 'RESET_SAVE';
    }
  | {
      type: 'HYDRATE_SAVE';
      state: SaveState;
    };
