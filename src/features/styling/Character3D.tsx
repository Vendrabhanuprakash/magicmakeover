import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  Sparkles,
  useAnimations,
  useGLTF,
} from '@react-three/drei';
import { RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CUSTOMER_HAIR_COLOR, getWardrobePalette } from '../../art/registry';
import { CUSTOMERS_BY_ID } from '../../game/content';
import type { DecorSlot, Expression, GraphicsQuality, OutfitRecipe } from '../../game/types';
import {
  buildPleatedSkirtGeometry,
  buildSculptedHeadGeometry,
  buildTaperedStrandGeometry,
} from '../../three/geometryUtils';
import {
  getEyeIrisTexture,
  getFabricNormalMap,
  getFaceSkinTexture,
  getGardenVistaTexture,
  getOutfitFabricTexture,
  getPatchworkRugTexture,
  getPostcardTexture,
  getStarTapestryTexture,
  getWoodFloorTexture,
  getWovenCreamRugTexture,
} from '../../three/textures';
import type { AnimationMood, CameraPreset } from '../../three/types';
import { isWebGLAvailable } from '../../three/webglSupport';
import { BoutiqueFallbackStage } from './BoutiqueFallbackStage';

export interface Character3DProps {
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
  className?: string;
  ariaLabel?: string;
  showControlsHint?: boolean;
}

const GLB_PATH = './models/mira_opt.glb';

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  home: { pos: [0.24, 1.08, 2.74], target: [0.04, 0.92, 0] },
  'studio-full': { pos: [-0.04, 1.06, 2.52], target: [-0.04, 0.92, 0] },
  'studio-face': { pos: [0.08, 1.5, 0.92], target: [0.04, 1.48, 0.04] },
  result: { pos: [0.02, 1.08, 3.04], target: [0.06, 0.92, 0] },
  'shop-wardrobe': { pos: [0.12, 1.08, 2.48], target: [0, 0.92, 0] },
  'shop-decor': { pos: [0.18, 1.28, 3.25], target: [0, 0.96, -0.4] },
};

const _goalPos = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();
const _tmpAccentColor = new THREE.Color();

/**
 * ErrorBoundary around <Environment preset="apartment" /> so offline standalone
 * builds or strict Playgama CSP iframes fall back seamlessly to procedural <Lightformer> IBL.
 */
class EnvironmentFallbackBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Expected when offline or external HDR CDN is blocked
  }

  render() {
    if (this.state.hasError) {
      return (
        <Environment resolution={128} frames={1}>
          <Lightformer
            form="rect"
            intensity={1.8}
            color="#FFF4DF"
            position={[2.5, 3, 3]}
            scale={[4, 4, 1]}
            target={[0, 1, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#DCEFEB"
            position={[-3, 2, 1]}
            scale={[4, 3, 1]}
            target={[0, 1, 0]}
          />
          <Lightformer
            form="ring"
            intensity={0.9}
            color="#E5DAF2"
            position={[0, 4, -2]}
            scale={[3, 3, 1]}
            target={[0, 1, 0]}
          />
        </Environment>
      );
    }
    return this.props.children;
  }
}

interface RiggedCharacterMeshProps {
  recipe: OutfitRecipe;
  expression: Expression;
  mood: AnimationMood;
  cameraPreset: CameraPreset;
  reducedMotion: boolean;
}

const RiggedGLBCharacter: React.FC<RiggedCharacterMeshProps> = ({
  recipe,
  expression,
  mood,
  cameraPreset,
  reducedMotion,
}) => {
  const gltf = useGLTF(GLB_PATH);
  const groupRef = useRef<THREE.Group | null>(null);
  const prevCustomerRef = useRef<string>(recipe.customerId);
  const prevMoodRef = useRef<AnimationMood>('idle');
  const blinkStateRef = useRef({ timer: 1.5, phase: 0 });

  // Instance-safe skeleton + material clone so swatch recolors & skin swaps never leak
  const { clonedScene, namedParts, recolorMaterials } = useMemo(() => {
    const clone = SkeletonUtils.clone(gltf.scene);
    const clonedMatCache = new Map<THREE.Material, THREE.Material>();

    const primaryMats: THREE.MeshStandardMaterial[] = [];
    const accentMats: THREE.MeshStandardMaterial[] = [];
    const hairMainMats: THREE.MeshStandardMaterial[] = [];
    const hairShadowMats: THREE.MeshStandardMaterial[] = [];
    const skinMats: THREE.MeshStandardMaterial[] = [];
    const refs: {
      headSkinMat: THREE.MeshStandardMaterial | null;
      irisMatL: THREE.MeshStandardMaterial | null;
      irisMatR: THREE.MeshStandardMaterial | null;
      browMat: THREE.MeshStandardMaterial | null;
      lidL: THREE.Object3D | null;
      lidR: THREE.Object3D | null;
      browL: THREE.Object3D | null;
      browR: THREE.Object3D | null;
      mouth: THREE.Object3D | null;
    } = {
      headSkinMat: null,
      irisMatL: null,
      irisMatR: null,
      browMat: null,
      lidL: null,
      lidR: null,
      browL: null,
      browR: null,
      mouth: null,
    };

    const outfitNodes: THREE.Object3D[] = [];
    const hairNodes: THREE.Object3D[] = [];
    const accNodes: THREE.Object3D[] = [];

    clone.traverse((obj) => {
      if (obj.name.startsWith('Outfit_')) outfitNodes.push(obj);
      else if (obj.name.startsWith('Hair_')) hairNodes.push(obj);
      else if (obj.name.startsWith('Acc_')) accNodes.push(obj);

      if (obj.name === 'Head_LidL') refs.lidL = obj;
      else if (obj.name === 'Head_LidR') refs.lidR = obj;
      else if (obj.name === 'Head_BrowL') refs.browL = obj;
      else if (obj.name === 'Head_BrowR') refs.browR = obj;
      else if (obj.name === 'Head_Mouth') refs.mouth = obj;

      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const cloneMat = (m: THREE.Material) => {
          const hit = clonedMatCache.get(m);
          if (hit) return hit;
          const next = m.clone();
          clonedMatCache.set(m, next);

          const std = next as THREE.MeshStandardMaterial;
          if (std.name.startsWith('ClothPrimary_') || mesh.userData.role === 'primary') {
            primaryMats.push(std);
          } else if (std.name.startsWith('ClothAccent_') || mesh.userData.role === 'accent') {
            accentMats.push(std);
          } else if (std.name === 'HairMainMat') {
            hairMainMats.push(std);
          } else if (std.name === 'HairShadowMat') {
            hairShadowMats.push(std);
          } else if (std.name === 'SkinMat') {
            skinMats.push(std);
          } else if (std.name === 'HeadSkinMat') {
            refs.headSkinMat = std;
          } else if (std.name === 'EyeIrisMatL') {
            refs.irisMatL = std;
          } else if (std.name === 'EyeIrisMatR') {
            refs.irisMatR = std;
          } else if (std.name === 'BrowMat') {
            refs.browMat = std;
          }
          return next;
        };

        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map(cloneMat);
        } else if (mesh.material) {
          mesh.material = cloneMat(mesh.material);
        }
      }
    });

    return {
      clonedScene: clone,
      namedParts: {
        outfitNodes,
        hairNodes,
        accNodes,
        lidL: refs.lidL,
        lidR: refs.lidR,
        browL: refs.browL,
        browR: refs.browR,
        mouth: refs.mouth,
      },
      recolorMaterials: {
        primaryMats,
        accentMats,
        hairMainMats,
        hairShadowMats,
        skinMats,
        headSkinMat: refs.headSkinMat,
        irisMatL: refs.irisMatL,
        irisMatR: refs.irisMatR,
        browMat: refs.browMat,
      },
    };
  }, [gltf.scene]);

  const { actions, mixer } = useAnimations(gltf.animations, groupRef);

  const targetPalette = useMemo(
    () => getWardrobePalette(recipe.clothesId, recipe.paletteId),
    [recipe.clothesId, recipe.paletteId],
  );

  // Toggle visibility of named GLB meshes (`Outfit_*`, `Hair_*`, `Acc_*`) from React game state
  useEffect(() => {
    const activeOutfitPrefix = `Outfit_${recipe.clothesId}`;
    const activeHairName = `Hair_${recipe.hairId}`;
    const activeAccName = recipe.accessoryId ? `Acc_${recipe.accessoryId}` : '';

    for (const node of namedParts.outfitNodes) {
      node.visible =
        node.name === activeOutfitPrefix || node.name.startsWith(`${activeOutfitPrefix}_`);
    }
    for (const node of namedParts.hairNodes) {
      node.visible = node.name === activeHairName;
    }
    for (const node of namedParts.accNodes) {
      node.visible = Boolean(activeAccName) && node.name === activeAccName;
    }
  }, [namedParts, recipe.clothesId, recipe.hairId, recipe.accessoryId]);

  const prevClothesIdRef = useRef(recipe.clothesId);

  // Apply embroidered/patterned CanvasTexture + tactile woven normal map on active primary fabric
  useEffect(() => {
    const fabricTex = getOutfitFabricTexture(
      recipe.clothesId,
      targetPalette.primary,
      targetPalette.accent,
      512,
      4,
    );
    const normalTex = getFabricNormalMap(4);
    const outfitChanged = prevClothesIdRef.current !== recipe.clothesId;
    prevClothesIdRef.current = recipe.clothesId;

    for (const mat of recolorMaterials.primaryMats) {
      mat.map = fabricTex;
      mat.normalMap = normalTex;
      mat.normalScale.set(0.28, 0.28);
      mat.color.set('#FFFFFF');
      mat.needsUpdate = true;
    }
    for (const mat of recolorMaterials.accentMats) {
      mat.normalMap = normalTex;
      mat.normalScale.set(0.22, 0.22);
      if (reducedMotion || outfitChanged) {
        mat.color.set(targetPalette.accent);
      }
      mat.needsUpdate = true;
    }
  }, [recolorMaterials, targetPalette, recipe.clothesId, reducedMotion]);

  // Apply customer skin tone, iris texture, face paint, hair tint, and expression
  useEffect(() => {
    const customer = CUSTOMERS_BY_ID[recipe.customerId] ?? CUSTOMERS_BY_ID.mira;
    const hairPalette = CUSTOMER_HAIR_COLOR[customer.id] ?? CUSTOMER_HAIR_COLOR.mira;

    for (const mat of recolorMaterials.skinMats) {
      mat.color.set(customer.skinTone);
    }
    for (const mat of recolorMaterials.hairMainMats) {
      mat.color.set(hairPalette.main);
    }
    for (const mat of recolorMaterials.hairShadowMats) {
      mat.color.set(hairPalette.shadow);
    }
    if (recolorMaterials.browMat) {
      recolorMaterials.browMat.color.set(hairPalette.main);
    }

    const irisTex = getEyeIrisTexture(customer.id, 4);
    if (recolorMaterials.irisMatL) {
      recolorMaterials.irisMatL.map = irisTex;
      recolorMaterials.irisMatL.needsUpdate = true;
    }
    if (recolorMaterials.irisMatR) {
      recolorMaterials.irisMatR.map = irisTex;
      recolorMaterials.irisMatR.needsUpdate = true;
    }

    if (recolorMaterials.headSkinMat) {
      recolorMaterials.headSkinMat.map = getFaceSkinTexture(
        customer.id,
        customer.skinTone,
        recipe.paintId,
        4,
      );
      recolorMaterials.headSkinMat.needsUpdate = true;
    }

    if (namedParts.mouth && namedParts.browL && namedParts.browR) {
      if (expression === 'delighted') {
        namedParts.mouth.scale.set(1.22, 1.32, 1);
        namedParts.browL.position.y = 0.056;
        namedParts.browR.position.y = 0.056;
      } else if (expression === 'curious') {
        namedParts.mouth.scale.set(0.86, 0.9, 1);
        namedParts.browL.position.y = 0.057;
        namedParts.browR.position.y = 0.05;
      } else {
        namedParts.mouth.scale.set(1, 1, 1);
        namedParts.browL.position.y = 0.052;
        namedParts.browR.position.y = 0.052;
      }
    }
  }, [namedParts, recolorMaterials, recipe.customerId, recipe.paintId, expression]);

  // Skeletal Animation Lifecycle: Idle on load, Wave on customer select, Celebrate on Done
  useEffect(() => {
    const idleAction = actions.Idle;
    const waveAction = actions.Wave;
    const celebrateAction = actions.Celebrate;
    if (!idleAction) return;

    idleAction.reset().play();

    const onFinished = (e: { action: THREE.AnimationAction }) => {
      if (e.action === waveAction && idleAction) {
        waveAction.fadeOut(0.3);
        idleAction.reset().fadeIn(0.3).play();
        prevMoodRef.current = 'idle';
      }
    };
    mixer.addEventListener('finished', onFinished);
    return () => {
      mixer.removeEventListener('finished', onFinished);
      idleAction.stop();
      waveAction?.stop();
      celebrateAction?.stop();
    };
  }, [actions, mixer]);

  useEffect(() => {
    const idleAction = actions.Idle;
    const waveAction = actions.Wave;
    const celebrateAction = actions.Celebrate;
    if (!idleAction) return;

    const customerChanged = prevCustomerRef.current !== recipe.customerId;
    prevCustomerRef.current = recipe.customerId;

    const targetMood: AnimationMood =
      mood === 'celebrate' ? 'celebrate' : customerChanged || mood === 'wave' ? 'wave' : 'idle';

    if (reducedMotion) {
      waveAction?.stop();
      celebrateAction?.stop();
      idleAction.reset().play();
      idleAction.paused = true;
      return;
    }
    idleAction.paused = false;

    if (targetMood === 'celebrate' && celebrateAction) {
      if (prevMoodRef.current !== 'celebrate') {
        idleAction.fadeOut(0.28);
        waveAction?.fadeOut(0.2);
        celebrateAction.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.3).play();
        prevMoodRef.current = 'celebrate';
      }
    } else if (targetMood === 'wave' && waveAction) {
      celebrateAction?.fadeOut(0.2);
      idleAction.fadeOut(0.2);
      waveAction.reset().setLoop(THREE.LoopOnce, 1);
      waveAction.clampWhenFinished = false;
      waveAction.fadeIn(0.22).play();
      prevMoodRef.current = 'wave';
    } else if (prevMoodRef.current !== 'idle') {
      celebrateAction?.fadeOut(0.3);
      waveAction?.fadeOut(0.25);
      idleAction.reset().fadeIn(0.3).play();
      prevMoodRef.current = 'idle';
    }
  }, [actions, mood, recipe.customerId, reducedMotion]);

  // Smooth stage placement for Result (left side) vs Studio (right-center) vs Home (center-left)
  const stageTransform = useMemo(() => {
    if (cameraPreset === 'result') {
      return { x: -0.78, z: 0.08, rotY: 0.34 };
    }
    if (cameraPreset === 'studio-full' || cameraPreset === 'studio-face') {
      return { x: 0.16, z: 0.08, rotY: -0.08 };
    }
    if (cameraPreset === 'home') {
      return { x: -0.18, z: 0.14, rotY: 0.08 };
    }
    return { x: 0, z: 0, rotY: 0 };
  }, [cameraPreset]);

  // Smooth accent color lerp + natural blinking + smooth stage placement
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    if (groupRef.current) {
      if (reducedMotion) {
        groupRef.current.position.set(stageTransform.x, 0, stageTransform.z);
        groupRef.current.rotation.y = stageTransform.rotY;
      } else {
        groupRef.current.position.x = THREE.MathUtils.damp(groupRef.current.position.x, stageTransform.x, 7, dt);
        groupRef.current.position.z = THREE.MathUtils.damp(groupRef.current.position.z, stageTransform.z, 7, dt);
        groupRef.current.rotation.y = THREE.MathUtils.damp(groupRef.current.rotation.y, stageTransform.rotY, 7, dt);
      }
    }

    _tmpAccentColor.set(targetPalette.accent);
    const lerpSpeed = reducedMotion ? 1 : Math.min(1, dt * 10);
    for (const mat of recolorMaterials.accentMats) {
      const dr = mat.color.r - _tmpAccentColor.r;
      const dg = mat.color.g - _tmpAccentColor.g;
      const db = mat.color.b - _tmpAccentColor.b;
      if (dr * dr + dg * dg + db * db > 0.00001) {
        mat.color.lerp(_tmpAccentColor, lerpSpeed);
      } else {
        mat.color.set(targetPalette.accent);
      }
    }

    // Natural blinking
    if (namedParts.lidL && namedParts.lidR) {
      if (reducedMotion) {
        namedParts.lidL.rotation.x = -0.58;
        namedParts.lidR.rotation.x = -0.58;
        return;
      }

      const b = blinkStateRef.current;
      b.timer -= dt;
      if (b.timer <= 0 && b.phase === 0) {
        b.phase = 0.001;
      }
      if (b.phase > 0) {
        b.phase += dt * 5.8;
        const curve = Math.sin(Math.min(1, b.phase) * Math.PI);
        const openAngle = expression === 'delighted' ? -0.52 : -0.58;
        const angle = THREE.MathUtils.lerp(openAngle, 0.24, curve);
        namedParts.lidL.rotation.x = angle;
        namedParts.lidR.rotation.x = angle;
        if (b.phase >= 1) {
          b.phase = 0;
          b.timer = 2.4 + (Math.sin(state.clock.elapsedTime * 3.1) * 0.5 + 0.5) * 2.2;
        }
      }
    }
  });

  return (
    <group ref={groupRef}>
      <primitive object={clonedScene} />
    </group>
  );
};

/**
 * Sculpted storybook companion townsfolk (Pip & Nia) using anatomical LatheGeometry limbs,
 * sculpted storybook heads with iris/face textures, and tapered hair strands — zero blocky boxes.
 */
const BoutiqueCompanion3D: React.FC<{
  customerId: 'pip' | 'nia';
  position: [number, number, number];
  rotationY: number;
  cheering: boolean;
  reducedMotion: boolean;
}> = ({ customerId, position, rotationY, cheering, reducedMotion }) => {
  const ref = useRef<THREE.Group | null>(null);
  const armLRef = useRef<THREE.Group | null>(null);
  const armRRef = useRef<THREE.Group | null>(null);

  const skin = customerId === 'pip' ? '#F0C7AC' : '#965A42';
  const topColor = customerId === 'pip' ? '#2B4B7E' : '#C892DF';
  const bottomColor = customerId === 'pip' ? '#546E85' : '#6A83A8';
  const hairColor = customerId === 'pip' ? '#D6A24C' : '#31233B';
  const accentColor = customerId === 'pip' ? '#F5C76B' : '#E883A2';

  const sculpted = useMemo(() => {
    // Tapered LatheGeometry torso (waist -> chest -> shoulders)
    const torsoPts = [
      new THREE.Vector2(0.068, 0),
      new THREE.Vector2(0.062, 0.14),
      new THREE.Vector2(0.078, 0.28),
      new THREE.Vector2(0.088, 0.42),
      new THREE.Vector2(0.032, 0.46),
    ];
    const torsoGeo = new THREE.LatheGeometry(torsoPts, 20);
    torsoGeo.scale(1.04, 1, 0.72);

    // Tapered leg geometry (thigh -> knee -> calf -> ankle)
    const legPts = [
      new THREE.Vector2(0.022, 0),
      new THREE.Vector2(0.03, 0.18),
      new THREE.Vector2(0.031, 0.34),
      new THREE.Vector2(0.044, 0.56),
      new THREE.Vector2(0.048, 0.68),
    ];
    const legGeo = new THREE.LatheGeometry(legPts, 14);

    // Tapered sleeve/arm geometry
    const armPts = [
      new THREE.Vector2(0.017, -0.44),
      new THREE.Vector2(0.021, -0.22),
      new THREE.Vector2(0.028, 0),
    ];
    const armGeo = new THREE.LatheGeometry(armPts, 12);

    // Rounded shoe extrude
    const sShape = new THREE.Shape();
    sShape.moveTo(-0.024, -0.032);
    sShape.quadraticCurveTo(0.024, -0.032, 0.026, 0.01);
    sShape.quadraticCurveTo(0.023, 0.068, 0, 0.075);
    sShape.quadraticCurveTo(-0.023, 0.068, -0.026, 0.01);
    sShape.closePath();
    const shoeGeo = new THREE.ExtrudeGeometry(sShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelSize: 0.005,
      bevelThickness: 0.005,
      bevelSegments: 2,
    });
    shoeGeo.rotateX(Math.PI / 2);

    // Curved apron bib for Nia
    const apronShape = new THREE.Shape();
    apronShape.moveTo(-0.065, -0.28);
    apronShape.quadraticCurveTo(0, -0.3, 0.065, -0.28);
    apronShape.quadraticCurveTo(0.055, -0.04, 0.042, 0.09);
    apronShape.quadraticCurveTo(0, 0.1, -0.042, 0.09);
    apronShape.quadraticCurveTo(-0.055, -0.04, -0.065, -0.28);
    const apronGeo = new THREE.ExtrudeGeometry(apronShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelSize: 0.003,
      bevelThickness: 0.003,
      bevelSegments: 2,
    });

    const headGeo = buildSculptedHeadGeometry(28, 20);
    headGeo.scale(0.94, 0.94, 0.94);
    const irisTex = getEyeIrisTexture(customerId, 2);
    const faceTex = getFaceSkinTexture(customerId, skin, null, 2);

    // Sculpted hair strands
    const hairStrands =
      customerId === 'pip'
        ? [
            buildTaperedStrandGeometry(
              [
                new THREE.Vector3(-0.02, 0.11, 0.03),
                new THREE.Vector3(-0.05, 0.085, 0.096),
                new THREE.Vector3(-0.078, 0.04, 0.096),
              ],
              0.022,
              0.007,
              0.012,
              0.004,
              10,
              6,
            ),
            buildTaperedStrandGeometry(
              [
                new THREE.Vector3(0.01, 0.112, 0.032),
                new THREE.Vector3(0.045, 0.088, 0.098),
                new THREE.Vector3(0.076, 0.042, 0.095),
              ],
              0.024,
              0.008,
              0.013,
              0.004,
              10,
              6,
            ),
          ]
        : [
            buildTaperedStrandGeometry(
              [
                new THREE.Vector3(0, 0.11, 0.04),
                new THREE.Vector3(-0.056, 0.085, 0.092),
                new THREE.Vector3(-0.096, 0.02, 0.058),
              ],
              0.02,
              0.007,
              0.011,
              0.004,
              10,
              6,
            ),
            buildTaperedStrandGeometry(
              [
                new THREE.Vector3(0, 0.11, 0.04),
                new THREE.Vector3(0.056, 0.085, 0.092),
                new THREE.Vector3(0.096, 0.02, 0.058),
              ],
              0.02,
              0.007,
              0.011,
              0.004,
              10,
              6,
            ),
          ];

    return { torsoGeo, legGeo, armGeo, shoeGeo, apronGeo, headGeo, irisTex, faceTex, hairStrands };
  }, [customerId, skin]);

  useFrame((state) => {
    if (reducedMotion || !ref.current) return;
    const t = state.clock.elapsedTime + (customerId === 'pip' ? 0 : 1.7);
    ref.current.position.y = position[1] + Math.sin(t * 2.2) * (cheering ? 0.016 : 0.005);
    if (armLRef.current && armRRef.current) {
      if (cheering) {
        armLRef.current.rotation.z = 0.72 + Math.sin(t * 8) * 0.22;
        armRRef.current.rotation.z = -0.72 - Math.sin(t * 8) * 0.22;
      } else {
        armLRef.current.rotation.z = 0.16 + Math.sin(t * 1.4) * 0.04;
        armRRef.current.rotation.z = -0.16 - Math.sin(t * 1.4) * 0.04;
      }
    }
  });

  return (
    <group ref={ref} position={position} rotation={[0, rotationY, 0]} scale={[0.96, 0.96, 0.96]}>
      {/* Tapered Legs & Sculpted Rounded Shoes */}
      {[-0.054, 0.054].map((lx, i) => (
        <group key={i} position={[lx, 0, 0]}>
          <mesh geometry={sculpted.legGeo} position={[0, 0.055, 0]} castShadow>
            <meshStandardMaterial color={bottomColor} roughness={0.78} />
          </mesh>
          <mesh geometry={sculpted.shoeGeo} position={[0, 0.04, 0.01]} castShadow>
            <meshStandardMaterial
              color={customerId === 'pip' ? '#5E4A3E' : '#D76F85'}
              roughness={0.62}
            />
          </mesh>
        </group>
      ))}

      {/* Sculpted Slender Torso */}
      <mesh geometry={sculpted.torsoGeo} position={[0, 0.72, 0]} castShadow>
        <meshStandardMaterial color={topColor} roughness={0.68} />
      </mesh>
      {customerId === 'nia' && (
        <mesh geometry={sculpted.apronGeo} position={[0, 0.96, 0.056]} castShadow>
          <meshStandardMaterial color="#EFE3C8" roughness={0.76} />
        </mesh>
      )}
      {customerId === 'pip' && (
        <mesh position={[0, 0.95, 0.042]}>
          <cylinderGeometry args={[0.038, 0.036, 0.34, 12]} />
          <meshStandardMaterial color="#FFF8EC" roughness={0.72} />
        </mesh>
      )}

      {/* Slender Neck */}
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.025, 0.028, 0.1, 12]} />
        <meshStandardMaterial color={skin} roughness={0.5} />
      </mesh>

      {/* Arms + Hands */}
      <group ref={armLRef} position={[0.102, 1.12, 0]}>
        <mesh geometry={sculpted.armGeo} castShadow>
          <meshStandardMaterial color={topColor} roughness={0.68} />
        </mesh>
        <mesh position={[0, -0.46, 0]}>
          <sphereGeometry args={[0.022, 10, 8]} />
          <meshStandardMaterial color={skin} roughness={0.48} />
        </mesh>
      </group>
      <group ref={armRRef} position={[-0.102, 1.12, 0]}>
        <mesh geometry={sculpted.armGeo} castShadow>
          <meshStandardMaterial color={topColor} roughness={0.68} />
        </mesh>
        <mesh position={[0, -0.46, 0]}>
          <sphereGeometry args={[0.022, 10, 8]} />
          <meshStandardMaterial color={skin} roughness={0.48} />
        </mesh>
      </group>

      {/* Sculpted Head, Iris Eyes & Tapered Hair */}
      <group position={[0, 1.33, 0]}>
        <mesh geometry={sculpted.headGeo} castShadow>
          <meshStandardMaterial map={sculpted.faceTex} roughness={0.48} />
        </mesh>
        {[-0.032, 0.032].map((ex, i) => (
          <mesh key={i} position={[ex, 0.008, 0.089]}>
            <sphereGeometry args={[0.02, 14, 12]} />
            <meshStandardMaterial map={sculpted.irisTex} roughness={0.14} />
          </mesh>
        ))}
        {/* Hair Crown + Strands */}
        <mesh position={[0, 0.02, -0.01]} castShadow>
          <sphereGeometry args={[0.11, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
          <meshStandardMaterial color={hairColor} roughness={0.42} />
        </mesh>
        {sculpted.hairStrands.map((geo, idx) => (
          <mesh key={idx} geometry={geo} castShadow>
            <meshStandardMaterial color={hairColor} roughness={0.38} />
          </mesh>
        ))}
        {customerId === 'nia' &&
          [-0.095, 0.095].map((bx, i) => (
            <mesh key={i} position={[bx, 0.115, -0.012]} castShadow>
              <sphereGeometry args={[0.05, 14, 12]} />
              <meshStandardMaterial color={accentColor} roughness={0.46} />
            </mesh>
          ))}
      </group>
    </group>
  );
};

/**
 * Rich sunlit storybook boutique studio backdrop:
 * arched cobblestone-garden window with sunbeams, ornate gold standing mirror,
 * timber beams with hanging paper lanterns & fairy string lights,
 * sculpted hanging pleated gowns, cream wardrobe armoire, botanical indoor plants, and companions.
 */
const BoutiqueBackdrop3D: React.FC<{
  activeCustomerId: string;
  cameraPreset: CameraPreset;
  equippedDecor?: Partial<Record<DecorSlot, string>>;
  postcardIds?: string[];
  highlightDecorSlot?: DecorSlot | null;
  sparkle?: boolean;
  reducedMotion?: boolean;
}> = ({
  activeCustomerId,
  cameraPreset,
  equippedDecor = {},
  postcardIds = [],
  highlightDecorSlot = null,
  sparkle = false,
  reducedMotion = false,
}) => {
  const lanternRef = useRef<THREE.Group | null>(null);
  const sparkleGroupRef = useRef<THREE.Group | null>(null);

  const textures = useMemo(() => {
    return {
      wood: getWoodFloorTexture(4),
      creamRug: getWovenCreamRugTexture(4),
      rug: getPatchworkRugTexture(4),
      tapestry: getStarTapestryTexture(4),
      garden: getGardenVistaTexture(4),
      postcards: {
        mira: getPostcardTexture('mira', 2),
        pip: getPostcardTexture('pip', 2),
        nia: getPostcardTexture('nia', 2),
      } as Record<string, THREE.Texture>,
    };
  }, []);

  const propGeometries = useMemo(() => {
    const hangingSkirtGeo = buildPleatedSkirtGeometry({
      topY: 0.24,
      bottomY: -0.32,
      topRx: 0.055,
      topRz: 0.042,
      bottomRx: 0.145,
      bottomRz: 0.125,
      pleatCount: 12,
      pleatDepth: 0.012,
      flareCurve: 0.9,
      radialSegments: 24,
      heightSegments: 6,
    });
    const hangingBodiceGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.052, 0),
        new THREE.Vector2(0.046, 0.09),
        new THREE.Vector2(0.068, 0.19),
        new THREE.Vector2(0.03, 0.22),
      ],
      16,
    );
    hangingBodiceGeo.scale(1.05, 1, 0.72);

    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.quadraticCurveTo(0.055, 0.12, 0, 0.28);
    leafShape.quadraticCurveTo(-0.055, 0.12, 0, 0);
    const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.006,
      bevelEnabled: true,
      bevelSize: 0.002,
      bevelThickness: 0.002,
      bevelSegments: 1,
    });

    return { hangingSkirtGeo, hangingBodiceGeo, leafGeo };
  }, []);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (lanternRef.current) {
      lanternRef.current.rotation.z = Math.sin(t * 1.1) * 0.035;
    }
    if (sparkleGroupRef.current && sparkle) {
      sparkleGroupRef.current.rotation.y = t * 0.35;
      sparkleGroupRef.current.position.y = Math.sin(t * 1.8) * 0.04;
    }
  });

  const hasWindowLantern = equippedDecor.window === 'decor-window-lantern';
  const hasRug = equippedDecor.floor === 'decor-patchwork-rug';
  const hasPlanter = equippedDecor.shelf === 'decor-floral-pot';
  const hasTapestry = equippedDecor.wall === 'decor-star-print';
  const showCompanions = cameraPreset === 'home' || cameraPreset === 'result';

  return (
    <group>
      {/* Warm Hardwood Parquet Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.35]} receiveShadow>
        <circleGeometry args={[3.8, 40]} />
        <meshStandardMaterial map={textures.wood} roughness={0.62} metalness={0.03} />
      </mesh>

      {/* Cozy Woven Cream Boutique Area Rug (or Patchwork Rug when equipped) */}
      <mesh position={[0, 0.008, 0.05]} receiveShadow>
        <cylinderGeometry args={[hasRug ? 0.96 : 0.88, hasRug ? 0.98 : 0.9, 0.015, 40]} />
        <meshStandardMaterial
          map={hasRug ? textures.rug : textures.creamRug}
          color="#FFFFFF"
          roughness={0.9}
        />
      </mesh>

      {/* Warm Cream Plaster Back Wall, Wainscoting & Ceiling Timber Beams */}
      <mesh position={[0, 1.5, -1.68]} receiveShadow>
        <planeGeometry args={[7.2, 3.4]} />
        <meshStandardMaterial color="#F7EBD6" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.09, -1.65]}>
        <boxGeometry args={[7.2, 0.18, 0.06]} />
        <meshStandardMaterial color="#CFA97E" roughness={0.72} />
      </mesh>
      {/* Ceiling Beams */}
      {[-1.55, 0, 1.55].map((bx, i) => (
        <mesh key={i} position={[bx, 2.75, -0.8]}>
          <boxGeometry args={[0.14, 0.16, 2.2]} />
          <meshStandardMaterial color="#9E7148" roughness={0.75} />
        </mesh>
      ))}
      <mesh position={[0, 2.72, -1.6]}>
        <boxGeometry args={[6.8, 0.18, 0.16]} />
        <meshStandardMaterial color="#9E7148" roughness={0.75} />
      </mesh>

      {/* Warm Fairy String Lights draped beneath rafters */}
      {[-1.4, -1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05, 1.4].map((lx, idx) => {
        const sag = -0.14 * Math.cos((lx / 1.6) * Math.PI * 0.65);
        return (
          <mesh key={idx} position={[lx, 2.58 + sag, -1.42]}>
            <sphereGeometry args={[0.024, 8, 8]} />
            <meshStandardMaterial
              color="#FFF6D6"
              emissive="#FFCB6B"
              emissiveIntensity={1.25}
              roughness={0.25}
            />
          </mesh>
        );
      })}

      {/* Sunlit Arched Garden Window */}
      <group position={[-0.12, 1.44, -1.6]}>
        <mesh position={[0, -0.12, 0]}>
          <planeGeometry args={[1.44, 1.38]} />
          <meshBasicMaterial map={textures.garden} />
        </mesh>
        <mesh position={[0, 0.56, 0]}>
          <circleGeometry args={[0.72, 28, 0, Math.PI]} />
          <meshBasicMaterial map={textures.garden} />
        </mesh>

        {/* Sculpted Arch Wood Frame & Mullions */}
        <mesh position={[0, 0.56, 0.025]}>
          <torusGeometry args={[0.74, 0.042, 8, 28, Math.PI]} />
          <meshStandardMaterial color="#AC7F54" roughness={0.68} />
        </mesh>
        <mesh position={[-0.74, -0.12, 0.025]}>
          <boxGeometry args={[0.075, 1.4, 0.065]} />
          <meshStandardMaterial color="#AC7F54" roughness={0.68} />
        </mesh>
        <mesh position={[0.74, -0.12, 0.025]}>
          <boxGeometry args={[0.075, 1.4, 0.065]} />
          <meshStandardMaterial color="#AC7F54" roughness={0.68} />
        </mesh>
        <mesh position={[0, -0.82, 0.04]}>
          <boxGeometry args={[1.64, 0.08, 0.11]} />
          <meshStandardMaterial color="#AC7F54" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.15, 0.02]}>
          <boxGeometry args={[0.032, 2.04, 0.035]} />
          <meshStandardMaterial color="#AC7F54" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.24, 0.02]}>
          <boxGeometry args={[1.44, 0.032, 0.035]} />
          <meshStandardMaterial color="#AC7F54" roughness={0.68} />
        </mesh>
        <mesh position={[0, -0.28, 0.02]}>
          <boxGeometry args={[1.44, 0.032, 0.035]} />
          <meshStandardMaterial color="#AC7F54" roughness={0.68} />
        </mesh>

        {/* Draped Rose Curtains */}
        {[-0.74, 0.74].map((x, idx) => (
          <mesh key={idx} position={[x, -0.02, 0.07]} castShadow>
            <cylinderGeometry args={[0.085, 0.145, 1.76, 14]} />
            <meshStandardMaterial color="#DF939E" roughness={0.8} />
          </mesh>
        ))}

        {/* Soft Translucent Golden Sunbeam Shaft */}
        <mesh position={[0.18, -0.32, 0.42]} rotation={[0.36, 0, -0.18]}>
          <planeGeometry args={[1.25, 1.9]} />
          <meshBasicMaterial
            color="#FFF0C2"
            transparent
            opacity={0.07}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Unlocked Town Postcard Stickers along Window Sill */}
        {postcardIds.slice(0, 3).map((id, idx) => (
          <mesh
            key={id}
            position={[-0.36 + idx * 0.36, -0.66, 0.06]}
            rotation={[0, 0, (idx - 1) * 0.06]}
          >
            <planeGeometry args={[0.24, 0.18]} />
            <meshBasicMaterial map={textures.postcards[id] ?? textures.postcards.mira} />
          </mesh>
        ))}
      </group>

      {/* Ornate Gold Standing Floor Mirror (Left Studio Corner) */}
      <group position={[-0.96, 0, -0.64]} rotation={[0, 0.48, 0]}>
        {[-0.24, 0.24].map((sx, i) => (
          <group key={i} position={[sx, 0.32, 0]}>
            <mesh>
              <cylinderGeometry args={[0.02, 0.022, 0.64, 10]} />
              <meshStandardMaterial color="#A87A4A" roughness={0.55} />
            </mesh>
            <mesh position={[0, -0.3, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.018, 0.018, 0.24, 10]} />
              <meshStandardMaterial color="#A87A4A" roughness={0.55} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.92, 0]} castShadow>
          <boxGeometry args={[0.48, 1.04, 0.036]} />
          <meshStandardMaterial color="#D9A84E" metalness={0.62} roughness={0.28} />
        </mesh>
        <mesh position={[0, 1.44, 0]} castShadow>
          <torusGeometry args={[0.22, 0.026, 8, 24, Math.PI]} />
          <meshStandardMaterial color="#D9A84E" metalness={0.62} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.92, 0.021]}>
          <planeGeometry args={[0.4, 0.94]} />
          <meshPhysicalMaterial
            color="#EBF5FA"
            metalness={0.85}
            roughness={0.07}
            clearcoat={1}
            envMapIntensity={1.6}
          />
        </mesh>
        <mesh position={[0, 1.39, 0.021]}>
          <circleGeometry args={[0.2, 20, 0, Math.PI]} />
          <meshPhysicalMaterial
            color="#EBF5FA"
            metalness={0.85}
            roughness={0.07}
            clearcoat={1}
            envMapIntensity={1.6}
          />
        </mesh>
      </group>

      {/* Hanging Ribbed Paper Lanterns */}
      <group ref={lanternRef} position={[-0.45, 2.48, -0.82]}>
        <mesh position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.004, 0.004, 0.28, 6]} />
          <meshStandardMaterial color="#412C55" />
        </mesh>
        <mesh position={[0, -0.35, 0]}>
          <sphereGeometry args={[0.145, 16, 12]} />
          <meshStandardMaterial
            color="#FFF2CC"
            emissive="#F5C76B"
            emissiveIntensity={hasWindowLantern ? 1.15 : 0.8}
            roughness={0.45}
          />
        </mesh>
        <mesh position={[0, -0.52, 0]}>
          <coneGeometry args={[0.02, 0.07, 8]} />
          <meshStandardMaterial color="#D76F85" roughness={0.6} />
        </mesh>
      </group>

      <group position={[0.78, 2.52, -1.05]}>
        <mesh position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.004, 0.004, 0.28, 6]} />
          <meshStandardMaterial color="#412C55" />
        </mesh>
        <mesh position={[0, -0.32, 0]}>
          <sphereGeometry args={[0.115, 14, 10]} />
          <meshStandardMaterial
            color="#FFF2CC"
            emissive="#F5C76B"
            emissiveIntensity={hasWindowLantern ? 1.1 : 0.72}
            roughness={0.45}
          />
        </mesh>
      </group>

      {hasWindowLantern && (
        <group position={[-0.12, 2.1, -1.36]}>
          {[-0.44, 0, 0.44].map((lx, i) => (
            <group key={i} position={[lx, 0, 0]}>
              <mesh position={[0, -0.1, 0]}>
                <sphereGeometry args={[0.075, 12, 8]} />
                <meshStandardMaterial
                  color="#FFF8EC"
                  emissive="#F5C76B"
                  emissiveIntensity={1.0}
                  roughness={0.4}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Left Garment Rack with Sculpted Draped Pastel Gowns */}
      <group position={[-1.54, 0, -1.16]} rotation={[0, 0.42, 0]}>
        <mesh position={[0, 0.04, 0]}>
          <boxGeometry args={[0.74, 0.04, 0.28]} />
          <meshStandardMaterial color="#AC7F54" roughness={0.72} />
        </mesh>
        {[-0.33, 0.33].map((px, i) => (
          <mesh key={i} position={[px, 0.72, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 1.36, 8]} />
            <meshStandardMaterial color="#AC7F54" roughness={0.68} />
          </mesh>
        ))}
        <mesh position={[0, 1.38, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.016, 0.016, 0.72, 8]} />
          <meshStandardMaterial color="#D9A84E" metalness={0.5} roughness={0.35} />
        </mesh>
        {[-0.2, 0, 0.2].map((hx, idx) => {
          const gownColor = ['#D97C90', '#6BA3BA', '#F5C76B'][idx];
          return (
            <group key={idx} position={[hx, 0.96, 0]}>
              <mesh geometry={propGeometries.hangingBodiceGeo} position={[0, 0.14, 0]} castShadow>
                <meshStandardMaterial color={gownColor} roughness={0.68} />
              </mesh>
              <mesh geometry={propGeometries.hangingSkirtGeo} position={[0, -0.06, 0]} castShadow>
                <meshStandardMaterial color={gownColor} roughness={0.7} side={THREE.DoubleSide} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Right Cream Boutique Armoire + Sculpted Hanging Gowns + Ribbon Shelf */}
      <group position={[1.42, 0, -1.24]} rotation={[0, -0.34, 0]}>
        {/* Cream Wardrobe Backboard & Frame */}
        <mesh position={[0, 1.04, -0.18]} receiveShadow>
          <boxGeometry args={[1.08, 2.08, 0.06]} />
          <meshStandardMaterial color="#F2E4D0" roughness={0.82} />
        </mesh>
        <mesh position={[-0.51, 1.04, -0.04]} castShadow>
          <boxGeometry args={[0.06, 2.08, 0.34]} />
          <meshStandardMaterial color="#EAD7BE" roughness={0.75} />
        </mesh>
        <mesh position={[0.51, 1.04, -0.04]} castShadow>
          <boxGeometry args={[0.06, 2.08, 0.34]} />
          <meshStandardMaterial color="#EAD7BE" roughness={0.75} />
        </mesh>
        <mesh position={[0, 2.06, -0.04]} castShadow>
          <boxGeometry args={[1.12, 0.08, 0.38]} />
          <meshStandardMaterial color="#EAD7BE" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.05, -0.04]} receiveShadow>
          <boxGeometry args={[1.08, 0.1, 0.36]} />
          <meshStandardMaterial color="#EAD7BE" roughness={0.75} />
        </mesh>
        {/* Brass Closet Rod & Sculpted Hanging Gowns */}
        <mesh position={[0, 1.46, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.015, 0.015, 0.96, 8]} />
          <meshStandardMaterial color="#D9A84E" metalness={0.58} roughness={0.3} />
        </mesh>
        {[-0.28, -0.09, 0.1, 0.29].map((hx, idx) => {
          const gownColor = ['#FFF4DF', '#6BA3BA', '#EAB77E', '#DF8CA1'][idx];
          return (
            <group key={idx} position={[hx, 1.02, 0]}>
              <mesh geometry={propGeometries.hangingBodiceGeo} position={[0, 0.14, 0]} castShadow>
                <meshStandardMaterial color={gownColor} roughness={0.68} />
              </mesh>
              <mesh geometry={propGeometries.hangingSkirtGeo} position={[0, -0.06, 0]} castShadow>
                <meshStandardMaterial color={gownColor} roughness={0.7} side={THREE.DoubleSide} />
              </mesh>
            </group>
          );
        })}

        {/* Upper Wooden Ribbon Spool Shelf */}
        <mesh position={[0, 1.72, -0.04]}>
          <boxGeometry args={[0.96, 0.04, 0.3]} />
          <meshStandardMaterial color="#DFC9AC" roughness={0.72} />
        </mesh>
        {[-0.28, -0.1, 0.08, 0.26].map((sx, i) => (
          <mesh key={i} position={[sx, 1.81, -0.02]} castShadow>
            <cylinderGeometry args={[0.052, 0.052, 0.14, 12]} />
            <meshStandardMaterial
              color={['#D76F85', '#F5C76B', '#5385B8', '#397F79'][i]}
              roughness={0.55}
            />
          </mesh>
        ))}

        {hasPlanter && (
          <group position={[0.32, 1.78, 0.04]}>
            <mesh>
              <cylinderGeometry args={[0.072, 0.054, 0.12, 12]} />
              <meshStandardMaterial color="#DF9376" roughness={0.7} />
            </mesh>
            {[0, 1.25, 2.5, 3.75, 5].map((ang, i) => (
              <mesh
                key={i}
                geometry={propGeometries.leafGeo}
                position={[0, 0.05, 0]}
                rotation={[0.45, ang, 0.25]}
                scale={[0.55, 0.55, 0.55]}
              >
                <meshStandardMaterial color={i % 2 === 0 ? '#397F79' : '#539B7E'} roughness={0.62} />
              </mesh>
            ))}
            <mesh position={[0.02, 0.15, 0.02]}>
              <sphereGeometry args={[0.026, 10, 8]} />
              <meshStandardMaterial color="#D76F85" roughness={0.5} />
            </mesh>
          </group>
        )}
      </group>

      {/* Lush Sculpted Botanical Floor Plant beside Window */}
      <group position={[0.68, 0, -1.25]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.13, 0.1, 0.28, 16]} />
          <meshStandardMaterial color="#D8A979" roughness={0.75} />
        </mesh>
        {[0, 0.9, 1.8, 2.7, 3.6, 4.5, 5.4].map((ang, i) => (
          <mesh
            key={i}
            geometry={propGeometries.leafGeo}
            position={[Math.cos(ang) * 0.04, 0.25, Math.sin(ang) * 0.04]}
            rotation={[0.42 + (i % 2) * 0.15, ang, 0.12]}
            scale={[0.9 + (i % 3) * 0.12, 1.0 + (i % 2) * 0.22, 1]}
            castShadow
          >
            <meshStandardMaterial color={i % 2 === 0 ? '#4D8E68' : '#65A87E'} roughness={0.62} />
          </mesh>
        ))}
      </group>

      {hasTapestry && (
        <mesh position={[1.42, 1.62, -1.58]} rotation={[0, -0.18, 0]}>
          <planeGeometry args={[0.52, 0.72]} />
          <meshStandardMaterial map={textures.tapestry} roughness={0.85} />
        </mesh>
      )}

      {/* Companion Townsfolk in Home & Celebration Views */}
      {showCompanions && activeCustomerId !== 'pip' && (
        <BoutiqueCompanion3D
          customerId="pip"
          position={cameraPreset === 'result' ? [0.76, 0, -0.34] : [0.68, 0, -0.58]}
          rotationY={cameraPreset === 'result' ? -0.36 : -0.45}
          cheering={sparkle}
          reducedMotion={reducedMotion}
        />
      )}
      {showCompanions && activeCustomerId !== 'nia' && (
        <BoutiqueCompanion3D
          customerId="nia"
          position={cameraPreset === 'result' ? [1.14, 0, -0.24] : [1.02, 0, -0.45]}
          rotationY={cameraPreset === 'result' ? -0.48 : -0.62}
          cheering={sparkle}
          reducedMotion={reducedMotion}
        />
      )}
      {showCompanions && activeCustomerId === 'pip' && (
        <BoutiqueCompanion3D
          customerId="nia"
          position={cameraPreset === 'result' ? [0.92, 0, -0.28] : [0.86, 0, -0.52]}
          rotationY={cameraPreset === 'result' ? -0.42 : -0.52}
          cheering={sparkle}
          reducedMotion={reducedMotion}
        />
      )}

      {/* Shop Slot Highlight Marker */}
      {highlightDecorSlot && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={
            highlightDecorSlot === 'floor'
              ? [0, 0.025, 0]
              : highlightDecorSlot === 'window'
                ? [0, 1.75, -1.35]
                : highlightDecorSlot === 'shelf'
                  ? [1.42, 1.76, -1.24]
                  : [1.42, 1.5, -1.52]
          }
        >
          <ringGeometry args={[0.25, 0.34, 24]} />
          <meshBasicMaterial color="#F5C76B" side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Gentle Ambient Fairy Motes + Extra Celebration Sparkles */}
      {!reducedMotion && (
        <Sparkles
          count={sparkle ? 44 : 14}
          scale={sparkle ? [2.4, 2.2, 1.8] : [3.2, 2.2, 2.0]}
          size={sparkle ? 4.2 : 2.1}
          speed={sparkle ? 0.55 : 0.2}
          color="#FFD97D"
          position={[0, 1.25, -0.2]}
        />
      )}

      {sparkle && (
        <group ref={sparkleGroupRef}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
            const ang = (idx / 8) * Math.PI * 2;
            const r = 0.78;
            return (
              <mesh
                key={idx}
                position={[Math.cos(ang) * r, 0.48 + (idx % 4) * 0.28, Math.sin(ang) * r]}
              >
                <octahedronGeometry args={[0.032, 0]} />
                <meshStandardMaterial
                  color="#F5C76B"
                  emissive="#F5C76B"
                  emissiveIntensity={0.85}
                  roughness={0.25}
                />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
};

/**
 * Smooth camera preset & OrbitControls controller (cancels transition on drag, supports Reset).
 */
const CameraRigController: React.FC<{
  cameraPreset: CameraPreset;
  reducedMotion: boolean;
  resetSignal: number;
}> = ({ cameraPreset, reducedMotion, resetSignal }) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const transitionActiveRef = useRef(false);
  const isInitialMountRef = useRef(true);

  useEffect(() => {
    const spec = CAMERA_PRESETS[cameraPreset];
    _goalPos.set(...spec.pos);
    _goalTarget.set(...spec.target);
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      if (controlsRef.current) {
        controlsRef.current.target.copy(_goalTarget);
        controlsRef.current.update();
      }
      return;
    }
    transitionActiveRef.current = true;
  }, [cameraPreset, resetSignal]);

  useFrame((state, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (transitionActiveRef.current) {
      if (reducedMotion) {
        state.camera.position.copy(_goalPos);
        controls.target.copy(_goalTarget);
        controls.update();
        transitionActiveRef.current = false;
      } else {
        const dt = Math.min(delta, 0.05);
        const lambda = 6.5;
        state.camera.position.x = THREE.MathUtils.damp(
          state.camera.position.x,
          _goalPos.x,
          lambda,
          dt,
        );
        state.camera.position.y = THREE.MathUtils.damp(
          state.camera.position.y,
          _goalPos.y,
          lambda,
          dt,
        );
        state.camera.position.z = THREE.MathUtils.damp(
          state.camera.position.z,
          _goalPos.z,
          lambda,
          dt,
        );
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _goalTarget.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _goalTarget.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _goalTarget.z, lambda, dt);
        controls.update();

        if (
          state.camera.position.distanceToSquared(_goalPos) < 0.0002 &&
          controls.target.distanceToSquared(_goalTarget) < 0.0002
        ) {
          transitionActiveRef.current = false;
        }
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping={!reducedMotion}
      dampingFactor={0.07}
      target={[0, 0.9, 0]}
      minDistance={0.95}
      maxDistance={3.7}
      minPolarAngle={0.62}
      maxPolarAngle={1.55}
      minAzimuthAngle={-1.25}
      maxAzimuthAngle={1.25}
      onStart={() => {
        transitionActiveRef.current = false;
      }}
    />
  );
};

class WebGLCanvasBoundary extends Component<
  { onError: () => void; fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export const Character3D: React.FC<Character3DProps> = ({
  recipe,
  expression = 'smile',
  mood = 'idle',
  showRoom = true,
  equippedDecor,
  postcardIds,
  highlightDecorSlot = null,
  cameraPreset = 'home',
  sparkle = false,
  reducedMotion = false,
  graphicsQuality = 'medium',
  className = '',
  ariaLabel = 'Interactive 3D character styling viewport',
  showControlsHint = true,
}) => {
  const [webglAvailable] = useState<boolean>(() => isWebGLAvailable());
  const [canvasCrashed, setCanvasCrashed] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const el = canvasElRef.current;
    if (!el) return;
    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    el.addEventListener('webglcontextlost', onLost);
    el.addEventListener('webglcontextrestored', onRestored);
    return () => {
      el.removeEventListener('webglcontextlost', onLost);
      el.removeEventListener('webglcontextrestored', onRestored);
    };
  }, [canvasReady]);

  const shadowsEnabled = graphicsQuality !== 'low';
  const dprRange: [number, number] = graphicsQuality === 'low' ? [1, 1] : [1, 1.5];

  const fallbackStage = (
    <BoutiqueFallbackStage
      recipe={recipe}
      expression={expression}
      showRoom={showRoom}
      equippedDecor={equippedDecor}
      postcardIds={postcardIds}
      highlightDecorSlot={highlightDecorSlot}
      cameraPreset={cameraPreset}
      sparkle={sparkle}
      className={className}
      ariaLabel={ariaLabel}
      statusNote={showControlsHint ? '2D Boutique Preview' : undefined}
    />
  );

  if (!webglAvailable || canvasCrashed) {
    return fallbackStage;
  }

  return (
    <div
      className={`relative w-full h-full min-h-[360px] overflow-hidden bg-[#F6ECD9] select-none ${className}`}
      style={{ width: '100%', height: '100%', minHeight: 360, overflow: 'hidden' }}
      role="img"
      aria-label={ariaLabel}
    >
      <WebGLCanvasBoundary onError={() => setCanvasCrashed(true)} fallback={fallbackStage}>
        <Canvas
          dpr={dprRange}
          shadows={shadowsEnabled}
          gl={{
            antialias: true,
            powerPreference: 'default',
            preserveDrawingBuffer: false,
          }}
          camera={{ position: CAMERA_PRESETS[cameraPreset].pos, fov: 38, near: 0.1, far: 30 }}
          onCreated={({ gl }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.08;
            gl.domElement.style.touchAction = 'none';
            canvasElRef.current = gl.domElement;
            setCanvasReady(true);
          }}
        >
          <color attach="background" args={['#F6ECD9']} />
          <fog attach="fog" args={['#F6ECD9', 4.6, 10.5]} />

          {/* Cozy Boutique Lighting: warm key, teal/lavender fill, lantern glow, apartment IBL */}
          <hemisphereLight args={['#E7F4F2', '#D8C6EA', 0.92]} />
          <directionalLight
            color="#FFF1D6"
            intensity={1.45}
            position={[2.2, 3.8, 3.2]}
            castShadow={shadowsEnabled}
            shadow-mapSize={graphicsQuality === 'high' ? [1024, 1024] : [512, 512]}
            shadow-camera-near={0.5}
            shadow-camera-far={10}
            shadow-camera-left={-2.2}
            shadow-camera-right={2.2}
            shadow-camera-top={2.5}
            shadow-camera-bottom={-0.4}
            shadow-bias={-0.0005}
            shadow-normalBias={0.02}
          />
          <pointLight color="#FFD88E" intensity={1.0} distance={6.5} decay={1.8} position={[0, 2.2, -0.55]} />

          <Suspense fallback={null}>
            <EnvironmentFallbackBoundary>
              <Environment preset="apartment" />
            </EnvironmentFallbackBoundary>

            <RiggedGLBCharacter
              recipe={recipe}
              expression={expression}
              mood={mood}
              cameraPreset={cameraPreset}
              reducedMotion={reducedMotion}
            />
          </Suspense>

          {showRoom && (
            <BoutiqueBackdrop3D
              activeCustomerId={recipe.customerId}
              cameraPreset={cameraPreset}
              equippedDecor={equippedDecor}
              postcardIds={postcardIds}
              highlightDecorSlot={highlightDecorSlot}
              sparkle={sparkle}
              reducedMotion={reducedMotion}
            />
          )}

          <ContactShadows
            position={[0, 0.015, 0]}
            opacity={0.42}
            scale={2.8}
            blur={2.1}
            far={1.8}
            color="#412C55"
            resolution={256}
            frames={1}
          />

          <CameraRigController
            cameraPreset={cameraPreset}
            reducedMotion={reducedMotion}
            resetSignal={resetSignal}
          />
        </Canvas>
      </WebGLCanvasBoundary>

      {/* Loading overlay while GLB model initializes */}
      {!canvasReady && !contextLost && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#F6ECD9] text-[#412C55] p-4 text-center">
          <div className="w-9 h-9 rounded-full border-4 border-[#397F79]/25 border-t-[#397F79] animate-spin mb-2" />
          <p className="font-display text-sm font-bold">Opening 3D Boutique...</p>
        </div>
      )}

      {/* Non-destructive WebGL context lost fallback (preserves all React state) */}
      {contextLost && (
        <div className="absolute inset-0 z-10">
          <BoutiqueFallbackStage
            recipe={recipe}
            expression={expression}
            showRoom={showRoom}
            equippedDecor={equippedDecor}
            postcardIds={postcardIds}
            highlightDecorSlot={highlightDecorSlot}
            cameraPreset={cameraPreset}
            sparkle={sparkle}
            ariaLabel={ariaLabel}
            statusNote="3D view resting — restoring automatically"
          />
        </div>
      )}

      {canvasReady && !contextLost && showControlsHint && (
        <>
          <div className="pointer-events-none absolute bottom-3 left-3 px-3 py-1.5 rounded-xl bg-[#FFF8EC]/90 border border-[#412C55]/15 text-[11px] font-semibold text-[#5E4575] shadow-sm">
            Drag to rotate · Pinch to zoom
          </div>
          <button
            type="button"
            onClick={() => setResetSignal((n) => n + 1)}
            aria-label="Reset 3D camera angle"
            title="Reset camera view"
            className="absolute bottom-2 right-2 min-w-[44px] min-h-[44px] rounded-xl bg-[#FFF8EC]/95 border border-[#412C55]/20 text-[#412C55] hover:bg-white flex items-center justify-center shadow-sm"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
};

if (typeof window !== 'undefined' && isWebGLAvailable()) {
  useGLTF.preload(GLB_PATH);
}

export default Character3D;
