import React, { Suspense, lazy } from 'react';
import type { BoutiqueViewportState } from './types';

const Character3DLazy = lazy(() => import('../features/styling/Character3D'));

interface BoutiqueViewport3DProps extends BoutiqueViewportState {
  className?: string;
  ariaLabel?: string;
  showControlsHint?: boolean;
}

export const BoutiqueViewport3D: React.FC<BoutiqueViewport3DProps> = (props) => {
  return (
    <Suspense
      fallback={
        <div
          className={`relative w-full h-full min-h-[360px] overflow-hidden bg-[#F6ECD9] flex flex-col items-center justify-center text-[#412C55] p-4 text-center ${props.className ?? ''}`}
          style={{ width: '100%', height: '100%', minHeight: 360, overflow: 'hidden' }}
        >
          <div className="w-9 h-9 rounded-full border-4 border-[#397F79]/25 border-t-[#397F79] animate-spin mb-2" />
          <p className="font-display text-sm font-bold">Opening 3D Boutique...</p>
        </div>
      }
    >
      <Character3DLazy {...props} />
    </Suspense>
  );
};
