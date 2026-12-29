import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  Home,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CoinIcon, TagIcon } from '../../art/registry';
import { CUSTOMERS_BY_ID, TAG_META } from '../../game/content';
import type { OutfitRecipe, SaveState } from '../../game/types';
import { BoutiqueViewport3D } from '../../three/BoutiqueViewport3D';

interface ResultScreenProps {
  state: SaveState;
  adsEligible: boolean;
  onSaveToGallery: (recipe: OutfitRecipe) => void;
  onNextCustomer: () => void;
  onGoHome: () => void;
  onWatchBonusAd: (placementKey: string) => Promise<void>;
  onOpenSettings?: () => void;
  onToggleMute?: () => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
  state,
  adsEligible,
  onSaveToGallery,
  onNextCustomer,
  onGoHome,
  onWatchBonusAd,
  onOpenSettings,
  onToggleMute,
}) => {
  const result = state.pendingResult;
  const [curtainOpen, setCurtainOpen] = useState<boolean>(state.settings.reducedMotion);
  const [adBusy, setAdBusy] = useState(false);

  useEffect(() => {
    if (state.settings.reducedMotion) {
      setCurtainOpen(true);
      return;
    }
    setCurtainOpen(false);
    const timer = window.setTimeout(() => {
      setCurtainOpen(true);
    }, 600);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        setCurtainOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [result?.requestId, state.settings.reducedMotion]);

  if (!result) return null;

  const customer = CUSTOMERS_BY_ID[result.recipe.customerId] ?? CUSTOMERS_BY_ID.mira;
  const isSavedInGallery = state.gallery.some(
    (g) =>
      g.id === result.recipe.id ||
      (g.customerId === result.recipe.customerId &&
        g.clothesId === result.recipe.clothesId &&
        g.paletteId === result.recipe.paletteId &&
        g.hairId === result.recipe.hairId &&
        g.accessoryId === result.recipe.accessoryId &&
        g.paintId === result.recipe.paintId),
  );

  const placementKey = `result:${result.requestId}`;
  const adAlreadyClaimed = state.claimedAdRewardIds.includes(placementKey);
  const hasPostcard = state.postcardIds.includes(customer.id);
  const pinBonus = result.matchedTags.length * 10;
  const baseCoins = Math.max(0, result.earnedCoins - pinBonus);

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] flex flex-col bg-[#F6ECD9] text-[#412C55] relative overflow-x-hidden lg:overflow-hidden">
      {/* 0.6s Skippable Curtain Reveal */}
      {!curtainOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-transparent"
          role="region"
          aria-label="Boutique curtain reveal"
        >
          <div className="absolute inset-y-0 left-0 w-1/2 bg-[#D76F85] border-r-4 border-[#412C55] animate-curtain-left" />
          <div className="absolute inset-y-0 right-0 w-1/2 bg-[#D76F85] border-l-4 border-[#412C55] animate-curtain-right" />
          <button
            type="button"
            onClick={() => setCurtainOpen(true)}
            className="relative z-10 min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#FFF8EC] border-2 border-[#412C55] font-bold text-sm text-[#412C55] shadow-md"
          >
            Skip Reveal
          </button>
        </div>
      )}

      {/* Dark Plum Top Header Matching Reference Image 3 */}
      <header className="pt-safe px-3 sm:px-6 py-2.5 border-b border-[#F5C76B]/25 bg-[#362348] text-[#FFF8EC] flex items-center justify-between gap-2 shrink-0 z-20">
        <div className="hidden sm:block w-[150px]" aria-hidden="true" />

        <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight whitespace-nowrap">
          Magic Makeover Town
        </span>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            className="min-h-[40px] px-3 py-1 rounded-xl bg-[#4E3666] border border-[#F5C76B]/40 flex items-center gap-1.5 font-bold text-xs sm:text-sm text-[#FCE29C] tabular-nums"
            aria-label={`${state.coins} coins`}
          >
            <CoinIcon className="w-4 h-4 shrink-0" />
            <span>+{state.coins} Coins</span>
          </div>

          {onToggleMute && (
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={state.settings.muted ? 'Unmute sound' : 'Mute sound'}
              aria-pressed={state.settings.muted}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#4E3666]/80 border border-[#F5C76B]/25 flex items-center justify-center text-[#FFF8EC] hover:bg-[#5E427A]"
            >
              {state.settings.muted ? (
                <VolumeX className="w-4 h-4 text-[#F396AA]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#FCE29C]" />
              )}
            </button>
          )}

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open Settings"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#4E3666]/80 border border-[#F5C76B]/25 flex items-center justify-center text-[#FFF8EC] hover:bg-[#5E427A]"
            >
              <Settings className="w-4 h-4 text-[#FCE29C]" />
            </button>
          )}
        </div>
      </header>

      {/* Full-Width Celebratory Boutique Stage + Centered Celebration Overlay */}
      <main className="relative flex-1 min-h-0 w-full flex flex-col lg:block overflow-y-auto lg:overflow-hidden bg-[#F6ECD9]">
        {/* Celebratory Stage Viewport */}
        <div className="relative w-full h-[380px] sm:h-[440px] lg:h-full min-h-[360px] shrink-0 overflow-hidden bg-[#F6ECD9]">
          <BoutiqueViewport3D
            recipe={result.recipe}
            expression="delighted"
            mood="celebrate"
            showRoom
            equippedDecor={state.equippedDecor}
            postcardIds={state.postcardIds}
            cameraPreset="result"
            sparkle
            reducedMotion={state.settings.reducedMotion}
            graphicsQuality={state.settings.graphicsQuality}
            className="w-full h-full"
            ariaLabel={`${customer.name} celebrating your finished outfit`}
          />

          {/* Customer Delighted Speech Bubble (Left Stage) */}
          <div className="pointer-events-none absolute top-3 left-3 sm:top-6 sm:left-[8%] lg:left-[18%] max-w-[235px] sm:max-w-[285px] rounded-2xl bg-[#FFFDF8] border border-[#E2CFA8] px-3.5 py-2.5 shadow-md z-10">
            <p className="text-xs sm:text-sm font-bold text-[#412C55] leading-snug">
              “{result.feedback}”
            </p>
          </div>

          {/* Companion Cheering Reaction Bubbles (Desktop Right Stage) */}
          {customer.id !== 'pip' && (
            <div className="pointer-events-none hidden lg:block absolute top-14 right-[18%] rounded-2xl bg-[#FFFDF8] border border-[#E2CFA8] px-3 py-1.5 shadow-md z-10">
              <p className="text-xs font-extrabold text-[#412C55] whitespace-nowrap">
                Unbelievable! ✨
              </p>
            </div>
          )}
          {customer.id !== 'nia' && (
            <div className="pointer-events-none hidden lg:block absolute top-24 right-6 rounded-2xl bg-[#FFFDF8] border border-[#E2CFA8] px-3 py-1.5 shadow-md z-10">
              <p className="text-xs font-extrabold text-[#412C55] whitespace-nowrap">
                Best look ever!
              </p>
            </div>
          )}
        </div>

        {/* Centered Dark-Plum Celebration Card (No backdrop-filter over WebGL Canvas) */}
        <section
          aria-label="Style Match Results"
          className="lg:absolute lg:top-1/2 lg:left-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2 z-20 w-[calc(100%-1.5rem)] max-w-[390px] mx-auto my-4 lg:my-0 pb-safe"
        >
          <div className="rounded-3xl border-2 border-[#F5C76B]/65 bg-[#362348]/[0.93] text-[#FFF8EC] p-5 shadow-2xl space-y-3.5">
            <div className="text-center space-y-1">
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#FFF8EC] flex items-center justify-center gap-2">
                <Sparkles className="w-5 h-5 text-[#F5C76B]" aria-hidden="true" />
                <span>
                  {result.matchedTags.length >= 2 ? (
                    <>
                      Style Match: <span className="text-[#FCE29C]">PERFECT!</span>
                    </>
                  ) : result.matchedTags.length === 1 ? (
                    <>
                      Style Match: <span className="text-[#FCE29C]">LOVELY!</span>
                    </>
                  ) : (
                    `${customer.name}’s New Look`
                  )}
                </span>
                <Sparkles className="w-5 h-5 text-[#F5C76B]" aria-hidden="true" />
              </h1>
            </div>

            {/* Golden Pin Medallions Matching Image 3 */}
            {result.matchedTags.length > 0 ? (
              <div className="flex flex-wrap items-center justify-center gap-3.5 py-1">
                {result.matchedTags.map((tag) => {
                  const meta = TAG_META[tag];
                  return (
                    <div key={tag} className="flex flex-col items-center gap-1.5">
                      <div className="relative w-14 h-14 rounded-full bg-gradient-to-b from-[#FCE49A] to-[#D69B36] border-2 border-[#FFF8EC] shadow-md flex items-center justify-center">
                        <TagIcon tag={tag} className="w-7 h-7" />
                        <span
                          className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#397F79] border border-[#FFF8EC] text-white flex items-center justify-center"
                          aria-hidden="true"
                        >
                          <Check className="w-3 h-3" />
                        </span>
                      </div>
                      <span className="text-xs font-bold text-[#FCE29C]">{meta.label}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-center text-[#E5DAF2] bg-[#4B3263]/80 rounded-xl p-3">
                Every creative style choice is warmly celebrated at Lantern & Thread!
              </p>
            )}

            {/* Earned Coins Display */}
            <div className="rounded-2xl bg-[#4B3263]/85 border border-[#F5C76B]/30 px-4 py-2.5 text-center">
              {result.earnedCoins > 0 ? (
                <div className="space-y-0.5">
                  <div className="inline-flex items-center gap-1.5 text-lg font-extrabold text-[#FCE29C] tabular-nums">
                    <span className="text-[#FFF8EC] font-bold text-base">Earned:</span>
                    <CoinIcon className="w-5 h-5" />
                    <span>+{result.earnedCoins} Coins</span>
                  </div>
                  {pinBonus > 0 && (
                    <p className="text-[11px] text-[#E5DAF2] tabular-nums">
                      (+{baseCoins} base + {pinBonus} pin bonus)
                    </p>
                  )}
                </div>
              ) : (
                <span className="text-xs font-semibold text-[#E5DAF2]">
                  {result.requestId.startsWith('free-') ? 'Free-Style Showcase' : 'Replay Celebration'}
                </span>
              )}
            </div>

            {hasPostcard && (
              <div className="rounded-xl bg-[#275A55] border border-[#72C4B8]/40 p-2.5 flex items-center gap-2 text-xs font-semibold text-[#E4F2F0]">
                <Award className="w-4 h-4 text-[#F5C76B] shrink-0" aria-hidden="true" />
                <span>{customer.name}’s Town Postcard is displayed in your boutique window!</span>
              </div>
            )}

            {/* Primary Glowing Teal Next Customer CTA */}
            <button
              type="button"
              onClick={onNextCustomer}
              className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-gradient-to-b from-[#55B3AC] to-[#32817B] text-white font-display font-extrabold text-base hover:brightness-105 shadow-lg flex items-center justify-center gap-2 transition-all"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Next Customer!</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onSaveToGallery(result.recipe)}
                disabled={isSavedInGallery}
                className={`min-h-[44px] px-3 py-2 rounded-xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  isSavedInGallery
                    ? 'bg-[#275A55] border-[#72C4B8]/40 text-[#E4F2F0]'
                    : 'bg-[#4B3263] border-[#F5C76B]/35 text-[#FFF8EC] hover:bg-[#5B3E78]'
                }`}
              >
                {isSavedInGallery ? (
                  <>
                    <BookmarkCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Save to Gallery</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onGoHome}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#F5C76B]/35 bg-[#4B3263] font-bold text-xs sm:text-sm text-[#FFF8EC] hover:bg-[#5B3E78] flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Home</span>
              </button>
            </div>

            {/* Optional Approved Rewarded Ad (NEVER shown in standalone mode) */}
            {adsEligible && !adAlreadyClaimed && (
              <button
                type="button"
                disabled={adBusy}
                onClick={async () => {
                  setAdBusy(true);
                  try {
                    await onWatchBonusAd(placementKey);
                  } finally {
                    setAdBusy(false);
                  }
                }}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-[#F5C76B]/55 bg-[#FDF1D2] text-xs font-bold text-[#412C55] hover:bg-[#F5C76B] flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-[#8F5B08]" aria-hidden="true" />
                <span>{adBusy ? 'Loading...' : 'Watch Ad: +50 Bonus Coins'}</span>
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
