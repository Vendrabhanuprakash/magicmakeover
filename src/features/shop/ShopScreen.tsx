import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, RotateCcw, ShoppingBag } from 'lucide-react';
import { CoinIcon, DecorThumbnail, WardrobeThumbnail } from '../../art/registry';
import { DECOR_ITEMS, WARDROBE_BY_ID, WARDROBE_ITEMS } from '../../game/content';
import { isItemOwned } from '../../game/selectors';
import type { Category, DecorSlot, OutfitRecipe, SaveState, WardrobeItem } from '../../game/types';
import { createDefaultRecipe } from '../../game/validation';
import { BoutiqueViewport3D } from '../../three/BoutiqueViewport3D';

interface ShopScreenProps {
  state: SaveState;
  initialFocusItemId?: string | null;
  onBuyWardrobe: (itemId: string) => void;
  onBuyDecor: (decorId: string) => void;
  onEquipDecor: (decorId: string) => void;
  onRemoveDecor: (slot: DecorSlot) => void;
  onBackHome: () => void;
}

type ShopTab = 'wardrobe' | 'decor';
type FilterCat = 'all' | Category;

const SLOT_LABELS: Record<DecorSlot, string> = {
  window: 'Window Slot',
  floor: 'Floor Slot',
  shelf: 'Shelf Slot',
  wall: 'Wall Slot',
};

export const ShopScreen: React.FC<ShopScreenProps> = ({
  state,
  initialFocusItemId = null,
  onBuyWardrobe,
  onBuyDecor,
  onEquipDecor,
  onRemoveDecor,
  onBackHome,
}) => {
  const [tab, setTab] = useState<ShopTab>('wardrobe');
  const [filter, setFilter] = useState<FilterCat>('all');
  const [previewRecipe, setPreviewRecipe] = useState<OutfitRecipe>(() => {
    const base = createDefaultRecipe('mira');
    if (initialFocusItemId) {
      const focused = WARDROBE_BY_ID[initialFocusItemId];
      if (focused?.category === 'clothes') {
        return { ...base, clothesId: focused.id, paletteId: focused.palettes?.[0]?.id ?? base.paletteId };
      }
      if (focused?.category === 'hair') return { ...base, hairId: focused.id };
      if (focused?.category === 'accessory') return { ...base, accessoryId: focused.id };
      if (focused?.category === 'paint') return { ...base, paintId: focused.id };
    }
    return base;
  });

  const [selectedItem, setSelectedItem] = useState<WardrobeItem | null>(
    () => (initialFocusItemId ? WARDROBE_BY_ID[initialFocusItemId] ?? null : WARDROBE_BY_ID['dress-flower']),
  );
  const [confirmSpend, setConfirmSpend] = useState<
    | { kind: 'wardrobe'; id: string; name: string; price: number }
    | { kind: 'decor'; id: string; name: string; price: number }
    | null
  >(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [highlightSlot, setHighlightSlot] = useState<DecorSlot | null>(null);
  const [previousDecorSnapshot, setPreviousDecorSnapshot] = useState<
    Partial<Record<DecorSlot, string>> | null
  >(null);

  const sortedWardrobe = useMemo(() => {
    const list = WARDROBE_ITEMS.filter((i) => (filter === 'all' ? true : i.category === filter));
    return [...list].sort((a, b) => {
      const aOwned = isItemOwned(state, a.id) ? 0 : 1;
      const bOwned = isItemOwned(state, b.id) ? 0 : 1;
      if (aOwned !== bOwned) return aOwned - bOwned;
      if (a.category !== b.category) return a.category.localeCompare(b.category);
      return a.price - b.price;
    });
  }, [filter, state]);

  const handlePreviewWardrobe = (item: WardrobeItem) => {
    setSelectedItem(item);
    setStatusMessage('');
    setPreviewRecipe((prev) => {
      if (item.category === 'clothes') {
        return {
          ...prev,
          clothesId: item.id,
          paletteId: item.palettes?.[0]?.id ?? 'lake',
        };
      }
      if (item.category === 'hair') return { ...prev, hairId: item.id };
      if (item.category === 'accessory') return { ...prev, accessoryId: item.id };
      return { ...prev, paintId: item.id };
    });
  };

  const handleRequestBuyWardrobe = (item: WardrobeItem) => {
    if (isItemOwned(state, item.id)) return;
    if (state.coins < item.price) {
      const needed = item.price - state.coins;
      setStatusMessage(
        `You need ${needed} more coins for ${item.name}. Complete a customer look to earn coins!`,
      );
      return;
    }
    setStatusMessage('');
    setConfirmSpend({ kind: 'wardrobe', id: item.id, name: item.name, price: item.price });
  };

  const handleRequestBuyDecor = (decorId: string) => {
    const decor = DECOR_ITEMS.find((d) => d.id === decorId);
    if (!decor || state.decorIds.includes(decor.id)) return;
    if (state.coins < decor.price) {
      const needed = decor.price - state.coins;
      setStatusMessage(
        `You need ${needed} more coins for ${decor.name}. Style a customer to earn coins!`,
      );
      return;
    }
    setStatusMessage('');
    setConfirmSpend({ kind: 'decor', id: decor.id, name: decor.name, price: decor.price });
  };

  const handleUndoRoomAppearance = () => {
    if (!previousDecorSnapshot) return;
    (['window', 'floor', 'shelf', 'wall'] as DecorSlot[]).forEach((slot) => {
      const prevId = previousDecorSnapshot[slot];
      if (prevId) {
        onEquipDecor(prevId);
      } else if (state.equippedDecor[slot]) {
        onRemoveDecor(slot);
      }
    });
    setPreviousDecorSnapshot(null);
    setStatusMessage('Restored previous room arrangement.');
  };

  return (
    <div className="h-[100dvh] flex flex-col bg-parlor-backdrop text-[#412C55] overflow-hidden">
      {/* Header */}
      <header className="pt-safe px-3 sm:px-6 py-2 border-b border-[#412C55]/12 bg-[#FFF8EC]/95 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={onBackHome}
          aria-label="Back to Boutique Home"
          className="min-w-[44px] min-h-[44px] px-3 rounded-xl border border-[#412C55]/15 bg-white flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#412C55] hover:bg-[#F6ECD9]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </button>

        <h1 className="font-display text-lg font-extrabold text-[#412C55]">Boutique Shop</h1>

        <div
          className="min-h-[40px] px-3 py-1 rounded-xl bg-[#FDF1D2] border border-[#412C55]/15 flex items-center gap-1.5 font-bold text-sm tabular-nums"
          aria-label={`${state.coins} coins`}
        >
          <CoinIcon className="w-4 h-4 shrink-0" />
          <span>{state.coins}</span>
        </div>
      </header>

      {/* Main Tab Switch */}
      <div
        role="tablist"
        aria-label="Shop sections"
        className="px-4 py-2 border-b border-[#412C55]/10 bg-[#F6ECD9]/70 grid grid-cols-2 gap-2 shrink-0"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'wardrobe'}
          onClick={() => {
            setTab('wardrobe');
            setStatusMessage('');
          }}
          className={`min-h-[44px] rounded-xl font-bold text-sm transition-colors ${
            tab === 'wardrobe'
              ? 'bg-[#412C55] text-[#FFF8EC]'
              : 'bg-white text-[#412C55] border border-[#412C55]/15'
          }`}
        >
          Wardrobe
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'decor'}
          onClick={() => {
            setTab('decor');
            setStatusMessage('');
          }}
          className={`min-h-[44px] rounded-xl font-bold text-sm transition-colors ${
            tab === 'decor'
              ? 'bg-[#412C55] text-[#FFF8EC]'
              : 'bg-white text-[#412C55] border border-[#412C55]/15'
          }`}
        >
          Room Decor
        </button>
      </div>

      {/* Screen-reader & neutral status message */}
      <div aria-live="polite" className="px-4 shrink-0">
        {statusMessage && (
          <div className="mt-2 rounded-xl border border-[#412C55]/20 bg-[#FDF1D2] px-3 py-2 flex items-center justify-between gap-2 text-xs font-semibold text-[#412C55]">
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={onBackHome}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-[#397F79] text-white font-bold whitespace-nowrap shrink-0"
            >
              Back to Play
            </button>
          </div>
        )}
      </div>

      {tab === 'wardrobe' ? (
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-y-auto md:overflow-hidden">
          {/* Preview Column */}
          <section className="md:col-span-5 bg-[#F6ECD9]/45 border-b md:border-b-0 md:border-r border-[#412C55]/12 p-3 flex flex-col items-center justify-between min-h-[410px] md:h-full shrink-0 gap-2">
            <div className="flex-1 w-full min-h-[360px] rounded-2xl overflow-hidden border border-[#412C55]/12">
              <BoutiqueViewport3D
                recipe={previewRecipe}
                expression="smile"
                mood="idle"
                showRoom
                equippedDecor={state.equippedDecor}
                postcardIds={state.postcardIds}
                cameraPreset="shop-wardrobe"
                reducedMotion={state.settings.reducedMotion}
                graphicsQuality={state.settings.graphicsQuality}
                className="w-full h-full"
                ariaLabel="3D wardrobe shop preview"
              />
            </div>

            {selectedItem && (
              <div className="w-full rounded-xl bg-white border border-[#412C55]/15 px-3 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#412C55] truncate">{selectedItem.name}</p>
                  <p className="text-[11px] text-[#5E4575]">
                    {isItemOwned(state, selectedItem.id)
                      ? 'Owned in Wardrobe'
                      : `Previewing · ${selectedItem.price} coins`}
                  </p>
                </div>
                {!isItemOwned(state, selectedItem.id) && (
                  <button
                    type="button"
                    onClick={() => handleRequestBuyWardrobe(selectedItem)}
                    className="min-h-[44px] px-3.5 py-1.5 rounded-xl bg-[#397F79] text-white text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Buy · {selectedItem.price}</span>
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Wardrobe Catalog Grid */}
          <section className="md:col-span-7 flex flex-col min-h-0">
            <div className="px-3 py-2 border-b border-[#412C55]/10 flex items-center gap-1.5 overflow-x-auto shrink-0">
              {(
                [
                  ['all', 'All'],
                  ['clothes', 'Clothes'],
                  ['hair', 'Hair'],
                  ['accessory', 'Accessories'],
                  ['paint', 'Paint'],
                ] as Array<[FilterCat, string]>
              ).map(([cat, label]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`min-h-[40px] px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 border ${
                    filter === cat
                      ? 'bg-[#397F79] text-white border-[#397F79]'
                      : 'bg-white text-[#412C55] border-[#412C55]/15'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto lt-scroll p-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {sortedWardrobe.map((item) => {
                  const owned = isItemOwned(state, item.id);
                  const active = selectedItem?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border-2 p-2.5 flex flex-col items-center justify-between gap-2 bg-white ${
                        active ? 'border-[#397F79]' : 'border-[#412C55]/15'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handlePreviewWardrobe(item)}
                        className="w-full flex flex-col items-center gap-1 text-center"
                      >
                        <WardrobeThumbnail item={item} className="w-14 h-14" />
                        <span className="text-xs font-bold text-[#412C55] leading-tight">
                          {item.name}
                        </span>
                      </button>

                      {owned ? (
                        <span className="w-full min-h-[36px] rounded-lg bg-[#E4F2F0] text-[#1E544C] text-xs font-bold flex items-center justify-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>Owned</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            handlePreviewWardrobe(item);
                            handleRequestBuyWardrobe(item);
                          }}
                          className="w-full min-h-[44px] px-2.5 py-1.5 rounded-lg bg-[#397F79] text-white text-xs font-bold flex items-center justify-center gap-1 hover:bg-[#2F6A65] tabular-nums"
                        >
                          <CoinIcon className="w-3.5 h-3.5" />
                          <span>Buy {item.price}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      ) : (
        /* Room Decorate Tab */
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-y-auto md:overflow-hidden">
          <section className="md:col-span-6 bg-[#F6ECD9]/45 border-b md:border-b-0 md:border-r border-[#412C55]/12 p-3 flex flex-col items-center justify-between min-h-[388px] md:h-full shrink-0">
            <div className="flex-1 w-full min-h-[360px] rounded-2xl overflow-hidden border border-[#412C55]/12">
              <BoutiqueViewport3D
                recipe={createDefaultRecipe('mira')}
                expression="smile"
                mood="idle"
                showRoom
                equippedDecor={state.equippedDecor}
                postcardIds={state.postcardIds}
                highlightDecorSlot={highlightSlot}
                cameraPreset="shop-decor"
                reducedMotion={state.settings.reducedMotion}
                graphicsQuality={state.settings.graphicsQuality}
                className="w-full h-full"
                ariaLabel="3D Boutique Room Decoration Preview"
              />
            </div>

            {previousDecorSnapshot && (
              <button
                type="button"
                onClick={handleUndoRoomAppearance}
                className="mt-2 min-h-[44px] px-4 py-1.5 rounded-xl border border-[#412C55]/20 bg-white text-xs font-bold text-[#412C55] flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo Last Room Change</span>
              </button>
            )}
          </section>

          <section className="md:col-span-6 flex-1 min-h-0 overflow-y-auto lt-scroll p-4 space-y-3">
            {DECOR_ITEMS.map((decor) => {
              const owned = state.decorIds.includes(decor.id);
              const equipped = state.equippedDecor[decor.slot] === decor.id;
              return (
                <div
                  key={decor.id}
                  onMouseEnter={() => setHighlightSlot(decor.slot)}
                  onMouseLeave={() => setHighlightSlot(null)}
                  className={`rounded-xl border-2 p-3 bg-white flex items-center justify-between gap-3 ${
                    equipped ? 'border-[#397F79]' : 'border-[#412C55]/15'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-14 h-14 rounded-xl bg-[#FFF8EC] border border-[#412C55]/12 flex items-center justify-center shrink-0">
                      <DecorThumbnail decor={decor} className="w-12 h-12" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-[#412C55] truncate">{decor.name}</h2>
                      <p className="text-xs text-[#5E4575]">
                        {SLOT_LABELS[decor.slot]} · {owned ? (equipped ? 'Placed in Boutique' : 'Stored') : `${decor.price} coins`}
                      </p>
                    </div>
                  </div>

                  {owned ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPreviousDecorSnapshot({ ...state.equippedDecor });
                        if (equipped) {
                          onRemoveDecor(decor.slot);
                          setStatusMessage(`${decor.name} removed (still owned).`);
                        } else {
                          onEquipDecor(decor.id);
                          setStatusMessage(`${decor.name} placed in your boutique!`);
                        }
                      }}
                      className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-xs whitespace-nowrap shrink-0 border ${
                        equipped
                          ? 'bg-[#FFF8EC] text-[#412C55] border-[#412C55]/20 hover:bg-[#F6ECD9]'
                          : 'bg-[#397F79] text-white border-[#397F79]'
                      }`}
                    >
                      {equipped ? 'Remove' : 'Equip'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setHighlightSlot(decor.slot);
                        handleRequestBuyDecor(decor.id);
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#397F79] text-white font-bold text-xs whitespace-nowrap shrink-0 flex items-center gap-1.5 tabular-nums"
                    >
                      <CoinIcon className="w-3.5 h-3.5" />
                      <span>Buy {decor.price}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </section>
        </div>
      )}

      {/* Confirm Spend Dialog */}
      {confirmSpend && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#412C55]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-spend-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#FFF8EC] border-2 border-[#412C55]/20 p-5 shadow-xl space-y-3">
            <h2 id="confirm-spend-title" className="text-base font-bold text-[#412C55]">
              Unlock {confirmSpend.name}?
            </h2>
            <p className="text-sm text-[#5E4575]">
              Spend <span className="font-bold tabular-nums">{confirmSpend.price}</span> coins? You will have{' '}
              <span className="font-bold tabular-nums">{state.coins - confirmSpend.price}</span> coins left.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmSpend(null)}
                className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-[#412C55]/20 bg-white text-sm font-bold text-[#412C55]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmSpend.kind === 'wardrobe') {
                    onBuyWardrobe(confirmSpend.id);
                  } else {
                    setPreviousDecorSnapshot({ ...state.equippedDecor });
                    onBuyDecor(confirmSpend.id);
                  }
                  setStatusMessage(`Unlocked ${confirmSpend.name}!`);
                  setConfirmSpend(null);
                }}
                className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#397F79] text-white text-sm font-bold"
              >
                Confirm Buy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
