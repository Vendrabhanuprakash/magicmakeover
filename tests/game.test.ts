import assert from 'node:assert/strict';
import test from 'node:test';
import { hasRegisteredSvgKey } from '../src/art/registry';
import { CUSTOMERS, DECOR_ITEMS, TOWN_TEMPLATES, WARDROBE_ITEMS } from '../src/game/content';
import {
  buyDecorItemPure,
  buyWardrobeItemPure,
  MAX_GALLERY_RECIPES,
} from '../src/game/economy';
import { gameReducer } from '../src/game/reducer';
import { buildTownRequest, getDailyThemeSuggestion, isStoryRequestUnlocked } from '../src/game/requests';
import { parseSavePair, SerializedSaveManager } from '../src/game/save';
import {
  checkCatalogIntegrity,
  checkFreeReachability,
  createInitialSaveState,
  validateAndMigrateSave,
} from '../src/game/validation';

test('catalog integrity and SVG registry completeness', () => {
  const errors = checkCatalogIntegrity();
  assert.deepEqual(errors, []);
  assert.equal(CUSTOMERS.length, 3);
  assert.equal(CUSTOMERS.flatMap((c) => c.requests).length, 9);
  assert.equal(DECOR_ITEMS.length, 4);

  for (const item of WARDROBE_ITEMS) {
    assert.equal(
      hasRegisteredSvgKey(item.category, item.svgKey),
      true,
      `Missing SVG registry entry for ${item.svgKey}`,
    );
  }
});

test('all 9 story requests and 6 town templates are solvable with starter items', () => {
  const failures = checkFreeReachability();
  assert.deepEqual(failures, []);
});

test('initial save state matches exact specification defaults', () => {
  const state = createInitialSaveState(false);
  assert.equal(state.version, 1);
  assert.equal(state.coins, 100);
  assert.equal(state.completedRequestIds.length, 0);
  assert.equal(state.claimedPinKeys.length, 0);
  assert.equal(state.decorIds.length, 0);
  assert.equal(state.gallery.length, 0);
  assert.equal(state.pendingResult, null);
  assert.equal(state.town.nextSequence, 1);
  assert.equal(state.town.lastCompletedSequence, 0);
  assert.equal(state.settings.musicVolume, 0.25);
  assert.equal(state.settings.sfxVolume, 0.5);
});

test('Section 5 economy: first Mira-1 with 0 matched tags gives +50 coins and unlocks Chapter 2', () => {
  let state = createInitialSaveState(false);
  state = gameReducer(state, {
    type: 'START_REQUEST',
    kind: 'story',
    customerId: 'mira',
    requestId: 'mira-1',
  });
  // Choose outfit-kite (playful) + berry (no blue/cozy) -> 0 matched tags for mira-1 (blue, cozy)
  state = gameReducer(state, { type: 'SELECT_ITEM', category: 'clothes', itemId: 'outfit-kite' });
  state = gameReducer(state, { type: 'SET_PALETTE', paletteId: 'berry' });
  state = gameReducer(state, { type: 'COMPLETE_REQUEST' });

  assert.equal(state.coins, 150);
  assert.deepEqual(state.pendingResult?.matchedTags, []);
  assert.equal(state.pendingResult?.earnedCoins, 50);
  assert.ok(state.completedRequestIds.includes('mira-1'));
  assert.equal(isStoryRequestUnlocked(CUSTOMERS[0], CUSTOMERS[0].requests[1], state.completedRequestIds), true);

  // Replay Mira-1 after 0-match and match Blue -> +10 for new Blue pin only
  state = gameReducer(state, { type: 'CLEAR_PENDING_RESULT' });
  state = gameReducer(state, {
    type: 'START_REQUEST',
    kind: 'story',
    customerId: 'mira',
    requestId: 'mira-1',
  });
  state = gameReducer(state, { type: 'SELECT_ITEM', category: 'clothes', itemId: 'outfit-kite' });
  state = gameReducer(state, { type: 'SET_PALETTE', paletteId: 'sky' }); // blue tag
  state = gameReducer(state, { type: 'COMPLETE_REQUEST' });

  assert.equal(state.coins, 160);
  assert.deepEqual(state.pendingResult?.matchedTags, ['blue']);
  assert.equal(state.pendingResult?.earnedCoins, 10);
});

test('Section 5 economy: first Mira-1 with both matched tags gives 170 coins, replay gives 0', () => {
  let state = createInitialSaveState(false);
  state = gameReducer(state, {
    type: 'START_REQUEST',
    kind: 'story',
    customerId: 'mira',
    requestId: 'mira-1',
  });
  // dress-lantern (cozy) + lake (blue) -> both blue & cozy
  state = gameReducer(state, { type: 'COMPLETE_REQUEST' });

  assert.equal(state.coins, 170);
  assert.equal(state.claimedPinKeys.length, 2);

  // Double-click COMPLETE_REQUEST guard
  const doubleComplete = gameReducer(state, { type: 'COMPLETE_REQUEST' });
  assert.equal(doubleComplete.coins, 170);

  // Replay with same tags -> 0 extra coins
  state = gameReducer(state, { type: 'CLEAR_PENDING_RESULT' });
  state = gameReducer(state, {
    type: 'START_REQUEST',
    kind: 'story',
    customerId: 'mira',
    requestId: 'mira-1',
  });
  state = gameReducer(state, { type: 'COMPLETE_REQUEST' });
  assert.equal(state.coins, 170);
  assert.equal(state.pendingResult?.earnedCoins, 0);
});

test('Chapter 3 celebration grants +100 +30 and unlocks permanent postcard', () => {
  let state = createInitialSaveState(false);
  // Complete Mira 1 & 2 first
  state = {
    ...state,
    completedRequestIds: ['mira-1', 'mira-2'],
  };
  state = gameReducer(state, {
    type: 'START_REQUEST',
    kind: 'story',
    customerId: 'mira',
    requestId: 'mira-3',
  });
  // mira-3 requires gold, star, floral -> dress-moon (star) + starlight (gold) + acc-leaf-clip (floral)
  state = gameReducer(state, { type: 'SELECT_ITEM', category: 'clothes', itemId: 'dress-moon' });
  state = gameReducer(state, { type: 'SET_PALETTE', paletteId: 'starlight' });
  state = gameReducer(state, { type: 'SELECT_ITEM', category: 'accessory', itemId: 'acc-leaf-clip' });
  state = gameReducer(state, { type: 'COMPLETE_REQUEST' });

  assert.equal(state.coins, 230);
  assert.equal(state.pendingResult?.earnedCoins, 130);
  assert.ok(state.postcardIds.includes('mira'));
});

test('Shop purchase, duplicate guard, insufficient funds, and decor equip/remove', () => {
  let state = { ...createInitialSaveState(false), coins: 170 };

  const buyDecor = buyDecorItemPure(state, 'decor-window-lantern');
  assert.equal(buyDecor.ok, true);
  assert.equal(buyDecor.state.coins, 20);
  assert.ok(buyDecor.state.decorIds.includes('decor-window-lantern'));
  assert.equal(buyDecor.state.equippedDecor.window, 'decor-window-lantern');

  // Remove & re-equip without changing balance
  state = gameReducer(buyDecor.state, { type: 'REMOVE_DECOR', slot: 'window' });
  assert.equal(state.equippedDecor.window, undefined);
  assert.equal(state.coins, 20);
  state = gameReducer(state, { type: 'EQUIP_DECOR', decorId: 'decor-window-lantern' });
  assert.equal(state.equippedDecor.window, 'decor-window-lantern');
  assert.equal(state.coins, 20);

  // Duplicate decor purchase rejected
  const dupDecor = buyDecorItemPure(state, 'decor-window-lantern');
  assert.equal(dupDecor.ok, false);
  assert.equal(dupDecor.state.coins, 20);

  // Insufficient funds rejected
  const brokeBuy = buyWardrobeItemPure(state, 'dress-flower');
  assert.equal(brokeBuy.ok, false);
  assert.equal(brokeBuy.state.coins, 20);
});

test('Town order deterministic rotation, single payment, and idempotency', () => {
  const req1 = buildTownRequest(1);
  const req2 = buildTownRequest(2);
  assert.equal(req1.id, 'town-1');
  assert.equal(req2.id, 'town-2');
  assert.notEqual(req1.line, req2.line);

  let state = createInitialSaveState(false);
  state = gameReducer(state, { type: 'START_REQUEST', kind: 'town', customerId: 'mira' });
  state = gameReducer(state, { type: 'COMPLETE_REQUEST' });
  const coinsAfterFirst = state.coins;
  assert.ok(coinsAfterFirst >= 150);
  assert.equal(state.town.lastCompletedSequence, 1);
  assert.equal(state.town.nextSequence, 2);

  // Double COMPLETE_REQUEST cannot pay twice
  const afterSecond = gameReducer(state, { type: 'COMPLETE_REQUEST' });
  assert.equal(afterSecond.coins, coinsAfterFirst);
});

test('Ad reward confirmation credits once per placement key', () => {
  let state = createInitialSaveState(false);
  state = gameReducer(state, { type: 'CREDIT_CONFIRMED_AD', placementKey: 'result:mira-1', amount: 50 });
  assert.equal(state.coins, 150);

  // Duplicate callback for same placement is ignored
  state = gameReducer(state, { type: 'CREDIT_CONFIRMED_AD', placementKey: 'result:mira-1', amount: 50 });
  assert.equal(state.coins, 150);
});

test('Save recovery uses valid backup when latest snapshot is corrupt and never merges balances', async () => {
  const validBackup = { ...createInitialSaveState(false), revision: 4, coins: 240 };
  const parsed = parseSavePair('{corrupt-json', JSON.stringify(validBackup));
  assert.equal(parsed.recoveredFromBackup, true);
  assert.equal(parsed.state.coins, 240);

  // Highest revision wins without summing
  const older = { ...createInitialSaveState(false), revision: 2, coins: 100 };
  const newer = { ...createInitialSaveState(false), revision: 5, coins: 310 };
  const picked = parseSavePair(JSON.stringify(older), JSON.stringify(newer));
  assert.equal(picked.state.coins, 310);

  // Negative coins rejected by validator
  assert.equal(validateAndMigrateSave({ version: 1, coins: -50 }), null);

  // Memory fallback when storage throws
  const failingBackend = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('blocked');
    },
    removeItem: () => {
      throw new Error('blocked');
    },
  };
  const manager = new SerializedSaveManager(failingBackend);
  const ok = await manager.save(newer);
  assert.equal(ok, false);
  const loaded = await manager.load();
  assert.equal(loaded.persistenceAvailable, false);
  assert.equal(loaded.state.coins, 310);
});

test('Gallery bounds at 40 recipes and deleting never removes wardrobe ownership', () => {
  let state = createInitialSaveState(false);
  for (let i = 0; i < 45; i++) {
    state = gameReducer(state, {
      type: 'SAVE_RECIPE',
      recipe: {
        id: `g-${i}`,
        customerId: 'mira',
        clothesId: 'dress-lantern',
        paletteId: 'lake',
        hairId: 'hair-bob',
        accessoryId: null,
        paintId: null,
      },
    });
  }
  assert.equal(state.gallery.length, MAX_GALLERY_RECIPES);
  const ownedBefore = state.ownedIds.length;
  state = gameReducer(state, { type: 'DELETE_RECIPE', recipeId: 'g-44' });
  assert.equal(state.gallery.length, MAX_GALLERY_RECIPES - 1);
  assert.equal(state.ownedIds.length, ownedBefore);
});

test('Daily theme suggestion is deterministic and Free Style awards 0 coins', () => {
  const d1 = getDailyThemeSuggestion(new Date('2026-12-18T10:00:00Z'));
  const d2 = getDailyThemeSuggestion(new Date('2026-12-18T22:00:00Z'));
  assert.equal(d1.key, d2.key);
  assert.ok(TOWN_TEMPLATES.some((t) => t.key === d1.key));

  let state = createInitialSaveState(false);
  state = gameReducer(state, { type: 'START_REQUEST', kind: 'free', customerId: 'pip' });
  state = gameReducer(state, { type: 'COMPLETE_REQUEST' });
  assert.equal(state.coins, 100);
  assert.equal(state.pendingResult?.earnedCoins, 0);
});

test('graphicsQuality defaults to medium, preserves valid tiers, and sanitizes invalid values', () => {
  const initial = createInitialSaveState(false);
  assert.equal(initial.settings.graphicsQuality, 'medium');

  const upgraded = validateAndMigrateSave({
    ...initial,
    settings: { ...initial.settings, graphicsQuality: 'high' },
  });
  assert.equal(upgraded?.settings.graphicsQuality, 'high');

  const fallback = validateAndMigrateSave({
    ...initial,
    settings: { ...initial.settings, graphicsQuality: 'ultra-8k' },
  });
  assert.equal(fallback?.settings.graphicsQuality, 'medium');

  const nextState = gameReducer(initial, {
    type: 'SET_SETTINGS',
    patch: { graphicsQuality: 'low' },
  });
  assert.equal(nextState.settings.graphicsQuality, 'low');
});

