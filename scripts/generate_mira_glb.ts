import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { WARDROBE_ITEMS } from '../src/game/content';
import {
  buildLoftedSkinnedMeshGeometry,
  buildPleatedSkirtGeometry,
  buildSculptedHeadGeometry,
  buildTaperedStrandGeometry,
} from '../src/three/geometryUtils';

// Minimal Node.js Blob / FileReader polyfill for GLTFExporter binary mode
if (typeof (globalThis as Record<string, unknown>).FileReader === 'undefined') {
  (globalThis as Record<string, unknown>).FileReader = class NodeFileReader {
    result: ArrayBuffer | string | null = null;
    onloadend: (() => void) | null = null;
    onload: (() => void) | null = null;
    onerror: ((err: unknown) => void) | null = null;

    readAsArrayBuffer(blob: Blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          this.result = buf;
          this.onload?.();
          this.onloadend?.();
        })
        .catch((err) => {
          this.onerror?.(err);
        });
    }

    readAsDataURL(blob: Blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          const b64 = Buffer.from(buf).toString('base64');
          const mime = blob.type || 'application/octet-stream';
          this.result = `data:${mime};base64,${b64}`;
          this.onload?.();
          this.onloadend?.();
        })
        .catch((err) => {
          this.onerror?.(err);
        });
    }
  };
}

function createStarShape(outerR: number, innerR: number, points = 4): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createCrescentShape(outerR: number, innerR: number): THREE.Shape {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, Math.PI * 0.3, Math.PI * 1.7, false);
  shape.absarc(outerR * 0.36, 0, innerR, Math.PI * 1.65, Math.PI * 0.35, true);
  shape.closePath();
  return shape;
}

function createHeartPetalShape(scale = 1): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -0.015 * scale);
  s.quadraticCurveTo(0.025 * scale, 0.005 * scale, 0.015 * scale, 0.028 * scale);
  s.quadraticCurveTo(0, 0.036 * scale, 0, 0.02 * scale);
  s.quadraticCurveTo(0, 0.036 * scale, -0.015 * scale, 0.028 * scale);
  s.quadraticCurveTo(-0.025 * scale, 0.005 * scale, 0, -0.015 * scale);
  return s;
}

function tagRole(obj: THREE.Object3D, role: 'primary' | 'accent' | 'hair' | 'hairShadow' | 'fixed') {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.userData.role = role;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
}

function createArticulatedHand(skinMat: THREE.Material, side: 1 | -1): THREE.Group {
  const hand = new THREE.Group();
  const palmShape = new THREE.Shape();
  palmShape.moveTo(-0.013, 0);
  palmShape.quadraticCurveTo(0.013, 0, 0.014, -0.02);
  palmShape.quadraticCurveTo(0.012, -0.042, 0, -0.045);
  palmShape.quadraticCurveTo(-0.012, -0.042, -0.014, -0.02);
  palmShape.closePath();

  const palmGeo = new THREE.ExtrudeGeometry(palmShape, {
    depth: 0.009,
    bevelEnabled: true,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    bevelSegments: 2,
  });
  palmGeo.translate(0, 0, -0.0045);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  hand.add(palm);

  const fingers = [
    { x: -side * 0.014, y: -0.018, z: 0.009, len: 0.026, r: 0.0036, rotZ: -side * 0.52, rotX: 0.28 },
    { x: -side * 0.01, y: -0.042, z: 0.002, len: 0.034, r: 0.0032, rotZ: -side * 0.06, rotX: 0.24 },
    { x: -side * 0.002, y: -0.045, z: 0.002, len: 0.038, r: 0.0033, rotZ: 0, rotX: 0.27 },
    { x: side * 0.006, y: -0.043, z: 0.002, len: 0.034, r: 0.0031, rotZ: side * 0.05, rotX: 0.31 },
    { x: side * 0.012, y: -0.039, z: 0.001, len: 0.028, r: 0.0028, rotZ: side * 0.12, rotX: 0.35 },
  ];

  for (const f of fingers) {
    const fingerGeo = buildTaperedStrandGeometry(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -f.len * 0.55, f.len * 0.12),
        new THREE.Vector3(0, -f.len, f.len * 0.3),
      ],
      f.r,
      f.r * 0.65,
      f.r,
      f.r * 0.65,
      5,
      5,
    );
    const fingerMesh = new THREE.Mesh(fingerGeo, skinMat);
    fingerMesh.position.set(f.x, f.y, f.z);
    fingerMesh.rotation.set(f.rotX, 0, f.rotZ);
    hand.add(fingerMesh);
  }
  return hand;
}

async function generateMiraOptGLB(): Promise<void> {
  const root = new THREE.Group();
  root.name = 'CharacterRoot';

  // --- 17-Bone Slender Storybook Skeleton (~1.66m total height, ~6.8 heads tall) ---
  const hips = new THREE.Bone();
  hips.name = 'hips';
  hips.position.set(0, 0.86, 0);

  const spine = new THREE.Bone();
  spine.name = 'spine';
  spine.position.set(0, 0.15, 0);

  const chest = new THREE.Bone();
  chest.name = 'chest';
  chest.position.set(0, 0.16, 0);

  const neck = new THREE.Bone();
  neck.name = 'neck';
  neck.position.set(0, 0.15, 0);

  const head = new THREE.Bone();
  head.name = 'head';
  head.position.set(0, 0.185, 0.006);

  const upperArmL = new THREE.Bone();
  upperArmL.name = 'upperArmL';
  upperArmL.position.set(0.118, 0.095, 0);
  const forearmL = new THREE.Bone();
  forearmL.name = 'forearmL';
  forearmL.position.set(0, -0.24, 0);
  const handL = new THREE.Bone();
  handL.name = 'handL';
  handL.position.set(0, -0.22, 0);

  const upperArmR = new THREE.Bone();
  upperArmR.name = 'upperArmR';
  upperArmR.position.set(-0.118, 0.095, 0);
  const forearmR = new THREE.Bone();
  forearmR.name = 'forearmR';
  forearmR.position.set(0, -0.24, 0);
  const handR = new THREE.Bone();
  handR.name = 'handR';
  handR.position.set(0, -0.22, 0);

  const thighL = new THREE.Bone();
  thighL.name = 'thighL';
  thighL.position.set(0.056, -0.02, 0);
  const shinL = new THREE.Bone();
  shinL.name = 'shinL';
  shinL.position.set(0, -0.4, 0);
  const footL = new THREE.Bone();
  footL.name = 'footL';
  footL.position.set(0, -0.37, 0);

  const thighR = new THREE.Bone();
  thighR.name = 'thighR';
  thighR.position.set(-0.056, -0.02, 0);
  const shinR = new THREE.Bone();
  shinR.name = 'shinR';
  shinR.position.set(0, -0.4, 0);
  const footR = new THREE.Bone();
  footR.name = 'footR';
  footR.position.set(0, -0.37, 0);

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

  const bones = [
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
  ];
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);

  // --- Shared Base Materials ---
  const skinMat = new THREE.MeshStandardMaterial({
    name: 'SkinMat',
    color: '#A96948',
    roughness: 0.48,
    metalness: 0.0,
  });
  const modestBodyMat = new THREE.MeshStandardMaterial({
    name: 'ModestBodyMat',
    color: '#F6ECD9',
    roughness: 0.78,
  });
  const headSkinMat = new THREE.MeshStandardMaterial({
    name: 'HeadSkinMat',
    color: '#FFFFFF',
    roughness: 0.45,
  });
  const irisMatL = new THREE.MeshStandardMaterial({
    name: 'EyeIrisMatL',
    color: '#FFFFFF',
    roughness: 0.25,
  });
  const irisMatR = new THREE.MeshStandardMaterial({
    name: 'EyeIrisMatR',
    color: '#FFFFFF',
    roughness: 0.25,
  });
  const corneaMat = new THREE.MeshPhysicalMaterial({
    name: 'CorneaMat',
    color: '#FFFFFF',
    roughness: 0.04,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.16,
  });
  const lashMat = new THREE.MeshStandardMaterial({ name: 'LashMat', color: '#2C1B38', roughness: 0.45 });
  const browMat = new THREE.MeshStandardMaterial({ name: 'BrowMat', color: '#4E302C', roughness: 0.6 });
  const lipMat = new THREE.MeshStandardMaterial({ name: 'LipMat', color: '#D97B85', roughness: 0.28 });

  // --- Skinned Slender Body ---
  const torsoGeo = buildLoftedSkinnedMeshGeometry(
    [
      { center: [0, 0.84, 0], rx: 0.088, rz: 0.064, bones: [{ index: 0, weight: 1 }] },
      { center: [0, 0.94, 0], rx: 0.076, rz: 0.058, bones: [{ index: 0, weight: 0.45 }, { index: 1, weight: 0.55 }] },
      { center: [0, 1.03, 0], rx: 0.064, rz: 0.049, bones: [{ index: 1, weight: 0.8 }, { index: 2, weight: 0.2 }] },
      { center: [0, 1.18, 0.004], rx: 0.086, rz: 0.06, frontPush: 0.014, bones: [{ index: 2, weight: 1 }] },
      { center: [0, 1.275, 0], rx: 0.092, rz: 0.052, bones: [{ index: 2, weight: 1 }] },
      { center: [0, 1.32, 0], rx: 0.042, rz: 0.038, bones: [{ index: 2, weight: 0.3 }, { index: 3, weight: 0.7 }] },
      { center: [0, 1.42, 0.004], rx: 0.032, rz: 0.032, bones: [{ index: 3, weight: 1 }] },
    ],
    20,
  );
  const torsoMesh = new THREE.SkinnedMesh(torsoGeo, modestBodyMat);
  torsoMesh.name = 'Body_Torso';
  torsoMesh.bind(skeleton);
  root.add(torsoMesh);

  const neckGeo = buildLoftedSkinnedMeshGeometry(
    [
      { center: [0, 1.305, 0], rx: 0.041, rz: 0.038, bones: [{ index: 2, weight: 0.3 }, { index: 3, weight: 0.7 }] },
      { center: [0, 1.42, 0.004], rx: 0.032, rz: 0.032, bones: [{ index: 3, weight: 0.7 }, { index: 4, weight: 0.3 }] },
      { center: [0, 1.46, 0.005], rx: 0.03, rz: 0.03, bones: [{ index: 4, weight: 1 }] },
    ],
    14,
  );
  const neckMesh = new THREE.SkinnedMesh(neckGeo, skinMat);
  neckMesh.name = 'Body_Neck';
  neckMesh.bind(skeleton);
  root.add(neckMesh);

  for (const [name, sign, upperIdx, foreIdx, handIdx] of [
    ['Body_ArmL', 1, 5, 6, 7],
    ['Body_ArmR', -1, 8, 9, 10],
  ] as const) {
    const sx = sign * 0.118;
    const armGeo = buildLoftedSkinnedMeshGeometry(
      [
        { center: [sx, 1.265, 0], rx: 0.026, rz: 0.026, bones: [{ index: 2, weight: 0.4 }, { index: upperIdx, weight: 0.6 }] },
        { center: [sx, 1.14, 0], rx: 0.023, rz: 0.023, bones: [{ index: upperIdx, weight: 1 }] },
        { center: [sx, 1.025, -0.002], rx: 0.02, rz: 0.02, bones: [{ index: upperIdx, weight: 0.5 }, { index: foreIdx, weight: 0.5 }] },
        { center: [sx, 0.91, 0.002], rx: 0.019, rz: 0.018, bones: [{ index: foreIdx, weight: 1 }] },
        { center: [sx, 0.805, 0.003], rx: 0.015, rz: 0.014, bones: [{ index: foreIdx, weight: 0.6 }, { index: handIdx, weight: 0.4 }] },
      ],
      14,
    );
    const armMesh = new THREE.SkinnedMesh(armGeo, skinMat);
    armMesh.name = name;
    armMesh.bind(skeleton);
    root.add(armMesh);
  }

  const hL = createArticulatedHand(skinMat, 1);
  hL.name = 'Body_HandL';
  handL.add(hL);
  const hR = createArticulatedHand(skinMat, -1);
  hR.name = 'Body_HandR';
  handR.add(hR);

  for (const [name, sign, thighIdx, shinIdx, footIdx] of [
    ['Body_LegL', 1, 11, 12, 13],
    ['Body_LegR', -1, 14, 15, 16],
  ] as const) {
    const lx = sign * 0.056;
    const legGeo = buildLoftedSkinnedMeshGeometry(
      [
        { center: [lx, 0.84, 0], rx: 0.045, rz: 0.045, bones: [{ index: thighIdx, weight: 1 }] },
        { center: [lx, 0.65, 0.003], rx: 0.039, rz: 0.04, bones: [{ index: thighIdx, weight: 1 }] },
        { center: [lx, 0.45, 0.005], rx: 0.031, rz: 0.032, bones: [{ index: thighIdx, weight: 0.5 }, { index: shinIdx, weight: 0.5 }] },
        { center: [lx, 0.31, -0.004], rx: 0.034, rz: 0.036, bones: [{ index: shinIdx, weight: 1 }] },
        { center: [lx, 0.1, 0], rx: 0.022, rz: 0.022, bones: [{ index: shinIdx, weight: 0.7 }, { index: footIdx, weight: 0.3 }] },
      ],
      14,
    );
    const legMesh = new THREE.SkinnedMesh(legGeo, skinMat);
    legMesh.name = name;
    legMesh.bind(skeleton);
    root.add(legMesh);
  }

  // --- Sculpted Head + Expressive Pixar/Storybook Eyes/Lashes/Brows/Lips ---
  const headGroup = new THREE.Group();
  headGroup.name = 'Head_Group';

  const craniumMesh = new THREE.Mesh(buildSculptedHeadGeometry(28, 20), headSkinMat);
  craniumMesh.name = 'Head_Cranium';
  headGroup.add(craniumMesh);

  for (const side of [-1, 1] as const) {
    const earGeo = new THREE.SphereGeometry(0.019, 10, 8);
    earGeo.scale(0.42, 1.05, 0.72);
    const earMesh = new THREE.Mesh(earGeo, skinMat);
    earMesh.name = side === 1 ? 'Head_EarL' : 'Head_EarR';
    earMesh.position.set(side * 0.102, -0.004, 0.002);
    earMesh.rotation.z = side * -0.15;
    headGroup.add(earMesh);

    const eyeRoot = new THREE.Group();
    eyeRoot.position.set(side * 0.036, 0.006, 0.087);
    eyeRoot.rotation.y = side * 0.16;

    const eyeBallGeo = new THREE.SphereGeometry(0.0255, 18, 14);
    eyeBallGeo.scale(1.04, 1.12, 0.6);
    const eyeBall = new THREE.Mesh(eyeBallGeo, side === 1 ? irisMatL : irisMatR);
    eyeBall.name = side === 1 ? 'Head_EyeL' : 'Head_EyeR';
    eyeBall.rotation.y = -Math.PI / 2;
    eyeRoot.add(eyeBall);

    const corneaGeo = new THREE.SphereGeometry(0.0268, 14, 12);
    corneaGeo.scale(1.05, 1.13, 0.62);
    eyeRoot.add(new THREE.Mesh(corneaGeo, corneaMat));

    const lidPivot = new THREE.Group();
    lidPivot.name = side === 1 ? 'Head_LidL' : 'Head_LidR';
    const lidGeo = new THREE.SphereGeometry(0.0276, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48);
    lidGeo.scale(1.06, 1.13, 0.7);
    lidPivot.add(new THREE.Mesh(lidGeo, skinMat));
    lidPivot.rotation.x = -0.58;
    eyeRoot.add(lidPivot);

    const lashGeo = buildTaperedStrandGeometry(
      [
        new THREE.Vector3(-side * 0.024, 0.008, 0.013),
        new THREE.Vector3(-side * 0.004, 0.022, 0.018),
        new THREE.Vector3(side * 0.019, 0.018, 0.015),
        new THREE.Vector3(side * 0.031, 0.022, 0.008),
      ],
      0.003,
      0.0016,
      0.0028,
      0.0014,
      10,
      5,
    );
    eyeRoot.add(new THREE.Mesh(lashGeo, lashMat));

    const lowerLashGeo = buildTaperedStrandGeometry(
      [
        new THREE.Vector3(-side * 0.015, -0.019, 0.014),
        new THREE.Vector3(0, -0.022, 0.016),
        new THREE.Vector3(side * 0.017, -0.017, 0.013),
      ],
      0.0012,
      0.001,
      0.0012,
      0.001,
      8,
      4,
    );
    eyeRoot.add(new THREE.Mesh(lowerLashGeo, lashMat));
    headGroup.add(eyeRoot);

    const browGroup = new THREE.Group();
    browGroup.name = side === 1 ? 'Head_BrowL' : 'Head_BrowR';
    const browGeo = buildTaperedStrandGeometry(
      [
        new THREE.Vector3(-side * 0.02, 0, 0),
        new THREE.Vector3(0, 0.005, 0.002),
        new THREE.Vector3(side * 0.022, -0.002, -0.003),
      ],
      0.0028,
      0.0016,
      0.0024,
      0.0014,
      8,
      5,
    );
    browGroup.add(new THREE.Mesh(browGeo, browMat));
    browGroup.position.set(side * 0.036, 0.044, 0.099);
    browGroup.rotation.y = side * 0.16;
    headGroup.add(browGroup);
  }

  // Soft sculpted storybook nose tip
  const noseGeo = new THREE.SphereGeometry(0.0085, 10, 8);
  noseGeo.scale(1.0, 0.82, 0.88);
  const noseMesh = new THREE.Mesh(noseGeo, skinMat);
  noseMesh.name = 'Head_Nose';
  noseMesh.position.set(0, -0.018, 0.108);
  headGroup.add(noseMesh);

  // Expressive smiling rosy lips
  const mouthGroup = new THREE.Group();
  mouthGroup.name = 'Head_Mouth';
  mouthGroup.position.set(0, -0.047, 0.095);
  const smileGeo = buildTaperedStrandGeometry(
    [
      new THREE.Vector3(-0.016, 0.004, -0.003),
      new THREE.Vector3(-0.007, -0.001, 0.002),
      new THREE.Vector3(0, -0.0025, 0.003),
      new THREE.Vector3(0.007, -0.001, 0.002),
      new THREE.Vector3(0.016, 0.004, -0.003),
    ],
    0.0022,
    0.002,
    0.0024,
    0.0022,
    10,
    5,
  );
  const upperLipGeo = buildTaperedStrandGeometry(
    [
      new THREE.Vector3(-0.013, 0.004, -0.002),
      new THREE.Vector3(-0.004, 0.0055, 0.002),
      new THREE.Vector3(0, 0.0035, 0.003),
      new THREE.Vector3(0.004, 0.0055, 0.002),
      new THREE.Vector3(0.013, 0.004, -0.002),
    ],
    0.0015,
    0.0015,
    0.0016,
    0.0016,
    10,
    4,
  );
  mouthGroup.add(new THREE.Mesh(smileGeo, lipMat), new THREE.Mesh(upperLipGeo, lipMat));
  headGroup.add(mouthGroup);
  head.add(headGroup);

  // --- Slender Fitted Bodice Geometry & Delicate Shoe Profile ---
  const bodiceGeo = buildLoftedSkinnedMeshGeometry(
    [
      { center: [0, 0.87, 0], rx: 0.094, rz: 0.068, frontPush: 0.006, bones: [{ index: 0, weight: 0.8 }, { index: 1, weight: 0.2 }] },
      { center: [0, 1.02, 0], rx: 0.072, rz: 0.055, frontPush: 0.005, bones: [{ index: 1, weight: 0.7 }, { index: 2, weight: 0.3 }] },
      { center: [0, 1.18, 0.004], rx: 0.094, rz: 0.066, frontPush: 0.016, bones: [{ index: 2, weight: 1 }] },
      { center: [0, 1.28, 0], rx: 0.098, rz: 0.058, frontPush: 0.004, bones: [{ index: 2, weight: 1 }] },
    ],
    22,
    false,
    false,
  );

  const shoeShape = new THREE.Shape();
  shoeShape.moveTo(-0.025, -0.036);
  shoeShape.quadraticCurveTo(0.025, -0.036, 0.027, 0.008);
  shoeShape.quadraticCurveTo(0.025, 0.072, 0, 0.08);
  shoeShape.quadraticCurveTo(-0.025, 0.072, -0.027, 0.008);
  shoeShape.closePath();
  const shoeSoleGeo = new THREE.ExtrudeGeometry(shoeShape, {
    depth: 0.012,
    curveSegments: 8,
    bevelEnabled: true,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    bevelSegments: 2,
  });
  shoeSoleGeo.rotateX(Math.PI / 2);

  const shoeBodyBootGeo = new THREE.ExtrudeGeometry(shoeShape, {
    depth: 0.028,
    curveSegments: 8,
    bevelEnabled: true,
    bevelSize: 0.004,
    bevelThickness: 0.006,
    bevelSegments: 2,
  });
  shoeBodyBootGeo.rotateX(Math.PI / 2);

  const shoeBodyLowGeo = new THREE.ExtrudeGeometry(shoeShape, {
    depth: 0.022,
    curveSegments: 8,
    bevelEnabled: true,
    bevelSize: 0.004,
    bevelThickness: 0.005,
    bevelSegments: 2,
  });
  shoeBodyLowGeo.rotateX(Math.PI / 2);

  const bootShaftGeo = new THREE.CylinderGeometry(0.03, 0.027, 0.13, 12);
  const bootCuffGeo = new THREE.TorusGeometry(0.031, 0.006, 6, 14);
  const sockGeo = new THREE.CylinderGeometry(0.023, 0.022, 0.045, 10);

  const creamFixedMat = new THREE.MeshStandardMaterial({ color: '#FFF8EC', roughness: 0.65 });
  const darkFixedMat = new THREE.MeshStandardMaterial({ color: '#3A2848', roughness: 0.82 });
  const goldFixedMat = new THREE.MeshStandardMaterial({ color: '#F5C76B', roughness: 0.28, metalness: 0.45 });

  const clothesItems = WARDROBE_ITEMS.filter((i) => i.category === 'clothes');
  for (const item of clothesItems) {
    const id = item.id;
    const defaultPal = item.palettes?.[0] ?? { primary: '#2B5B84', accent: '#F5C76B' };

    const primaryMat = new THREE.MeshStandardMaterial({
      name: `ClothPrimary_${id}`,
      color: defaultPal.primary,
      roughness: id === 'outfit-raincoat' ? 0.24 : 0.62,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      name: `ClothAccent_${id}`,
      color: defaultPal.accent,
      roughness: 0.56,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    const isBlousePinafore = id === 'dress-garden';
    const isWhiteShirt = id === 'outfit-kite' || id === 'outfit-stage';

    // 1. Skinned Bodice
    const bodiceMesh = new THREE.SkinnedMesh(bodiceGeo, isBlousePinafore || isWhiteShirt ? accentMat : primaryMat);
    bodiceMesh.name = `Outfit_${id}`;
    tagRole(bodiceMesh, isBlousePinafore || isWhiteShirt ? 'accent' : 'primary');
    bodiceMesh.bind(skeleton);
    bodiceMesh.visible = id === 'dress-lantern';
    root.add(bodiceMesh);

    // 2. Refined Chest Details (delicate sweetheart lace, slender corset lacing, tailored sashes)
    const chestPart = new THREE.Group();
    chestPart.name = `Outfit_${id}_Chest`;
    chestPart.visible = id === 'dress-lantern';
    if (id === 'dress-lantern') {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.01, 8, 22), accentMat);
      collar.rotation.x = Math.PI / 2 + 0.2;
      collar.position.set(0, 0.105, 0.006);
      tagRole(collar, 'accent');
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.07, 0.026, 22), accentMat);
      belt.scale.set(1, 1, 0.76);
      belt.position.set(0, -0.14, 0.003);
      tagRole(belt, 'accent');
      chestPart.add(collar, belt);
      // Slender golden corset cross-lacing down bodice front
      for (let b = 0; b < 4; b++) {
        const y = 0.048 - b * 0.034;
        for (const diag of [-1, 1]) {
          const cordGeo = buildTaperedStrandGeometry(
            [
              new THREE.Vector3(-0.016, y + diag * 0.01, 0.068),
              new THREE.Vector3(0.016, y - diag * 0.01, 0.068),
            ],
            0.0024,
            0.0024,
            0.0024,
            0.0024,
            6,
            5,
          );
          const cord = new THREE.Mesh(cordGeo, goldFixedMat);
          tagRole(cord, 'fixed');
          chestPart.add(cord);
        }
      }
    } else if (id === 'dress-garden') {
      const bibShape = new THREE.Shape();
      bibShape.moveTo(-0.056, -0.14);
      bibShape.quadraticCurveTo(-0.06, -0.02, -0.048, 0.04);
      bibShape.quadraticCurveTo(0, 0.054, 0.048, 0.04);
      bibShape.quadraticCurveTo(0.06, -0.02, 0.056, -0.14);
      bibShape.closePath();
      const bibGeo = new THREE.ExtrudeGeometry(bibShape, {
        depth: 0.016,
        bevelEnabled: true,
        bevelSize: 0.004,
        bevelThickness: 0.004,
        bevelSegments: 2,
      });
      const bib = new THREE.Mesh(bibGeo, primaryMat);
      bib.position.set(0, 0.0, 0.056);
      tagRole(bib, 'primary');
      chestPart.add(bib);
      for (const sx of [-0.048, 0.048]) {
        const strapGeo = buildTaperedStrandGeometry(
          [
            new THREE.Vector3(sx, 0.036, 0.066),
            new THREE.Vector3(sx * 1.12, 0.115, 0.02),
            new THREE.Vector3(sx * 0.95, 0.04, -0.058),
          ],
          0.012,
          0.011,
          0.005,
          0.005,
          10,
          6,
        );
        const strap = new THREE.Mesh(strapGeo, primaryMat);
        tagRole(strap, 'primary');
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.006, 10), accentMat);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(sx, 0.032, 0.077);
        tagRole(btn, 'accent');
        chestPart.add(strap, btn);
      }
    } else if (id === 'outfit-raincoat' || id === 'outfit-lantern-coat') {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.016, 8, 20), accentMat);
      collar.rotation.x = Math.PI / 2 + 0.15;
      collar.position.set(0, 0.102, 0);
      tagRole(collar, 'accent');
      chestPart.add(collar);
      for (let b = 0; b < 3; b++) {
        const toggle = new THREE.Mesh(new THREE.CapsuleGeometry(0.0045, 0.016, 4, 6), accentMat);
        toggle.rotation.z = Math.PI / 2;
        toggle.position.set(0, 0.045 - b * 0.056, 0.074);
        tagRole(toggle, 'accent');
        chestPart.add(toggle);
      }
    } else if (id === 'outfit-stage' || id === 'outfit-library') {
      for (const side of [-1, 1]) {
        const lapelShape = new THREE.Shape();
        lapelShape.moveTo(0, -0.11);
        lapelShape.quadraticCurveTo(side * 0.038, -0.02, side * 0.044, 0.085);
        lapelShape.lineTo(side * 0.014, 0.095);
        lapelShape.quadraticCurveTo(side * 0.006, 0.0, 0, -0.11);
        const lapelGeo = new THREE.ExtrudeGeometry(lapelShape, {
          depth: 0.012,
          bevelEnabled: true,
          bevelSize: 0.003,
          bevelThickness: 0.003,
          bevelSegments: 2,
        });
        const lapel = new THREE.Mesh(lapelGeo, primaryMat);
        lapel.position.set(side * 0.018, -0.01, 0.058);
        tagRole(lapel, 'primary');
        chestPart.add(lapel);
      }
    } else if (id === 'dress-moon' || id === 'dress-constellation') {
      const laceCollar = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.01, 8, 20), creamFixedMat);
      laceCollar.rotation.x = Math.PI / 2 + 0.18;
      laceCollar.position.set(0, 0.098, 0.008);
      tagRole(laceCollar, 'fixed');
      const emblemGeo =
        id === 'dress-moon'
          ? new THREE.ExtrudeGeometry(createCrescentShape(0.022, 0.016), { depth: 0.005, bevelEnabled: false })
          : new THREE.ExtrudeGeometry(createStarShape(0.022, 0.008, 4), { depth: 0.005, bevelEnabled: false });
      const emblem = new THREE.Mesh(emblemGeo, goldFixedMat);
      emblem.position.set(0, 0.025, 0.076);
      tagRole(emblem, 'fixed');
      for (let b = 0; b < 3; b++) {
        const tie = new THREE.Mesh(new THREE.CapsuleGeometry(0.003, 0.026, 4, 6), goldFixedMat);
        tie.rotation.z = Math.PI / 2;
        tie.position.set(0, -0.015 - b * 0.03, 0.072);
        tagRole(tie, 'fixed');
        chestPart.add(tie);
      }
      chestPart.add(laceCollar, emblem);
    } else {
      const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.072, 0.028, 20), accentMat);
      sash.scale.set(1, 1, 0.78);
      sash.position.set(0, -0.135, 0.004);
      tagRole(sash, 'accent');
      chestPart.add(sash);
    }
    chest.add(chestPart);

    // 3. Sleeves
    const isPuffedSleeve =
      id === 'dress-garden' ||
      id === 'dress-flower' ||
      id === 'dress-petal' ||
      id === 'dress-moon' ||
      id === 'dress-constellation' ||
      id === 'dress-kite';
    const isShortFlutter = id === 'dress-parade';
    const useAccentSleeves =
      id === 'dress-garden' ||
      id === 'outfit-kite' ||
      id === 'dress-flower' ||
      id === 'dress-constellation' ||
      id === 'dress-kite' ||
      id === 'dress-parade';

    for (const side of [
      { upper: upperArmL, fore: forearmL, tag: 'L', sign: 1 },
      { upper: upperArmR, fore: forearmR, tag: 'R', sign: -1 },
    ]) {
      const sleeveUpper = new THREE.Group();
      sleeveUpper.name = `Outfit_${id}_Sleeve${side.tag}`;
      sleeveUpper.visible = id === 'dress-lantern';
      const sMat = id === 'outfit-stage' ? creamFixedMat : useAccentSleeves ? accentMat : primaryMat;
      const sRole = id === 'outfit-stage' ? 'fixed' : useAccentSleeves ? 'accent' : 'primary';

      if (isPuffedSleeve || isShortFlutter) {
        const puffGeo = new THREE.SphereGeometry(isShortFlutter ? 0.034 : 0.039, 14, 12);
        puffGeo.scale(0.95, 1.25, 0.95);
        const puff = new THREE.Mesh(puffGeo, sMat);
        puff.position.set(0, -0.048, 0);
        tagRole(puff, sRole);
        sleeveUpper.add(puff);
      } else {
        const uMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.024, 0.24, 12), sMat);
        uMesh.position.set(0, -0.12, 0);
        tagRole(uMesh, sRole);
        sleeveUpper.add(uMesh);

        const sleeveFore = new THREE.Group();
        sleeveFore.name = `Outfit_${id}_Fore${side.tag}`;
        sleeveFore.visible = id === 'dress-lantern';
        const fMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.22, 12), sMat);
        fMesh.position.set(0, -0.11, 0);
        tagRole(fMesh, sRole);
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0055, 6, 14), accentMat);
        cuff.rotation.x = Math.PI / 2;
        cuff.position.set(0, -0.215, 0);
        tagRole(cuff, 'accent');
        sleeveFore.add(fMesh, cuff);
        side.fore.add(sleeveFore);
      }
      side.upper.add(sleeveUpper);
    }

    // 4. Lower Garment (Graceful Flowing A-line Skirt or Tailored Trousers)
    const isPants =
      id === 'outfit-kite' ||
      id === 'outfit-library' ||
      id === 'outfit-stage' ||
      id === 'outfit-moon';
    const isCoatOverPants = id === 'outfit-raincoat' || id === 'outfit-lantern-coat';

    if (isPants || isCoatOverPants) {
      const pantMat = id === 'outfit-library' ? accentMat : isCoatOverPants ? darkFixedMat : primaryMat;
      const pantRole = id === 'outfit-library' ? 'accent' : isCoatOverPants ? 'fixed' : 'primary';

      const isDefaultVisible = (id as string) === 'dress-lantern';
      const hipWrap = new THREE.Group();
      hipWrap.name = `Outfit_${id}_HipPants`;
      hipWrap.visible = isDefaultVisible;
      const pelvisShell = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.094, 0.13, 18), pantMat);
      pelvisShell.scale.set(1, 1, 0.78);
      pelvisShell.position.set(0, 0.015, 0.003);
      tagRole(pelvisShell, pantRole);
      hipWrap.add(pelvisShell);
      hips.add(hipWrap);

      for (const leg of [
        { thigh: thighL, shin: shinL, tag: 'L' },
        { thigh: thighR, shin: shinR, tag: 'R' },
      ]) {
        const tMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.4, 14), pantMat);
        tMesh.name = `Outfit_${id}_Thigh${leg.tag}`;
        tMesh.position.set(0, -0.2, 0);
        tMesh.visible = isDefaultVisible;
        tagRole(tMesh, pantRole);
        leg.thigh.add(tMesh);

        const sWrap = new THREE.Group();
        sWrap.name = `Outfit_${id}_Shin${leg.tag}`;
        sWrap.visible = isDefaultVisible;
        const sMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.35, 14), pantMat);
        sMesh.position.set(0, -0.175, 0);
        tagRole(sMesh, pantRole);
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0055, 6, 14), accentMat);
        cuff.rotation.x = Math.PI / 2;
        cuff.position.set(0, -0.34, 0);
        tagRole(cuff, 'accent');
        sWrap.add(sMesh, cuff);
        leg.shin.add(sWrap);
      }
    }

    if (!isPants) {
      const skirtRoot = new THREE.Group();
      skirtRoot.name = `Outfit_${id}_Skirt`;
      skirtRoot.visible = id === 'dress-lantern';
      const skirtHeight =
        id === 'dress-moon' || id === 'dress-constellation' || id === 'dress-parade'
          ? 0.62
          : isCoatOverPants
            ? 0.42
            : 0.56;

      const skirtGeo = buildPleatedSkirtGeometry({
        topY: 0.145,
        bottomY: 0.145 - skirtHeight,
        topRx: 0.084,
        topRz: 0.066,
        bottomRx: isCoatOverPants ? 0.165 : 0.235,
        bottomRz: isCoatOverPants ? 0.14 : 0.215,
        pleatCount: id === 'dress-petal' ? 12 : 16,
        pleatDepth: isCoatOverPants ? 0.008 : 0.014,
        flareCurve: 0.88,
        scallopCount: id === 'dress-flower' || id === 'dress-petal' ? 10 : 0,
        scallopAmp: 0.022,
        radialSegments: 32,
        heightSegments: 8,
      });
      const skirtMesh = new THREE.Mesh(skirtGeo, primaryMat);
      tagRole(skirtMesh, 'primary');
      skirtRoot.add(skirtMesh);

      // Storybook layered cream underskirt petticoat peeking below hem
      if (!isCoatOverPants) {
        const pettiGeo = buildPleatedSkirtGeometry({
          topY: 0.125,
          bottomY: 0.12 - skirtHeight,
          topRx: 0.076,
          topRz: 0.06,
          bottomRx: 0.218,
          bottomRz: 0.198,
          pleatCount: 18,
          pleatDepth: 0.01,
          flareCurve: 0.9,
          scallopCount: 14,
          scallopAmp: 0.014,
          radialSegments: 32,
          heightSegments: 6,
        });
        const pettiMesh = new THREE.Mesh(pettiGeo, accentMat);
        tagRole(pettiMesh, 'accent');
        skirtRoot.add(pettiMesh);
      }

      // Delicate gold/accent hem filigree trim around skirt bottom
      const hemRing = new THREE.Mesh(
        new THREE.TorusGeometry(isCoatOverPants ? 0.16 : 0.228, 0.008, 6, 28),
        isCoatOverPants ? accentMat : goldFixedMat,
      );
      hemRing.rotation.x = Math.PI / 2;
      hemRing.scale.set(1, isCoatOverPants ? 0.86 : 0.92, 1);
      hemRing.position.set(0, 0.155 - skirtHeight, 0.008);
      tagRole(hemRing, isCoatOverPants ? 'accent' : 'fixed');
      skirtRoot.add(hemRing);

      skirtRoot.position.set(0, 0.02, 0.003);
      hips.add(skirtRoot);
    }

    // 5. Delicate Shoes attached to Feet
    const shoeStyle =
      id === 'outfit-kite'
        ? 'sneaker'
        : id === 'dress-garden' ||
            id === 'outfit-raincoat' ||
            id === 'outfit-patchwork' ||
            id === 'outfit-lantern-coat' ||
            id === 'outfit-moon' ||
            id === 'dress-lantern'
          ? 'boot'
          : 'maryjane';

    for (const side of [
      { bone: footL, tag: 'L' },
      { bone: footR, tag: 'R' },
    ]) {
      const shoeGroup = new THREE.Group();
      shoeGroup.name = `Outfit_${id}_Shoe${side.tag}`;
      shoeGroup.visible = id === 'dress-lantern';

      const soleMesh = new THREE.Mesh(shoeSoleGeo, shoeStyle === 'sneaker' ? accentMat : darkFixedMat);
      soleMesh.position.set(0, -0.066, 0.008);
      tagRole(soleMesh, shoeStyle === 'sneaker' ? 'accent' : 'fixed');
      shoeGroup.add(soleMesh);

      const bodyMesh = new THREE.Mesh(
        shoeStyle === 'boot' ? shoeBodyBootGeo : shoeBodyLowGeo,
        primaryMat,
      );
      bodyMesh.position.set(0, -0.038, 0.008);
      bodyMesh.scale.set(0.95, 1, 0.95);
      tagRole(bodyMesh, 'primary');
      shoeGroup.add(bodyMesh);

      if (shoeStyle === 'boot') {
        const shaft = new THREE.Mesh(bootShaftGeo, primaryMat);
        shaft.position.set(0, 0.028, -0.006);
        tagRole(shaft, 'primary');
        const cuff = new THREE.Mesh(bootCuffGeo, accentMat);
        cuff.rotation.x = Math.PI / 2;
        cuff.position.set(0, 0.092, -0.006);
        tagRole(cuff, 'accent');
        shoeGroup.add(shaft, cuff);
      } else if (shoeStyle === 'maryjane') {
        const sock = new THREE.Mesh(sockGeo, accentMat);
        sock.position.set(0, -0.015, -0.005);
        tagRole(sock, 'accent');
        shoeGroup.add(sock);
      }
      side.bone.add(shoeGroup);
    }
  }

  // --- Build All 6 Sculpted Hairstyles Attached to Head Bone (Hair_<id>) ---
  const hairMainMat = new THREE.MeshStandardMaterial({ name: 'HairMainMat', color: '#4E302C', roughness: 0.34 });
  const hairShadowMat = new THREE.MeshStandardMaterial({ name: 'HairShadowMat', color: '#321D1A', roughness: 0.42 });
  const ribbonRoseMat = new THREE.MeshStandardMaterial({ color: '#D76F85', roughness: 0.5 });

  const hairItems = WARDROBE_ITEMS.filter((i) => i.category === 'hair');
  for (const item of hairItems) {
    const hGroup = new THREE.Group();
    hGroup.name = `Hair_${item.id}`;
    hGroup.visible = item.id === 'hair-bob';

    const capGeo = new THREE.SphereGeometry(0.119, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62);
    capGeo.scale(0.95, 1.09, 1.01);
    const cap = new THREE.Mesh(capGeo, hairShadowMat);
    cap.position.set(0, 0.014, -0.005);
    cap.rotation.x = -0.18;
    tagRole(cap, 'hairShadow');
    hGroup.add(cap);

    const addStrand = (pts: Array<[number, number, number]>, w0: number, w1: number, t0: number, t1: number) => {
      const geo = buildTaperedStrandGeometry(
        pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
        w0,
        w1,
        t0,
        t1,
        14,
        6,
      );
      const m = new THREE.Mesh(geo, hairMainMat);
      tagRole(m, 'hair');
      hGroup.add(m);
    };

    if (item.id === 'hair-bob') {
      for (let i = -3; i <= 3; i++) {
        const xOff = i * 0.024;
        addStrand([[xOff * 0.4, 0.122, 0.032], [xOff * 0.85, 0.095, 0.104 - Math.abs(i) * 0.007], [xOff, 0.045, 0.11 - Math.abs(i) * 0.008]], 0.02, 0.006, 0.01, 0.004);
      }
      for (const side of [-1, 1]) {
        addStrand([[side * 0.062, 0.112, 0.016], [side * 0.122, 0.05, 0.046], [side * 0.118, -0.048, 0.05], [side * 0.088, -0.122, 0.03]], 0.028, 0.011, 0.015, 0.006);
        addStrand([[side * 0.078, 0.104, -0.016], [side * 0.128, 0.024, -0.025], [side * 0.12, -0.085, -0.016], [side * 0.078, -0.14, -0.008]], 0.034, 0.014, 0.016, 0.006);
      }
      for (let i = -3; i <= 3; i++) {
        const x = i * 0.028;
        addStrand([[x * 0.6, 0.108, -0.05], [x, 0.025, -0.122 + Math.abs(i) * 0.008], [x * 0.9, -0.11, -0.108 + Math.abs(i) * 0.008], [x * 0.75, -0.155, -0.07]], 0.032, 0.016, 0.015, 0.006);
      }
    } else if (item.id === 'hair-curls') {
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.03;
        addStrand([[x * 0.5, 0.128, 0.032], [x * 0.9, 0.1, 0.11], [x * 1.05, 0.055, 0.115 - Math.abs(i) * 0.008]], 0.022, 0.01, 0.013, 0.006);
      }
      for (const [cx, cy, cz, r] of [
        [-0.12, 0.062, 0.02, 0.046],
        [0.12, 0.062, 0.02, 0.046],
        [-0.132, -0.008, -0.012, 0.048],
        [0.132, -0.008, -0.012, 0.048],
        [-0.112, -0.078, -0.024, 0.044],
        [0.112, -0.078, -0.024, 0.044],
        [0, 0.128, -0.042, 0.056],
        [0, 0.016, -0.116, 0.058],
      ]) {
        const geo = new THREE.SphereGeometry(r, 12, 10);
        const m = new THREE.Mesh(geo, cy < 0 ? hairShadowMat : hairMainMat);
        m.position.set(cx, cy, cz);
        tagRole(m, cy < 0 ? 'hairShadow' : 'hair');
        hGroup.add(m);
      }
    } else if (item.id === 'hair-braids') {
      for (const side of [-1, 1]) {
        addStrand([[side * 0.008, 0.125, 0.05], [side * 0.066, 0.1, 0.095], [side * 0.104, 0.032, 0.078]], 0.024, 0.01, 0.013, 0.006);
        for (let b = 0; b < 8; b++) {
          const plaitGeo = new THREE.SphereGeometry(0.021 - b * 0.0014, 10, 8);
          plaitGeo.scale(1.05, 1.32, 0.88);
          const pMesh = new THREE.Mesh(plaitGeo, b % 2 === 0 ? hairMainMat : hairShadowMat);
          pMesh.position.set(side * (0.112 + b * 0.002), -0.016 - b * 0.036, -0.008 + b * 0.01);
          pMesh.rotation.z = side * 0.22;
          tagRole(pMesh, b % 2 === 0 ? 'hair' : 'hairShadow');
          hGroup.add(pMesh);
        }
        const tie = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0045, 6, 12), ribbonRoseMat);
        tie.rotation.x = Math.PI / 2;
        tie.position.set(side * 0.128, -0.28, 0.064);
        tagRole(tie, 'fixed');
        hGroup.add(tie);
      }
    } else if (item.id === 'hair-waves') {
      for (let i = -2; i <= 3; i++) {
        const x = i * 0.022;
        addStrand([[-0.025, 0.128, 0.042], [x * 0.9, 0.1, 0.106], [x + 0.016, 0.045, 0.11 - Math.abs(i) * 0.008]], 0.02, 0.007, 0.011, 0.005);
      }
      for (const side of [-1, 1]) {
        addStrand([[side * 0.066, 0.112, 0.008], [side * 0.126, 0.032, 0.032], [side * 0.136, -0.08, 0.008], [side * 0.128, -0.21, -0.024], [side * 0.115, -0.34, -0.034]], 0.03, 0.011, 0.015, 0.006);
      }
      for (let i = -3; i <= 3; i++) {
        const x = i * 0.03;
        addStrand([[x * 0.6, 0.112, -0.05], [x, 0.008, -0.126 + Math.abs(i) * 0.008], [x * 1.05, -0.12, -0.14 + Math.abs(i) * 0.008], [x * 0.85, -0.36, -0.132]], 0.033, 0.013, 0.015, 0.006);
      }
    } else if (item.id === 'hair-bun') {
      for (const side of [-1, 1]) {
        addStrand([[0, 0.125, 0.046], [side * 0.062, 0.1, 0.1], [side * 0.108, 0.032, 0.066], [side * 0.09, -0.032, 0.016]], 0.022, 0.007, 0.012, 0.004);
      }
      const bunGeo = new THREE.SphereGeometry(0.055, 18, 14);
      bunGeo.scale(1.06, 0.92, 1.02);
      const bun = new THREE.Mesh(bunGeo, hairMainMat);
      bun.position.set(0, 0.16, -0.046);
      tagRole(bun, 'hair');
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.01, 8, 18), goldFixedMat);
      wrap.rotation.x = Math.PI / 2 - 0.3;
      wrap.position.set(0, 0.13, -0.035);
      tagRole(wrap, 'fixed');
      hGroup.add(bun, wrap);
    } else {
      for (let i = -3; i <= 3; i++) {
        const x = i * 0.023;
        addStrand([[x * 0.5, 0.12, 0.025], [x * 0.95, 0.104, 0.104], [x * 1.15, 0.054, 0.112 - Math.abs(i) * 0.008]], 0.022, 0.005, 0.012, 0.003);
      }
      for (let i = -1; i <= 1; i++) {
        addStrand([[i * 0.029, 0.116, -0.008], [i * 0.04, 0.156, 0.012], [i * 0.05, 0.142, 0.054]], 0.022, 0.004, 0.013, 0.003);
      }
    }
    head.add(hGroup);
  }

  // --- Build All 10 Accessories (Acc_<id>) ---
  const leafMat = new THREE.MeshStandardMaterial({ color: '#397F79', roughness: 0.55 });
  const blueScarfMat = new THREE.MeshStandardMaterial({ color: '#5385B8', roughness: 0.72 });
  const outlineMat = new THREE.MeshStandardMaterial({ color: '#412C55', roughness: 0.45 });

  const makeAcc = (id: string, bone: THREE.Bone, builder: (g: THREE.Group) => void) => {
    const g = new THREE.Group();
    g.name = `Acc_${id}`;
    g.visible = false;
    builder(g);
    tagRole(g, 'fixed');
    bone.add(g);
  };

  makeAcc('acc-cloud-pin', head, (g) => {
    for (const [x, y, r] of [[-0.014, 0, 0.011], [0, 0.006, 0.014], [0.014, 0.001, 0.01]]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), creamFixedMat);
      m.position.set(x, y, 0);
      m.scale.set(1.1, 0.9, 0.7);
      g.add(m);
    }
    g.position.set(0.082, 0.08, 0.082);
    g.rotation.set(-0.2, 0.6, -0.2);
  });

  makeAcc('acc-leaf-clip', head, (g) => {
    const leafGeo = new THREE.ExtrudeGeometry(createHeartPetalShape(1.2), { depth: 0.004, bevelEnabled: false });
    const m1 = new THREE.Mesh(leafGeo, leafMat);
    m1.rotation.z = 0.4;
    const m2 = new THREE.Mesh(leafGeo, leafMat);
    m2.scale.setScalar(0.75);
    m2.rotation.z = -0.35;
    m2.position.set(0.01, -0.005, 0.002);
    g.add(m1, m2);
    g.position.set(-0.086, 0.074, 0.078);
    g.rotation.set(-0.15, -0.65, 0.2);
  });

  makeAcc('acc-star-brooch', chest, (g) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 16), outlineMat);
    base.rotation.x = Math.PI / 2;
    const star = new THREE.Mesh(
      new THREE.ExtrudeGeometry(createStarShape(0.015, 0.005, 4), { depth: 0.005, bevelEnabled: false }),
      goldFixedMat,
    );
    star.position.z = 0.002;
    g.add(base, star);
    g.position.set(0, 0.072, 0.075);
  });

  makeAcc('acc-ribbon', head, (g) => {
    const wingShape = createHeartPetalShape(1.5);
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.008,
      bevelEnabled: true,
      bevelSize: 0.003,
      bevelThickness: 0.003,
      bevelSegments: 2,
    });
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeo, ribbonRoseMat);
      wing.rotation.z = side * (Math.PI / 2 - 0.12);
      wing.position.set(side * 0.02, 0, -0.004);
      g.add(wing);
    }
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), goldFixedMat));
    g.position.set(0, 0.126, 0.016);
  });

  makeAcc('acc-lantern-bag', handR, (g) => {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0035, 6, 14, Math.PI), outlineMat);
    strap.position.y = 0.018;
    const bagShape = new THREE.Shape();
    bagShape.moveTo(-0.028, 0.022);
    bagShape.quadraticCurveTo(0, 0.026, 0.028, 0.022);
    bagShape.quadraticCurveTo(0.034, -0.018, 0.024, -0.032);
    bagShape.quadraticCurveTo(0, -0.038, -0.024, -0.032);
    bagShape.quadraticCurveTo(-0.034, -0.018, -0.028, 0.022);
    const body = new THREE.Mesh(
      new THREE.ExtrudeGeometry(bagShape, {
        depth: 0.022,
        bevelEnabled: true,
        bevelSize: 0.004,
        bevelThickness: 0.004,
        bevelSegments: 2,
      }),
      goldFixedMat,
    );
    body.position.set(0, -0.016, -0.011);
    const starBadge = new THREE.Mesh(
      new THREE.ExtrudeGeometry(createStarShape(0.01, 0.004, 5), { depth: 0.004, bevelEnabled: false }),
      creamFixedMat,
    );
    starBadge.position.set(0, -0.014, 0.014);
    g.add(strap, body, starBadge);
    g.position.set(-0.02, -0.044, 0.008);
  });

  makeAcc('acc-blue-scarf', chest, (g) => {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.018, 10, 20), blueScarfMat);
    collar.rotation.x = Math.PI / 2 + 0.12;
    const tail = new THREE.Mesh(
      buildTaperedStrandGeometry(
        [new THREE.Vector3(0.02, -0.004, 0.054), new THREE.Vector3(0.034, -0.075, 0.082), new THREE.Vector3(0.044, -0.155, 0.07)],
        0.021,
        0.026,
        0.01,
        0.007,
        12,
        6,
      ),
      blueScarfMat,
    );
    g.add(collar, tail);
    g.position.set(0, 0.126, 0.004);
  });

  makeAcc('acc-flower-crown', head, (g) => {
    const vine = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.0065, 6, 22), leafMat);
    vine.rotation.x = Math.PI / 2 - 0.18;
    g.add(vine);
    for (const [ang, col] of [[-0.55, '#D76F85'], [-0.22, '#FFF8EC'], [0, '#F5C76B'], [0.24, '#FFF8EC'], [0.55, '#D76F85']] as const) {
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }));
      flower.scale.set(1.1, 0.7, 1.1);
      flower.position.set(Math.sin(ang) * 0.112, 0.02, Math.cos(ang) * 0.112);
      g.add(flower);
    }
    g.position.set(0, 0.095, 0.003);
  });

  makeAcc('acc-moon-pin', chest, (g) => {
    const moon = new THREE.Mesh(
      new THREE.ExtrudeGeometry(createCrescentShape(0.016, 0.012), { depth: 0.005, bevelEnabled: false }),
      goldFixedMat,
    );
    g.add(moon);
    g.position.set(0.04, 0.072, 0.07);
    g.rotation.z = -0.3;
  });

  makeAcc('acc-knit-hat', head, (g) => {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.123, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), ribbonRoseMat);
    crown.scale.set(1.08, 0.62, 1.08);
    crown.position.set(-0.008, 0.025, 0);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.013, 8, 22), creamFixedMat);
    band.rotation.x = Math.PI / 2;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), creamFixedMat);
    pom.position.set(-0.012, 0.104, -0.008);
    g.add(crown, band, pom);
    g.position.set(-0.008, 0.088, -0.005);
    g.rotation.set(-0.18, 0, 0.14);
  });

  makeAcc('acc-kite-pouch', handL, (g) => {
    const diamond = new THREE.Shape();
    diamond.moveTo(0, 0.036);
    diamond.lineTo(0.03, 0);
    diamond.lineTo(0, -0.04);
    diamond.lineTo(-0.03, 0);
    diamond.closePath();
    const body = new THREE.Mesh(
      new THREE.ExtrudeGeometry(diamond, {
        depth: 0.014,
        bevelEnabled: true,
        bevelSize: 0.003,
        bevelThickness: 0.003,
        bevelSegments: 2,
      }),
      leafMat,
    );
    const crossV = new THREE.Mesh(new THREE.CapsuleGeometry(0.0022, 0.058, 4, 6), goldFixedMat);
    crossV.position.z = 0.016;
    const crossH = new THREE.Mesh(new THREE.CapsuleGeometry(0.0022, 0.044, 4, 6), goldFixedMat);
    crossH.rotation.z = Math.PI / 2;
    crossH.position.z = 0.016;
    g.add(body, crossV, crossH);
    g.position.set(0.016, -0.04, 0.008);
  });

  // --- Graceful Contrapposto Animation Clips: Idle, Wave, Celebrate ---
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

  const idleClip = new THREE.AnimationClip('Idle', 4.0, [
    qTrack('hips', [0, 2, 4], [[0, -0.04, 0.02], [0, 0.04, -0.01], [0, -0.04, 0.02]]),
    qTrack('chest', [0, 2, 4], [[0.015, 0.02, -0.015], [-0.015, -0.02, 0.015], [0.015, 0.02, -0.015]]),
    qTrack('head', [0, 1.8, 4], [[0.02, 0.05, -0.04], [-0.015, -0.04, 0.04], [0.02, 0.05, -0.04]]),
    qTrack('upperArmL', [0, 2, 4], [[0.04, 0, 0.22], [-0.02, 0, 0.26], [0.04, 0, 0.22]]),
    qTrack('upperArmR', [0, 2, 4], [[-0.02, 0, -0.22], [0.04, 0, -0.26], [-0.02, 0, -0.22]]),
    qTrack('forearmL', [0, 2, 4], [[-0.36, 0, -0.15], [-0.42, 0, -0.12], [-0.36, 0, -0.15]]),
    qTrack('forearmR', [0, 2, 4], [[-0.32, 0, 0.14], [-0.26, 0, 0.18], [-0.32, 0, 0.14]]),
  ]);

  const waveClip = new THREE.AnimationClip('Wave', 2.4, [
    qTrack('chest', [0, 0.6, 1.8, 2.4], [[0, 0, 0], [-0.03, -0.06, -0.04], [-0.03, -0.04, -0.03], [0, 0, 0]]),
    qTrack('head', [0, 0.6, 1.8, 2.4], [[0, 0, 0], [-0.03, 0.06, 0.07], [-0.03, -0.02, 0.05], [0, 0, 0]]),
    qTrack('upperArmR', [0, 0.45, 1.85, 2.4], [[0, 0, -0.22], [-0.32, 0, -1.32], [-0.32, 0, -1.32], [0, 0, -0.22]]),
    qTrack('forearmR', [0, 0.45, 0.85, 1.25, 1.65, 2.4], [[-0.3, 0, 0], [-0.85, 0, -0.2], [-0.55, 0, 0.25], [-0.9, 0, -0.25], [-0.55, 0, 0.2], [-0.3, 0, 0]]),
    qTrack('upperArmL', [0, 1.2, 2.4], [[0.04, 0, 0.28], [-0.02, 0, 0.32], [0.04, 0, 0.28]]),
    qTrack('forearmL', [0, 1.2, 2.4], [[-0.55, 0, -0.35], [-0.58, 0, -0.38], [-0.55, 0, -0.35]]),
  ]);

  const celebrateClip = new THREE.AnimationClip('Celebrate', 3.6, [
    new THREE.VectorKeyframeTrack('hips.position', [0, 0.45, 0.9, 1.8, 2.7, 3.6], [
      0, 0.86, 0,
      0, 0.9, 0,
      0, 0.86, 0,
      0, 0.89, 0,
      0, 0.86, 0,
      0, 0.86, 0,
    ]),
    qTrack('hips', [0, 0.9, 1.8, 2.7, 3.6], [[0, 0, 0], [0, Math.PI * 0.5, 0.03], [0, Math.PI, 0], [0, Math.PI * 1.5, -0.03], [0, Math.PI * 2, 0]]),
    qTrack('upperArmL', [0, 0.9, 1.8, 2.7, 3.6], [[-0.18, 0, 0.45], [-0.35, 0, 0.82], [-0.2, 0, 0.5], [-0.38, 0, 0.85], [-0.18, 0, 0.45]]),
    qTrack('upperArmR', [0, 0.9, 1.8, 2.7, 3.6], [[-0.18, 0, -0.45], [-0.38, 0, -0.85], [-0.2, 0, -0.5], [-0.35, 0, -0.82], [-0.18, 0, -0.45]]),
    qTrack('forearmL', [0, 1.8, 3.6], [[-0.65, 0, 0], [-0.85, 0, 0], [-0.65, 0, 0]]),
    qTrack('forearmR', [0, 1.8, 3.6], [[-0.65, 0, 0], [-0.85, 0, 0], [-0.65, 0, 0]]),
    qTrack('head', [0, 1.8, 3.6], [[-0.04, 0, -0.04], [-0.06, 0, 0.04], [-0.04, 0, -0.04]]),
  ]);

  const exporter = new GLTFExporter();
  const glbBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      root,
      (res) => resolve(res as ArrayBuffer),
      (err) => reject(err),
      {
        binary: true,
        onlyVisible: false,
        animations: [idleClip, waveClip, celebrateClip],
      },
    );
  });

  const outPath = path.resolve(process.cwd(), 'public/models/mira_opt.glb');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, Buffer.from(glbBuffer));
  console.log(`Generated ${outPath} (${(glbBuffer.byteLength / 1024).toFixed(1)} KB)`);
}

generateMiraOptGLB().catch((err) => {
  console.error(err);
  process.exit(1);
});
