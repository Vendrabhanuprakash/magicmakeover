import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { audioController } from './audio/controller';
import { GalleryScreen } from './features/gallery/GalleryScreen';
import { HomeScreen } from './features/home/HomeScreen';
import { PostcardsDrawer } from './features/home/PostcardsDrawer';
import { ResultScreen } from './features/result/ResultScreen';
import { SettingsDrawer } from './features/settings/SettingsDrawer';
import { ShopScreen } from './features/shop/ShopScreen';
import { StudioScreen } from './features/studio/StudioScreen';
import { gameReducer } from './game/reducer';
import { getNextRecommendedCustomer } from './game/requests';
import type { Category, DecorSlot, OutfitRecipe, SaveState, Screen } from './game/types';
import { checkCatalogIntegrity, createInitialSaveState } from './game/validation';
import type { MockAdOverlayRequest } from './platform/mockBridge';
import { createPlatformAdapter, type PlatformAdapter } from './platform/playgama';

const SCREEN_HINT_KEY = 'mmt_active_screen_hint';

function readScreenHint(): Screen | null {
  try {
    const val = window.sessionStorage.getItem(SCREEN_HINT_KEY);
    if (val === 'home' || val === 'studio' || val === 'result' || val === 'shop' || val === 'gallery') {
      return val;
    }
  } catch {
    // Ignore storage block
  }
  return null;
}

function writeScreenHint(screen: Screen): void {
  try {
    window.sessionStorage.setItem(SCREEN_HINT_KEY, screen);
  } catch {
    // Ignore storage block
  }
}

export default function App() {
  const [state, dispatch] = useReducer(gameReducer, undefined, () => createInitialSaveState());
  const [screen, setScreen] = useState<Screen>('home');
  const [shopFocusId, setShopFocusId] = useState<string | null>(null);
  const [postcardsOpen, setPostcardsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [persistenceAvailable, setPersistenceAvailable] = useState(true);
  const [recoveredNotice, setRecoveredNotice] = useState(false);
  const [mockAdOverlay, setMockAdOverlay] = useState<MockAdOverlayRequest | null>(null);

  const adapterRef = useRef<PlatformAdapter | null>(null);
  const latestStateRef = useRef<SaveState>(state);
  latestStateRef.current = state;

  useEffect(() => {
    writeScreenHint(screen);
  }, [screen]);

  // Initialize platform adapter, audio lifecycle, and load saved state
  useEffect(() => {
    if (import.meta.env.DEV) {
      const errors = checkCatalogIntegrity();
      if (errors.length > 0) {
        console.error('[CatalogIntegrity]', errors);
      }
    }

    audioController.init();

    const adapter = createPlatformAdapter({
      onAdPauseChange: (paused) => audioController.setAdPaused(paused),
      onPersistenceChange: (ok) => setPersistenceAvailable(ok),
    });
    adapterRef.current = adapter;

    let mounted = true;
    let unsubMock: (() => void) | null = null;

    if (import.meta.env.DEV && adapter.mode === 'mock') {
      import('./platform/mockBridge').then(({ mockBridgeController }) => {
        if (mounted) {
          unsubMock = mockBridgeController.subscribe((req) => setMockAdOverlay(req));
        }
      });
    }

    (async () => {
      await adapter.initialize();
      const loaded = await adapter.loadSave();
      if (!mounted) return;

      dispatch({ type: 'HYDRATE_SAVE', state: loaded.state });
      setPersistenceAvailable(loaded.persistenceAvailable);
      if (loaded.recoveredFromBackup) {
        setRecoveredNotice(true);
      }

      const hint = readScreenHint();
      if (loaded.state.pendingResult) {
        setScreen('result');
      } else if (hint === 'studio' && loaded.state.draft) {
        setScreen('studio');
      } else if (hint === 'shop') {
        setScreen('shop');
      } else if (hint === 'gallery') {
        setScreen('gallery');
      } else {
        setScreen('home');
      }
      setHydrated(true);
    })();

    const flushSave = () => {
      adapterRef.current?.save(latestStateRef.current);
    };
    const onVis = () => {
      if (document.hidden) flushSave();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flushSave);

    return () => {
      mounted = false;
      unsubMock?.();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', flushSave);
      adapter.dispose();
      audioController.dispose();
    };
  }, []);

  // Sync audio settings & persist state revisions
  useEffect(() => {
    audioController.updateSettings({
      muted: state.settings.muted,
      musicVolume: state.settings.musicVolume,
      sfxVolume: state.settings.sfxVolume,
    });
  }, [state.settings.muted, state.settings.musicVolume, state.settings.sfxVolume]);

  useEffect(() => {
    if (!hydrated || !adapterRef.current) return;
    adapterRef.current.save(state).then((ok) => setPersistenceAvailable(ok));
  }, [hydrated, state]);

  // Handlers
  const handleStartStory = useCallback((customerId: string, requestId: string) => {
    audioController.playArrival();
    dispatch({ type: 'START_REQUEST', kind: 'story', customerId, requestId });
    setScreen('studio');
  }, []);

  const handleStartTown = useCallback(() => {
    audioController.playArrival();
    const next = getNextRecommendedCustomer(latestStateRef.current);
    dispatch({ type: 'START_REQUEST', kind: 'town', customerId: next.customer.id });
    setScreen('studio');
  }, []);

  const handleStartFreeStyle = useCallback((customerId: string) => {
    audioController.playArrival();
    dispatch({ type: 'START_REQUEST', kind: 'free', customerId });
    setScreen('studio');
  }, []);

  const handleResumeDraft = useCallback(() => {
    audioController.playSelect();
    dispatch({ type: 'RESUME_DRAFT' });
    setScreen('studio');
  }, []);

  const handleSelectCategoryItem = useCallback(
    (category: Category, itemId: string | null, allowTryOnId?: string | null) => {
      if (category === 'paint') {
        audioController.playPaint();
      } else {
        audioController.playSelect();
      }
      dispatch({ type: 'SELECT_ITEM', category, itemId, allowTryOnId });
    },
    [],
  );

  const handleSelectPalette = useCallback((paletteId: string) => {
    audioController.playSelect();
    dispatch({ type: 'SET_PALETTE', paletteId });
  }, []);

  const handleRestoreDraft = useCallback((recipe: OutfitRecipe) => {
    audioController.playSelect();
    dispatch({ type: 'RESTORE_DRAFT', recipe });
  }, []);

  const handleResetLook = useCallback(() => {
    audioController.playSelect();
    dispatch({ type: 'RESET_LOOK' });
  }, []);

  const handleCompleteStudio = useCallback(() => {
    audioController.playFinish();
    dispatch({ type: 'COMPLETE_REQUEST' });
    setScreen('result');
  }, []);

  const handleBackFromStudio = useCallback(() => {
    audioController.playSelect();
    dispatch({ type: 'LEAVE_STUDIO' });
    setScreen('home');
  }, []);

  const handleNextCustomer = useCallback(async () => {
    const adapter = adapterRef.current;
    if (adapter?.adsEligible) {
      await adapter.showInterstitial();
    }
    const next = getNextRecommendedCustomer(latestStateRef.current);
    dispatch({ type: 'CLEAR_PENDING_RESULT' });
    if (next.kind === 'story' && next.storyRequest) {
      dispatch({
        type: 'START_REQUEST',
        kind: 'story',
        customerId: next.customer.id,
        requestId: next.storyRequest.id,
      });
    } else {
      dispatch({
        type: 'START_REQUEST',
        kind: 'town',
        customerId: next.customer.id,
      });
    }
    audioController.playArrival();
    setScreen('studio');
  }, []);

  const handleGoHomeFromResult = useCallback(() => {
    audioController.playSelect();
    dispatch({ type: 'CLEAR_PENDING_RESULT' });
    setScreen('home');
  }, []);

  const handleWatchBonusAd = useCallback(async (placementKey: string) => {
    const adapter = adapterRef.current;
    if (!adapter || !adapter.adsEligible) return;
    const res = await adapter.showRewarded(placementKey);
    if (res.rewarded) {
      audioController.playPurchase();
      dispatch({ type: 'CREDIT_CONFIRMED_AD', placementKey, amount: 50 });
    }
  }, []);

  const handleBuyWardrobe = useCallback((itemId: string) => {
    audioController.playPurchase();
    dispatch({ type: 'BUY_ITEM', kind: 'wardrobe', itemId });
  }, []);

  const handleBuyDecor = useCallback((decorId: string) => {
    audioController.playPurchase();
    dispatch({ type: 'BUY_ITEM', kind: 'decor', itemId: decorId });
  }, []);

  const handleEquipDecor = useCallback((decorId: string) => {
    audioController.playDecor();
    dispatch({ type: 'EQUIP_DECOR', decorId });
  }, []);

  const handleRemoveDecor = useCallback((slot: DecorSlot) => {
    audioController.playDecor();
    dispatch({ type: 'REMOVE_DECOR', slot });
  }, []);

  const handleSaveToGallery = useCallback((recipe: OutfitRecipe) => {
    audioController.playPurchase();
    dispatch({ type: 'SAVE_RECIPE', recipe });
  }, []);

  const handleDeleteFromGallery = useCallback((recipeId: string) => {
    audioController.playSelect();
    dispatch({ type: 'DELETE_RECIPE', recipeId });
  }, []);

  const handleStyleFromGallery = useCallback((recipe: OutfitRecipe) => {
    audioController.playArrival();
    dispatch({ type: 'START_REQUEST', kind: 'free', customerId: recipe.customerId });
    dispatch({ type: 'RESTORE_DRAFT', recipe: { ...recipe, id: `draft-${recipe.customerId}` } });
    setScreen('studio');
  }, []);

  const adsEligible = adapterRef.current?.adsEligible ?? false;
  const platformMode = adapterRef.current?.mode ?? 'standalone';

  return (
    <div
      className={`min-h-full bg-[#FFF8EC] text-[#412C55] ${
        state.settings.reducedMotion ? 'reduced-motion' : ''
      }`}
    >
      {/* Transparent persistence or recovery notice */}
      {(!persistenceAvailable || recoveredNotice) && (
        <div
          role="status"
          className="px-4 py-1.5 bg-[#FDF1D2] border-b border-[#412C55]/15 text-xs font-semibold text-[#412C55] flex items-center justify-between gap-2"
        >
          <span>
            {!persistenceAvailable
              ? 'Browser storage is blocked right now. Your progress remains active in this session.'
              : 'Your previous valid boutique save was recovered safely.'}
          </span>
          {recoveredNotice && persistenceAvailable && (
            <button
              type="button"
              onClick={() => setRecoveredNotice(false)}
              className="underline font-bold shrink-0 px-2 py-0.5"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {screen === 'home' && (
        <HomeScreen
          state={state}
          onStartStory={handleStartStory}
          onStartTownRequest={handleStartTown}
          onStartFreeStyle={handleStartFreeStyle}
          onResumeDraft={handleResumeDraft}
          onOpenShop={() => {
            setShopFocusId(null);
            setScreen('shop');
          }}
          onOpenGallery={() => setScreen('gallery')}
          onOpenPostcards={() => setPostcardsOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleMute={() => {
            audioController.unlockFromGesture();
            dispatch({ type: 'SET_SETTINGS', patch: { muted: !state.settings.muted } });
          }}
        />
      )}

      {screen === 'studio' && (
        <StudioScreen
          state={state}
          adsEligible={adsEligible}
          onSelectCategoryItem={handleSelectCategoryItem}
          onSelectPalette={handleSelectPalette}
          onRestoreDraft={handleRestoreDraft}
          onResetLook={handleResetLook}
          onDone={handleCompleteStudio}
          onBackHome={handleBackFromStudio}
          onGoToShop={(focusId) => {
            setShopFocusId(focusId ?? null);
            setScreen('shop');
          }}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleMute={() => {
            audioController.unlockFromGesture();
            dispatch({ type: 'SET_SETTINGS', patch: { muted: !state.settings.muted } });
          }}
        />
      )}

      {screen === 'result' && (
        <ResultScreen
          state={state}
          adsEligible={adsEligible}
          onSaveToGallery={handleSaveToGallery}
          onNextCustomer={handleNextCustomer}
          onGoHome={handleGoHomeFromResult}
          onWatchBonusAd={handleWatchBonusAd}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleMute={() => {
            audioController.unlockFromGesture();
            dispatch({ type: 'SET_SETTINGS', patch: { muted: !state.settings.muted } });
          }}
        />
      )}

      {screen === 'shop' && (
        <ShopScreen
          state={state}
          initialFocusItemId={shopFocusId}
          onBuyWardrobe={handleBuyWardrobe}
          onBuyDecor={handleBuyDecor}
          onEquipDecor={handleEquipDecor}
          onRemoveDecor={handleRemoveDecor}
          onBackHome={() => setScreen('home')}
        />
      )}

      {screen === 'gallery' && (
        <GalleryScreen
          state={state}
          onStyleLook={handleStyleFromGallery}
          onDeleteLook={handleDeleteFromGallery}
          onStartFreeStyle={() => handleStartFreeStyle('mira')}
          onBackHome={() => setScreen('home')}
        />
      )}

      <PostcardsDrawer open={postcardsOpen} state={state} onClose={() => setPostcardsOpen(false)} />

      <SettingsDrawer
        open={settingsOpen}
        settings={state.settings}
        platformMode={platformMode}
        onUpdateSettings={(patch) => {
          audioController.unlockFromGesture();
          dispatch({ type: 'SET_SETTINGS', patch });
        }}
        onResetSave={() => {
          dispatch({ type: 'RESET_SAVE' });
          setScreen('home');
        }}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Dev-only Mock Bridge Overlay (never bundled in production) */}
      {import.meta.env.DEV && mockAdOverlay && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Simulated Developer Ad Overlay"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#FFF8EC] border-2 border-[#412C55] p-5 space-y-3 text-center">
            <p className="text-xs font-bold text-[#397F79]">DEV MOCK BRIDGE AD ({mockAdOverlay.kind})</p>
            <p className="text-sm text-[#412C55]">Simulating 1s placement: {mockAdOverlay.placementKey}</p>
            <div className="flex gap-2 justify-center">
              <button
                type="button"
                onClick={() => mockAdOverlay.resolve({ status: 'cancel', rewarded: false })}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#412C55]/20 bg-white text-xs font-bold"
              >
                Cancel Early
              </button>
              <button
                type="button"
                onClick={() =>
                  mockAdOverlay.resolve({
                    status: 'success',
                    rewarded: mockAdOverlay.kind === 'rewarded',
                  })
                }
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#397F79] text-white text-xs font-bold"
              >
                Complete Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
