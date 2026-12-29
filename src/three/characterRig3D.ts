import * as THREE from 'three';
import { CUSTOMERS_BY_ID } from '../game/content';
import type { Expression, OutfitRecipe } from '../game/types';
import {
  buildLoftedSkinnedMeshGeometry,
  buildSculptedHeadGeometry,
  buildTaperedStrandGeometry,
} from './geometryUtils';
import { getEyeIrisTexture, getFaceSkinTexture } from './textures';
import type { AnimationMood } from './types';
import {
  createWardrobeAttachmentManager,
  type AttachedWardrobeHandle,
  type RigBonesMap,
} from './wardrobe3D';

export interface CharacterRig3DHandle {
  root: THREE.Group;
  applyRecipe: (
    recipe: OutfitRecipe,
    expression: Expression,
    mood: AnimationMood,
    textureSize: number,
    maxAnisotropy: number,
  ) => void;
  update: (delta: number, elapsed: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

function createArticulatedHand(skinMat: THREE.Material, side: 1 | -1): THREE.Group {
  const hand = new THREE.Group();

  // Sculpted beveled palm
  const palmShape = new THREE.Shape();
  palmShape.moveTo(-0.017, 0);
  palmShape.quadraticCurveTo(0.017, 0, 0.019, -0.025);
  palmShape.quadraticCurveTo(0.017, -0.052, 0, -0.056);
  palmShape.quadraticCurveTo(-0.017, -0.052, -0.019, -0.025);
  palmShape.closePath();

  const palmGeo = new THREE.ExtrudeGeometry(palmShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 2,
  });
  palmGeo.translate(0, 0, -0.006);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.castShadow = true;
  hand.add(palm);

  // Thumb + 4 gracefully curved fingers
  const fingers: Array<{ x: number; y: number; z: number; len: number; r: number; rotZ: number; rotX: number }> = [
    { x: -side * 0.019, y: -0.022, z: 0.011, len: 0.032, r: 0.0046, rotZ: -side * 0.55, rotX: 0.3 },
    { x: -side * 0.013, y: -0.052, z: 0.002, len: 0.04, r: 0.004, rotZ: -side * 0.08, rotX: 0.25 },
    { x: -side * 0.003, y: -0.055, z: 0.002, len: 0.044, r: 0.0042, rotZ: 0, rotX: 0.28 },
    { x: side * 0.007, y: -0.053, z: 0.002, len: 0.04, r: 0.0039, rotZ: side * 0.06, rotX: 0.32 },
    { x: side * 0.016, y: -0.048, z: 0.001, len: 0.033, r: 0.0035, rotZ: side * 0.14, rotX: 0.36 },
  ];

  for (const f of fingers) {
    const fingerGeo = buildTaperedStrandGeometry(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -f.len * 0.55, f.len * 0.12),
        new THREE.Vector3(0, -f.len, f.len * 0.32),
      ],
      f.r,
      f.r * 0.72,
      f.r,
      f.r * 0.7,
      6,
      6,
    );
    const fingerMesh = new THREE.Mesh(fingerGeo, skinMat);
    fingerMesh.position.set(f.x, f.y, f.z);
    fingerMesh.rotation.set(f.rotX, 0, f.rotZ);
    fingerMesh.castShadow = true;
    hand.add(fingerMesh);
  }

  return hand;
}

function buildCharacterAnimationClips(bones: RigBonesMap): {
  idle: THREE.AnimationClip;
  wave: THREE.AnimationClip;
  celebrate: THREE.AnimationClip;
} {
  // Helper for quaternion track from Euler keyframes
  const qTrack = (boneName: string, times: number[], eulers: Array<[number, number, number]>) => {
    const values: number[] = [];
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    for (const [rx, ry, rz] of eulers) {
      e.set(rx, ry, rz, 'XYZ');
      q.setFromEuler(e);
      values.push(q.x, q.y, q.z, q.w);
    }
    return new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, values);
  };

  // 1. Graceful breathing idle animation (4s seamless loop)
  const idle = new THREE.AnimationClip('idle', 4.0, [
    qTrack('hips', [0, 2, 4], [
      [0, -0.02, 0.01],
      [0, 0.03, -0.01],
      [0, -0.02, 0.01],
    ]),
    qTrack('chest', [0, 2, 4], [
      [0.015, 0, 0],
      [-0.02, 0.01, 0],
      [0.015, 0, 0],
    ]),
    qTrack('head', [0, 1.8, 4], [
      [0.02, 0.04, -0.03],
      [-0.02, -0.04, 0.03],
      [0.02, 0.04, -0.03],
    ]),
    qTrack('upperArmL', [0, 2, 4], [
      [0.04, 0, 0.14],
      [-0.02, 0, 0.17],
      [0.04, 0, 0.14],
    ]),
    qTrack('upperArmR', [0, 2, 4], [
      [-0.02, 0, -0.14],
      [0.04, 0, -0.17],
      [-0.02, 0, -0.14],
    ]),
    qTrack('forearmL', [0, 2, 4], [
      [-0.22, 0, 0],
      [-0.28, 0, 0],
      [-0.22, 0, 0],
    ]),
    qTrack('forearmR', [0, 2, 4], [
      [-0.25, 0, 0],
      [-0.19, 0, 0],
      [-0.25, 0, 0],
    ]),
  ]);

  // 2. Cheerful customer greeting wave (2.4s)
  const wave = new THREE.AnimationClip('wave', 2.4, [
    qTrack('chest', [0, 0.6, 1.8, 2.4], [
      [0, 0, 0],
      [-0.03, -0.06, -0.04],
      [-0.03, -0.04, -0.03],
      [0, 0, 0],
    ]),
    qTrack('head', [0, 0.6, 1.8, 2.4], [
      [0, 0, 0],
      [-0.03, 0.05, 0.07],
      [-0.03, -0.02, 0.05],
      [0, 0, 0],
    ]),
    qTrack('upperArmR', [0, 0.45, 1.85, 2.4], [
      [0, 0, -0.15],
      [-0.35, 0, -1.35],
      [-0.35, 0, -1.35],
      [0, 0, -0.15],
    ]),
    qTrack('forearmR', [0, 0.45, 0.85, 1.25, 1.65, 2.4], [
      [-0.22, 0, 0],
      [-0.85, 0, -0.2],
      [-0.55, 0, 0.25],
      [-0.9, 0, -0.25],
      [-0.55, 0, 0.2],
      [-0.22, 0, 0],
    ]),
    qTrack('upperArmL', [0, 1.2, 2.4], [
      [0.03, 0, 0.16],
      [-0.03, 0, 0.2],
      [0.03, 0, 0.16],
    ]),
  ]);

  // 3. Celebratory spin + joy cheer for Result screen (3.6s loop)
  const celebrate = new THREE.AnimationClip('celebrate', 3.6, [
    new THREE.VectorKeyframeTrack(`${bones.hips.name}.position`, [0, 0.45, 0.9, 1.8, 2.7, 3.6], [
      0, 0.68, 0,
      0, 0.72, 0,
      0, 0.68, 0,
      0, 0.71, 0,
      0, 0.68, 0,
      0, 0.68, 0,
    ]),
    qTrack('hips', [0, 0.9, 1.8, 2.7, 3.6], [
      [0, 0, 0],
      [0, Math.PI * 0.5, 0.03],
      [0, Math.PI, 0],
      [0, Math.PI * 1.5, -0.03],
      [0, Math.PI * 2, 0],
    ]),
    qTrack('upperArmL', [0, 0.9, 1.8, 2.7, 3.6], [
      [-0.15, 0, 0.45],
      [-0.35, 0, 0.85],
      [-0.2, 0, 0.5],
      [-0.38, 0, 0.88],
      [-0.15, 0, 0.45],
    ]),
    qTrack('upperArmR', [0, 0.9, 1.8, 2.7, 3.6], [
      [-0.15, 0, -0.45],
      [-0.38, 0, -0.88],
      [-0.2, 0, -0.5],
      [-0.35, 0, -0.85],
      [-0.15, 0, -0.45],
    ]),
    qTrack('forearmL', [0, 1.8, 3.6], [
      [-0.55, 0, 0],
      [-0.75, 0, 0],
      [-0.55, 0, 0],
    ]),
    qTrack('forearmR', [0, 1.8, 3.6], [
      [-0.55, 0, 0],
      [-0.75, 0, 0],
      [-0.55, 0, 0],
    ]),
    qTrack('head', [0, 1.8, 3.6], [
      [-0.04, 0, -0.04],
      [-0.06, 0, 0.04],
      [-0.04, 0, -0.04],
    ]),
  ]);

  return { idle, wave, celebrate };
}

export function createCharacterRig3D(radialSegments = 24): CharacterRig3DHandle {
  const root = new THREE.Group();
  root.name = 'CharacterRoot';

  // --- 1. Build 17-Bone Skeletal Hierarchy ---
  const hips = new THREE.Bone();
  hips.name = 'hips';
  hips.position.set(0, 0.68, 0);

  const spine = new THREE.Bone();
  spine.name = 'spine';
  spine.position.set(0, 0.16, 0);

  const chest = new THREE.Bone();
  chest.name = 'chest';
  chest.position.set(0, 0.16, 0);

  const neck = new THREE.Bone();
  neck.name = 'neck';
  neck.position.set(0, 0.14, 0);

  const head = new THREE.Bone();
  head.name = 'head';
  head.position.set(0, 0.21, 0.008);

  const upperArmL = new THREE.Bone();
  upperArmL.name = 'upperArmL';
  upperArmL.position.set(0.145, 0.08, 0);
  const forearmL = new THREE.Bone();
  forearmL.name = 'forearmL';
  forearmL.position.set(0, -0.22, 0);
  const handL = new THREE.Bone();
  handL.name = 'handL';
  handL.position.set(0, -0.2, 0);

  const upperArmR = new THREE.Bone();
  upperArmR.name = 'upperArmR';
  upperArmR.position.set(-0.145, 0.08, 0);
  const forearmR = new THREE.Bone();
  forearmR.name = 'forearmR';
  forearmR.position.set(0, -0.22, 0);
  const handR = new THREE.Bone();
  handR.name = 'handR';
  handR.position.set(0, -0.2, 0);

  const thighL = new THREE.Bone();
  thighL.name = 'thighL';
  thighL.position.set(0.068, -0.02, 0);
  const shinL = new THREE.Bone();
  shinL.name = 'shinL';
  shinL.position.set(0, -0.31, 0);
  const footL = new THREE.Bone();
  footL.name = 'footL';
  footL.position.set(0, -0.265, 0);

  const thighR = new THREE.Bone();
  thighR.name = 'thighR';
  thighR.position.set(-0.068, -0.02, 0);
  const shinR = new THREE.Bone();
  shinR.name = 'shinR';
  shinR.position.set(0, -0.31, 0);
  const footR = new THREE.Bone();
  footR.name = 'footR';
  footR.position.set(0, -0.265, 0);

  hips.add(spine);
  spine.add(chest);
  chest.add(neck);
  neck.add(head);

  chest.add(upperArmL);
  upperArmL.add(forearmL);
  forearmL.add(handL);

  chest.add(upperArmR);
  upperArmR.add(forearmR);
  forearmR.add(handR);

  hips.add(thighL);
  thighL.add(shinL);
  shinL.add(footL);

  hips.add(thighR);
  thighR.add(shinR);
  shinR.add(footR);

  root.add(hips);

  const boneList = [
    hips, // 0
    spine, // 1
    chest, // 2
    neck, // 3
    head, // 4
    upperArmL, // 5
    forearmL, // 6
    handL, // 7
    upperArmR, // 8
    forearmR, // 9
    handR, // 10
    thighL, // 11
    shinL, // 12
    footL, // 13
    thighR, // 14
    shinR, // 15
    footR, // 16
  ];

  const bonesMap: RigBonesMap = {
    hips,
    spine,
    chest,
    neck,
    head,
    upperArmL,
    forearmL,
    handL,
    upperArmR,
    forearmR,
    handR,
    thighL,
    shinL,
    footL,
    thighR,
    shinR,
    footR,
  };

  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(boneList);

  // --- 2. Materials (Dynamic Skin, Modest Under-Tights, Head Face Skin, Irises) ---
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: '#A96948',
    roughness: 0.48,
    metalness: 0.0,
    sheen: 0.3,
    sheenColor: new THREE.Color('#FFD9C2'),
    sheenRoughness: 0.75,
  });

  const modestBodyMat = new THREE.MeshStandardMaterial({
    color: '#F6ECD9',
    roughness: 0.78,
    metalness: 0.0,
  });

  const headSkinMat = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    roughness: 0.45,
    metalness: 0.0,
    sheen: 0.28,
    sheenColor: new THREE.Color('#FFE0CE'),
    sheenRoughness: 0.7,
  });

  const eyeIrisMatL = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.25,
    metalness: 0.02,
  });
  const eyeIrisMatR = eyeIrisMatL.clone();

  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });

  const lashMat = new THREE.MeshStandardMaterial({
    color: '#2C1B38',
    roughness: 0.45,
  });
  const browMat = new THREE.MeshStandardMaterial({
    color: '#4E302C',
    roughness: 0.6,
  });
  const lipMat = new THREE.MeshPhysicalMaterial({
    color: '#D97B85',
    roughness: 0.28,
    clearcoat: 0.35,
  });

  // --- 3. Skinned Anatomical Body Meshes (Non-Primitive Lofted Contours) ---
  // Torso (hips -> waist -> chest -> shoulders -> neck)
  const torsoGeo = buildLoftedSkinnedMeshGeometry(
    [
      { center: [0, 0.66, 0], rx: 0.105, rz: 0.076, bones: [{ index: 0, weight: 1 }] },
      { center: [0, 0.75, 0], rx: 0.095, rz: 0.071, bones: [{ index: 0, weight: 0.5 }, { index: 1, weight: 0.5 }] },
      { center: [0, 0.85, 0], rx: 0.078, rz: 0.06, bones: [{ index: 1, weight: 0.8 }, { index: 2, weight: 0.2 }] },
      { center: [0, 0.99, 0.004], rx: 0.101, rz: 0.07, frontPush: 0.016, bones: [{ index: 2, weight: 1 }] },
      { center: [0, 1.085, 0], rx: 0.112, rz: 0.064, bones: [{ index: 2, weight: 1 }] },
      { center: [0, 1.135, 0], rx: 0.056, rz: 0.05, bones: [{ index: 2, weight: 0.3 }, { index: 3, weight: 0.7 }] },
      { center: [0, 1.24, 0.005], rx: 0.044, rz: 0.043, bones: [{ index: 3, weight: 1 }] },
    ],
    radialSegments,
  );
  // Modest torso undergarment for upper torso, skin for neck via split geometry:
  const neckGeo = buildLoftedSkinnedMeshGeometry(
    [
      { center: [0, 1.115, 0], rx: 0.054, rz: 0.048, bones: [{ index: 2, weight: 0.3 }, { index: 3, weight: 0.7 }] },
      { center: [0, 1.245, 0.005], rx: 0.043, rz: 0.042, bones: [{ index: 3, weight: 0.7 }, { index: 4, weight: 0.3 }] },
      { center: [0, 1.28, 0.006], rx: 0.04, rz: 0.04, bones: [{ index: 4, weight: 1 }] },
    ],
    Math.max(16, radialSegments - 4),
  );

  const torsoMesh = new THREE.SkinnedMesh(torsoGeo, modestBodyMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoMesh.bind(skeleton);
  root.add(torsoMesh);

  const neckMesh = new THREE.SkinnedMesh(neckGeo, skinMat);
  neckMesh.castShadow = true;
  neckMesh.bind(skeleton);
  root.add(neckMesh);

  // Arms (Left & Right skinned seamless arm loft)
  const buildArm = (sign: 1 | -1, upperIdx: number, foreIdx: number, handIdx: number) => {
    const sx = sign * 0.145;
    const armGeo = buildLoftedSkinnedMeshGeometry(
      [
        { center: [sx, 1.08, 0], rx: 0.036, rz: 0.036, bones: [{ index: 2, weight: 0.4 }, { index: upperIdx, weight: 0.6 }] },
        { center: [sx, 0.96, 0], rx: 0.032, rz: 0.031, bones: [{ index: upperIdx, weight: 1 }] },
        { center: [sx, 0.86, -0.002], rx: 0.028, rz: 0.027, bones: [{ index: upperIdx, weight: 0.5 }, { index: foreIdx, weight: 0.5 }] },
        { center: [sx, 0.76, 0.002], rx: 0.027, rz: 0.026, bones: [{ index: foreIdx, weight: 1 }] },
        { center: [sx, 0.665, 0.004], rx: 0.021, rz: 0.019, bones: [{ index: foreIdx, weight: 0.6 }, { index: handIdx, weight: 0.4 }] },
      ],
      Math.max(14, radialSegments - 6),
    );
    const armMesh = new THREE.SkinnedMesh(armGeo, skinMat);
    armMesh.castShadow = true;
    armMesh.bind(skeleton);
    root.add(armMesh);
  };
  buildArm(1, 5, 6, 7);
  buildArm(-1, 8, 9, 10);

  // Articulated Hands with Palm + 5 Fingers
  handL.add(createArticulatedHand(skinMat, 1));
  handR.add(createArticulatedHand(skinMat, -1));

  // Legs (Left & Right skinned contoured thigh -> knee -> calf -> ankle)
  const buildLeg = (sign: 1 | -1, thighIdx: number, shinIdx: number, footIdx: number) => {
    const lx = sign * 0.068;
    const legGeo = buildLoftedSkinnedMeshGeometry(
      [
        { center: [lx, 0.66, 0], rx: 0.056, rz: 0.056, bones: [{ index: thighIdx, weight: 1 }] },
        { center: [lx, 0.51, 0.004], rx: 0.049, rz: 0.05, bones: [{ index: thighIdx, weight: 1 }] },
        { center: [lx, 0.36, 0.006], rx: 0.039, rz: 0.04, bones: [{ index: thighIdx, weight: 0.5 }, { index: shinIdx, weight: 0.5 }] },
        { center: [lx, 0.25, -0.005], rx: 0.043, rz: 0.046, bones: [{ index: shinIdx, weight: 1 }] },
        { center: [lx, 0.095, 0], rx: 0.028, rz: 0.028, bones: [{ index: shinIdx, weight: 0.7 }, { index: footIdx, weight: 0.3 }] },
      ],
      Math.max(16, radialSegments - 4),
    );
    const legMesh = new THREE.SkinnedMesh(legGeo, skinMat);
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;
    legMesh.bind(skeleton);
    root.add(legMesh);
  };
  buildLeg(1, 11, 12, 13);
  buildLeg(-1, 14, 15, 16);

  // --- 4. Detailed Sculpted Head + Expressive Eyes + Eyelashes + Brows + Lips + Ears ---
  const headGroup = new THREE.Group();
  const craniumGeo = buildSculptedHeadGeometry(Math.max(24, radialSegments + 4), 22);
  const craniumMesh = new THREE.Mesh(craniumGeo, headSkinMat);
  craniumMesh.castShadow = true;
  craniumMesh.receiveShadow = true;
  headGroup.add(craniumMesh);

  // Sculpted Ears
  for (const side of [-1, 1]) {
    const earGeo = new THREE.SphereGeometry(0.024, 12, 10);
    earGeo.scale(0.45, 1.05, 0.75);
    const earMesh = new THREE.Mesh(earGeo, skinMat);
    earMesh.position.set(side * 0.125, -0.006, 0.002);
    earMesh.rotation.z = side * -0.15;
    headGroup.add(earMesh);
  }

  // Expressive Eyes (Iris + Cornea + Eyelids + Sweeping 3D Eyelashes + Brows)
  const eyelidPivotL = new THREE.Group();
  const eyelidPivotR = new THREE.Group();
  const browGroupL = new THREE.Group();
  const browGroupR = new THREE.Group();

  const buildEye = (
    side: -1 | 1,
    irisMat: THREE.Material,
    lidPivot: THREE.Group,
    browGroup: THREE.Group,
  ) => {
    const eyeRoot = new THREE.Group();
    eyeRoot.position.set(side * 0.044, 0.006, 0.104);
    eyeRoot.rotation.y = side * 0.17;

    // Eyeball sphere rotated so front iris texture faces +Z (u=0.5 -> phi=PI or u=0.25)
    // On SphereGeometry, u=0.5 is phi=PI -> x = +r, z = 0; u=0.25 -> phi=PI/2 -> x = 0, z = +r!
    // Wait: let's map iris cleanly with a planar-curved front disc/hemisphere or UV shift!
    // A clean SphereGeometry rotated Y = -PI/2 puts u=0.5 at +Z! Let's verify:
    // At u=0.5, phi=PI -> vertex is (+r, 0, 0). Rotating Y by -PI/2 moves (+r, 0, 0) to (0, 0, +r)! Yes!
    const eyeBallGeo = new THREE.SphereGeometry(0.029, 24, 18);
    eyeBallGeo.scale(0.96, 1.08, 0.62);
    const eyeBall = new THREE.Mesh(eyeBallGeo, irisMat);
    eyeBall.rotation.y = -Math.PI / 2;
    eyeRoot.add(eyeBall);

    const corneaGeo = new THREE.SphereGeometry(0.0305, 20, 16);
    corneaGeo.scale(0.97, 1.09, 0.65);
    const cornea = new THREE.Mesh(corneaGeo, corneaMat);
    eyeRoot.add(cornea);

    // Blinking Upper Eyelid Dome
    const lidGeo = new THREE.SphereGeometry(0.0315, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.48);
    lidGeo.scale(1.0, 1.1, 0.72);
    const lidMesh = new THREE.Mesh(lidGeo, skinMat);
    lidPivot.add(lidMesh);
    lidPivot.rotation.x = -0.58; // open resting lid angle
    eyeRoot.add(lidPivot);

    // Sweeping Upper Eyelash Arc with outer dainty wing
    const lashGeo = buildTaperedStrandGeometry(
      [
        new THREE.Vector3(-side * 0.027, 0.008, 0.015),
        new THREE.Vector3(-side * 0.005, 0.025, 0.021),
        new THREE.Vector3(side * 0.022, 0.02, 0.018),
        new THREE.Vector3(side * 0.034, 0.024, 0.009),
      ],
      0.0032,
      0.0018,
      0.003,
      0.0015,
      14,
      6,
    );
    const upperLash = new THREE.Mesh(lashGeo, lashMat);
    eyeRoot.add(upperLash);

    // Subtle Lower Lash Shadow Line
    const lowerLashGeo = buildTaperedStrandGeometry(
      [
        new THREE.Vector3(-side * 0.018, -0.022, 0.016),
        new THREE.Vector3(0, -0.026, 0.019),
        new THREE.Vector3(side * 0.02, -0.02, 0.015),
      ],
      0.0014,
      0.0012,
      0.0014,
      0.0012,
      10,
      5,
    );
    eyeRoot.add(new THREE.Mesh(lowerLashGeo, lashMat));

    headGroup.add(eyeRoot);

    // Sculpted Eyebrow above socket
    const browGeo = buildTaperedStrandGeometry(
      [
        new THREE.Vector3(-side * 0.022, 0, 0),
        new THREE.Vector3(0, 0.0055, 0.002),
        new THREE.Vector3(side * 0.024, -0.002, -0.004),
      ],
      0.0034,
      0.0018,
      0.0028,
      0.0016,
      10,
      6,
    );
    const browMesh = new THREE.Mesh(browGeo, browMat);
    browGroup.add(browMesh);
    browGroup.position.set(side * 0.044, 0.052, 0.118);
    browGroup.rotation.y = side * 0.16;
    headGroup.add(browGroup);
  };

  buildEye(1, eyeIrisMatL, eyelidPivotL, browGroupL);
  buildEye(-1, eyeIrisMatR, eyelidPivotR, browGroupR);

  // Sculpted Smiling Mouth / Lips (dynamically adjusted per expression)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.056, 0.114);
  const smileGeo = buildTaperedStrandGeometry(
    [
      new THREE.Vector3(-0.017, 0.004, -0.004),
      new THREE.Vector3(-0.007, -0.001, 0.002),
      new THREE.Vector3(0, -0.002, 0.003),
      new THREE.Vector3(0.007, -0.001, 0.002),
      new THREE.Vector3(0.017, 0.004, -0.004),
    ],
    0.0022,
    0.0022,
    0.0025,
    0.0025,
    14,
    6,
  );
  const smileMesh = new THREE.Mesh(smileGeo, lipMat);
  mouthGroup.add(smileMesh);
  headGroup.add(mouthGroup);

  head.add(headGroup);

  // --- 5. Wardrobe Attachment & Skeletal Animation Mixer ---
  const wardrobe = createWardrobeAttachmentManager(bonesMap, skeleton);
  const clips = buildCharacterAnimationClips(bonesMap);
  const mixer = new THREE.AnimationMixer(root);

  const actions: Record<AnimationMood, THREE.AnimationAction> = {
    idle: mixer.clipAction(clips.idle),
    wave: mixer.clipAction(clips.wave),
    celebrate: mixer.clipAction(clips.celebrate),
  };
  actions.wave.setLoop(THREE.LoopOnce, 1);
  actions.wave.clampWhenFinished = false;
  actions.idle.play();

  let currentMood: AnimationMood = 'idle';
  let currentExpression: Expression = 'smile';
  let blinkTimer = 1.6;
  let blinkPhase = 0;

  mixer.addEventListener('finished', (e) => {
    if (e.action === actions.wave) {
      actions.wave.fadeOut(0.35);
      actions.idle.reset().fadeIn(0.35).play();
      currentMood = 'idle';
    }
  });

  const applyRecipe = (
    recipe: OutfitRecipe,
    expression: Expression,
    mood: AnimationMood,
    textureSize: number,
    maxAnisotropy: number,
  ) => {
    const customer = CUSTOMERS_BY_ID[recipe.customerId] ?? CUSTOMERS_BY_ID.mira;
    const hairColors: Record<string, string> = {
      mira: '#4E302C',
      pip: '#9C4828',
      nia: '#2B1B36',
    };

    skinMat.color.set(customer.skinTone);
    browMat.color.set(hairColors[customer.id] ?? '#4E302C');

    const irisTex = getEyeIrisTexture(customer.id, maxAnisotropy);
    eyeIrisMatL.map = irisTex;
    eyeIrisMatL.needsUpdate = true;
    eyeIrisMatR.map = irisTex;
    eyeIrisMatR.needsUpdate = true;

    const faceTex = getFaceSkinTexture(
      customer.id,
      customer.skinTone,
      recipe.paintId,
      maxAnisotropy,
    );
    headSkinMat.map = faceTex;
    headSkinMat.needsUpdate = true;

    currentExpression = expression;
    // Adjust mouth & brow curvature cleanly per expression
    if (expression === 'delighted') {
      mouthGroup.scale.set(1.22, 1.35, 1);
      browGroupL.position.y = 0.056;
      browGroupR.position.y = 0.056;
    } else if (expression === 'curious') {
      mouthGroup.scale.set(0.85, 0.9, 1);
      browGroupL.position.y = 0.057;
      browGroupR.position.y = 0.05;
    } else {
      mouthGroup.scale.set(1, 1, 1);
      browGroupL.position.y = 0.052;
      browGroupR.position.y = 0.052;
    }

    // Attach clothes, shoes, hair, accessories
    wardrobe.update(recipe, textureSize, maxAnisotropy);

    // Trigger mood clip transition if changed
    if (mood !== currentMood) {
      const prevAction = actions[currentMood];
      const nextAction = actions[mood];
      nextAction.reset().fadeIn(0.35).play();
      prevAction.fadeOut(0.35);
      currentMood = mood;
    }
  };

  const update = (delta: number, elapsed: number, reducedMotion: boolean) => {
    if (reducedMotion) {
      mixer.setTime(0);
      eyelidPivotL.rotation.x = -0.58;
      eyelidPivotR.rotation.x = -0.58;
      wardrobe.setSkirtSway(0, 0);
      return;
    }

    mixer.update(delta);
    wardrobe.setSkirtSway(elapsed, currentMood === 'celebrate' ? 2.2 : 1.0);

    // Natural eye blink cycle
    blinkTimer -= delta;
    if (blinkTimer <= 0 && blinkPhase === 0) {
      blinkPhase = 0.001;
    }
    if (blinkPhase > 0) {
      blinkPhase += delta * 5.8; // quick ~0.18s blink
      const blinkCurve = Math.sin(Math.min(1, blinkPhase) * Math.PI);
      const baseOpen = currentExpression === 'delighted' ? -0.52 : -0.58;
      const lidAngle = THREE.MathUtils.lerp(baseOpen, 0.24, blinkCurve);
      eyelidPivotL.rotation.x = lidAngle;
      eyelidPivotR.rotation.x = lidAngle;
      if (blinkPhase >= 1) {
        blinkPhase = 0;
        blinkTimer = 2.4 + (Math.sin(elapsed * 3.7) * 0.5 + 0.5) * 2.2;
      }
    }
  };

  const dispose = () => {
    wardrobe.dispose();
    mixer.stopAllAction();
    root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      m.geometry?.dispose?.();
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material.dispose();
      }
    });
  };

  return {
    root,
    applyRecipe,
    update,
    dispose,
  };
}
