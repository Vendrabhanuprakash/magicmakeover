import React, { useState } from 'react';
import {
  Award,
  Camera,
  Images,
  Palette as PaletteIcon,
  Play,
  Settings,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CoinIcon, TagBadge } from '../../art/registry';
import { CUSTOMERS } from '../../game/content';
import { BoutiqueViewport3D } from '../../three/BoutiqueViewport3D';
import {
  areAllStoriesComplete,
  buildTownRequest,
  getDailyThemeSuggestion,
  getNextCustomerChapter,
  isStoryRequestUnlocked,
} from '../../game/requests';
import type { SaveState } from '../../game/types';
import { createDefaultRecipe } from '../../game/validation';

interface HomeScreenProps {
  state: SaveState;
  onStartStory: (customerId: string, requestId: string) => void;
  onStartTownRequest: () => void;
  onStartFreeStyle: (customerId: string) => void;
  onResumeDraft: () => void;
  onOpenShop: () => void;
  onOpenGallery: () => void;
  onOpenPostcards: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  state,
  onStartStory,
  onStartTownRequest,
  onStartFreeStyle,
  onResumeDraft,
  onOpenShop,
  onOpenGallery,
  onOpenPostcards,
  onOpenSettings,
  onToggleMute,
}) => {
  const initialCustomer =
    state.draft?.customerId ??
    CUSTOMERS.find((c) => getNextCustomerChapter(c, state.completedRequestIds) !== null)?.id ??
    'mira';
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(initialCustomer);
  const [pendingOverwriteConfirm, setPendingOverwriteConfirm] = useState<(() => void) | null>(null);

  const selectedCustomer = CUSTOMERS.find((c) => c.id === selectedCustomerId) ?? CUSTOMERS[0];
  const nextChapter = getNextCustomerChapter(selectedCustomer, state.completedRequestIds);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(() =>
    state.activeRequest?.kind === 'story' && state.activeRequest.customerId === initialCustomer
      ? state.activeRequest.requestId
      : null,
  );

  const activeStoryReq =
    selectedCustomer.requests.find((r) => r.id === selectedChapterId) ??
    nextChapter ??
    selectedCustomer.requests[selectedCustomer.requests.length - 1];

  const allStoriesDone = areAllStoriesComplete(state.completedRequestIds);
  const townReq = state.town.current ?? buildTownRequest(state.town.nextSequence);
  const dailyTheme = getDailyThemeSuggestion();

  const completedCountForCustomer = selectedCustomer.requests.filter((r) =>
    state.completedRequestIds.includes(r.id),
  ).length;

  const draftMatchesSelectedStory = Boolean(
    state.draft &&
      state.activeRequest?.kind === 'story' &&
      state.activeRequest.customerId === selectedCustomer.id &&
      state.activeRequest.requestId === activeStoryReq.id,
  );

  const draftMatchesAnyForSelected = Boolean(
    state.draft && state.draft.customerId === selectedCustomer.id && !state.activeRequest,
  );

  const draftCustomerName =
    CUSTOMERS.find((c) => c.id === state.draft?.customerId)?.name ?? 'your customer';

  const previewRecipe =
    state.draft && state.draft.customerId === selectedCustomer.id
      ? state.draft
      : createDefaultRecipe(selectedCustomer.id);

  const guardDraftOverwrite = (action: () => void) => {
    if (state.draft) {
      setPendingOverwriteConfirm(() => action);
    } else {
      action();
    }
  };

  const headerUtilities = (
    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
      <div
        className="min-h-[40px] px-3 py-1 rounded-xl bg-[#FDF1D2] border border-[#DFC07D] flex items-center gap-1.5 font-bold text-xs sm:text-sm text-[#412C55] tabular-nums shadow-xs"
        aria-label={`${state.coins} coins`}
      >
        <CoinIcon className="w-4 h-4 shrink-0" />
        <span>{state.coins}</span>
      </div>

      <button
        type="button"
        onClick={onToggleMute}
        aria-label={state.settings.muted ? 'Unmute sound' : 'Mute sound'}
        aria-pressed={state.settings.muted}
        className="min-w-[44px] min-h-[44px] rounded-xl border border-[#412C55]/15 bg-white flex items-center justify-center text-[#412C55] hover:bg-[#F6ECD9]"
      >
        {state.settings.muted ? (
          <VolumeX className="w-5 h-5 text-[#D76F85]" />
        ) : (
          <Volume2 className="w-5 h-5 text-[#6D4D3A]" />
        )}
      </button>

      <button
        type="button"
        onClick={onOpenSettings}
        aria-label="Open Settings and Parent Information"
        className="min-w-[44px] min-h-[44px] rounded-xl border border-[#412C55]/15 bg-white flex items-center justify-center text-[#412C55] hover:bg-[#F6ECD9]"
      >
        <Settings className="w-5 h-5 text-[#6D4D3A]" />
      </button>
    </div>
  );

  return (
    <div className="mmt-home min-h-[100dvh] lg:h-[100dvh] flex flex-col bg-[#FFFDF8] text-[#412C55] lg:overflow-hidden">
      {/* Mobile-only compact header (< lg); desktop docks header cleanly at top of right sidebar */}
      <header className="pt-safe px-3.5 py-2 border-b border-[#E5D3B3] bg-[#FFF8EC] flex lg:hidden items-center justify-between gap-2 sticky top-0 z-20 shrink-0">
        <span className="font-display text-base font-extrabold text-[#6B2D5C] whitespace-nowrap truncate">
          Magic Makeover Town
        </span>
        {headerUtilities}
      </header>

      {/* Main Seamless Desktop Split (7/5) Matching Reference Mockup */}
      <main className="flex-1 min-h-0 w-full grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left 7 Columns: Edge-to-Edge Boutique Stage Showcase */}
        <section
          aria-label="Boutique Window Preview"
          className="mmt-home-stage lg:col-span-7 relative overflow-hidden bg-[#F6ECD9]"
        >
          <BoutiqueViewport3D
            recipe={previewRecipe}
            expression={selectedCustomer.baseExpression}
            mood="wave"
            showRoom
            equippedDecor={state.equippedDecor}
            postcardIds={state.postcardIds}
            cameraPreset="home"
            reducedMotion={state.settings.reducedMotion}
            graphicsQuality={state.settings.graphicsQuality}
            className="w-full h-full"
            ariaLabel={`${selectedCustomer.name} visiting Lantern & Thread boutique`}
          />

          <div className="mmt-welcome"><span className="mmt-welcome-icon" aria-hidden="true"><Sparkles className="w-5 h-5" /></span><div><p>Welcome to the boutique</p><strong>{selectedCustomer.name} is here!</strong></div></div>
          {/* Quick Camera / Gallery Shortcut matching bottom-right camera button in Home mockup */}
          <button
            type="button"
            onClick={onOpenGallery}
            aria-label="Open Saved Looks Gallery"
            title="Saved Looks Gallery"
            className="absolute bottom-2 right-14 min-w-[44px] min-h-[44px] rounded-xl bg-[#FFF8EC]/95 border border-[#412C55]/20 text-[#5D404A] hover:bg-white flex items-center justify-center shadow-sm z-10"
          >
            <Camera className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>

        {/* Right 5 Columns: Ivory Atelier Control Sidebar */}
        <section className="mmt-home-sidebar lg:col-span-5 flex flex-col justify-between bg-[#FFFDF8] lg:border-l border-[#E5D3B3] lg:h-full lg:overflow-y-auto lt-scroll">
          {/* Desktop Top Brand & Utilities Row */}
          <header className="hidden lg:flex items-center justify-between gap-2 px-6 py-4 border-b border-[#EFE3CE] bg-[#FFFDF8] shrink-0">
            <span className="font-display text-2xl font-extrabold text-[#6B2D5C] whitespace-nowrap tracking-tight">
              Magic Makeover Town
            </span>
            {headerUtilities}
          </header>

          {/* Main Customer Selection & Story Controls */}
          <div className="mmt-home-content flex-1 px-4 sm:px-6 py-4 flex flex-col justify-center gap-3.5 max-w-xl w-full mx-auto">
            {/* Customer Segmented Tab Bar */}
            <div
              role="tablist"
              aria-label="Choose a customer"
              className="mmt-friends grid grid-cols-3 gap-2"
            >
              {CUSTOMERS.map((c) => {
                const done = c.requests.filter((r) => state.completedRequestIds.includes(r.id)).length;
                const isSelected = c.id === selectedCustomer.id;
                const next = getNextCustomerChapter(c, state.completedRequestIds);
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setSelectedCustomerId(c.id);
                      setSelectedChapterId(null);
                    }}
                    className={`min-h-[46px] px-2.5 py-2 rounded-xl text-center transition-all ${
                      isSelected
                        ? 'mmt-friend-active'
                        : 'bg-white/85 text-[#654463] border border-[#E9D7E8] hover:bg-white'
                    }`}
                  >
                    <div className="font-display text-xs sm:text-sm font-bold leading-tight whitespace-nowrap truncate">
                      {c.name}{' '}
                      <span className="font-semibold text-[11px] opacity-85">
                        {isSelected && next ? `(Ch. ${next.chapter})` : done === 3 ? '(Done)' : `(${done}/3)`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Primary Customer Request Card */}
            <div className="mmt-story rounded-3xl bg-white p-4 sm:p-5 space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#412C55] leading-snug">
                    {selectedCustomer.name}’s story
                  </h1>
                  <p className="text-xs font-medium text-[#6A5268]">
                    Chapter {activeStoryReq.chapter} of 3
                    {activeStoryReq.chapter === 3 ? ' · Special Celebration' : ''}
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-[#E1F3F0] text-[#29695B] whitespace-nowrap shrink-0">
                  {draftMatchesSelectedStory
                    ? 'Active'
                    : state.completedRequestIds.includes(activeStoryReq.id)
                      ? 'Completed'
                      : 'Available'}
                </span>
              </div>

              {/* Chapter Selector Buttons */}
              <div className="flex items-center gap-2" aria-label="Story chapters">
                {selectedCustomer.requests.map((req) => {
                  const unlocked = isStoryRequestUnlocked(selectedCustomer, req, state.completedRequestIds);
                  const done = state.completedRequestIds.includes(req.id);
                  const active = req.id === activeStoryReq.id;
                  return (
                    <button
                      key={req.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => setSelectedChapterId(req.id)}
                      className={`min-h-[44px] flex-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#397F79] text-white border-[#397F79]'
                          : unlocked
                            ? 'bg-[#FFF8EC] text-[#412C55] border-[#412C55]/20 hover:bg-[#F6ECD9]'
                            : 'bg-[#F6ECD9]/50 text-[#5E4575]/50 border-[#412C55]/10 cursor-not-allowed'
                      }`}
                    >
                      Ch. {req.chapter} {done ? '✓' : ''}
                    </button>
                  );
                })}
              </div>

              <p className="mmt-story-line text-sm sm:text-base leading-relaxed rounded-2xl p-3.5">
                “{activeStoryReq.line}”
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {activeStoryReq.requiredTags.map((tag) => (
                  <TagBadge key={tag} tag={tag} />
                ))}
              </div>

              {/* Context-Aware Primary Button */}
              {draftMatchesSelectedStory || draftMatchesAnyForSelected ? (
                <div className="space-y-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={onResumeDraft}
                    className="mmt-primary w-full min-h-[52px] px-5 py-3 rounded-2xl text-white font-display font-bold text-base hover:brightness-105 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-md"
                  >
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>
                      {draftMatchesAnyForSelected
                        ? `Resume ${selectedCustomer.name}’s Free Style`
                        : `Resume Styling ${selectedCustomer.name}`}
                    </span>
                  </button>
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() =>
                        guardDraftOverwrite(() =>
                          onStartStory(selectedCustomer.id, activeStoryReq.id),
                        )
                      }
                      className="min-h-[36px] px-3 text-xs font-semibold text-[#5E4575] underline underline-offset-2 hover:text-[#412C55]"
                    >
                      Or start Chapter {activeStoryReq.chapter} fresh
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      guardDraftOverwrite(() => onStartStory(selectedCustomer.id, activeStoryReq.id))
                    }
                    className="mmt-primary w-full min-h-[52px] px-5 py-3 rounded-2xl text-white font-display font-bold text-base hover:brightness-105 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-md"
                  >
                    <Sparkles className="w-5 h-5" aria-hidden="true" />
                    <span>
                      {state.completedRequestIds.includes(activeStoryReq.id)
                        ? `Replay Chapter ${activeStoryReq.chapter}`
                        : `Start Styling ${selectedCustomer.name}`}
                    </span>
                  </button>

                  {state.draft && (
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={onResumeDraft}
                        className="min-h-[36px] px-3 text-xs font-semibold text-[#397F79] underline underline-offset-2 hover:text-[#29695B]"
                      >
                        Continue {draftCustomerName}’s unfinished look
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Optional Town Request OR Today's Free-Style Idea Card */}
            {allStoriesDone ? (
              <div className="rounded-2xl border border-[#DFC58D] bg-[#FDF1D2] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#412C55]">
                      Town Request #{state.town.nextSequence}
                    </h2>
                    <p className="text-xs text-[#5E4575]">
                      For {CUSTOMERS.find((c) => c.id === townReq.customerId)?.name ?? 'Customer'} · +50 coins
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      state.activeRequest?.kind === 'town' && state.draft
                        ? onResumeDraft()
                        : guardDraftOverwrite(onStartTownRequest)
                    }
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#412C55] text-[#FFF8EC] font-bold text-sm whitespace-nowrap shrink-0 hover:bg-[#5E4575]"
                  >
                    {state.activeRequest?.kind === 'town' && state.draft
                      ? 'Resume Order'
                      : 'Style Town Order'}
                  </button>
                </div>
                <p className="text-xs text-[#412C55]">{townReq.line}</p>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#E5D6BE] bg-white px-4 py-3 flex items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#FDF1D2] border border-[#E5C67E] flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-[#B87B14]" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#6A5268] truncate">
                      Creative idea
                    </p>
                    <p className="font-display text-sm font-extrabold text-[#412C55] truncate">
                      {dailyTheme.title}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => guardDraftOverwrite(() => onStartFreeStyle(selectedCustomer.id))}
                  className="min-h-[42px] px-4 py-1.5 rounded-xl bg-[#FFF8EC] border border-[#DFCBB0] text-xs font-bold text-[#412C55] whitespace-nowrap shrink-0 hover:bg-[#F6ECD9]"
                >
                  Try Idea
                </button>
              </div>
            )}

            {completedCountForCustomer === 3 && (
              <p className="text-xs text-[#397F79] font-semibold text-center">
                {selectedCustomer.name}’s postcard sticker is displayed in your boutique window.
              </p>
            )}
          </div>

          {/* 4-Tab Bottom Utility Strip matching Mockup */}
          <nav
            aria-label="Boutique rooms and tools"
            className="mmt-home-nav pb-safe grid grid-cols-4 border-t border-[#E5D3B3] bg-[#FFF8EE] shrink-0"
          >
            <button
              type="button"
              onClick={() => guardDraftOverwrite(() => onStartFreeStyle(selectedCustomer.id))}
              className="min-h-[56px] px-2 py-2 border-t-2 border-[#397F79] bg-white text-[11px] sm:text-xs font-bold text-[#397F79] hover:bg-[#F6ECD9] flex flex-col items-center justify-center gap-1 whitespace-nowrap"
            >
              <PaletteIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Free Style</span>
            </button>

            <button
              type="button"
              onClick={onOpenShop}
              className="min-h-[56px] px-2 py-2 border-t-2 border-transparent text-[11px] sm:text-xs font-bold text-[#5E4575] hover:bg-white flex flex-col items-center justify-center gap-1 whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Shop</span>
            </button>

            <button
              type="button"
              onClick={onOpenGallery}
              className="min-h-[56px] px-2 py-2 border-t-2 border-transparent text-[11px] sm:text-xs font-bold text-[#5E4575] hover:bg-white flex flex-col items-center justify-center gap-1 whitespace-nowrap"
            >
              <Images className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Gallery ({state.gallery.length})</span>
            </button>

            <button
              type="button"
              onClick={onOpenPostcards}
              className="min-h-[56px] px-2 py-2 border-t-2 border-transparent text-[11px] sm:text-xs font-bold text-[#5E4575] hover:bg-white flex flex-col items-center justify-center gap-1 whitespace-nowrap"
            >
              <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Postcards ({state.postcardIds.length}/3)</span>
            </button>
          </nav>
        </section>
      </main>

      {/* Draft Overwrite Confirmation Dialog */}
      {pendingOverwriteConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#412C55]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="overwrite-title"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[#FFF8EC] border-2 border-[#412C55]/20 p-5 shadow-xl space-y-3">
            <h2 id="overwrite-title" className="font-display text-lg font-bold text-[#412C55]">
              Start a new look?
            </h2>
            <p className="text-sm text-[#5E4575]">
              You have an unfinished outfit for {draftCustomerName}. Starting a new look will replace that draft.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setPendingOverwriteConfirm(null);
                  onResumeDraft();
                }}
                className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-[#412C55]/20 bg-white text-sm font-bold text-[#412C55]"
              >
                Resume Draft
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = pendingOverwriteConfirm;
                  setPendingOverwriteConfirm(null);
                  fn();
                }}
                className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#397F79] text-white text-sm font-bold"
              >
                Start New
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
