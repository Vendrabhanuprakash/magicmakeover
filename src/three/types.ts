import type { DecorSlot, Expression, GraphicsQuality, OutfitRecipe } from '../game/types';

export type CameraPreset =
  | 'home'
  | 'studio-full'
  | 'studio-face'
  | 'result'
  | 'shop-wardrobe'
  | 'shop-decor';

export type AnimationMood = 'idle' | 'wave' | 'celebrate';

export interface QualityProfile {
  quality: GraphicsQuality;
  maxPixelRatio: number;
  shadowMapSize: number;
  shadowsEnabled: boolean;
  textureSize: number;
  radialSegments: number;
  enableParticles: boolean;
}

export const QUALITY_PROFILES: Record<GraphicsQuality, QualityProfile> = {
  low: {
    quality: 'low',
    maxPixelRatio: 1.0,
    shadowMapSize: 512,
    shadowsEnabled: false,
    textureSize: 256,
    radialSegments: 16,
    enableParticles: false,
  },
  medium: {
    quality: 'medium',
    maxPixelRatio: 1.5,
    shadowMapSize: 1024,
    shadowsEnabled: true,
    textureSize: 512,
    radialSegments: 24,
    enableParticles: true,
  },
  high: {
    quality: 'high',
    maxPixelRatio: 2.0,
    shadowMapSize: 2048,
    shadowsEnabled: true,
    textureSize: 1024,
    radialSegments: 32,
    enableParticles: true,
  },
};

export interface BoutiqueViewportState {
  recipe: OutfitRecipe;
  expression?: Expression;
  mood?: AnimationMood;
  showRoom?: boolean;
  equippedDecor?: Partial<Record<DecorSlot, string>>;
  postcardIds?: string[];
  highlightDecorSlot?: DecorSlot | null;
  cameraPreset?: CameraPreset;
  sparkle?: boolean;
  reducedMotion?: boolean;
  graphicsQuality?: GraphicsQuality;
}
