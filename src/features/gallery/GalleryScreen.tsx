import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, Palette as PaletteIcon, Sparkles, Trash2, X } from 'lucide-react';
import { getWardrobePalette } from '../../art/registry';
import { CUSTOMERS_BY_ID, WARDROBE_BY_ID } from '../../game/content';
import type { OutfitRecipe, SaveState } from '../../game/types';
import { BoutiqueViewport3D } from '../../three/BoutiqueViewport3D';
import { renderRecipePortrait3D } from '../../three/thumbnailRenderer';
import { BoutiqueFallbackStage } from '../styling/BoutiqueFallbackStage';

interface GalleryScreenProps {
  state: SaveState;
  onStyleLook: (recipe: OutfitRecipe) => void;
  onDeleteLook: (recipeId: string) => void;
  onStartFreeStyle: () => void;
  onBackHome: () => void;
}

const Portrait3DCardImage: React.FC<{ recipe: OutfitRecipe; alt: string }> = ({ recipe, alt }) => {
  const [src, setSrc] = useState<string | null>(null);
  const [fallback2D, setFallback2D] = useState(false);

  useEffect(() => {
    let active = true;
    setSrc(null);
    setFallback2D(false);
    renderRecipePortrait3D(recipe).then((url) => {
      if (!active) return;
      if (url) {
        setSrc(url);
      } else {
        setFallback2D(true);
      }
    });
    return () => {
      active = false;
    };
  }, [recipe]);

  if (fallback2D) {
    return (
      <BoutiqueFallbackStage
        recipe={recipe}
        compact
        showRoom={false}
        ariaLabel={alt}
      />
    );
  }

  if (!src) {
    return (
      <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-[#5E4575]">
        Rendering portrait...
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className="w-full h-full object-contain"
      referrerPolicy="no-referrer"
    />
  );
};

export const GalleryScreen: React.FC<GalleryScreenProps> = ({
  state,
  onStyleLook,
  onDeleteLook,
  onStartFreeStyle,
  onBackHome,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [inspectRecipe, setInspectRecipe] = useState<OutfitRecipe | null>(null);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-parlor-backdrop text-[#412C55]">
      <header className="pt-safe px-4 py-2.5 border-b border-[#412C55]/12 bg-[#FFF8EC]/95 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          aria-label="Back to Boutique Home"
          className="min-w-[44px] min-h-[44px] px-3 rounded-xl border border-[#412C55]/15 bg-white flex items-center gap-1.5 text-sm font-bold text-[#412C55] hover:bg-[#F6ECD9]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </button>

        <h1 className="font-display text-lg font-extrabold text-[#412C55]">
          Saved Looks ({state.gallery.length}/40)
        </h1>

        <div className="w-[44px]" aria-hidden="true" />
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-5 pb-safe">
        {state.gallery.length === 0 ? (
          <div className="rounded-2xl border border-[#412C55]/15 bg-white p-8 text-center max-w-md mx-auto space-y-4">
            <Sparkles className="w-10 h-10 text-[#397F79] mx-auto" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-[#412C55]">Your Lookbook is Ready</h2>
              <p className="text-sm text-[#5E4575]">
                Save your favorite outfits after finishing a customer look or experimenting in Free Style.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartFreeStyle}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#397F79] text-white font-bold text-sm inline-flex items-center gap-2 hover:bg-[#2F6A65]"
            >
              <PaletteIcon className="w-4 h-4" aria-hidden="true" />
              <span>Start Free Style</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {state.gallery.map((recipe) => {
              const customer = CUSTOMERS_BY_ID[recipe.customerId] ?? CUSTOMERS_BY_ID.mira;
              const clothes = WARDROBE_BY_ID[recipe.clothesId];
              const palette = getWardrobePalette(recipe.clothesId, recipe.paletteId);
              return (
                <article
                  key={recipe.id}
                  className="rounded-2xl border border-[#412C55]/15 bg-white overflow-hidden shadow-sm flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setInspectRecipe(recipe)}
                    aria-label={`Inspect ${customer.name}'s ${clothes?.name ?? 'outfit'} in 3D`}
                    className="relative aspect-[4/3.6] bg-[#F6ECD9] p-1 flex items-center justify-center group overflow-hidden"
                  >
                    <Portrait3DCardImage
                      recipe={recipe}
                      alt={`${customer.name} wearing ${clothes?.name ?? 'outfit'} in ${palette.name}`}
                    />
                    <span className="absolute bottom-2 right-2 min-h-[32px] px-2.5 py-1 rounded-lg bg-[#FFF8EC]/95 border border-[#412C55]/20 text-[11px] font-bold text-[#412C55] inline-flex items-center gap-1 shadow-sm">
                      <Eye className="w-3.5 h-3.5 text-[#397F79]" aria-hidden="true" />
                      <span>View 3D</span>
                    </span>
                  </button>
                  <div className="p-3.5 border-t border-[#412C55]/10 space-y-2.5">
                    <div>
                      <h2 className="text-sm font-bold text-[#412C55]">{customer.name}</h2>
                      <p className="text-xs text-[#5E4575]">
                        {clothes?.name ?? 'Outfit'} · {palette.name}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onStyleLook(recipe)}
                        className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#397F79] text-white text-xs font-bold hover:bg-[#2F6A65]"
                      >
                        Try in Studio
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(recipe.id)}
                        aria-label={`Delete saved look for ${customer.name}`}
                        className="min-w-[44px] min-h-[44px] px-3 py-2 rounded-xl border border-[#D76F85]/45 text-[#9E3D55] bg-[#FCE9ED] flex items-center justify-center hover:bg-[#F9D8DF]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Interactive 3D Lookbook Inspector Modal */}
      {inspectRecipe && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#412C55]/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Interactive 3D Saved Look Preview"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspectRecipe(null);
          }}
        >
          <div className="w-full max-w-lg rounded-3xl bg-[#FFF8EC] border-2 border-[#412C55]/20 shadow-2xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#412C55]/12 bg-[#F6ECD9]">
              <h2 className="font-display text-base font-bold text-[#412C55]">
                {(CUSTOMERS_BY_ID[inspectRecipe.customerId] ?? CUSTOMERS_BY_ID.mira).name} ·{' '}
                {WARDROBE_BY_ID[inspectRecipe.clothesId]?.name ?? 'Saved Look'}
              </h2>
              <button
                type="button"
                onClick={() => setInspectRecipe(null)}
                aria-label="Close 3D Preview"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#412C55] hover:bg-[#412C55]/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-[4/4] w-full min-h-[360px] overflow-hidden bg-[#F6ECD9]">
              <BoutiqueViewport3D
                recipe={inspectRecipe}
                expression="delighted"
                mood="idle"
                showRoom
                equippedDecor={state.equippedDecor}
                postcardIds={state.postcardIds}
                cameraPreset="studio-full"
                reducedMotion={state.settings.reducedMotion}
                graphicsQuality={state.settings.graphicsQuality}
                className="w-full h-full"
              />
            </div>
            <div className="p-3.5 bg-white border-t border-[#412C55]/10 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const chosen = inspectRecipe;
                  setInspectRecipe(null);
                  onStyleLook(chosen);
                }}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#397F79] text-white text-sm font-bold hover:bg-[#2F6A65]"
              >
                Open in 3D Studio
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {confirmDeleteId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#412C55]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-look-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#FFF8EC] border-2 border-[#412C55]/20 p-5 shadow-xl space-y-3">
            <h2 id="delete-look-title" className="text-base font-bold text-[#412C55]">
              Remove saved look?
            </h2>
            <p className="text-sm text-[#5E4575]">
              Removing a look from your Gallery keeps all your unlocked clothes and coins safe.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-[#412C55]/20 bg-white text-sm font-bold text-[#412C55]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteLook(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#D76F85] text-white text-sm font-bold"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
