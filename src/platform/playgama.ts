import {
  DEFAULT_BACKUP_KEY,
  DEFAULT_SAVE_KEY,
  SerializedSaveManager,
  type SaveLoadResult,
  type StorageBackend,
} from '../game/save';
import type { SaveState } from '../game/types';
import { createBrowserLocalStorageBackend } from './storage';

export type PlatformMode = 'standalone' | 'mock' | 'playgama';

export interface AdResult {
  shown: boolean;
  rewarded: boolean;
  reason: 'standalone-disabled' | 'ineligible' | 'completed' | 'closed' | 'canceled' | 'no-fill' | 'timeout' | 'error';
}

export interface PlatformAdapter {
  readonly mode: PlatformMode;
  readonly adsEligible: boolean;
  initialize(): Promise<void>;
  loadSave(): Promise<SaveLoadResult>;
  save(state: SaveState): Promise<boolean>;
  showInterstitial(): Promise<AdResult>;
  showRewarded(placementKey: string): Promise<AdResult>;
  dispose(): void;
}

// Playgama Bridge SDK runtime interface (Bridge Platform, Storage, Advertisement only)
interface PlaygamaBridgeGlobal {
  initialize?: (options?: unknown) => Promise<void>;
  platform?: {
    id?: string;
    isAudioEnabled?: boolean;
    sendMessage?: (msg: string) => void;
    on?: (event: string, cb: (...args: unknown[]) => void) => void;
  };
  storage?: {
    isSupported?: (type: string) => boolean;
    get?: (keys: string | string[], type?: string) => Promise<Record<string, unknown> | unknown>;
    set?: (key: string, value: string, type?: string) => Promise<void>;
    delete?: (key: string, type?: string) => Promise<void>;
  };
  advertisement?: {
    isInterstitialSupported?: boolean;
    isRewardedSupported?: boolean;
    interstitialState?: string;
    rewardedState?: string;
    minimumDelayBetweenInterstitial?: number;
    setMinimumDelayBetweenInterstitial?: (seconds: number) => void;
    showInterstitial?: () => Promise<void>;
    showRewarded?: () => Promise<void>;
    on?: (event: string, cb: (state: string) => void) => void;
    off?: (event: string, cb: (state: string) => void) => void;
  };
}

function getPlaygamaBridge(): PlaygamaBridgeGlobal | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { bridge?: PlaygamaBridgeGlobal };
  return w.bridge ?? null;
}

export function resolvePlatformMode(): PlatformMode {
  // Mock mode is strictly restricted to development builds (never available in production)
  if (import.meta.env.DEV && import.meta.env.VITE_PLATFORM_MODE === 'mock') {
    return 'mock';
  }
  if (import.meta.env.VITE_PLATFORM_MODE === 'playgama') {
    return 'playgama';
  }
  return 'standalone';
}

function mapMockReason(status: 'success' | 'close' | 'cancel' | 'no-fill' | 'timeout' | 'error'): AdResult['reason'] {
  if (status === 'success') return 'completed';
  if (status === 'close') return 'closed';
  if (status === 'cancel') return 'canceled';
  return status;
}

export function createPlatformAdapter(options?: {
  onAdPauseChange?: (paused: boolean) => void;
  onPersistenceChange?: (available: boolean) => void;
}): PlatformAdapter {
  const mode = resolvePlatformMode();
  const saveKey = mode === 'mock' ? 'mmt_mock_save_v1' : DEFAULT_SAVE_KEY;
  const backupKey = mode === 'mock' ? 'mmt_mock_save_v1_backup' : DEFAULT_BACKUP_KEY;

  const localBackend = createBrowserLocalStorageBackend(options?.onPersistenceChange);
  const saveManager = new SerializedSaveManager(localBackend, saveKey, backupKey);

  let adsEligible = false;
  let initialized = false;
  let activeRewardLock = false;

  return {
    mode,
    get adsEligible() {
      return adsEligible;
    },

    async initialize(): Promise<void> {
      if (initialized) return;
      initialized = true;

      if (mode === 'standalone') {
        adsEligible = false;
        return;
      }

      if (mode === 'mock') {
        adsEligible = import.meta.env.DEV;
        return;
      }

      // Playgama mode (approved release only): fail open to standalone if Bridge is missing or times out
      const bridge = getPlaygamaBridge();
      if (!bridge?.initialize) {
        adsEligible = false;
        return;
      }

      try {
        await Promise.race([
          bridge.initialize(),
          new Promise<void>((_, reject) => setTimeout(() => reject(new Error('bridge-timeout')), 3000)),
        ]);

        // Check Playgama platform storage support
        if (bridge.storage?.isSupported?.('platform_internal') && bridge.storage.get && bridge.storage.set) {
          const bridgeBackend: StorageBackend = {
            getItem: async (key) => {
              try {
                const res = await bridge.storage!.get!([key], 'platform_internal');
                if (res && typeof res === 'object' && key in (res as Record<string, unknown>)) {
                  const val = (res as Record<string, unknown>)[key];
                  return typeof val === 'string' ? val : null;
                }
                return localBackend.getItem(key);
              } catch {
                return localBackend.getItem(key);
              }
            },
            setItem: async (key, value) => {
              localBackend.setItem(key, value);
              try {
                await bridge.storage!.set!(key, value, 'platform_internal');
              } catch {
                // Keep local fallback
              }
            },
            removeItem: async (key) => {
              localBackend.removeItem(key);
              try {
                await bridge.storage!.delete?.(key, 'platform_internal');
              } catch {
                // Keep local fallback
              }
            },
          };
          saveManager.setBackend(bridgeBackend, saveKey, backupKey);
        }

        // Only allow ads when explicitly cleared by publisher config & supported by Bridge
        const approvedFlag = import.meta.env.VITE_PLAYGAMA_ADS_APPROVED === 'true';
        adsEligible = Boolean(
          approvedFlag &&
            bridge.advertisement &&
            (bridge.advertisement.isInterstitialSupported || bridge.advertisement.isRewardedSupported),
        );
      } catch {
        adsEligible = false;
      }
    },

    async loadSave(): Promise<SaveLoadResult> {
      return saveManager.load();
    },

    async save(state: SaveState): Promise<boolean> {
      return saveManager.save(state);
    },

    async showInterstitial(): Promise<AdResult> {
      if (mode === 'standalone' || !adsEligible) {
        return { shown: false, rewarded: false, reason: 'standalone-disabled' };
      }

      if (mode === 'mock' && import.meta.env.DEV) {
        const { mockBridgeController } = await import('./mockBridge');
        options?.onAdPauseChange?.(true);
        try {
          const res = await mockBridgeController.triggerSimulatedAd('interstitial', 'next-customer');
          return {
            shown: res.status !== 'no-fill',
            rewarded: false,
            reason: mapMockReason(res.status),
          };
        } finally {
          options?.onAdPauseChange?.(false);
        }
      }

      const bridge = getPlaygamaBridge();
      if (!bridge?.advertisement?.isInterstitialSupported || !bridge.advertisement.showInterstitial) {
        return { shown: false, rewarded: false, reason: 'ineligible' };
      }

      options?.onAdPauseChange?.(true);
      try {
        await bridge.advertisement.showInterstitial();
        return { shown: true, rewarded: false, reason: 'completed' };
      } catch {
        return { shown: false, rewarded: false, reason: 'error' };
      } finally {
        options?.onAdPauseChange?.(false);
      }
    },

    async showRewarded(placementKey: string): Promise<AdResult> {
      if (mode === 'standalone' || !adsEligible) {
        return { shown: false, rewarded: false, reason: 'standalone-disabled' };
      }
      if (activeRewardLock) {
        return { shown: false, rewarded: false, reason: 'error' };
      }

      activeRewardLock = true;
      options?.onAdPauseChange?.(true);
      try {
        if (mode === 'mock' && import.meta.env.DEV) {
          const { mockBridgeController } = await import('./mockBridge');
          const res = await mockBridgeController.triggerSimulatedAd('rewarded', placementKey);
          return {
            shown: res.status !== 'no-fill',
            rewarded: res.rewarded,
            reason: mapMockReason(res.status),
          };
        }

        const bridge = getPlaygamaBridge();
        if (!bridge?.advertisement?.isRewardedSupported || !bridge.advertisement.showRewarded) {
          return { shown: false, rewarded: false, reason: 'ineligible' };
        }

        let confirmedReward = false;
        const onState = (state: string) => {
          if (state === 'rewarded') {
            confirmedReward = true;
          }
        };

        bridge.advertisement.on?.('rewarded_state_changed', onState);
        try {
          await Promise.race([
            bridge.advertisement.showRewarded(),
            new Promise<void>((_, reject) => setTimeout(() => reject(new Error('ad-timeout')), 25000)),
          ]);
          return {
            shown: true,
            rewarded: confirmedReward,
            reason: confirmedReward ? 'completed' : 'closed',
          };
        } catch {
          return { shown: false, rewarded: false, reason: 'error' };
        } finally {
          bridge.advertisement.off?.('rewarded_state_changed', onState);
        }
      } finally {
        activeRewardLock = false;
        options?.onAdPauseChange?.(false);
      }
    },

    dispose(): void {
      // Cleanly detach any runtime timers/listeners if needed
    },
  };
}
