import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Check,
  Crown,
  Lock,
  Palette,
  RotateCcw,
  Settings,
  Shirt,
  ShoppingBag,
  Sparkles,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CoinIcon, TagBadge, WardrobeThumbnail } from '../../art/registry';
import { WARDROBE_BY_ID, WARDROBE_ITEMS } from '../../game/content';
import { collectRecipeTags } from '../../game/economy';
import { getActiveRequestDetails, getCurrentPaletteName, isItemOwned } from '../../game/selectors';
import type { Category, OutfitRecipe, SaveState, WardrobeItem } from '../../game/types';
import { BoutiqueViewport3D } from '../../three/BoutiqueViewport3D';

interface StudioScreenProps {
  state: SaveState;
  adsEligible: boolean;
  onSelectCategoryItem: (category: Category, itemId: string | null, allowTryOnId?: string | null) => void;
  onSelectPalette: (paletteId: string) => void;
  onRestoreDraft: (recipe: OutfitRecipe) => void;
  onResetLook: () => void;
  onDone: () => void;
  onBackHome: () => void;
  onGoToShop: (focusItemId?: string) => void;
  onOpenSettings?: () => void;
  onToggleMute?: () => void;
}

const CATEGORY_TABS: Array<{ id: Category; label: string; icon: React.ReactNode }> = [
  { id: 'clothes', label: 'Dresses', icon: <Shirt className="w-4 h-4 shrink-0" aria-hidden="true" /> },
  { id: 'hair', label: 'Hairstyles', icon: <Crown className="w-4 h-4 shrink-0" aria-hidden="true" /> },
  { id: 'accessory', label: 'Accessories', icon: <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" /> },
  { id: 'paint', label: 'Face Art', icon: <Palette className="w-4 h-4 shrink-0" aria-hidden="true" /> },
];

export const StudioScreen: React.FC<StudioScreenProps> = ({
  state,
  adsEligible,
  onSelectCategoryItem,
  onSelectPalette,
  onRestoreDraft,
  onResetLook,
  onDone,
  onBackHome,
  onGoToShop,
  onOpenSettings,
  onToggleMute,
}) => {
  const [activeTab, setActiveTab] = useState<Category>('clothes');
  const [undoStack, setUndoStack] = useState<OutfitRecipe[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [lockedNoticeItem, setLockedNoticeItem] = useState<WardrobeItem | null>(null);
  const [tryOnId, setTryOnId] = useState<string | null>(null);

  const draft = state.draft;
  const activeDetails = getActiveRequestDetails(state);
  const draftTags = useMemo(() => new Set(draft ? collectRecipeTags(draft) : []), [draft]);

  const currentClothes = draft ? WARDROBE_BY_ID[draft.clothesId] : WARDROBE_BY_ID['dress-lantern'];
  const currentPalettes = currentClothes?.palettes ?? [];
  const paletteName = getCurrentPaletteName(draft);

  const itemsInTab = useMemo(() => {
    const list = WARDROBE_ITEMS.filter((i) => i.category === activeTab);
    return list.sort((a, b) => {
      const aOwned = isItemOwned(state, a.id) ? 0 : 1;
      const bOwned = isItemOwned(state, b.id) ? 0 : 1;
      if (aOwned !== bOwned) return aOwned - bOwned;
      return a.price - b.price;
    });
  }, [activeTab, state]);

  if (!draft) {
    return null;
  }

  const pushUndo = () => {
    setUndoStack((prev) => [...prev.slice(-19), { ...draft }]);
  };

  const handleSelectItem = (item: WardrobeItem) => {
    const owned = isItemOwned(state, item.id);
    if (!owned && tryOnId !== item.id) {
      setLockedNoticeItem(item);
      return;
    }
    setLockedNoticeItem(null);
    pushUndo();
    onSelectCategoryItem(item.category, item.id, tryOnId);
  };

  const handleRemoveOptional = (cat: 'accessory' | 'paint') => {
    if ((cat === 'accessory' && !draft.accessoryId) || (cat === 'paint' && !draft.paintId)) {
      return;
    }
    pushUndo();
    onSelectCategoryItem(cat, null);
  };

  const handleSelectPalette = (paletteId: string) => {
    if (draft.paletteId === paletteId) return;
    pushUndo();
    onSelectPalette(paletteId);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    onRestoreDraft(previous);
  };

  const handleMixLook = () => {
    const pick = (category: Category) => {
      const items = WARDROBE_ITEMS.filter(item => item.category === category && isItemOwned(state, item.id));
      return items[Math.floor(Math.random() * items.length)];
    };
    const clothes = pick('clothes');
    const palettes = clothes?.palettes ?? [];
    pushUndo();
    setTryOnId(null);
    setLockedNoticeItem(null);
    onRestoreDraft({
      ...draft,
      clothesId: clothes?.id ?? draft.clothesId,
      paletteId: palettes[Math.floor(Math.random() * palettes.length)]?.id ?? draft.paletteId,
      hairId: pick('hair')?.id ?? draft.hairId,
      accessoryId: pick('accessory')?.id ?? null,
      paintId: pick('paint')?.id ?? null,
    });
  };

  const isSelected = (item: WardrobeItem): boolean => {
    if (item.category === 'clothes') return draft.clothesId === item.id;
    if (item.category === 'hair') return draft.hairId === item.id;
    if (item.category === 'accessory') return draft.accessoryId === item.id;
    return draft.paintId === item.id;
  };

  return (
    <div className="mmt-studio text-[#412C55]">
      {/* Compact Single-Row Top Header Matching Reference Dressing Room */}
      <header className="mmt-studio-header pt-safe px-3 sm:px-5 py-2 border-b border-[#E5D3B3] bg-[#FFF9EE] shrink-0 z-20">
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              aria-label="Back to Boutique Home"
              className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl border border-[#412C55]/15 bg-white flex items-center justify-center gap-1.5 text-xs font-bold text-[#412C55] hover:bg-[#F6ECD9] shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Home</span>
            </button>

            <div className="min-w-0 flex flex-col items-start gap-1">
              <span className="font-display text-sm sm:text-base font-extrabold text-[#412C55] truncate">
                {activeDetails.customerName}
              </span>
              {activeDetails.requiredTags.length > 0 ? (
                <div className="hidden sm:flex items-center gap-1 flex-wrap">
                  {activeDetails.requiredTags.map((tag) => (
                    <TagBadge key={tag} tag={tag} matched={draftTags.has(tag)} />
                  ))}
                </div>
              ) : (
                <span className="text-xs font-semibold text-[#5E4575] whitespace-nowrap">Free Style</span>
              )}
            </div>
          </div>

          <span className="hidden lg:block font-display text-xl font-extrabold text-[#6B2D5C] whitespace-nowrap">
            Magic Makeover Town
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className="min-h-[40px] px-2.5 sm:px-3 py-1 rounded-xl bg-[#FDF1D2] border border-[#DFC07D] flex items-center gap-1 font-bold text-xs sm:text-sm text-[#412C55] tabular-nums"
              aria-label={`${state.coins} coins`}
            >
              <CoinIcon className="w-4 h-4 shrink-0" />
              <span>{state.coins}</span>
            </div>

            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={state.settings.muted ? 'Unmute sound' : 'Mute sound'}
                aria-pressed={state.settings.muted}
                className="min-w-[44px] min-h-[44px] rounded-xl border border-[#412C55]/15 bg-white flex items-center justify-center text-[#412C55] hover:bg-[#F6ECD9]"
              >
                {state.settings.muted ? (
                  <VolumeX className="w-4 h-4 text-[#D76F85]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#6D4D3A]" />
                )}
              </button>
            )}

            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Open Settings"
                className="min-w-[44px] min-h-[44px] rounded-xl border border-[#412C55]/15 bg-white flex items-center justify-center text-[#412C55] hover:bg-[#F6ECD9]"
              >
                <Settings className="w-4 h-4 text-[#6D4D3A]" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Full-Bleed Boutique Dressing Room Stage */}
      <main className="mmt-stage relative w-full overflow-hidden bg-[#F6ECD9]">
        <BoutiqueViewport3D
          recipe={draft}
          expression="smile"
          mood="idle"
          showRoom
          equippedDecor={state.equippedDecor}
          postcardIds={state.postcardIds}
          cameraPreset={activeTab === 'hair' || activeTab === 'paint' ? 'studio-face' : 'studio-full'}
          reducedMotion={state.settings.reducedMotion}
          graphicsQuality={state.settings.graphicsQuality}
          className="w-full h-full"
          ariaLabel={`Dressing room preview for ${activeDetails.customerName}`}
        />

        {/* Floating Storybook Speech Bubble */}
        <div className="mmt-request pointer-events-none absolute top-3 left-3 rounded-2xl px-3 py-2 shadow-md z-10">
          <p className="text-xs sm:text-sm font-bold text-[#412C55] leading-snug">
            “{activeDetails.line}”
          </p>
          {activeDetails.requiredTags.length > 0 && <div className="sm:hidden flex flex-wrap gap-1 mt-1">{activeDetails.requiredTags.map(tag => <TagBadge key={tag} tag={tag} matched={draftTags.has(tag)} />)}</div>}
        </div>

        {/* Locked Item Popover (Try On / Open Shop) */}
        {lockedNoticeItem && (
          <div className="absolute bottom-14 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1.5rem)] max-w-md rounded-2xl border-2 border-[#DFC07D] bg-[#FFF8EC] p-3 shadow-xl flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[#412C55]">
              <span className="font-bold">{lockedNoticeItem.name}</span> costs{' '}
              <span className="font-bold tabular-nums">{lockedNoticeItem.price}</span> coins in the Shop.
            </div>
            <div className="flex items-center gap-1.5 ml-auto">
              {adsEligible && tryOnId !== lockedNoticeItem.id && (
                <button
                  type="button"
                  onClick={() => {
                    setTryOnId(lockedNoticeItem.id);
                    pushUndo();
                    onSelectCategoryItem(lockedNoticeItem.category, lockedNoticeItem.id, lockedNoticeItem.id);
                    setLockedNoticeItem(null);
                  }}
                  className="min-h-[44px] px-3 py-1 rounded-xl border border-[#397F79] bg-white text-xs font-bold text-[#397F79] whitespace-nowrap"
                >
                  Try On
                </button>
              )}
              <button
                type="button"
                onClick={() => onGoToShop(lockedNoticeItem.id)}
                className="min-h-[44px] px-3 py-1 rounded-xl bg-[#397F79] text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Open Shop</span>
              </button>
              <button
                type="button"
                onClick={() => setLockedNoticeItem(null)}
                aria-label="Close shop notice"
                className="min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-[#5E4575] hover:bg-[#412C55]/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      </main>

      {/* Sleek Horizontal Bottom Dressing Dock Matching Reference Dressing Room */}
      <footer className="mmt-wardrobe pb-safe">
        {/* Centered Floating Category Tabs Sitting Directly Above Bottom Dock */}
        <div
          role="tablist"
          aria-label="Wardrobe Categories"
          className="mmt-category-tabs"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  setLockedNoticeItem(null);
                }}
                className={`min-h-[44px] rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'mmt-tab-active'
                    : 'bg-white/80 text-[#654463] border-[#E9D7E8] hover:bg-white'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mmt-wardrobe-inner">
          {/* Left Controls: Undo + Reset */}
          <div className="mmt-actions">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              aria-label="Undo last styling step"
              className="min-h-[46px] px-3 sm:px-4 py-2 rounded-2xl border border-[#DFCBB0] bg-white text-xs sm:text-sm font-bold text-[#6D4D3A] disabled:opacity-40 flex items-center gap-1.5 shadow-xs hover:bg-[#FFFDF8] whitespace-nowrap"
            >
              <Undo2 className="w-4 h-4" aria-hidden="true" />
              <span>Undo</span>
            </button>

            <button type="button" onClick={handleMixLook} aria-label="Mix a new look using owned items" title="Mix a look" className="mmt-mix">
              <Sparkles className="w-4 h-4" aria-hidden="true" /><span>Mix</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (undoStack.length > 0) {
                  setConfirmReset(true);
                } else {
                  onResetLook();
                }
              }}
              aria-label="Reset outfit"
              title="Reset outfit"
              className="min-w-[44px] min-h-[46px] px-2.5 py-2 rounded-2xl border border-[#DFCBB0] bg-white text-xs font-bold text-[#6D4D3A] flex items-center justify-center gap-1 shadow-xs hover:bg-[#FFFDF8]"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span className="hidden xl:inline">Reset</span>
            </button>
          </div>

          {/* Center Horizontal Wardrobe Strip (+ Active Dress Swatch Pills) */}
          <div className="mmt-items lt-scroll">
            {activeTab === 'clothes' && currentPalettes.length > 0 && (
              <div
                aria-label="Active dress color swatches"
                className="mmt-swatches"
              >
                <span className="text-xs font-bold text-[#654463]">Color: {paletteName}</span>
                <div className="flex flex-wrap gap-1.5 justify-center">
                  {currentPalettes.map((pal) => {
                    const active = draft.paletteId === pal.id;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() => handleSelectPalette(pal.id)}
                        aria-pressed={active}
                        aria-label={`Color ${pal.name}`}
                        title={pal.name}
                        className={`w-11 h-11 rounded-full border-2 flex items-center justify-center transition-transform ${
                          active
                            ? 'border-[#412C55] scale-110 shadow-xs'
                            : 'border-[#412C55]/25 hover:scale-105'
                        }`}
                        style={{ backgroundColor: pal.primary }}
                      >
                        {active && <Check className="w-3 h-3 text-white drop-shadow" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {(activeTab === 'accessory' || activeTab === 'paint') && (
              <button
                type="button"
                onClick={() => handleRemoveOptional(activeTab)}
                aria-pressed={
                  activeTab === 'accessory' ? draft.accessoryId === null : draft.paintId === null
                }
                className={`mmt-item min-h-[90px] p-2 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 shrink-0 transition-colors ${
                  (activeTab === 'accessory' ? draft.accessoryId === null : draft.paintId === null)
                    ? 'border-[#397F79] bg-[#E4F2F0]'
                    : 'border-[#DFCBB0] bg-white hover:bg-[#FFFDF8]'
                }`}
              >
                <Ban className="w-6 h-6 text-[#6D4D3A]" aria-hidden="true" />
                <span className="text-[11px] font-bold text-[#412C55] whitespace-nowrap">None</span>
              </button>
            )}

            {itemsInTab.map((item) => {
              const owned = isItemOwned(state, item.id);
              const selected = isSelected(item);
              const isTryingOn = tryOnId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectItem(item)}
                  aria-pressed={selected}
                  className={`mmt-item relative min-h-[90px] px-2 py-2 rounded-2xl border-2 flex flex-col items-center justify-between gap-0.5 shrink-0 transition-all text-center ${
                    selected
                      ? 'border-[#397F79] bg-[#E4F2F0] shadow-xs'
                      : owned || isTryingOn
                        ? 'border-[#DFCBB0] bg-white hover:bg-[#FFFDF8]'
                        : 'border-[#DFCBB0]/75 bg-[#F6ECD9]/85 opacity-90 hover:bg-[#FFF8EC]'
                  }`}
                >
                  <WardrobeThumbnail
                    item={item}
                    paletteId={item.category === 'clothes' ? draft.paletteId : undefined}
                    className="mmt-thumbnail shrink-0"
                  />
                  <span className="text-xs font-bold text-[#412C55] leading-tight break-words w-full">
                    {item.name}
                  </span>

                  {item.category === 'clothes' && item.palettes && item.palettes.length > 0 && (
                    <span className="flex items-center justify-center gap-1" aria-hidden="true">
                      {item.palettes.map((pal) => (
                        <span
                          key={pal.id}
                          className={`w-2.5 h-2.5 rounded-full border ${
                            selected && draft.paletteId === pal.id
                              ? 'border-[#412C55] scale-125'
                              : 'border-[#412C55]/30'
                          }`}
                          style={{ backgroundColor: pal.primary }}
                        />
                      ))}
                    </span>
                  )}

                  {selected && (
                    <span
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#397F79] text-white flex items-center justify-center shadow-xs"
                      aria-hidden="true"
                    >
                      <Check className="w-3 h-3" />
                    </span>
                  )}

                  {!owned && !isTryingOn && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#8F5B08] bg-[#FDF1D2] px-1.5 py-0.5 rounded-md border border-[#DFC07D] tabular-nums">
                      <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                      <span>{item.price}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Glowing Teal Primary CTA */}
          <button
            type="button"
            onClick={onDone}
            className="mmt-done min-h-[48px] px-4 py-2.5 rounded-2xl text-white font-display font-extrabold text-sm sm:text-base hover:brightness-105 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 shadow-md shrink-0 whitespace-nowrap"
          >
            <span>Finish look</span>
            <Sparkles className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </footer>

      {/* Reset Look Confirmation Modal */}
      {confirmReset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#412C55]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-look-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#FFF8EC] border-2 border-[#412C55]/20 p-5 shadow-xl space-y-3">
            <h2 id="reset-look-title" className="text-base font-bold text-[#412C55]">
              Reset this outfit?
            </h2>
            <p className="text-sm text-[#5E4575]">
              This returns the look to the starting outfit for this customer.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-[#412C55]/20 bg-white text-sm font-bold text-[#412C55]"
              >
                Keep Styling
              </button>
              <button
                type="button"
                onClick={() => {
                  pushUndo();
                  onResetLook();
                  setConfirmReset(false);
                }}
                className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#D76F85] text-white text-sm font-bold"
              >
                Reset Look
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
