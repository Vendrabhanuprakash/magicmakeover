import React, { useEffect, useRef } from 'react';
import { X, Award } from 'lucide-react';
import { CUSTOMERS, POSTCARDS } from '../../game/content';
import type { SaveState } from '../../game/types';

interface PostcardsDrawerProps {
  open: boolean;
  state: SaveState;
  onClose: () => void;
}

export const PostcardsDrawer: React.FC<PostcardsDrawerProps> = ({ open, state, onClose }) => {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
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
      aria-labelledby="postcards-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-2xl bg-[#FFF8EC] border-2 border-[#412C55]/20 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#412C55]/12 bg-[#F6ECD9]">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-[#397F79]" aria-hidden="true" />
            <h2 id="postcards-title" className="text-lg font-bold text-[#412C55]">
              Town Postcards ({state.postcardIds.length}/3)
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close Town Postcards"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#412C55] hover:bg-[#412C55]/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto lt-scroll space-y-3">
          <p className="text-sm text-[#5E4575]">
            Complete all three story chapters for a customer to unlock their Town Postcard and display its sticker in your boutique window.
          </p>

          {POSTCARDS.map((card) => {
            const customer = CUSTOMERS.find((c) => c.id === card.customerId);
            const completedCount =
              customer?.requests.filter((r) => state.completedRequestIds.includes(r.id)).length ?? 0;
            const unlocked = state.postcardIds.includes(card.customerId);

            return (
              <div
                key={card.customerId}
                className="rounded-xl border-2 p-4 transition-colors"
                style={{
                  borderColor: unlocked ? card.accentColor : 'rgba(65,44,85,0.14)',
                  backgroundColor: unlocked ? '#FFFFFF' : '#F6ECD9',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center border border-[#412C55]/20 shrink-0"
                      style={{ backgroundColor: unlocked ? card.accentColor : '#E5D8C1' }}
                      aria-hidden="true"
                    >
                      <svg viewBox="0 0 36 36" className="w-8 h-8">
                        {card.customerId === 'mira' && (
                          <g>
                            <circle cx="18" cy="18" r="10" fill="#FFF8EC" />
                            <circle cx="18" cy="18" r="5" fill="#F5C76B" />
                          </g>
                        )}
                        {card.customerId === 'pip' && (
                          <path
                            d="M18 6 L21 15 L30 18 L21 21 L18 30 L15 21 L6 18 L15 15 Z"
                            fill="#FFF8EC"
                          />
                        )}
                        {card.customerId === 'nia' && (
                          <g>
                            <circle cx="18" cy="18" r="9" fill="#FFF8EC" />
                            <circle cx="18" cy="18" r="4" fill="#D76F85" />
                          </g>
                        )}
                      </svg>
                    </div>
                    <div>
                      <h3 className="font-bold text-[#412C55]">{card.title}</h3>
                      <p className="text-xs font-medium text-[#5E4575]">{card.subtitle}</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#FFF8EC] border border-[#412C55]/15 text-[#412C55] tabular-nums whitespace-nowrap shrink-0">
                    {unlocked ? 'Displayed in Window' : `${completedCount}/3 Chapters`}
                  </span>
                </div>

                <p className="mt-2.5 text-sm text-[#412C55]">
                  {unlocked
                    ? card.message
                    : `Finish ${3 - completedCount} more story chapter${3 - completedCount === 1 ? '' : 's'} with ${customer?.name ?? 'this customer'} to receive this postcard.`}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
