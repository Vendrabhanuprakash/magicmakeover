import React, { useId } from 'react';
import {
  CUSTOMER_HAIR_COLOR,
  getAccessoryRenderer,
  getHairRenderer,
  getOutfitRenderer,
  getPaintRenderer,
  getWardrobePalette,
} from '../../art/registry';
import { CUSTOMERS_BY_ID, WARDROBE_BY_ID } from '../../game/content';
import type { DecorSlot, Expression, OutfitRecipe } from '../../game/types';
import type { CameraPreset } from '../../three/types';

export interface BoutiqueFallbackStageProps {
  recipe: OutfitRecipe;
  expression?: Expression;
  showRoom?: boolean;
  equippedDecor?: Partial<Record<DecorSlot, string>>;
  postcardIds?: string[];
  highlightDecorSlot?: DecorSlot | null;
  cameraPreset?: CameraPreset;
  sparkle?: boolean;
  compact?: boolean;
  className?: string;
  ariaLabel?: string;
  statusNote?: string;
}

const LINE = '#5D404A';
const GOLD = '#F5C76B';

function adjustHex(hex: string, amount: number): string {
  const cleaned = hex.replace('#', '');
  if (cleaned.length !== 6) return hex;
  const num = parseInt(cleaned, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export const BoutiqueFallbackStage: React.FC<BoutiqueFallbackStageProps> = ({
  recipe,
  expression = 'smile',
  showRoom = true,
  equippedDecor = {},
  postcardIds = [],
  highlightDecorSlot = null,
  cameraPreset = 'home',
  sparkle = false,
  compact = false,
  className = '',
  ariaLabel,
  statusNote,
}) => {
  const uid = useId().replace(/:/g, '');
  const customer = CUSTOMERS_BY_ID[recipe.customerId] ?? CUSTOMERS_BY_ID.mira;
  const hairColors = CUSTOMER_HAIR_COLOR[customer.id] ?? CUSTOMER_HAIR_COLOR.mira;
  const clothesItem = WARDROBE_BY_ID[recipe.clothesId];
  const hairItem = WARDROBE_BY_ID[recipe.hairId];
  const accItem = recipe.accessoryId ? WARDROBE_BY_ID[recipe.accessoryId] : null;
  const paintItem = recipe.paintId ? WARDROBE_BY_ID[recipe.paintId] : null;

  const palette = getWardrobePalette(recipe.clothesId, recipe.paletteId);
  const outfit = getOutfitRenderer(clothesItem?.svgKey ?? 'dress-lantern');
  const hair = getHairRenderer(hairItem?.svgKey ?? 'hair-bob');
  const accRenderer = accItem ? getAccessoryRenderer(accItem.svgKey) : null;
  const paintRenderer = paintItem ? getPaintRenderer(paintItem.svgKey) : null;

  const hasWindowLantern = equippedDecor.window === 'decor-window-lantern';
  const hasRug = equippedDecor.floor === 'decor-patchwork-rug';
  const hasPlanter = equippedDecor.shelf === 'decor-floral-pot';
  const hasTapestry = equippedDecor.wall === 'decor-star-print';

  const irisColor =
    customer.id === 'pip' ? '#3E72A8' : customer.id === 'nia' ? '#6E4585' : '#397F79';
  const irisDark =
    customer.id === 'pip' ? '#244A75' : customer.id === 'nia' ? '#462658' : '#1E4E4A';
  const skinShadow = adjustHex(customer.skinTone, -18);

  // Align SVG coordinates seamlessly with src/art/registry.tsx (~6.8-head proportions around x=200)
  // Mouth anchored at y=99..103, nose at y=91, eyes at y=84
  const mouthPath =
    expression === 'delighted'
      ? 'M 193 99 Q 200 106 207 99 Q 200 101 193 99 Z'
      : expression === 'curious'
        ? 'M 195 100 Q 200 102 205 100'
        : 'M 194 99 Q 200 104 206 99';

  const isFaceClose = !compact && cameraPreset === 'studio-face';
  const isResultStage = !compact && cameraPreset === 'result';
  const isHomeStage = !compact && cameraPreset === 'home';

  const charTx = compact || isFaceClose ? 0 : isResultStage ? -98 : isHomeStage ? -22 : 12;
  const viewBox = compact
    ? '90 32 220 442'
    : isFaceClose
      ? '88 22 224 198'
      : '-90 0 580 480';

  const showCompanions = !compact && !isFaceClose && (isHomeStage || isResultStage);

  return (
    <div
      className={`relative w-full h-full ${compact ? '' : 'min-h-[360px]'} overflow-hidden bg-[#F6ECD9] select-none flex items-center justify-center ${className}`}
      style={
        compact
          ? { width: '100%', height: '100%', overflow: 'hidden' }
          : { width: '100%', height: '100%', minHeight: 360, overflow: 'hidden' }
      }
      role="img"
      aria-label={ariaLabel ?? `${customer.name} in Boutique Preview`}
    >
      <svg
        viewBox={viewBox}
        preserveAspectRatio={compact ? 'xMidYMid meet' : 'xMidYMid slice'}
        className="w-full h-full max-h-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`wallGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF7E7" />
            <stop offset="58%" stopColor="#F8E9D0" />
            <stop offset="100%" stopColor="#EED7B4" />
          </linearGradient>
          <linearGradient id={`floorGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DFBA8A" />
            <stop offset="100%" stopColor="#C99C67" />
          </linearGradient>
          <linearGradient id={`windowSky-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C4E6F7" />
            <stop offset="100%" stopColor="#F6FBFD" />
          </linearGradient>
          <linearGradient id={`sunbeam-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF6CE" stopOpacity="0.46" />
            <stop offset="65%" stopColor="#FFF4C2" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FFF4C2" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`mirrorGlass-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E4F0F7" />
            <stop offset="48%" stopColor="#FAF5ED" />
            <stop offset="100%" stopColor="#D7E5EC" />
          </linearGradient>
          <linearGradient id={`skinGrad-${uid}`} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor={customer.skinTone} />
            <stop offset="100%" stopColor={skinShadow} />
          </linearGradient>
          <linearGradient id={`irisGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={irisDark} />
            <stop offset="55%" stopColor={irisColor} />
            <stop offset="100%" stopColor={adjustHex(irisColor, 26)} />
          </linearGradient>
          <radialGradient id={`lanternGlow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF8D6" stopOpacity="0.85" />
            <stop offset="55%" stopColor="#FFE08B" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FFE08B" stopOpacity="0" />
          </radialGradient>
          <clipPath id={`windowClip-${uid}`}>
            <path d="M 8 228 L 8 82 A 84 84 0 0 1 176 82 L 176 228 Z" />
          </clipPath>
          <clipPath id={`mirrorClip-${uid}`}>
            <path d="M 11 232 L 11 32 A 21 24 0 0 1 53 32 L 53 232 Z" />
          </clipPath>
        </defs>

        {/* Boutique Plaster Wall */}
        <rect x="-120" y="0" width="640" height="480" fill={`url(#wallGrad-${uid})`} />

        {showRoom && (
          <g>
            {/* Wainscoting & Warm Oak Timber Framing */}
            <rect x="-120" y="294" width="640" height="88" fill="#EFE0C6" opacity="0.65" />
            <line x1="-120" y1="294" x2="520" y2="294" stroke="#CEAF87" strokeWidth="2.5" />
            <rect x="-120" y="0" width="640" height="16" fill="#926341" />
            <rect x="-120" y="16" width="640" height="4" fill="#BD9167" />

            {/* Diagonal Sunlit Ceiling Beams */}
            <polygon points="-90,16 -46,16 -72,64 -90,64" fill="#7D5234" opacity="0.85" />
            <polygon points="490,16 446,16 472,64 490,64" fill="#7D5234" opacity="0.85" />

            {/* Warm Fairy String Lights */}
            <path
              d="M -90 26 Q 40 48 160 22 Q 290 48 490 24"
              fill="none"
              stroke="#8B5E3C"
              strokeWidth="1.4"
              opacity="0.72"
            />
            {[-48, 2, 54, 110, 178, 238, 294, 352, 412].map((bx, idx) => (
              <g key={bx} transform={`translate(${bx}, ${idx % 2 === 0 ? 33 : 27})`}>
                <circle cx="0" cy="0" r="8" fill={`url(#lanternGlow-${uid})`} />
                <circle cx="0" cy="0" r="2.7" fill="#FFEAA0" stroke="#D9A13B" strokeWidth="0.65" />
              </g>
            ))}

            {/* Warm Hardwood Plank Floor */}
            <rect x="-120" y="370" width="640" height="12" fill="#CFA97C" />
            <rect x="-120" y="382" width="640" height="98" fill={`url(#floorGrad-${uid})`} />
            {[398, 418, 442, 468].map((fy) => (
              <line
                key={fy}
                x1="-120"
                y1={fy}
                x2="520"
                y2={fy}
                stroke="#B58A5B"
                strokeWidth="1.2"
                opacity="0.55"
              />
            ))}

            {/* Sunlit Arched Cottage Garden Window */}
            <g transform="translate(36, 36)">
              <path
                d="M 8 228 L 8 82 A 84 84 0 0 1 176 82 L 176 228 Z"
                fill={`url(#windowSky-${uid})`}
                stroke="#A87A4F"
                strokeWidth="7"
              />
              <g clipPath={`url(#windowClip-${uid})`}>
                <path d="M 8 182 Q 92 152 176 182 L 176 228 L 8 228 Z" fill="#A5D2B4" />
                {/* Half-Timbered Storybook Cottage & Cobblestone Path */}
                <g transform="translate(106, 146)">
                  <rect x="4" y="18" width="42" height="32" fill="#FAECD2" stroke="#B68B60" strokeWidth="1.3" />
                  <polygon points="0,20 25,1 50,20" fill="#CE7769" stroke="#9B4D43" strokeWidth="1.3" />
                  <rect x="20" y="31" width="10" height="19" rx="5" fill="#A87A4F" />
                  <rect x="9" y="25" width="7" height="7" rx="1" fill="#FFF3B8" />
                </g>
                <path
                  d="M 8 198 Q 52 184 94 198 Q 140 186 176 198 L 176 228 L 8 228 Z"
                  fill="#7AB289"
                />
                <circle cx="32" cy="200" r="3" fill="#F29EB1" />
                <circle cx="54" cy="204" r="2.6" fill="#FFE680" />
                <circle cx="78" cy="201" r="2.8" fill="#F29EB1" />
              </g>
              {/* Arched Window Mullions */}
              <line x1="92" y1="0" x2="92" y2="228" stroke="#A87A4F" strokeWidth="3.8" />
              <line x1="48" y1="14" x2="48" y2="228" stroke="#A87A4F" strokeWidth="2.4" opacity="0.85" />
              <line x1="136" y1="14" x2="136" y2="228" stroke="#A87A4F" strokeWidth="2.4" opacity="0.85" />
              <line x1="10" y1="128" x2="174" y2="128" stroke="#A87A4F" strokeWidth="3.8" />
              <path d="M 18 76 A 74 74 0 0 1 166 76" fill="none" stroke="#A87A4F" strokeWidth="2.6" opacity="0.85" />

              {/* Soft Pleated Rose Curtains with Gold Tiebacks */}
              <path
                d="M -2 18 Q 22 92 8 142 Q 16 184 6 232 L -10 232 L -10 18 Z"
                fill="#DF96A2"
                stroke={LINE}
                strokeWidth="1.25"
              />
              <path
                d="M 186 18 Q 162 92 176 142 Q 168 184 178 232 L 194 232 L 194 18 Z"
                fill="#DF96A2"
                stroke={LINE}
                strokeWidth="1.25"
              />
              <path d="M -8 140 Q 4 146 12 140" fill="none" stroke={GOLD} strokeWidth="2.6" strokeLinecap="round" />
              <path d="M 172 140 Q 180 146 192 140" fill="none" stroke={GOLD} strokeWidth="2.6" strokeLinecap="round" />

              {/* Unlocked Town Postcard Stickers along Sill */}
              {postcardIds.slice(0, 3).map((id, idx) => (
                <g key={id} transform={`translate(${28 + idx * 46}, 200) rotate(${(idx - 1) * 4})`}>
                  <rect x="0" y="0" width="30" height="20" rx="3" fill="#FFF8EC" stroke={LINE} strokeWidth="1.2" />
                  <circle
                    cx="15"
                    cy="10"
                    r="5"
                    fill={id === 'mira' ? '#D76F85' : id === 'pip' ? '#5385B8' : '#397F79'}
                  />
                </g>
              ))}
            </g>

            {/* Diagonal Golden Sunbeam */}
            <polygon points="88,118 228,118 302,402 132,402" fill={`url(#sunbeam-${uid})`} />

            {/* Hanging Ribbed Paper Lanterns */}
            <g transform="translate(-26, 6)">
              <circle cx="0" cy="40" r="26" fill={`url(#lanternGlow-${uid})`} />
              <line x1="0" y1="0" x2="0" y2="24" stroke={LINE} strokeWidth="1.3" />
              <ellipse cx="0" cy="39" rx="14" ry="16" fill="#FCE29C" stroke={LINE} strokeWidth="1.3" />
              <path d="M -13 35 Q 0 38 13 35 M -13 43 Q 0 46 13 43" fill="none" stroke="#E0B15A" strokeWidth="0.9" />
              <line x1="0" y1="55" x2="0" y2="64" stroke="#D76F85" strokeWidth="2.2" strokeLinecap="round" />
            </g>
            <g transform="translate(284, 8)">
              <circle cx="0" cy="36" r="24" fill={`url(#lanternGlow-${uid})`} />
              <line x1="0" y1="0" x2="0" y2="20" stroke={LINE} strokeWidth="1.3" />
              <ellipse cx="0" cy="34" rx="12" ry="14" fill="#FCE29C" stroke={LINE} strokeWidth="1.3" />
              <line x1="0" y1="48" x2="0" y2="56" stroke="#D76F85" strokeWidth="2" strokeLinecap="round" />
            </g>
            <g transform="translate(420, 6)">
              <circle cx="0" cy="38" r="26" fill={`url(#lanternGlow-${uid})`} />
              <line x1="0" y1="0" x2="0" y2="22" stroke={LINE} strokeWidth="1.3" />
              <ellipse cx="0" cy="37" rx="13" ry="15" fill="#FCE29C" stroke={LINE} strokeWidth="1.3" />
              <line x1="0" y1="52" x2="0" y2="60" stroke="#D76F85" strokeWidth="2.1" strokeLinecap="round" />
            </g>

            {hasWindowLantern && (
              <g transform="translate(76, 68)">
                {[0, 56, 112].map((dx) => (
                  <g key={dx} transform={`translate(${dx}, 0)`}>
                    <circle cx="0" cy="7" r="14" fill={`url(#lanternGlow-${uid})`} />
                    <line x1="0" y1="-16" x2="0" y2="0" stroke={LINE} strokeWidth="1.2" />
                    <circle cx="0" cy="7" r="6.5" fill="#FFF2CC" stroke={GOLD} strokeWidth="1.6" />
                  </g>
                ))}
              </g>
            )}

            {/* Left Garment Rack & Ornate Gold Standing Floor Mirror */}
            <g transform="translate(-82, 178)">
              <line x1="0" y1="4" x2="72" y2="4" stroke="#B58958" strokeWidth="3.2" strokeLinecap="round" />
              <line x1="6" y1="4" x2="6" y2="188" stroke="#9F7842" strokeWidth="3" />
              <line x1="66" y1="4" x2="66" y2="188" stroke="#9F7842" strokeWidth="3" />
              <path d="M 10 10 L 24 10 L 29 94 L 6 94 Z" fill="#DF90A2" stroke={LINE} strokeWidth="1.15" />
              <path d="M 26 10 L 40 10 L 45 98 L 22 98 Z" fill="#6AA8C2" stroke={LINE} strokeWidth="1.15" />
              <path d="M 42 10 L 56 10 L 60 92 L 38 92 Z" fill="#F2CB78" stroke={LINE} strokeWidth="1.15" />
            </g>

            {/* Ornate Gold Standing Mirror with Subtle Dress Reflection */}
            <g transform="translate(-32, 134)">
              <path d="M 14 236 L 6 264 M 50 236 L 58 264" stroke="#9F7842" strokeWidth="3.8" strokeLinecap="round" />
              <line x1="10" y1="254" x2="54" y2="254" stroke="#9F7842" strokeWidth="2.8" strokeLinecap="round" />
              <path
                d="M 6 238 L 6 32 A 26 28 0 0 1 58 32 L 58 238 Z"
                fill="#D6A854"
                stroke="#8C652D"
                strokeWidth="1.6"
              />
              <path
                d="M 11 232 L 11 32 A 21 24 0 0 1 53 32 L 53 232 Z"
                fill={`url(#mirrorGlass-${uid})`}
                stroke="#9F7842"
                strokeWidth="1"
              />
              {/* Soft painterly reflection of the active outfit */}
              <g clipPath={`url(#mirrorClip-${uid})`} opacity="0.45">
                <circle cx="33" cy="64" r="9.5" fill={hairColors.main} />
                <path d="M 25 84 L 41 84 L 38 112 L 28 112 Z" fill={palette.primary} />
                <path d="M 28 112 L 38 112 L 46 184 L 20 184 Z" fill={palette.primary} />
                <path d="M 30 112 L 36 112 L 39 184 L 27 184 Z" fill={palette.accent} opacity="0.8" />
              </g>
              <path d="M 14 48 L 48 18 L 48 34 L 14 64 Z" fill="#FFFFFF" opacity="0.52" />
              <circle cx="32" cy="5" r="4" fill={GOLD} stroke="#8C652D" strokeWidth="1.2" />
            </g>

            {/* Right Cream Boutique Armoire & Ribbon Shelf */}
            {hasTapestry && (
              <g transform="translate(306, 48)">
                <rect x="0" y="0" width="44" height="54" rx="5" fill="#412C55" stroke={GOLD} strokeWidth="2.2" />
                <path d="M 22 14 L 26 23 L 35 27 L 26 31 L 22 40 L 18 31 L 9 27 L 18 23 Z" fill={GOLD} />
              </g>
            )}
            <g transform="translate(342, 74)">
              {/* Armoire Cabinet Frame */}
              <rect x="0" y="0" width="136" height="306" rx="4" fill="#F2E4D0" stroke="#CBB08D" strokeWidth="2" />
              <rect x="8" y="10" width="120" height="44" rx="2" fill="#E6D2B7" />
              {/* Ribbon Spools & Folded Textiles on Top Shelf */}
              <rect x="16" y="26" width="28" height="22" rx="4" fill="#DF96A2" stroke={LINE} strokeWidth="1" />
              <rect x="52" y="34" width="32" height="14" rx="3" fill="#B8C8DF" stroke={LINE} strokeWidth="0.9" />
              <rect x="52" y="23" width="32" height="11" rx="3" fill="#EFE0C6" stroke={LINE} strokeWidth="0.9" />
              {[94, 106, 118].map((rx, i) => (
                <rect
                  key={rx}
                  x={rx}
                  y="32"
                  width="8"
                  height="16"
                  rx="2"
                  fill={['#D76F85', '#F5C76B', '#397F79'][i]}
                  stroke={LINE}
                  strokeWidth="0.9"
                />
              ))}
              {/* Hanging Gowns Inside Armoire */}
              <rect x="8" y="64" width="120" height="226" rx="2" fill="#EAE0D1" />
              <line x1="12" y1="78" x2="124" y2="78" stroke="#C2954D" strokeWidth="3.2" />
              {[22, 46, 70, 94].map((gx, i) => (
                <path
                  key={gx}
                  d={`M ${gx + 4} 84 L ${gx + 16} 84 L ${gx + 22} 214 L ${gx - 2} 214 Z`}
                  fill={['#F8EFE0', '#5E99B4', '#EAB77E', '#DF8CA1'][i]}
                  stroke={LINE}
                  strokeWidth="1.05"
                />
              ))}
              {/* Matching Shoes at Bottom of Armoire */}
              <ellipse cx="42" cy="278" rx="9" ry="4" fill="#DF96A2" stroke={LINE} strokeWidth="0.9" />
              <ellipse cx="78" cy="278" rx="9" ry="4" fill="#F5C76B" stroke={LINE} strokeWidth="0.9" />
              {hasPlanter && (
                <g transform="translate(106, -18)">
                  <path d="M -9 8 L 9 8 L 7 20 L -7 20 Z" fill="#DF9376" stroke={LINE} strokeWidth="1.2" />
                  <circle cx="0" cy="0" r="8" fill="#4D8E68" stroke={LINE} strokeWidth="1.2" />
                  <circle cx="3" cy="-3" r="3" fill="#D76F85" />
                </g>
              )}
            </g>

            {/* Lush Sculpted Botanical Indoor Plant */}
            <g transform="translate(268, 256)">
              <path d="M -14 78 L 14 78 L 11 114 L -11 114 Z" fill="#C99968" stroke={LINE} strokeWidth="1.2" />
              <path d="M 0 78 Q -18 42 -22 24 Q -6 36 0 78 Z" fill="#4E8D68" stroke={LINE} strokeWidth="1.1" />
              <path d="M 0 78 Q 18 40 24 22 Q 8 36 0 78 Z" fill="#5FA379" stroke={LINE} strokeWidth="1.1" />
              <path d="M 0 78 Q -28 54 -34 40 Q -12 52 0 78 Z" fill="#427B58" stroke={LINE} strokeWidth="1.1" />
              <path d="M 0 78 Q 0 32 4 10 Q 10 38 0 78 Z" fill="#68AD82" stroke={LINE} strokeWidth="1.1" />
            </g>

            {/* Boutique Companions (Pip & Nia) in ~6.6-head Illustrated Proportions */}
            {showCompanions && (
              <g>
                {/* Pip (Blond Boy in Navy Star Cardigan & Denim) */}
                {recipe.customerId !== 'pip' && (
                  <g transform="translate(306, 206) scale(0.56)">
                    {/* Legs & Sneakers */}
                    <path d="M -16 142 L -4 142 L -5 256 L -15 256 Z" fill="#4A648C" stroke={LINE} strokeWidth="2.1" />
                    <path d="M 4 142 L 16 142 L 15 256 L 5 256 Z" fill="#4A648C" stroke={LINE} strokeWidth="2.1" />
                    <path d="M -18 256 Q -10 264 -3 256 L -2 266 L -20 266 Z" fill="#5E4A3E" stroke={LINE} strokeWidth="2" />
                    <path d="M 3 256 Q 10 264 18 256 L 20 266 L 2 266 Z" fill="#5E4A3E" stroke={LINE} strokeWidth="2" />
                    {/* Cardigan Torso */}
                    <path
                      d="M -25 56 Q 0 50 25 56 L 21 146 Q 0 150 -21 146 Z"
                      fill="#2B4B7E"
                      stroke={LINE}
                      strokeWidth="2.2"
                    />
                    <path d="M -8 55 L 8 55 L 7 146 L -7 146 Z" fill="#FFF8EC" stroke={LINE} strokeWidth="1.8" />
                    <circle cx="-14" cy="86" r="2.2" fill={GOLD} />
                    <circle cx="15" cy="108" r="2.4" fill={GOLD} />
                    {/* Arms */}
                    <path
                      d={
                        sparkle
                          ? 'M -24 60 Q -42 86 -18 104 L -12 96 Q -28 84 -18 68 Z'
                          : 'M -24 60 Q -36 100 -32 142 L -22 142 Q -24 102 -18 68 Z'
                      }
                      fill="#2B4B7E"
                      stroke={LINE}
                      strokeWidth="2"
                    />
                    <path
                      d={
                        sparkle
                          ? 'M 24 60 Q 42 86 18 104 L 12 96 Q 28 84 18 68 Z'
                          : 'M 24 60 Q 36 100 32 142 L 22 142 Q 24 102 18 68 Z'
                      }
                      fill="#2B4B7E"
                      stroke={LINE}
                      strokeWidth="2"
                    />
                    {/* Neck & Sculpted Face */}
                    <rect x="-7" y="38" width="14" height="18" rx="6" fill="#F0C7AC" stroke={LINE} strokeWidth="2" />
                    <path
                      d="M -20 14 C -20 -6, 20 -6, 20 14 C 20 34, 10 43, 0 43 C -10 43, -20 34, -20 14 Z"
                      fill="#F0C7AC"
                      stroke={LINE}
                      strokeWidth="2.2"
                    />
                    <circle cx="-8" cy="18" r="3" fill="#3E72A8" />
                    <circle cx="8" cy="18" r="3" fill="#3E72A8" />
                    <path d="M -5 30 Q 0 35 5 30" fill="none" stroke={LINE} strokeWidth="2" strokeLinecap="round" />
                    {/* Swept Blond Hair */}
                    <path
                      d="M -22 14 Q -20 -10 0 -10 Q 22 -10 22 14 Q 10 2 0 7 Q -11 2 -22 14 Z"
                      fill="#D6A24C"
                      stroke={LINE}
                      strokeWidth="2"
                    />
                  </g>
                )}

                {/* Nia (Lilac Top, Apron & Space-Buns) */}
                {recipe.customerId !== 'nia' && (
                  <g transform="translate(362, 214) scale(0.54)">
                    <path d="M -15 142 L -4 142 L -5 254 L -14 254 Z" fill="#965A42" stroke={LINE} strokeWidth="2.1" />
                    <path d="M 4 142 L 15 142 L 14 254 L 5 254 Z" fill="#965A42" stroke={LINE} strokeWidth="2.1" />
                    <path d="M -18 254 Q -10 262 -3 254 L -2 264 L -20 264 Z" fill="#D76F85" stroke={LINE} strokeWidth="2" />
                    <path d="M 3 254 Q 10 262 18 254 L 20 264 L 2 264 Z" fill="#D76F85" stroke={LINE} strokeWidth="2" />
                    <path
                      d="M -22 56 Q 0 50 22 56 L 26 144 Q 0 150 -26 144 Z"
                      fill="#C892DF"
                      stroke={LINE}
                      strokeWidth="2.2"
                    />
                    <path
                      d="M -16 74 L 16 74 L 20 144 Q 0 148 -20 144 Z"
                      fill="#EFE3C8"
                      stroke={LINE}
                      strokeWidth="1.9"
                    />
                    {/* Arms */}
                    <path
                      d={
                        sparkle
                          ? 'M -22 60 Q -40 86 -16 104 L -10 96 Q -26 84 -16 68 Z'
                          : 'M -22 60 Q -36 100 -30 140 L -21 140 Q -24 100 -16 68 Z'
                      }
                      fill="#965A42"
                      stroke={LINE}
                      strokeWidth="2"
                    />
                    <path
                      d={
                        sparkle
                          ? 'M 22 60 Q 40 86 16 104 L 10 96 Q 26 84 16 68 Z'
                          : 'M 22 60 Q 36 100 30 140 L 21 140 Q 24 100 16 68 Z'
                      }
                      fill="#965A42"
                      stroke={LINE}
                      strokeWidth="2"
                    />
                    <rect x="-7" y="38" width="14" height="18" rx="6" fill="#965A42" stroke={LINE} strokeWidth="2" />
                    {/* Space-Buns */}
                    <circle cx="-18" cy="-4" r="10" fill="#B87EC8" stroke={LINE} strokeWidth="2" />
                    <circle cx="18" cy="-4" r="10" fill="#B87EC8" stroke={LINE} strokeWidth="2" />
                    <path
                      d="M -20 14 C -20 -6, 20 -6, 20 14 C 20 34, 10 43, 0 43 C -10 43, -20 34, -20 14 Z"
                      fill="#965A42"
                      stroke={LINE}
                      strokeWidth="2.2"
                    />
                    <circle cx="-8" cy="18" r="3" fill="#231630" />
                    <circle cx="8" cy="18" r="3" fill="#231630" />
                    <path d="M -5 30 Q 0 35 5 30" fill="none" stroke={LINE} strokeWidth="2" strokeLinecap="round" />
                    <path
                      d="M -21 14 Q -18 -8 0 -8 Q 18 -8 21 14 Q 10 2 0 7 Q -10 2 -21 14 Z"
                      fill="#31233B"
                      stroke={LINE}
                      strokeWidth="2"
                    />
                  </g>
                )}
              </g>
            )}

            {/* Studio Woven Cream Area Rug (or Patchwork Rug) */}
            {hasRug ? (
              <g transform={`translate(${185 + charTx * 0.45}, 450)`}>
                <ellipse cx="0" cy="0" rx="148" ry="26" fill="#D76F85" stroke={LINE} strokeWidth="1.6" />
                <ellipse cx="0" cy="0" rx="112" ry="19" fill={GOLD} stroke={LINE} strokeWidth="1.4" />
                <ellipse cx="0" cy="0" rx="68" ry="11" fill="#397F79" stroke={LINE} strokeWidth="1.2" />
              </g>
            ) : (
              <g transform={`translate(${185 + charTx * 0.45}, 450)`}>
                <ellipse cx="0" cy="0" rx="148" ry="25" fill="#F8ECE0" stroke="#CBB088" strokeWidth="1.6" />
                <ellipse
                  cx="0"
                  cy="0"
                  rx="124"
                  ry="19"
                  fill="none"
                  stroke="#E0C8A0"
                  strokeWidth="1.2"
                  strokeDasharray="7 5"
                />
              </g>
            )}

            {highlightDecorSlot && (
              <circle
                cx={
                  highlightDecorSlot === 'floor'
                    ? 185
                    : highlightDecorSlot === 'window'
                      ? 128
                      : highlightDecorSlot === 'shelf'
                        ? 448
                        : 328
                }
                cy={
                  highlightDecorSlot === 'floor'
                    ? 450
                    : highlightDecorSlot === 'window'
                      ? 84
                      : highlightDecorSlot === 'shelf'
                        ? 68
                        : 76
                }
                r="26"
                fill="none"
                stroke={GOLD}
                strokeWidth="4"
                strokeDasharray="6 4"
              />
            )}
          </g>
        )}

        {/* Active Customer Group — shifted per preset around registry.tsx x=200 anchors */}
        <g transform={`translate(${charTx}, 0)`}>
          {/* Soft Ground Contact Shadow */}
          <ellipse cx="200" cy="462" rx="46" ry="8.5" fill={LINE} opacity="0.16" />

          {/* Back Hair Layer */}
          {hair.back(hairColors.main, hairColors.shadow, hairColors.highlight)}

          {/* Graceful ~6.8-Head Slender Body Silhouette */}
          <g>
            {/* Anatomical Legs (thigh -> knee -> calf -> slim ankle) */}
            <path
              d="M 181 224 L 196 224 C 195 272, 194 316, 193 334 C 195 362, 194 396, 192 442 L 184 442 C 181 398, 179 362, 182 332 C 180 302, 179 264, 181 224 Z"
              fill={`url(#skinGrad-${uid})`}
              stroke={LINE}
              strokeWidth="1.25"
            />
            <path
              d="M 204 224 L 219 224 C 221 264, 220 302, 218 332 C 221 362, 219 398, 216 442 L 208 442 C 206 396, 205 362, 207 334 C 206 316, 205 272, 204 224 Z"
              fill={`url(#skinGrad-${uid})`}
              stroke={LINE}
              strokeWidth="1.25"
            />

            {/* Graceful Tapered Arms & Sculpted Hands */}
            <path
              d="M 173 140 C 161 158, 152 178, 151 194 C 149 208, 146 220, 144 232 C 142 238, 144 244, 148 242 C 151 240, 153 232, 154 224 C 156 210, 160 194, 164 182 C 169 170, 174 156, 178 146 Z"
              fill={`url(#skinGrad-${uid})`}
              stroke={LINE}
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <path
              d="M 227 140 C 239 158, 248 178, 249 194 C 251 208, 254 220, 256 232 C 258 238, 256 244, 252 242 C 249 240, 247 232, 246 224 C 244 210, 240 194, 236 182 C 231 170, 226 156, 222 146 Z"
              fill={`url(#skinGrad-${uid})`}
              stroke={LINE}
              strokeWidth="1.25"
              strokeLinejoin="round"
            />

            {/* Slender Neck with Soft Chin Shadow */}
            <path
              d="M 194 110 L 206 110 L 208 138 Q 200 142 192 138 Z"
              fill={`url(#skinGrad-${uid})`}
              stroke={LINE}
              strokeWidth="1.2"
            />
            <path d="M 194 112 Q 200 118 206 112 L 206 117 Q 200 122 194 117 Z" fill={skinShadow} opacity="0.5" />
          </g>

          {/* Styled Clothing Layers */}
          {outfit.lower(palette)}
          {outfit.shoes(palette)}
          {outfit.upper(palette)}

          {/* Sculpted Storybook Head & Expressive Face (y=52..112, eyes at y=84) */}
          <g>
            {/* Ears */}
            <ellipse cx="177" cy="86" rx="3.4" ry="5.5" fill={customer.skinTone} stroke={LINE} strokeWidth="1.15" />
            <ellipse cx="223" cy="86" rx="3.4" ry="5.5" fill={customer.skinTone} stroke={LINE} strokeWidth="1.15" />

            {/* Oval Tapered Face */}
            <path
              d="M 178 82 C 178 58, 188 52, 200 52 C 212 52, 222 58, 222 82 C 222 100, 211 112, 200 112 C 189 112, 178 100, 178 82 Z"
              fill={`url(#skinGrad-${uid})`}
              stroke={LINE}
              strokeWidth="1.35"
            />

            {/* Soft Rosy Cheek Blush */}
            <ellipse cx="185" cy="92" rx="5.5" ry="3.2" fill="#E8879E" opacity="0.44" />
            <ellipse cx="215" cy="92" rx="5.5" ry="3.2" fill="#E8879E" opacity="0.44" />

            {/* Subtle Freckles */}
            {(customer.id === 'pip' || customer.id === 'mira') && (
              <g fill="#B36544" opacity={customer.id === 'pip' ? 0.65 : 0.4}>
                <circle cx="183" cy="90" r="0.9" />
                <circle cx="187" cy="92" r="0.9" />
                <circle cx="217" cy="90" r="0.9" />
                <circle cx="213" cy="92" r="0.9" />
              </g>
            )}

            {/* Almond Expressive Eyes with Curved Lashes & Catchlights */}
            <ellipse cx="190" cy="84" rx="5.2" ry="5.6" fill="#FFFFFF" stroke={LINE} strokeWidth="1.1" />
            <ellipse cx="210" cy="84" rx="5.2" ry="5.6" fill="#FFFFFF" stroke={LINE} strokeWidth="1.1" />
            <circle cx="190" cy="84.5" r="3.7" fill={`url(#irisGrad-${uid})`} />
            <circle cx="210" cy="84.5" r="3.7" fill={`url(#irisGrad-${uid})`} />
            <circle cx="190" cy="84.5" r="1.9" fill="#231630" />
            <circle cx="210" cy="84.5" r="1.9" fill="#231630" />
            <circle cx="191.5" cy="82.4" r="1.45" fill="#FFFFFF" />
            <circle cx="211.5" cy="82.4" r="1.45" fill="#FFFFFF" />
            <circle cx="188.4" cy="86.2" r="0.7" fill="#FFFFFF" opacity="0.85" />
            <circle cx="208.4" cy="86.2" r="0.7" fill="#FFFFFF" opacity="0.85" />

            {/* Sweeping Upper Lashes & Eyelid Creases */}
            <path d="M 184 81.5 Q 190 77.2 196 81.5" fill="none" stroke={LINE} strokeWidth="1.75" strokeLinecap="round" />
            <path d="M 204 81.5 Q 210 77.2 216 81.5" fill="none" stroke={LINE} strokeWidth="1.75" strokeLinecap="round" />
            <path d="M 185 78.5 Q 190 76 195 78.5" fill="none" stroke={skinShadow} strokeWidth="0.85" strokeLinecap="round" />
            <path d="M 205 78.5 Q 210 76 215 78.5" fill="none" stroke={skinShadow} strokeWidth="0.85" strokeLinecap="round" />

            {/* Natural Arched Eyebrows */}
            <path
              d={expression === 'curious' ? 'M 184 74.5 Q 190 71.5 196 74.5' : 'M 184 75.5 Q 190 72.5 196 75.5'}
              fill="none"
              stroke={hairColors.main}
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            <path
              d={expression === 'curious' ? 'M 204 76 Q 210 74.5 216 76' : 'M 204 75.5 Q 210 72.5 216 75.5'}
              fill="none"
              stroke={hairColors.main}
              strokeWidth="1.75"
              strokeLinecap="round"
            />

            {/* Delicate Nose & Expressive Lips */}
            <path d="M 199.5 90 Q 201 92 199.5 93.2" fill="none" stroke={LINE} strokeWidth="1.15" strokeLinecap="round" opacity="0.6" />
            <path
              d={mouthPath}
              fill={expression === 'delighted' ? '#D76F85' : 'none'}
              stroke={LINE}
              strokeWidth="1.45"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Face Paint Layer */}
          {paintRenderer ? paintRenderer() : null}

          {/* Front Hair & Bangs */}
          {hair.front(hairColors.main, hairColors.shadow, hairColors.highlight)}

          {/* Accessory Layer */}
          {accRenderer ? accRenderer() : null}
        </g>

        {/* Celebration Sparkles */}
        {sparkle && (
          <g fill={GOLD} stroke={LINE} strokeWidth="0.8">
            {[
              [42, 118],
              [224, 128],
              [26, 260],
              [236, 248],
              [70, 355],
              [216, 360],
            ].map(([sx, sy], i) => {
              const tx = sx + charTx * 0.4;
              return (
                <path
                  key={i}
                  d={`M ${tx} ${sy - 8} L ${tx + 2.4} ${sy - 2.4} L ${tx + 8} ${sy} L ${tx + 2.4} ${sy + 2.4} L ${tx} ${sy + 8} L ${tx - 2.4} ${sy + 2.4} L ${tx - 8} ${sy} L ${tx - 2.4} ${sy - 2.4} Z`}
                />
              );
            })}
          </g>
        )}
      </svg>

      {!compact && statusNote && (
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#FFF8EC]/90 border border-[#412C55]/15 text-[11px] font-semibold text-[#5E4575]">
          {statusNote}
        </div>
      )}
    </div>
  );
};

export default BoutiqueFallbackStage;
