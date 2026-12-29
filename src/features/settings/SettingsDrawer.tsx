import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, X, ShieldCheck, RotateCcw } from 'lucide-react';
import type { SaveState } from '../../game/types';
import type { MockAdScenario } from '../../platform/mockBridge';
import type { PlatformMode } from '../../platform/playgama';

interface SettingsDrawerProps {
  open: boolean;
  settings: SaveState['settings'];
  platformMode: PlatformMode;
  onUpdateSettings: (patch: Partial<SaveState['settings']>) => void;
  onResetSave: () => void;
  onClose: () => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  settings,
  platformMode,
  onUpdateSettings,
  onResetSave,
  onClose,
}) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [mockScenario, setMockScenario] = useState<MockAdScenario>('success');

  useEffect(() => {
    if (import.meta.env.DEV && platformMode === 'mock') {
      import('../../platform/mockBridge').then(({ mockBridgeController }) => {
        setMockScenario(mockBridgeController.getScenario());
      });
    }
  }, [platformMode]);

  useEffect(() => {
    if (!open) {
      setConfirmReset(false);
      return;
    }
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#412C55]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl bg-[#FFF8EC] border-2 border-[#412C55]/20 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#412C55]/12 bg-[#F6ECD9]">
          <h2 id="settings-title" className="text-lg font-bold text-[#412C55]">
            Settings & Info
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#412C55] hover:bg-[#412C55]/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto lt-scroll space-y-5">
          {/* Audio controls */}
          <section aria-labelledby="audio-heading" className="space-y-3">
            <h3 id="audio-heading" className="text-sm font-bold text-[#412C55]">
              Sound & Motion
            </h3>

            <button
              type="button"
              onClick={() => onUpdateSettings({ muted: !settings.muted })}
              aria-pressed={settings.muted}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#412C55]/20 bg-white flex items-center justify-between text-sm font-semibold text-[#412C55] hover:bg-[#F6ECD9]"
            >
              <span className="flex items-center gap-2.5">
                {settings.muted ? <VolumeX className="w-5 h-5 text-[#D76F85]" /> : <Volume2 className="w-5 h-5 text-[#397F79]" />}
                <span>Master Sound</span>
              </span>
              <span>{settings.muted ? 'Muted' : 'On'}</span>
            </button>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-[#5E4575]">
                <span>Boutique Music</span>
                <span className="tabular-nums">{Math.round(settings.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.musicVolume * 100)}
                onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) / 100 })}
                className="w-full accent-[#397F79] h-7 cursor-pointer"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-[#5E4575]">
                <span>Sound Effects</span>
                <span className="tabular-nums">{Math.round(settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.sfxVolume * 100)}
                onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })}
                className="w-full accent-[#397F79] h-7 cursor-pointer"
              />
            </label>

            <button
              type="button"
              onClick={() => onUpdateSettings({ reducedMotion: !settings.reducedMotion })}
              aria-pressed={settings.reducedMotion}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#412C55]/20 bg-white flex items-center justify-between text-sm font-semibold text-[#412C55] hover:bg-[#F6ECD9]"
            >
              <span>Reduced Motion</span>
              <span>{settings.reducedMotion ? 'On (Static)' : 'Off'}</span>
            </button>

            <div className="space-y-1.5 pt-1">
              <span className="block text-xs font-semibold text-[#5E4575]">3D Graphics Quality</span>
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="3D Graphics Quality">
                {(['low', 'medium', 'high'] as const).map((tier) => {
                  const active = (settings.graphicsQuality ?? 'medium') === tier;
                  const label = tier === 'low' ? 'Battery' : tier === 'medium' ? 'Balanced' : 'High';
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => onUpdateSettings({ graphicsQuality: tier })}
                      aria-pressed={active}
                      className={`min-h-[44px] px-2 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                        active
                          ? 'bg-[#397F79] text-white border-[#397F79]'
                          : 'bg-white text-[#412C55] border-[#412C55]/20 hover:bg-[#F6ECD9]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Parent & Guardian Information */}
          <section
            aria-labelledby="guardian-heading"
            className="rounded-xl border border-[#412C55]/15 bg-white p-4 space-y-2"
          >
            <div className="flex items-center gap-2 text-[#397F79]">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <h3 id="guardian-heading" className="text-sm font-bold text-[#412C55]">
                For Parents & Guardians
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-[#5E4575]">
              Magic Makeover Town stores only your boutique progress locally in this browser. It does not ask for names, photos, accounts, or personal information, and contains no real-money purchases.
            </p>
            {platformMode === 'standalone' && (
              <p className="text-xs leading-relaxed text-[#5E4575]">
                This standalone version runs completely ad-free and offline after loading.
              </p>
            )}
          </section>

          {/* Dev-only Mock Bridge Testing Controls (stripped in production builds) */}
          {import.meta.env.DEV && platformMode === 'mock' && (
            <section className="rounded-xl border border-dashed border-[#397F79] bg-[#E4F2F0] p-3.5 space-y-2">
              <h3 className="text-xs font-bold text-[#397F79]">Developer Mock Bridge Scenario</h3>
              <div className="grid grid-cols-3 gap-1.5">
                {(['success', 'close', 'cancel', 'no-fill', 'timeout', 'error'] as MockAdScenario[]).map(
                  (scenario) => (
                    <button
                      key={scenario}
                      type="button"
                      onClick={() => {
                        setMockScenario(scenario);
                        import('../../platform/mockBridge').then(({ mockBridgeController }) => {
                          mockBridgeController.setScenario(scenario);
                        });
                      }}
                      className={`min-h-[36px] px-2 py-1 rounded-lg text-xs font-semibold border ${
                        mockScenario === scenario
                          ? 'bg-[#397F79] text-white border-[#397F79]'
                          : 'bg-white text-[#412C55] border-[#412C55]/20'
                      }`}
                    >
                      {scenario}
                    </button>
                  ),
                )}
              </div>
            </section>
          )}

          {/* Reset Save Data */}
          <section className="pt-2 border-t border-[#412C55]/12">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#D76F85]/45 text-[#9E3D55] bg-[#FCE9ED] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#F9D8DF]"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Clear Local Save Data</span>
              </button>
            ) : (
              <div className="rounded-xl border-2 border-[#D76F85] bg-white p-3.5 space-y-2.5">
                <p className="text-xs font-semibold text-[#412C55]">
                  Reset coins, unlocked outfits, postcards, decor, and saved looks back to a fresh boutique?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-[#412C55]/20 bg-[#FFF8EC] text-sm font-semibold text-[#412C55]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetSave();
                      setConfirmReset(false);
                      onClose();
                    }}
                    className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#D76F85] text-white text-sm font-bold"
                  >
                    Confirm Reset
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
