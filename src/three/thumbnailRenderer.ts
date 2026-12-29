import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OutfitRecipe } from '../game/types';
import { createCharacterRig3D, type CharacterRig3DHandle } from './characterRig3D';
import { isWebGLAvailable } from './webglSupport';

const portraitCache = new Map<string, string>();
const pendingQueue: Array<{
  recipe: OutfitRecipe;
  key: string;
  resolve: (url: string | null) => void;
}> = [];

let offscreenRenderer: THREE.WebGLRenderer | null = null;
let offscreenScene: THREE.Scene | null = null;
let offscreenCamera: THREE.PerspectiveCamera | null = null;
let offscreenCharacter: CharacterRig3DHandle | null = null;
let processing = false;

export function getRecipePortraitKey(r: OutfitRecipe): string {
  return `${r.customerId}:${r.clothesId}:${r.paletteId}:${r.hairId}:${r.accessoryId ?? 'none'}:${r.paintId ?? 'none'}`;
}

function ensureOffscreenStudio(): boolean {
  if (offscreenRenderer) return true;
  if (!isWebGLAvailable()) return false;
  try {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      alpha: false,
      powerPreference: 'default',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setSize(320, 320, false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F6ECD9');

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight('#FFFBF2', '#C59A7E', 0.95);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#FFF3DC', 1.4);
    key.position.set(1.8, 3.2, 2.8);
    scene.add(key);

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 15);
    camera.position.set(0.22, 1.06, 2.25);
    camera.lookAt(0, 0.86, 0);

    const rig = createCharacterRig3D(18);
    scene.add(rig.root);

    offscreenRenderer = renderer;
    offscreenScene = scene;
    offscreenCamera = camera;
    offscreenCharacter = rig;
    return true;
  } catch {
    return false;
  }
}

function pumpQueue(): void {
  if (processing || pendingQueue.length === 0) return;
  processing = true;

  requestAnimationFrame(() => {
    const next = pendingQueue.shift();
    if (!next) {
      processing = false;
      return;
    }

    const cached = portraitCache.get(next.key);
    if (cached) {
      next.resolve(cached);
      processing = false;
      pumpQueue();
      return;
    }

    if (!ensureOffscreenStudio() || !offscreenRenderer || !offscreenScene || !offscreenCamera || !offscreenCharacter) {
      next.resolve(null);
      processing = false;
      pumpQueue();
      return;
    }

    offscreenCharacter.applyRecipe(next.recipe, 'smile', 'idle', 256, 2);
    offscreenCharacter.update(0, 0, true);
    offscreenRenderer.render(offscreenScene, offscreenCamera);

    const dataUrl = offscreenRenderer.domElement.toDataURL('image/png');
    portraitCache.set(next.key, dataUrl);
    next.resolve(dataUrl);

    processing = false;
    if (pendingQueue.length > 0) {
      pumpQueue();
    }
  });
}

export function renderRecipePortrait3D(recipe: OutfitRecipe): Promise<string | null> {
  const key = getRecipePortraitKey(recipe);
  const existing = portraitCache.get(key);
  if (existing) return Promise.resolve(existing);

  return new Promise((resolve) => {
    pendingQueue.push({ recipe, key, resolve });
    pumpQueue();
  });
}
