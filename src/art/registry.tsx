import React from 'react';
import { TAG_META, WARDROBE_BY_ID } from '../game/content';
import type { DecorItem, Palette, Tag, WardrobeItem } from '../game/types';

// Soft warm storybook ink rather than heavy comic outlines
const LINE = '#5D404A';
const GOLD = '#F5C76B';
const GOLD_DEEP = '#B87E24';
const CREAM = '#FFF8EC';

export const CUSTOMER_HAIR_COLOR: Record<string, { main: string; shadow: string; highlight: string }> = {
  mira: { main: '#8A5236', shadow: '#5B3320', highlight: '#C2825A' },
  pip: { main: '#D49E48', shadow: '#9B6C24', highlight: '#F2CA78' },
  nia: { main: '#382442', shadow: '#22142B', highlight: '#6D4E7D' },
};

export interface OutfitLayerRenderers {
  lower: (p: Palette) => React.ReactNode;
  upper: (p: Palette) => React.ReactNode;
  shoes: (p: Palette) => React.ReactNode;
}

const DEFAULT_PALETTE: Palette = {
  id: 'default',
  name: 'Default',
  primary: '#3A7999',
  accent: '#F6EEDF',
  tags: ['blue'],
};

// Slender heeled Mary Janes with delicate ankle strap & tiny bow (anchored at y=432..464)
const MaryJanes: React.FC<{ color: string; trim: string }> = ({ color, trim }) => (
  <g>
    {/* Subtle ribbed socks */}
    <path d="M 183 434 L 193 434 L 192 448 L 182 448 Z" fill={trim} stroke={LINE} strokeWidth="1.2" />
    <path d="M 207 434 L 217 434 L 218 448 L 208 448 Z" fill={trim} stroke={LINE} strokeWidth="1.2" />
    {/* Tapered slippers */}
    <path
      d="M 176 458 Q 178 446 188 446 Q 196 447 195 458 Q 186 464 176 458 Z"
      fill={color}
      stroke={LINE}
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    <path
      d="M 205 458 Q 204 447 212 446 Q 222 446 224 458 Q 214 464 205 458 Z"
      fill={color}
      stroke={LINE}
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    {/* Delicate straps */}
    <path d="M 182 449 Q 188 452 193 449" fill="none" stroke={LINE} strokeWidth="1.3" />
    <path d="M 207 449 Q 212 452 218 449" fill="none" stroke={LINE} strokeWidth="1.3" />
    <circle cx="182" cy="450" r="1.4" fill={GOLD} stroke={LINE} strokeWidth="0.7" />
    <circle cx="218" cy="450" r="1.4" fill={GOLD} stroke={LINE} strokeWidth="0.7" />
    <ellipse cx="184" cy="455" rx="3.2" ry="1.2" fill="#FFFFFF" opacity="0.35" />
    <ellipse cx="216" cy="455" rx="3.2" ry="1.2" fill="#FFFFFF" opacity="0.35" />
  </g>
);

// Graceful laced storybook ankle boots matching Image 1 & Image 3 (y=414..464)
const LacedBoots: React.FC<{ color: string; trim: string }> = ({ color, trim }) => (
  <g>
    <path
      d="M 181 416 L 194 416 L 195 459 Q 184 464 174 459 L 176 448 L 181 440 Z"
      fill={color}
      stroke={LINE}
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    <path
      d="M 206 416 L 219 416 L 224 448 L 226 459 Q 216 464 205 459 Z"
      fill={color}
      stroke={LINE}
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    {/* Soft folded boot cuffs */}
    <path d="M 180 415 Q 187.5 418 195 415 L 195 421 Q 187.5 423 180 421 Z" fill={trim} stroke={LINE} strokeWidth="1.15" />
    <path d="M 205 415 Q 212.5 418 220 415 L 220 421 Q 212.5 423 205 421 Z" fill={trim} stroke={LINE} strokeWidth="1.15" />
    {/* Crossed boot laces */}
    <g stroke={trim} strokeWidth="1.2" strokeLinecap="round">
      <line x1="184" y1="427" x2="191" y2="430" />
      <line x1="191" y1="427" x2="184" y2="430" />
      <line x1="184" y1="434" x2="191" y2="437" />
      <line x1="191" y1="434" x2="184" y2="437" />
      <line x1="209" y1="427" x2="216" y2="430" />
      <line x1="216" y1="427" x2="209" y2="430" />
      <line x1="209" y1="434" x2="216" y2="437" />
      <line x1="216" y1="434" x2="209" y2="437" />
    </g>
    {/* Subtle soles */}
    <path d="M 174 459 Q 184 464 195 459" fill="none" stroke="#3D262B" strokeWidth="2.1" strokeLinecap="round" />
    <path d="M 205 459 Q 216 464 226 459" fill="none" stroke="#3D262B" strokeWidth="2.1" strokeLinecap="round" />
  </g>
);

// Helper for delicate 4-point sparkle stars
const SparkleStar: React.FC<{ cx: number; cy: number; r: number; fill?: string }> = ({
  cx,
  cy,
  r,
  fill = GOLD,
}) => (
  <path
    d={`M ${cx} ${cy - r} L ${cx + r * 0.28} ${cy - r * 0.28} L ${cx + r} ${cy} L ${cx + r * 0.28} ${cy + r * 0.28} L ${cx} ${cy + r} L ${cx - r * 0.28} ${cy + r * 0.28} L ${cx - r} ${cy} L ${cx - r * 0.28} ${cy - r * 0.28} Z`}
    fill={fill}
  />
);

// Slender ~6.8-head clothing coordinate anchors:
// Shoulders: y=136 (x=171..229), Bust: y=158, Waist: y=194 (x=181..219), Hips: y=224, Hem: y=378..410
const OUTFIT_REGISTRY: Record<string, OutfitLayerRenderers> = {
  'dress-lantern': {
    lower: (p) => (
      <g>
        {/* Cream lacy underskirt petticoat */}
        <path
          d="M 181 196 C 166 258, 146 334, 140 392 Q 200 412 260 392 C 254 334, 234 258, 219 196 Z"
          fill={p.accent}
          stroke={LINE}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        {/* Scalloped lace hem trim */}
        <path
          d="M 142 384 Q 200 404 258 384"
          fill="none"
          stroke={GOLD_DEEP}
          strokeWidth="1.1"
          strokeDasharray="3 3"
          opacity="0.55"
        />
        {/* Open-front tailored storybook overskirt with golden filigree */}
        <path
          d="M 181 195 L 196 200 C 188 262, 174 336, 160 386 Q 144 388 134 380 C 142 316, 162 248, 181 195 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path
          d="M 219 195 L 204 200 C 212 262, 226 336, 240 386 Q 256 388 266 380 C 258 316, 238 248, 219 195 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Draped skirt folds & gold embroidered edging */}
        <path d="M 192 206 C 182 272, 168 336, 158 382" fill="none" stroke={GOLD} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M 208 206 C 218 272, 232 336, 242 382" fill="none" stroke={GOLD} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M 164 268 Q 152 324 144 374" fill="none" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.22" strokeLinecap="round" />
        <path d="M 236 268 Q 248 324 256 374" fill="none" stroke="#1F122A" strokeWidth="1.5" opacity="0.16" strokeLinecap="round" />
        {/* Delicate embroidered lantern & floral gold motifs */}
        <SparkleStar cx={154} cy={354} r={4.5} />
        <SparkleStar cx={246} cy={354} r={4.5} />
        <circle cx={162} cy={332} r="2.2" fill={GOLD} />
        <circle cx={238} cy={332} r="2.2" fill={GOLD} />
      </g>
    ),
    upper: (p) => (
      <g>
        {/* Puffed cream peasant sleeves + ruffled cuffs */}
        <path
          d="M 172 138 C 158 136, 152 154, 158 166 C 164 170, 172 166, 175 154 Z"
          fill={p.accent}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path
          d="M 228 138 C 242 136, 248 154, 242 166 C 236 170, 228 166, 225 154 Z"
          fill={p.accent}
          stroke={LINE}
          strokeWidth="1.25"
        />
        {/* Fitted sweetheart corset bodice */}
        <path
          d="M 173 140 Q 200 154 227 140 L 219 196 Q 200 202 181 196 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Scalloped cream lace neckline trim */}
        <path
          d="M 175 140 Q 188 150 200 147 Q 212 150 225 140"
          fill="none"
          stroke={CREAM}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Golden crossed corset lacing */}
        <g stroke={GOLD} strokeWidth="1.35" strokeLinecap="round">
          <line x1="193" y1="158" x2="207" y2="167" />
          <line x1="207" y1="158" x2="193" y2="167" />
          <line x1="193" y1="170" x2="207" y2="179" />
          <line x1="207" y1="170" x2="193" y2="179" />
          <line x1="194" y1="182" x2="206" y2="190" />
          <line x1="206" y1="182" x2="194" y2="190" />
        </g>
        {/* Tailored waist trim */}
        <path d="M 181 195 Q 200 202 219 195" fill="none" stroke={GOLD} strokeWidth="2.2" strokeLinecap="round" />
      </g>
    ),
    shoes: () => <LacedBoots color="#7C4D34" trim="#EBD4B4" />,
  },

  'dress-garden': {
    lower: (p) => (
      <g>
        <path
          d="M 181 196 C 165 252, 148 318, 142 368 Q 200 384 258 368 C 252 318, 235 252, 219 196 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Soft skirt pleats */}
        <path d="M 188 206 Q 174 286 164 366" fill="none" stroke="#1E1428" strokeWidth="1.3" opacity="0.16" />
        <path d="M 212 206 Q 226 286 236 366" fill="none" stroke="#1E1428" strokeWidth="1.3" opacity="0.16" />
        {/* Botanical stitched hem */}
        <path d="M 146 358 Q 200 374 254 358" fill="none" stroke={p.accent} strokeWidth="2.2" strokeDasharray="4 3" />
        <circle cx="170" cy="336" r="4" fill={p.accent} stroke={LINE} strokeWidth="0.9" />
        <circle cx="170" cy="336" r="1.6" fill="#D76F85" />
        <circle cx="230" cy="336" r="4" fill={p.accent} stroke={LINE} strokeWidth="0.9" />
        <circle cx="230" cy="336" r="1.6" fill="#D76F85" />
      </g>
    ),
    upper: (p) => (
      <g>
        {/* Puffed cream peasant blouse */}
        <path
          d="M 172 138 C 158 136, 152 154, 158 166 C 164 170, 172 166, 175 154 Z"
          fill={p.accent}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path
          d="M 228 138 C 242 136, 248 154, 242 166 C 236 170, 228 166, 225 154 Z"
          fill={p.accent}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path d="M 173 140 Q 200 148 227 140 L 219 196 Q 200 200 181 196 Z" fill={p.accent} stroke={LINE} strokeWidth="1.25" />
        {/* Tapered pinafore straps & curved apron bib */}
        <path d="M 183 141 L 189 141 L 187 196 L 181 196 Z" fill={p.primary} stroke={LINE} strokeWidth="1.15" />
        <path d="M 211 141 L 217 141 L 219 196 L 213 196 Z" fill={p.primary} stroke={LINE} strokeWidth="1.15" />
        <path d="M 183 158 Q 200 163 217 158 L 218 196 Q 200 201 182 196 Z" fill={p.primary} stroke={LINE} strokeWidth="1.25" />
        <circle cx="186" cy="162" r="2.1" fill={GOLD} stroke={LINE} strokeWidth="0.7" />
        <circle cx="214" cy="162" r="2.1" fill={GOLD} stroke={LINE} strokeWidth="0.7" />
        <circle cx="200" cy="177" r="4.8" fill={p.accent} stroke={LINE} strokeWidth="0.9" />
        <circle cx="200" cy="177" r="2" fill="#D76F85" />
      </g>
    ),
    shoes: (p) => <LacedBoots color={p.primary} trim={p.accent} />,
  },

  'outfit-kite': {
    lower: (p) => (
      <g>
        <path
          d="M 181 196 L 219 196 L 226 244 L 221 398 L 204 398 L 200 264 L 196 398 L 179 398 L 174 244 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path d="M 186 240 Q 187 308 185 384" fill="none" stroke="#1E1428" strokeWidth="1.2" opacity="0.16" />
        <path d="M 214 240 Q 213 308 215 384" fill="none" stroke="#1E1428" strokeWidth="1.2" opacity="0.16" />
        <rect x="178" y="391" width="19" height="8" rx="3" fill={p.accent} stroke={LINE} strokeWidth="1.15" />
        <rect x="203" y="391" width="19" height="8" rx="3" fill={p.accent} stroke={LINE} strokeWidth="1.15" />
      </g>
    ),
    upper: (p) => (
      <g>
        <path d="M 173 140 Q 160 156 154 188 L 164 191 L 175 154 Z" fill={p.accent} stroke={LINE} strokeWidth="1.25" />
        <path d="M 227 140 Q 240 156 246 188 L 236 191 L 225 154 Z" fill={p.accent} stroke={LINE} strokeWidth="1.25" />
        <path d="M 173 140 Q 200 148 227 140 L 219 197 Q 200 202 181 197 Z" fill={p.accent} stroke={LINE} strokeWidth="1.3" />
        {/* Embroidered kite motif */}
        <polygon points="200,152 211,168 200,184 189,168" fill={p.primary} stroke={LINE} strokeWidth="1.1" />
        <line x1="200" y1="152" x2="200" y2="184" stroke={GOLD} strokeWidth="1" />
        <line x1="189" y1="168" x2="211" y2="168" stroke={GOLD} strokeWidth="1" />
      </g>
    ),
    shoes: (p) => (
      <g>
        <path d="M 176 458 Q 182 446 190 448 L 195 460 Q 184 464 176 458 Z" fill={p.accent} stroke={LINE} strokeWidth="1.3" />
        <path d="M 205 460 L 210 448 Q 218 446 224 458 Q 216 464 205 460 Z" fill={p.accent} stroke={LINE} strokeWidth="1.3" />
        <line x1="180" y1="455" x2="191" y2="455" stroke={p.primary} strokeWidth="2.2" strokeLinecap="round" />
        <line x1="209" y1="455" x2="220" y2="455" stroke={p.primary} strokeWidth="2.2" strokeLinecap="round" />
      </g>
    ),
  },

  'dress-moon': {
    lower: (p) => (
      <g>
        <path
          d="M 181 196 C 162 258, 138 338, 130 404 Q 200 424 270 404 C 262 338, 238 258, 219 196 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path d="M 188 206 C 176 278, 162 346, 152 404" fill="none" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.2" />
        <path d="M 212 206 C 224 278, 238 346, 248 404" fill="none" stroke="#1E1428" strokeWidth="1.3" opacity="0.18" />
        {/* Golden stitched constellation lines */}
        <path d="M 164 334 L 188 352 L 212 332 L 236 364" fill="none" stroke={p.accent} strokeWidth="1.3" strokeDasharray="3 3" />
        <SparkleStar cx={164} cy={334} r={4} fill={p.accent} />
        <SparkleStar cx={188} cy={352} r={3.5} fill={p.accent} />
        <SparkleStar cx={212} cy={332} r={4.5} fill={p.accent} />
        <SparkleStar cx={236} cy={364} r={4} fill={p.accent} />
        <path d="M 134 396 Q 200 416 266 396" fill="none" stroke={p.accent} strokeWidth="2.2" strokeLinecap="round" />
      </g>
    ),
    upper: (p) => (
      <g>
        <path
          d="M 172 138 C 158 136, 152 154, 158 166 C 164 170, 172 166, 175 154 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path
          d="M 228 138 C 242 136, 248 154, 242 166 C 236 170, 228 166, 225 154 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path d="M 173 140 Q 200 152 227 140 L 219 196 Q 200 202 181 196 Z" fill={p.primary} stroke={LINE} strokeWidth="1.35" />
        <path d="M 204 156 A 8 8 0 1 0 204 174 A 6 6 0 1 1 204 156 Z" fill={p.accent} />
        <path d="M 181 195 Q 200 201 219 195" fill="none" stroke={p.accent} strokeWidth="2.4" strokeLinecap="round" />
      </g>
    ),
    shoes: (p) => <MaryJanes color={p.primary} trim={p.accent} />,
  },

  'outfit-raincoat': {
    lower: () => (
      <g>
        <path d="M 183 314 L 196 314 L 193 434 L 182 434 Z" fill="#412C55" stroke={LINE} strokeWidth="1.25" />
        <path d="M 204 314 L 217 314 L 218 434 L 207 434 Z" fill="#412C55" stroke={LINE} strokeWidth="1.25" />
      </g>
    ),
    upper: (p) => (
      <g>
        {/* Long coat sleeves */}
        <path d="M 172 140 C 158 162, 150 198, 146 228 L 157 230 C 162 204, 168 176, 175 154 Z" fill={p.primary} stroke={LINE} strokeWidth="1.3" />
        <path d="M 228 140 C 242 162, 250 198, 254 228 L 243 230 C 238 204, 232 176, 225 154 Z" fill={p.primary} stroke={LINE} strokeWidth="1.3" />
        {/* Flared A-line hooded coat */}
        <path
          d="M 173 140 Q 200 148 227 140 L 246 332 Q 200 346 154 332 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path d="M 178 140 Q 200 156 222 140 Q 200 148 178 140 Z" fill={p.accent} stroke={LINE} strokeWidth="1.2" />
        <line x1="200" y1="150" x2="200" y2="338" stroke={LINE} strokeWidth="1.2" opacity="0.65" />
        {[174, 206, 238].map((y) => (
          <circle key={y} cx="195" cy={y} r="2.6" fill={p.accent} stroke={LINE} strokeWidth="0.9" />
        ))}
        <path d="M 164 282 Q 174 274 184 282 L 184 300 L 164 300 Z" fill={p.accent} stroke={LINE} strokeWidth="1.1" />
        <path d="M 216 282 Q 226 274 236 282 L 236 300 L 216 300 Z" fill={p.accent} stroke={LINE} strokeWidth="1.1" />
      </g>
    ),
    shoes: (p) => <LacedBoots color={p.accent} trim={p.primary} />,
  },

  'dress-flower': {
    lower: (p) => (
      <g>
        <path
          d="M 181 196 C 164 252, 146 322, 138 386 Q 168 402 200 388 Q 232 402 262 386 C 254 322, 236 252, 219 196 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path d="M 144 370 Q 172 386 200 374 Q 228 386 256 370" fill="none" stroke={p.accent} strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="172" cy="346" r="4" fill={p.accent} stroke={LINE} strokeWidth="0.9" />
        <circle cx="228" cy="346" r="4" fill={p.accent} stroke={LINE} strokeWidth="0.9" />
      </g>
    ),
    upper: (p) => (
      <g>
        <path
          d="M 172 138 C 158 136, 152 154, 158 166 C 164 170, 172 166, 175 154 Z"
          fill={p.accent}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path
          d="M 228 138 C 242 136, 248 154, 242 166 C 236 170, 228 166, 225 154 Z"
          fill={p.accent}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path d="M 173 140 Q 200 152 227 140 L 219 196 Q 200 202 181 196 Z" fill={p.primary} stroke={LINE} strokeWidth="1.35" />
        <circle cx="200" cy="170" r="6.5" fill={p.accent} stroke={LINE} strokeWidth="1" />
        <circle cx="200" cy="170" r="2.6" fill={p.primary} />
      </g>
    ),
    shoes: (p) => <MaryJanes color={p.accent} trim={p.primary} />,
  },

  'outfit-patchwork': {
    lower: (p) => (
      <g>
        <path
          d="M 181 196 C 168 250, 154 316, 150 374 Q 200 388 250 374 C 246 316, 232 250, 219 196 Z"
          fill={p.accent}
          stroke={LINE}
          strokeWidth="1.35"
        />
        <rect x="166" y="302" width="22" height="24" rx="3" fill={p.primary} stroke={LINE} strokeWidth="1.1" strokeDasharray="3 2" />
        <rect x="212" y="324" width="22" height="22" rx="3" fill={CREAM} stroke={LINE} strokeWidth="1.1" strokeDasharray="3 2" />
      </g>
    ),
    upper: (p) => (
      <g>
        <path d="M 172 140 C 160 162, 152 198, 148 228 L 158 230 L 175 154 Z" fill={p.primary} stroke={LINE} strokeWidth="1.25" />
        <path d="M 228 140 C 240 162, 248 198, 252 228 L 242 230 L 225 154 Z" fill={p.accent} stroke={LINE} strokeWidth="1.25" />
        <path d="M 173 140 L 227 140 L 219 198 L 181 198 Z" fill={p.primary} stroke={LINE} strokeWidth="1.35" />
        <rect x="180" y="148" width="20" height="22" rx="2" fill={p.accent} stroke={LINE} strokeWidth="1" />
        <rect x="200" y="170" width="20" height="24" rx="2" fill={p.accent} stroke={LINE} strokeWidth="1" />
      </g>
    ),
    shoes: (p) => <LacedBoots color={p.primary} trim={p.accent} />,
  },

  'outfit-lantern-coat': {
    lower: () => (
      <g>
        <path d="M 182 288 L 218 288 L 219 434 L 206 434 L 200 330 L 194 434 L 181 434 Z" fill="#412C55" stroke={LINE} strokeWidth="1.25" />
      </g>
    ),
    upper: (p) => (
      <g>
        <path d="M 172 140 C 158 164, 150 198, 146 228 L 157 230 L 175 154 Z" fill={p.primary} stroke={LINE} strokeWidth="1.3" />
        <path d="M 228 140 C 242 164, 250 198, 254 228 L 243 230 L 225 154 Z" fill={p.primary} stroke={LINE} strokeWidth="1.3" />
        <path d="M 172 140 L 228 140 L 238 320 Q 200 332 162 320 Z" fill={p.primary} stroke={LINE} strokeWidth="1.35" strokeLinejoin="round" />
        <path d="M 185 140 L 200 176 L 215 140 Z" fill={p.accent} stroke={LINE} strokeWidth="1.2" />
        <path d="M 177 204 Q 200 210 223 204 L 224 212 Q 200 218 176 212 Z" fill={p.accent} stroke={LINE} strokeWidth="1.2" />
        <circle cx="200" cy="209" r="2.8" fill={GOLD} stroke={LINE} strokeWidth="0.9" />
      </g>
    ),
    shoes: (p) => <LacedBoots color={p.primary} trim={p.accent} />,
  },

  'dress-constellation': {
    lower: (p) => (
      <g>
        <path
          d="M 181 196 C 160 264, 134 342, 126 412 Q 200 432 274 412 C 266 342, 240 264, 219 196 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path d="M 164 336 L 200 314 L 236 352" fill="none" stroke={p.accent} strokeWidth="1.3" strokeDasharray="3 3" />
        <SparkleStar cx={164} cy={336} r={4} fill={p.accent} />
        <SparkleStar cx={200} cy={314} r={5} fill={p.accent} />
        <SparkleStar cx={236} cy={352} r={4} fill={p.accent} />
        <SparkleStar cx={182} cy={386} r={3.5} fill={p.accent} />
        <SparkleStar cx={220} cy={390} r={3.5} fill={p.accent} />
      </g>
    ),
    upper: (p) => (
      <g>
        <path
          d="M 172 138 C 158 136, 152 154, 158 166 C 164 170, 172 166, 175 154 Z"
          fill={p.accent}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path
          d="M 228 138 C 242 136, 248 154, 242 166 C 236 170, 228 166, 225 154 Z"
          fill={p.accent}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path d="M 173 140 Q 200 152 227 140 L 219 196 Q 200 202 181 196 Z" fill={p.primary} stroke={LINE} strokeWidth="1.35" />
        <SparkleStar cx={200} cy={169} r={9} fill={p.accent} />
      </g>
    ),
    shoes: (p) => <MaryJanes color={p.accent} trim={p.primary} />,
  },

  'outfit-library': {
    lower: (p) => (
      <g>
        <path
          d="M 181 196 L 219 196 L 224 244 L 220 426 L 204 426 L 200 264 L 196 426 L 180 426 L 176 244 Z"
          fill={p.accent}
          stroke={LINE}
          strokeWidth="1.35"
        />
      </g>
    ),
    upper: (p) => (
      <g>
        <path d="M 172 140 C 158 164, 150 198, 148 228 L 158 230 L 175 154 Z" fill={p.primary} stroke={LINE} strokeWidth="1.25" />
        <path d="M 228 140 C 242 164, 250 198, 252 228 L 242 230 L 225 154 Z" fill={p.primary} stroke={LINE} strokeWidth="1.25" />
        <path d="M 173 140 L 227 140 L 220 204 L 180 204 Z" fill={p.primary} stroke={LINE} strokeWidth="1.35" />
        <path d="M 188 140 L 200 176 L 212 140 Z" fill={CREAM} stroke={LINE} strokeWidth="1.15" />
        <line x1="200" y1="176" x2="200" y2="204" stroke={LINE} strokeWidth="1.2" />
        <rect x="183" y="182" width="12" height="13" rx="2" fill={p.accent} stroke={LINE} strokeWidth="1" />
        <rect x="205" y="182" width="12" height="13" rx="2" fill={p.accent} stroke={LINE} strokeWidth="1" />
      </g>
    ),
    shoes: (p) => <MaryJanes color={p.primary} trim={p.accent} />,
  },

  'dress-petal': {
    lower: (p) => (
      <g>
        <path d="M 164 282 L 136 392 Q 200 416 264 392 L 236 282 Z" fill={p.accent} stroke={LINE} strokeWidth="1.35" />
        <path
          d="M 181 196 L 148 318 Q 174 338 200 322 Q 226 338 252 318 L 219 196 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.35"
        />
      </g>
    ),
    upper: (p) => (
      <g>
        <path
          d="M 172 138 C 158 136, 152 154, 158 166 C 164 170, 172 166, 175 154 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path
          d="M 228 138 C 242 136, 248 154, 242 166 C 236 170, 228 166, 225 154 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path d="M 173 140 Q 200 152 227 140 L 219 196 Q 200 202 181 196 Z" fill={p.primary} stroke={LINE} strokeWidth="1.35" />
        <path d="M 181 195 Q 200 202 219 195" fill="none" stroke={p.accent} strokeWidth="2.6" />
      </g>
    ),
    shoes: (p) => <MaryJanes color={p.primary} trim={p.accent} />,
  },

  'outfit-stage': {
    lower: (p) => (
      <g>
        <path
          d="M 181 196 L 219 196 L 224 244 L 220 426 L 204 426 L 200 264 L 196 426 L 180 426 L 176 244 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.35"
        />
      </g>
    ),
    upper: (p) => (
      <g>
        <path d="M 172 140 C 158 164, 150 198, 148 228 L 158 230 L 175 154 Z" fill={CREAM} stroke={LINE} strokeWidth="1.25" />
        <path d="M 228 140 C 242 164, 250 198, 252 228 L 242 230 L 225 154 Z" fill={CREAM} stroke={LINE} strokeWidth="1.25" />
        <path d="M 173 140 L 227 140 L 219 198 L 181 198 Z" fill={CREAM} stroke={LINE} strokeWidth="1.25" />
        <path d="M 173 140 L 198 176 L 198 198 L 181 198 Z" fill={p.primary} stroke={LINE} strokeWidth="1.25" />
        <path d="M 227 140 L 202 176 L 202 198 L 219 198 Z" fill={p.primary} stroke={LINE} strokeWidth="1.25" />
        <polygon points="191,143 200,148 191,153" fill={p.accent} stroke={LINE} strokeWidth="1" />
        <polygon points="209,143 200,148 209,153" fill={p.accent} stroke={LINE} strokeWidth="1" />
      </g>
    ),
    shoes: (p) => <MaryJanes color={LINE} trim={p.accent} />,
  },

  'dress-kite': {
    lower: (p) => (
      <g>
        <path d="M 181 196 L 146 378 Q 200 398 254 378 L 219 196 Z" fill={p.primary} stroke={LINE} strokeWidth="1.35" />
        <path d="M 162 292 L 242 356" stroke={p.accent} strokeWidth="5" strokeLinecap="round" />
        <polygon points="220,318 230,328 220,338 210,328" fill={CREAM} stroke={LINE} strokeWidth="1.1" />
      </g>
    ),
    upper: (p) => (
      <g>
        <path
          d="M 172 138 C 158 136, 152 154, 158 166 C 164 170, 172 166, 175 154 Z"
          fill={p.accent}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path
          d="M 228 138 C 242 136, 248 154, 242 166 C 236 170, 228 166, 225 154 Z"
          fill={p.accent}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path d="M 173 140 L 227 140 L 219 196 L 181 196 Z" fill={p.primary} stroke={LINE} strokeWidth="1.35" />
        <path d="M 181 191 L 219 191 L 219 198 L 181 198 Z" fill={p.accent} stroke={LINE} strokeWidth="1.1" />
      </g>
    ),
    shoes: (p) => <MaryJanes color={p.accent} trim={p.primary} />,
  },

  'outfit-moon': {
    lower: (p) => (
      <g>
        <path
          d="M 181 196 L 219 196 L 224 244 L 220 428 L 204 428 L 200 264 L 196 428 L 180 428 L 176 244 Z"
          fill={p.primary}
          stroke={LINE}
          strokeWidth="1.35"
        />
        <line x1="181" y1="244" x2="181" y2="424" stroke={p.accent} strokeWidth="2" />
        <line x1="219" y1="244" x2="219" y2="424" stroke={p.accent} strokeWidth="2" />
      </g>
    ),
    upper: (p) => (
      <g>
        <path d="M 172 140 C 158 164, 150 198, 148 228 L 158 230 L 175 154 Z" fill={p.primary} stroke={LINE} strokeWidth="1.25" />
        <path d="M 228 140 C 242 164, 250 198, 252 228 L 242 230 L 225 154 Z" fill={p.primary} stroke={LINE} strokeWidth="1.25" />
        <path d="M 172 140 L 228 140 L 220 202 L 180 202 Z" fill={p.primary} stroke={LINE} strokeWidth="1.35" />
        <rect x="180" y="192" width="40" height="8" rx="3" fill={p.accent} stroke={LINE} strokeWidth="1.15" />
        <circle cx="200" cy="166" r="8" fill="none" stroke={p.accent} strokeWidth="1.6" />
        <circle cx="200" cy="166" r="2.8" fill={p.accent} />
      </g>
    ),
    shoes: (p) => <LacedBoots color={p.accent} trim={p.primary} />,
  },

  'dress-parade': {
    lower: (p) => (
      <g>
        <path d="M 181 196 L 132 396 Q 200 422 268 396 L 219 196 Z" fill={p.primary} stroke={LINE} strokeWidth="1.35" strokeLinejoin="round" />
        <path d="M 138 380 Q 200 406 262 380" fill="none" stroke={p.accent} strokeWidth="4" strokeLinecap="round" />
        <SparkleStar cx={170} cy={340} r={7} fill={p.accent} />
        <SparkleStar cx={230} cy={340} r={7} fill={p.accent} />
      </g>
    ),
    upper: (p) => (
      <g>
        <path d="M 172 140 L 154 152 L 161 166 L 175 154 Z" fill={p.accent} stroke={LINE} strokeWidth="1.2" />
        <path d="M 228 140 L 246 152 L 239 166 L 225 154 Z" fill={p.accent} stroke={LINE} strokeWidth="1.2" />
        <path d="M 173 140 Q 200 152 227 140 L 219 196 Q 200 202 181 196 Z" fill={p.primary} stroke={LINE} strokeWidth="1.35" />
        <polygon points="189,158 200,168 211,158 200,178" fill={p.accent} stroke={LINE} strokeWidth="1" />
      </g>
    ),
    shoes: (p) => <MaryJanes color={p.primary} trim={p.accent} />,
  },
};

export interface HairRenderers {
  back: (main: string, shadow: string, highlight: string) => React.ReactNode;
  front: (main: string, shadow: string, highlight: string) => React.ReactNode;
}

// Anchored around sculpted ~6.8-head skull: crown y=52, temples x=177..223, chin y=112
const HAIR_REGISTRY: Record<string, HairRenderers> = {
  'hair-bob': {
    back: (main, shadow) => (
      <g>
        <path
          d="M 168 78 Q 162 118 176 128 L 224 128 Q 238 118 232 78 Q 226 48 200 48 Q 174 48 168 78 Z"
          fill={shadow}
          stroke={LINE}
          strokeWidth="1.35"
        />
        <path
          d="M 171 78 Q 166 114 178 123 L 222 123 Q 234 114 229 78 Q 224 51 200 51 Q 176 51 171 78 Z"
          fill={main}
        />
      </g>
    ),
    front: (main, _shadow, hl) => (
      <g>
        <path
          d="M 174 82 Q 177 49 200 49 Q 223 49 226 82 Q 216 66 206 72 Q 200 66 194 72 Q 184 66 174 82 Z"
          fill={main}
          stroke={LINE}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path d="M 176 80 Q 172 98 178 109" fill="none" stroke={main} strokeWidth="4.2" strokeLinecap="round" />
        <path d="M 224 80 Q 228 98 222 109" fill="none" stroke={main} strokeWidth="4.2" strokeLinecap="round" />
        <path d="M 185 59 Q 200 53 215 60" fill="none" stroke={hl} strokeWidth="2.4" strokeLinecap="round" opacity="0.78" />
      </g>
    ),
  },

  'hair-curls': {
    back: (main, shadow) => (
      <g stroke={LINE} strokeWidth="1.25">
        <circle cx="171" cy="82" r="14" fill={shadow} />
        <circle cx="229" cy="82" r="14" fill={shadow} />
        <circle cx="174" cy="102" r="13" fill={main} />
        <circle cx="226" cy="102" r="13" fill={main} />
        <circle cx="200" cy="60" r="22" fill={main} />
      </g>
    ),
    front: (main, _shadow, hl) => (
      <g>
        <path
          d="M 174 78 Q 180 49 200 49 Q 220 49 226 78 Q 216 64 206 71 Q 196 62 188 71 Q 180 68 174 78 Z"
          fill={main}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path d="M 184 58 Q 196 52 210 56" fill="none" stroke={hl} strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />
      </g>
    ),
  },

  'hair-braids': {
    back: (main, shadow) => (
      <g stroke={LINE} strokeWidth="1.2">
        <ellipse cx="200" cy="72" rx="28" ry="24" fill={main} />
        {/* Textured side/back braid cascading gracefully over shoulder */}
        {[96, 108, 120, 132, 144].map((y, idx) => (
          <g key={y}>
            <ellipse cx={224 + idx * 0.6} cy={y} rx={6.4 - idx * 0.45} ry="7.2" fill={idx % 2 === 0 ? main : shadow} />
            <ellipse cx={176 - idx * 0.6} cy={y} rx={5.8 - idx * 0.45} ry="6.8" fill={idx % 2 === 0 ? main : shadow} />
          </g>
        ))}
        <rect x="220" y="149" width="9" height="4" rx="2" fill="#5385B8" />
        <rect x="171" y="149" width="9" height="4" rx="2" fill="#5385B8" />
      </g>
    ),
    front: (main, _shadow, hl) => (
      <g>
        <path
          d="M 174 80 Q 180 48 200 52 Q 220 48 226 80 Q 210 64 200 72 Q 190 64 174 80 Z"
          fill={main}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path d="M 184 59 Q 196 54 202 62" fill="none" stroke={hl} strokeWidth="2.1" strokeLinecap="round" opacity="0.75" />
        <path d="M 216 59 Q 204 54 198 62" fill="none" stroke={hl} strokeWidth="2.1" strokeLinecap="round" opacity="0.75" />
      </g>
    ),
  },

  'hair-waves': {
    back: (main, shadow) => (
      <g>
        <path
          d="M 170 74 Q 156 112 162 158 Q 174 166 184 156 L 216 156 Q 226 166 238 158 Q 244 112 230 74 Q 224 46 200 46 Q 176 46 170 74 Z"
          fill={shadow}
          stroke={LINE}
          strokeWidth="1.3"
        />
        <path
          d="M 174 74 Q 162 110 168 152 L 232 152 Q 238 110 226 74 Q 220 50 200 50 Q 180 50 174 74 Z"
          fill={main}
        />
      </g>
    ),
    front: (main, _shadow, hl) => (
      <g>
        <path
          d="M 174 80 Q 182 48 202 50 Q 221 51 226 80 Q 209 62 192 71 Q 181 73 174 80 Z"
          fill={main}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path d="M 186 57 Q 202 52 216 59" fill="none" stroke={hl} strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
      </g>
    ),
  },

  'hair-bun': {
    back: (main, shadow) => (
      <g>
        <circle cx="200" cy="44" r="14" fill={main} stroke={LINE} strokeWidth="1.3" />
        <path d="M 188 53 Q 200 49 212 53" fill="none" stroke={GOLD} strokeWidth="3.4" strokeLinecap="round" />
        <ellipse cx="200" cy="72" rx="26" ry="21" fill={shadow} stroke={LINE} strokeWidth="1.25" />
      </g>
    ),
    front: (main, _shadow, hl) => (
      <g>
        <path
          d="M 175 80 Q 180 51 200 51 Q 220 51 225 80 Q 210 64 200 70 Q 190 64 175 80 Z"
          fill={main}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path d="M 186 58 Q 200 53 214 58" fill="none" stroke={hl} strokeWidth="2" strokeLinecap="round" opacity="0.78" />
      </g>
    ),
  },

  'hair-shorthawk': {
    back: (main) => (
      <path d="M 174 80 Q 172 50 200 46 Q 228 50 226 80 Z" fill={main} stroke={LINE} strokeWidth="1.25" />
    ),
    front: (main, _shadow, hl) => (
      <g>
        <path
          d="M 175 78 Q 179 50 197 44 L 203 50 L 211 44 Q 222 52 225 78 Q 210 63 199 68 Q 187 63 175 78 Z"
          fill={main}
          stroke={LINE}
          strokeWidth="1.25"
        />
        <path d="M 192 52 Q 203 49 212 55" fill="none" stroke={hl} strokeWidth="2" strokeLinecap="round" opacity="0.78" />
      </g>
    ),
  },
};

const ACCESSORY_REGISTRY: Record<string, () => React.ReactNode> = {
  'acc-cloud-pin': () => (
    <g transform="translate(221, 64)">
      <path d="M -8 3 A 5 5 0 0 1 -3 -4 A 6 6 0 0 1 7 -3 A 4 4 0 0 1 8 4 L -7 4 Z" fill={CREAM} stroke={LINE} strokeWidth="1.2" />
    </g>
  ),
  'acc-leaf-clip': () => (
    <g transform="translate(178, 63) rotate(-18)">
      <path d="M -8 0 Q 0 -8 8 0 Q 0 8 -8 0 Z" fill="#397F79" stroke={LINE} strokeWidth="1.2" />
      <line x1="-5" y1="0" x2="5" y2="0" stroke={CREAM} strokeWidth="1" />
    </g>
  ),
  'acc-star-brooch': () => (
    <g transform="translate(200, 152)">
      <circle cx="0" cy="0" r="6.5" fill="#412C55" stroke={GOLD} strokeWidth="1.4" />
      <SparkleStar cx={0} cy={0} r={4.5} />
    </g>
  ),
  'acc-ribbon': () => (
    <g transform="translate(200, 48)">
      <polygon points="-13,-6 0,0 -13,6" fill="#D76F85" stroke={LINE} strokeWidth="1.2" />
      <polygon points="13,-6 0,0 13,6" fill="#D76F85" stroke={LINE} strokeWidth="1.2" />
      <circle cx="0" cy="0" r="3.4" fill={GOLD} stroke={LINE} strokeWidth="1.1" />
    </g>
  ),
  'acc-lantern-bag': () => (
    <g transform="translate(238, 224)">
      <path d="M -14 -42 Q -6 -16 -3 -10" fill="none" stroke="#7A4C32" strokeWidth="2.2" />
      <rect x="-10" y="-10" width="20" height="22" rx="5" fill="#B57B45" stroke={LINE} strokeWidth="1.3" />
      <path d="M -10 -4 Q 0 4 10 -4" fill="#D49C5C" stroke={LINE} strokeWidth="1" />
      <SparkleStar cx={0} cy={5} r={4} />
    </g>
  ),
  'acc-blue-scarf': () => (
    <g transform="translate(200, 134)">
      <path d="M -20 0 Q 0 11 20 0 Q 21 9 15 13 Q 0 20 -15 13 Q -21 9 -20 0 Z" fill="#5385B8" stroke={LINE} strokeWidth="1.3" />
      <path d="M 4 10 L 12 32 L 2 33 L -1 12 Z" fill="#5385B8" stroke={LINE} strokeWidth="1.25" />
      <line x1="4" y1="28" x2="10" y2="28" stroke={CREAM} strokeWidth="1.5" />
    </g>
  ),
  'acc-flower-crown': () => (
    <g transform="translate(200, 56)">
      <path d="M -24 7 Q 0 -7 24 7" fill="none" stroke="#4D8E68" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="-16" cy="3" r="4.8" fill="#E88B9E" stroke={LINE} strokeWidth="1" />
      <circle cx="-5" cy="-1" r="4.5" fill={CREAM} stroke={LINE} strokeWidth="1" />
      <circle cx="5" cy="-1" r="5" fill={GOLD} stroke={LINE} strokeWidth="1" />
      <circle cx="16" cy="3" r="4.8" fill="#E88B9E" stroke={LINE} strokeWidth="1" />
      <circle cx="5" cy="-1" r="1.8" fill={LINE} />
    </g>
  ),
  'acc-moon-pin': () => (
    <g transform="translate(184, 155)">
      <path d="M 4 -6 A 6 6 0 1 0 4 6 A 4.2 4.2 0 1 1 4 -6 Z" fill={GOLD} stroke={LINE} strokeWidth="1.1" />
    </g>
  ),
  'acc-knit-hat': () => (
    <g transform="translate(200, 48)">
      <ellipse cx="0" cy="3" rx="28" ry="12" fill="#D76F85" stroke={LINE} strokeWidth="1.35" />
      <rect x="-22" y="7" width="44" height="7" rx="3.5" fill="#F6ECD9" stroke={LINE} strokeWidth="1.25" />
      <circle cx="0" cy="-9" r="4.5" fill={CREAM} stroke={LINE} strokeWidth="1.2" />
    </g>
  ),
  'acc-kite-pouch': () => (
    <g transform="translate(160, 224)">
      <polygon points="0,-11 10,0 0,13 -10,0" fill="#397F79" stroke={LINE} strokeWidth="1.3" />
      <line x1="0" y1="-11" x2="0" y2="13" stroke={GOLD} strokeWidth="1.3" />
      <line x1="-10" y1="0" x2="10" y2="0" stroke={GOLD} strokeWidth="1.3" />
    </g>
  ),
};

const PAINT_REGISTRY: Record<string, () => React.ReactNode> = {
  'paint-gold-dots': () => (
    <g>
      <circle cx="182" cy="92" r="1.9" fill={GOLD} stroke={LINE} strokeWidth="0.6" />
      <circle cx="186" cy="95.5" r="1.4" fill={GOLD} stroke={LINE} strokeWidth="0.6" />
      <circle cx="218" cy="92" r="1.9" fill={GOLD} stroke={LINE} strokeWidth="0.6" />
      <circle cx="214" cy="95.5" r="1.4" fill={GOLD} stroke={LINE} strokeWidth="0.6" />
    </g>
  ),
  'paint-petal-confetti': () => (
    <g>
      <ellipse cx="182" cy="92" rx="2.6" ry="1.5" transform="rotate(-25 182 92)" fill="#D76F85" />
      <ellipse cx="186" cy="95.5" rx="2.2" ry="1.4" transform="rotate(20 186 95.5)" fill="#397F79" />
      <ellipse cx="218" cy="92" rx="2.6" ry="1.5" transform="rotate(25 218 92)" fill="#D76F85" />
      <ellipse cx="214" cy="95.5" rx="2.2" ry="1.4" transform="rotate(-20 214 95.5)" fill={GOLD} />
    </g>
  ),
  'paint-star-motif': () => (
    <g>
      <SparkleStar cx={183} cy={92} r={3.8} />
      <SparkleStar cx={217} cy={92} r={3.8} />
    </g>
  ),
  'paint-blue-swirls': () => (
    <g fill="none" stroke="#5385B8" strokeWidth="1.6" strokeLinecap="round">
      <path d="M 179 93 Q 183 88 187 93 Q 183 96 181 94" />
      <path d="M 221 93 Q 217 88 213 93 Q 217 96 219 94" />
    </g>
  ),
};

export function getOutfitRenderer(svgKey: string): OutfitLayerRenderers {
  const found = OUTFIT_REGISTRY[svgKey];
  if (found) return found;
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    console.warn(`[AssetRegistry] Missing outfit svgKey: ${svgKey}, using safe clothed fallback.`);
  }
  return OUTFIT_REGISTRY['dress-lantern'];
}

export function getHairRenderer(svgKey: string): HairRenderers {
  const found = HAIR_REGISTRY[svgKey];
  if (found) return found;
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    console.warn(`[AssetRegistry] Missing hair svgKey: ${svgKey}, using hair-bob fallback.`);
  }
  return HAIR_REGISTRY['hair-bob'];
}

export function getAccessoryRenderer(svgKey: string): (() => React.ReactNode) | null {
  const found = ACCESSORY_REGISTRY[svgKey];
  if (found) return found;
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    console.warn(`[AssetRegistry] Missing accessory svgKey: ${svgKey}`);
  }
  return null;
}

export function getPaintRenderer(svgKey: string): (() => React.ReactNode) | null {
  const found = PAINT_REGISTRY[svgKey];
  if (found) return found;
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    console.warn(`[AssetRegistry] Missing paint svgKey: ${svgKey}`);
  }
  return null;
}

export function hasRegisteredSvgKey(category: WardrobeItem['category'], svgKey: string): boolean {
  if (category === 'clothes') return Boolean(OUTFIT_REGISTRY[svgKey]);
  if (category === 'hair') return Boolean(HAIR_REGISTRY[svgKey]);
  if (category === 'accessory') return Boolean(ACCESSORY_REGISTRY[svgKey]);
  return Boolean(PAINT_REGISTRY[svgKey]);
}

export const WardrobeThumbnail: React.FC<{
  item: WardrobeItem;
  paletteId?: string;
  className?: string;
}> = React.memo(({ item, paletteId, className = 'w-14 h-14' }) => {
  if (item.category === 'clothes') {
    const renderer = getOutfitRenderer(item.svgKey);
    const palette = item.palettes?.find((p) => p.id === paletteId) ?? item.palettes?.[0] ?? DEFAULT_PALETTE;
    return (
      <svg viewBox="120 132 160 338" className={className} aria-hidden="true">
        {renderer.lower(palette)}
        {renderer.upper(palette)}
        {renderer.shoes(palette)}
      </svg>
    );
  }
  if (item.category === 'hair') {
    const renderer = getHairRenderer(item.svgKey);
    return (
      <svg viewBox="146 28 108 140" className={className} aria-hidden="true">
        {renderer.back('#8A5236', '#5B3320', '#C2825A')}
        <path
          d="M 178 82 C 178 59, 188 53, 200 53 C 212 53, 222 59, 222 82 C 222 99, 212 111, 200 112 C 188 111, 178 99, 178 82 Z"
          fill="#E8C6AE"
          stroke={LINE}
          strokeWidth="1.2"
        />
        {renderer.front('#8A5236', '#5B3320', '#C2825A')}
      </svg>
    );
  }
  if (item.category === 'accessory') {
    const renderer = getAccessoryRenderer(item.svgKey);
    const viewBoxMap: Record<string, string> = {
      'acc-cloud-pin': '203 48 36 32',
      'acc-leaf-clip': '160 47 36 32',
      'acc-star-brooch': '184 136 32 32',
      'acc-ribbon': '176 30 48 36',
      'acc-lantern-bag': '218 196 40 46',
      'acc-blue-scarf': '168 124 64 52',
      'acc-flower-crown': '164 40 72 36',
      'acc-moon-pin': '168 139 32 32',
      'acc-knit-hat': '162 28 76 42',
      'acc-kite-pouch': '140 204 40 42',
    };
    return (
      <svg viewBox={viewBoxMap[item.svgKey] ?? '160 40 80 80'} className={className} aria-hidden="true">
        {renderer ? renderer() : null}
      </svg>
    );
  }
  const paintRenderer = getPaintRenderer(item.svgKey);
  return (
    <svg viewBox="170 76 60 36" className={className} aria-hidden="true">
      <ellipse cx="200" cy="92" rx="25" ry="16" fill="#F2D7C4" stroke={LINE} strokeWidth="1" opacity="0.55" />
      {paintRenderer ? paintRenderer() : null}
    </svg>
  );
});
WardrobeThumbnail.displayName = 'WardrobeThumbnail';

export const DecorThumbnail: React.FC<{ decor: DecorItem; className?: string }> = React.memo(
  ({ decor, className = 'w-14 h-14' }) => {
    switch (decor.svgKey) {
      case 'decor-window-lantern':
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            <line x1="32" y1="4" x2="32" y2="14" stroke={LINE} strokeWidth="1.8" />
            <ellipse cx="32" cy="30" rx="15" ry="18" fill={GOLD} stroke={LINE} strokeWidth="1.8" />
            <ellipse cx="32" cy="30" rx="8" ry="18" fill="#FCE29C" stroke={LINE} strokeWidth="1.1" />
            <rect x="25" y="12" width="14" height="4" rx="2" fill={LINE} />
            <rect x="26" y="46" width="12" height="4" rx="2" fill={LINE} />
            <line x1="32" y1="50" x2="32" y2="59" stroke="#D76F85" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        );
      case 'decor-patchwork-rug':
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            <ellipse cx="32" cy="34" rx="28" ry="16" fill="#D76F85" stroke={LINE} strokeWidth="1.8" />
            <ellipse cx="32" cy="34" rx="20" ry="11" fill={GOLD} stroke={LINE} strokeWidth="1.4" />
            <ellipse cx="32" cy="34" rx="11" ry="6" fill="#397F79" stroke={LINE} strokeWidth="1.3" />
          </svg>
        );
      case 'decor-floral-pot':
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            <path d="M 20 38 L 44 38 L 40 56 L 24 56 Z" fill="#D76F85" stroke={LINE} strokeWidth="1.8" />
            <rect x="18" y="34" width="28" height="5" rx="2" fill="#E88B9E" stroke={LINE} strokeWidth="1.5" />
            <path d="M 32 34 Q 20 20 16 26" fill="none" stroke="#397F79" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M 32 34 Q 44 20 48 26" fill="none" stroke="#397F79" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="32" y1="34" x2="32" y2="16" stroke="#397F79" strokeWidth="2.2" />
            <circle cx="17" cy="24" r="5" fill={GOLD} stroke={LINE} strokeWidth="1.3" />
            <circle cx="47" cy="24" r="5" fill={CREAM} stroke={LINE} strokeWidth="1.3" />
            <circle cx="32" cy="14" r="6" fill={GOLD} stroke={LINE} strokeWidth="1.3" />
          </svg>
        );
      case 'decor-star-print':
      default:
        return (
          <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            <rect x="12" y="8" width="40" height="48" rx="6" fill="#412C55" stroke={GOLD} strokeWidth="2.2" />
            <SparkleStar cx={32} cy={30} r={12} />
            <circle cx="22" cy="46" r="2" fill={CREAM} />
            <circle cx="42" cy="45" r="2" fill={CREAM} />
          </svg>
        );
    }
  },
);
DecorThumbnail.displayName = 'DecorThumbnail';

export const TagIcon: React.FC<{ tag: Tag; className?: string }> = React.memo(({ tag, className = 'w-4 h-4' }) => {
  switch (tag) {
    case 'blue':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 3 C12 3 5.5 11.5 5.5 15.5 A6.5 6.5 0 0 0 18.5 15.5 C18.5 11.5 12 3 12 3 Z" fill="#5385B8" stroke={LINE} strokeWidth="1.5" />
        </svg>
      );
    case 'gold':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="5.5" fill={GOLD} stroke={LINE} strokeWidth="1.5" />
          <g stroke={LINE} strokeWidth="1.5" strokeLinecap="round">
            <line x1="12" y1="2.5" x2="12" y2="4.5" />
            <line x1="12" y1="19.5" x2="12" y2="21.5" />
            <line x1="2.5" y1="12" x2="4.5" y2="12" />
            <line x1="19.5" y1="12" x2="21.5" y2="12" />
          </g>
        </svg>
      );
    case 'cozy':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M6.5 17.5 H18 A4 4 0 0 0 18.5 9.6 A5.5 5.5 0 0 0 7.8 8.4 A4.2 4.2 0 0 0 6.5 17.5 Z" fill="#F6ECD9" stroke={LINE} strokeWidth="1.5" />
        </svg>
      );
    case 'floral':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="7" r="3.5" fill="#D76F85" stroke={LINE} strokeWidth="1.2" />
          <circle cx="16.8" cy="10.5" r="3.5" fill="#D76F85" stroke={LINE} strokeWidth="1.2" />
          <circle cx="15" cy="16" r="3.5" fill="#D76F85" stroke={LINE} strokeWidth="1.2" />
          <circle cx="9" cy="16" r="3.5" fill="#D76F85" stroke={LINE} strokeWidth="1.2" />
          <circle cx="7.2" cy="10.5" r="3.5" fill="#D76F85" stroke={LINE} strokeWidth="1.2" />
          <circle cx="12" cy="12" r="2.8" fill={GOLD} stroke={LINE} strokeWidth="1.2" />
        </svg>
      );
    case 'playful':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon points="12,3 20,10 12,19 4,10" fill="#397F79" stroke={LINE} strokeWidth="1.5" />
          <circle cx="12" cy="10.5" r="2" fill={GOLD} />
        </svg>
      );
    case 'star':
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 3 L14.6 9.4 L21 12 L14.6 14.6 L12 21 L9.4 14.6 L3 12 L9.4 9.4 Z" fill={GOLD} stroke={LINE} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
  }
});
TagIcon.displayName = 'TagIcon';

export const TagBadge: React.FC<{ tag: Tag; matched?: boolean }> = ({ tag, matched = false }) => {
  const meta = TAG_META[tag];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0"
      style={{
        backgroundColor: matched ? '#E3F3EE' : meta.bg,
        color: matched ? '#1E544C' : meta.color,
        borderColor: matched ? '#397F79' : 'rgba(65,44,85,0.16)',
      }}
    >
      <TagIcon tag={tag} className="w-3.5 h-3.5 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
};

export const CoinIcon: React.FC<{ className?: string }> = React.memo(({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill={GOLD} stroke={LINE} strokeWidth="1.8" />
    <circle cx="12" cy="12" r="6" fill="none" stroke={GOLD_DEEP} strokeWidth="1.3" />
    <path d="M12 8.5 L13.2 11 L15.5 12 L13.2 13 L12 15.5 L10.8 13 L8.5 12 L10.8 11 Z" fill={CREAM} />
  </svg>
));
CoinIcon.displayName = 'CoinIcon';

export function getWardrobePalette(clothesId: string, paletteId: string): Palette {
  const item = WARDROBE_BY_ID[clothesId];
  return item?.palettes?.find((p) => p.id === paletteId) ?? item?.palettes?.[0] ?? DEFAULT_PALETTE;
}
