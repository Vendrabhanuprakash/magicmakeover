import * as THREE from 'three';
import { CUSTOMER_HAIR_COLOR, getWardrobePalette } from '../art/registry';
import { WARDROBE_BY_ID } from '../game/content';
import type { OutfitRecipe } from '../game/types';
import {
  buildLoftedSkinnedMeshGeometry,
  buildPleatedSkirtGeometry,
  buildTaperedStrandGeometry,
} from './geometryUtils';
import { getFabricNormalMap, getOutfitFabricTexture } from './textures';

export interface RigBonesMap {
  hips: THREE.Bone;
  spine: THREE.Bone;
  chest: THREE.Bone;
  neck: THREE.Bone;
  head: THREE.Bone;
  upperArmL: THREE.Bone;
  forearmL: THREE.Bone;
  handL: THREE.Bone;
  upperArmR: THREE.Bone;
  forearmR: THREE.Bone;
  handR: THREE.Bone;
  thighL: THREE.Bone;
  shinL: THREE.Bone;
  footL: THREE.Bone;
  thighR: THREE.Bone;
  shinR: THREE.Bone;
  footR: THREE.Bone;
}

export interface AttachedWardrobeHandle {
  update: (recipe: OutfitRecipe, textureSize: number, maxAnisotropy: number) => void;
  setSkirtSway: (time: number, swayStrength: number) => void;
  dispose: () => void;
}

function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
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

function buildShoePair(
  style: 'maryjane' | 'boot' | 'sneaker',
  mainColor: string,
  trimColor: string,
  bones: RigBonesMap,
): THREE.Object3D[] {
  const created: THREE.Object3D[] = [];
  const mainMat = new THREE.MeshPhysicalMaterial({
    color: mainColor,
    roughness: style === 'maryjane' ? 0.25 : 0.48,
    metalness: 0.04,
    clearcoat: style === 'maryjane' ? 0.65 : 0.12,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.65,
    metalness: 0.02,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: '#3A2848',
    roughness: 0.85,
  });

  const sides: Array<{ bone: THREE.Bone; sign: number }> = [
    { bone: bones.footL, sign: 1 },
    { bone: bones.footR, sign: -1 },
  ];

  for (const { bone, sign } of sides) {
    const shoeGroup = new THREE.Group();
    // Foot bone sits at ankle height (y ≈ 0.085); shoe rests on ground y = 0
    // Sculpted shoe upper via lofted profile extending along +Z (toe forward)
    const upperShape = new THREE.Shape();
    upperShape.moveTo(-0.034, -0.044);
    upperShape.quadraticCurveTo(0.034, -0.044, 0.036, 0.01);
    upperShape.quadraticCurveTo(0.034, 0.085, 0, 0.095);
    upperShape.quadraticCurveTo(-0.034, 0.085, -0.036, 0.01);
    upperShape.closePath();

    const soleGeo = new THREE.ExtrudeGeometry(upperShape, {
      depth: 0.016,
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      bevelSegments: 2,
    });
    soleGeo.rotateX(Math.PI / 2);
    const soleMesh = new THREE.Mesh(soleGeo, style === 'sneaker' ? trimMat : soleMat);
    soleMesh.position.set(0, -0.068, 0.01);
    soleMesh.castShadow = true;
    soleMesh.receiveShadow = true;
    shoeGroup.add(soleMesh);

    const bodyGeo = new THREE.ExtrudeGeometry(upperShape, {
      depth: style === 'boot' ? 0.036 : 0.03,
      bevelEnabled: true,
      bevelSize: 0.006,
      bevelThickness: 0.008,
      bevelSegments: 3,
    });
    bodyGeo.rotateX(Math.PI / 2);
    const bodyMesh = new THREE.Mesh(bodyGeo, mainMat);
    bodyMesh.position.set(0, -0.034, 0.01);
    bodyMesh.scale.set(0.95, 1, 0.95);
    bodyMesh.castShadow = true;
    shoeGroup.add(bodyMesh);

    if (style === 'maryjane') {
      // Ankle sock + Mary Jane instep strap + tiny gold buckle
      const sockGeo = new THREE.CylinderGeometry(0.029, 0.028, 0.055, 16);
      const sockMesh = new THREE.Mesh(sockGeo, trimMat);
      sockMesh.position.set(0, -0.01, -0.006);
      shoeGroup.add(sockMesh);

      const strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.035, -0.032, 0.025),
        new THREE.Vector3(0, -0.022, 0.034),
        new THREE.Vector3(0.035, -0.032, 0.025),
      ]);
      const strapGeo = new THREE.TubeGeometry(strapCurve, 12, 0.0055, 8, false);
      const strapMesh = new THREE.Mesh(strapGeo, mainMat);
      shoeGroup.add(strapMesh);

      const buckleGeo = new THREE.TorusGeometry(0.005, 0.0018, 6, 12);
      const buckleMesh = new THREE.Mesh(buckleGeo, trimMat);
      buckleMesh.position.set(sign * 0.033, -0.031, 0.025);
      buckleMesh.rotation.y = Math.PI / 2;
      shoeGroup.add(buckleMesh);
    } else if (style === 'boot') {
      // Boot shaft hugging calf + soft cuff + cross laces
      const shaftGeo = new THREE.CylinderGeometry(0.038, 0.034, 0.145, 18);
      const shaftMesh = new THREE.Mesh(shaftGeo, mainMat);
      shaftMesh.position.set(0, 0.038, -0.008);
      shaftMesh.castShadow = true;
      shoeGroup.add(shaftMesh);

      const cuffGeo = new THREE.TorusGeometry(0.039, 0.009, 10, 20);
      const cuffMesh = new THREE.Mesh(cuffGeo, trimMat);
      cuffMesh.rotation.x = Math.PI / 2;
      cuffMesh.position.set(0, 0.105, -0.008);
      shoeGroup.add(cuffMesh);

      for (let i = 0; i < 3; i++) {
        const laceGeo = new THREE.CapsuleGeometry(0.0025, 0.022, 4, 6);
        const laceMesh = new THREE.Mesh(laceGeo, trimMat);
        laceMesh.rotation.z = Math.PI / 2;
        laceMesh.position.set(0, 0.005 + i * 0.026, 0.029);
        shoeGroup.add(laceMesh);
      }
    } else {
      // Sneaker tongue & trim stripe
      const stripeGeo = new THREE.TorusGeometry(0.033, 0.0045, 8, 20);
      const stripeMesh = new THREE.Mesh(stripeGeo, mainMat);
      stripeMesh.rotation.x = Math.PI / 2;
      stripeMesh.position.set(0, -0.056, 0.015);
      stripeMesh.scale.set(1, 1.8, 1);
      shoeGroup.add(stripeMesh);
    }

    bone.add(shoeGroup);
    created.push(shoeGroup);
  }

  return created;
}

function buildHairMesh(hairId: string, customerId: string): THREE.Group {
  const palette = CUSTOMER_HAIR_COLOR[customerId] ?? CUSTOMER_HAIR_COLOR.mira;
  const group = new THREE.Group();

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: palette.main,
    roughness: 0.36,
    metalness: 0.04,
    clearcoat: 0.35,
    clearcoatRoughness: 0.32,
    sheen: 0.45,
    sheenColor: new THREE.Color(palette.highlight),
    sheenRoughness: 0.4,
  });
  const shadowHairMat = new THREE.MeshPhysicalMaterial({
    color: palette.shadow,
    roughness: 0.45,
    metalness: 0.02,
    clearcoat: 0.2,
  });
  const ribbonGoldMat = new THREE.MeshStandardMaterial({
    color: '#F5C76B',
    roughness: 0.35,
    metalness: 0.25,
  });
  const ribbonRoseMat = new THREE.MeshStandardMaterial({
    color: '#D76F85',
    roughness: 0.5,
  });

  // Sculpted fitted scalp cap covering top & back cranium (avoids any bald gap!)
  const capGeo = new THREE.SphereGeometry(0.143, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62);
  capGeo.scale(0.96, 1.07, 1.02);
  const capMesh = new THREE.Mesh(capGeo, shadowHairMat);
  capMesh.position.set(0, 0.016, -0.006);
  capMesh.rotation.x = -0.18;
  capMesh.castShadow = true;
  group.add(capMesh);

  // Tapered front framing bangs common base + custom silhouette per style
  const addStrand = (
    pts: Array<[number, number, number]>,
    w0: number,
    w1: number,
    t0: number,
    t1: number,
    mat: THREE.Material = hairMat,
  ) => {
    const geo = buildTaperedStrandGeometry(
      pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      w0,
      w1,
      t0,
      t1,
      18,
      8,
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  if (hairId === 'hair-bob') {
    // Storybook Bob: swept bangs + curved cheek-hugging pageboy locks + lush back volume
    for (let i = -3; i <= 3; i++) {
      const xOff = i * 0.029;
      addStrand(
        [
          [xOff * 0.4, 0.145, 0.04],
          [xOff * 0.85, 0.115, 0.125 - Math.abs(i) * 0.008],
          [xOff, 0.055, 0.132 - Math.abs(i) * 0.01],
        ],
        0.025,
        0.008,
        0.013,
        0.005,
      );
    }
    // Side framing locks curving gently inward under chin
    for (const side of [-1, 1]) {
      addStrand(
        [
          [side * 0.075, 0.135, 0.02],
          [side * 0.148, 0.06, 0.055],
          [side * 0.144, -0.055, 0.062],
          [side * 0.105, -0.145, 0.038],
        ],
        0.034,
        0.014,
        0.018,
        0.007,
      );
      addStrand(
        [
          [side * 0.095, 0.125, -0.02],
          [side * 0.155, 0.03, -0.03],
          [side * 0.145, -0.1, -0.02],
          [side * 0.095, -0.165, -0.01],
        ],
        0.042,
        0.018,
        0.02,
        0.008,
      );
    }
    // Back curtain strands
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.034;
      addStrand(
        [
          [x * 0.6, 0.13, -0.06],
          [x, 0.03, -0.148 + Math.abs(i) * 0.01],
          [x * 0.9, -0.13, -0.132 + Math.abs(i) * 0.01],
          [x * 0.75, -0.185, -0.085],
        ],
        0.038,
        0.02,
        0.018,
        0.008,
      );
    }
  } else if (hairId === 'hair-curls') {
    // Fluffy Curls: bouncy spiral ringlet curls framing cheeks and crown
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.036;
      addStrand(
        [
          [x * 0.5, 0.155, 0.04],
          [x * 0.9, 0.12, 0.132],
          [x * 1.05, 0.065, 0.138 - Math.abs(i) * 0.01],
        ],
        0.028,
        0.012,
        0.016,
        0.008,
      );
    }
    // Spiral curl puffs around sides & back
    const curlClusters: Array<[number, number, number, number]> = [
      [-0.145, 0.075, 0.025, 0.056],
      [0.145, 0.075, 0.025, 0.056],
      [-0.158, -0.01, -0.015, 0.06],
      [0.158, -0.01, -0.015, 0.06],
      [-0.135, -0.095, -0.03, 0.054],
      [0.135, -0.095, -0.03, 0.054],
      [0, 0.155, -0.05, 0.068],
      [-0.085, 0.12, -0.09, 0.064],
      [0.085, 0.12, -0.09, 0.064],
      [0, 0.02, -0.14, 0.072],
      [-0.075, -0.075, -0.125, 0.062],
      [0.075, -0.075, -0.125, 0.062],
    ];
    for (const [cx, cy, cz, r] of curlClusters) {
      const geo = new THREE.IcosahedronGeometry(r, 2);
      const pos = geo.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const vx = pos.getX(k);
        const vy = pos.getY(k);
        const vz = pos.getZ(k);
        const ripple = 1 + 0.14 * Math.sin(vx * 45 + vy * 35);
        pos.setXYZ(k, vx * ripple, vy * ripple, vz * ripple);
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, cy < 0 ? shadowHairMat : hairMat);
      mesh.position.set(cx, cy, cz);
      mesh.castShadow = true;
      group.add(mesh);
    }
  } else if (hairId === 'hair-braids') {
    // Twin Braids: parted bangs + plaited side braids + rose ribbon ties
    for (const side of [-1, 1]) {
      addStrand(
        [
          [side * 0.01, 0.15, 0.06],
          [side * 0.08, 0.12, 0.115],
          [side * 0.125, 0.04, 0.095],
        ],
        0.028,
        0.012,
        0.015,
        0.007,
      );
      // Woven braid segments draping down front-sides of shoulders
      for (let b = 0; b < 7; b++) {
        const y = -0.02 - b * 0.042;
        const x = side * (0.138 + b * 0.003);
        const z = -0.01 + b * 0.011;
        const r = 0.024 - b * 0.0018;
        const plaitGeo = new THREE.IcosahedronGeometry(r, 1);
        plaitGeo.scale(1.1, 1.35, 0.9);
        const plaitMesh = new THREE.Mesh(plaitGeo, b % 2 === 0 ? hairMat : shadowHairMat);
        plaitMesh.position.set(x, y, z);
        plaitMesh.rotation.z = side * 0.25;
        plaitMesh.castShadow = true;
        group.add(plaitMesh);
      }
      // Rose ribbon tie + tapered tassel tip
      const tieGeo = new THREE.TorusGeometry(0.017, 0.0055, 8, 16);
      const tieMesh = new THREE.Mesh(tieGeo, ribbonRoseMat);
      tieMesh.rotation.x = Math.PI / 2;
      tieMesh.position.set(side * 0.158, -0.295, 0.062);
      group.add(tieMesh);

      addStrand(
        [
          [side * 0.158, -0.298, 0.062],
          [side * 0.16, -0.34, 0.066],
        ],
        0.014,
        0.004,
        0.012,
        0.003,
      );
    }
  } else if (hairId === 'hair-waves') {
    // Long Waves: sweeping side-part bangs + lush cascading S-wave locks down the back & shoulders
    for (let i = -2; i <= 3; i++) {
      const x = i * 0.026;
      addStrand(
        [
          [-0.03, 0.155, 0.05],
          [x * 0.9, 0.12, 0.128],
          [x + 0.02, 0.055, 0.132 - Math.abs(i) * 0.01],
        ],
        0.024,
        0.009,
        0.014,
        0.006,
      );
    }
    for (const side of [-1, 1]) {
      addStrand(
        [
          [side * 0.08, 0.135, 0.01],
          [side * 0.152, 0.04, 0.04],
          [side * 0.165, -0.09, 0.01],
          [side * 0.155, -0.22, -0.03],
          [side * 0.14, -0.35, -0.04],
        ],
        0.036,
        0.014,
        0.018,
        0.007,
      );
    }
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.036;
      addStrand(
        [
          [x * 0.6, 0.135, -0.06],
          [x, 0.01, -0.152 + Math.abs(i) * 0.01],
          [x * 1.05, -0.13, -0.168 + Math.abs(i) * 0.01],
          [x * 0.95, -0.27, -0.148 + Math.abs(i) * 0.01],
          [x * 0.85, -0.39, -0.16],
        ],
        0.04,
        0.016,
        0.018,
        0.007,
      );
    }
  } else if (hairId === 'hair-bun') {
    // Ribbon Bun: neat swept bangs + high chignon bun with wrapped golden ribbon
    for (const side of [-1, 1]) {
      addStrand(
        [
          [0, 0.15, 0.055],
          [side * 0.075, 0.12, 0.12],
          [side * 0.132, 0.04, 0.08],
          [side * 0.11, -0.04, 0.02],
        ],
        0.028,
        0.009,
        0.015,
        0.005,
      );
    }
    const bunGeo = new THREE.SphereGeometry(0.066, 24, 18);
    bunGeo.scale(1.06, 0.92, 1.02);
    const bunMesh = new THREE.Mesh(bunGeo, hairMat);
    bunMesh.position.set(0, 0.192, -0.055);
    bunMesh.castShadow = true;
    group.add(bunMesh);

    const wrapGeo = new THREE.TorusGeometry(0.062, 0.012, 10, 24);
    const wrapMesh = new THREE.Mesh(wrapGeo, ribbonGoldMat);
    wrapMesh.rotation.x = Math.PI / 2 - 0.3;
    wrapMesh.position.set(0, 0.156, -0.042);
    group.add(wrapMesh);
  } else {
    // hair-shorthawk: Breezy sculpted crop with playful feathered crest spikes
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.028;
      addStrand(
        [
          [x * 0.5, 0.145, 0.03],
          [x * 0.95, 0.125, 0.125],
          [x * 1.15, 0.065, 0.135 - Math.abs(i) * 0.01],
        ],
        0.026,
        0.006,
        0.015,
        0.004,
      );
    }
    // Top crest tufts
    for (let i = -1; i <= 1; i++) {
      addStrand(
        [
          [i * 0.035, 0.14, -0.01],
          [i * 0.048, 0.188, 0.015],
          [i * 0.06, 0.172, 0.065],
        ],
        0.026,
        0.005,
        0.016,
        0.004,
      );
    }
  }

  return group;
}

function buildAccessoryAttachments(
  accessoryId: string | null,
  bones: RigBonesMap,
): THREE.Object3D[] {
  if (!accessoryId) return [];
  const created: THREE.Object3D[] = [];
  const attach = (bone: THREE.Bone, obj: THREE.Object3D) => {
    bone.add(obj);
    created.push(obj);
  };

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#F5C76B',
    roughness: 0.28,
    metalness: 0.45,
  });
  const outlineDarkMat = new THREE.MeshStandardMaterial({
    color: '#412C55',
    roughness: 0.45,
    metalness: 0.2,
  });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#FFF8EC', roughness: 0.65 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#397F79', roughness: 0.55 });
  const roseMat = new THREE.MeshStandardMaterial({ color: '#D76F85', roughness: 0.55 });
  const blueMat = new THREE.MeshPhysicalMaterial({
    color: '#5385B8',
    roughness: 0.72,
    sheen: 0.7,
    sheenColor: new THREE.Color('#DCEBFF'),
  });

  if (accessoryId === 'acc-cloud-pin') {
    const pin = new THREE.Group();
    for (const [x, y, r] of [
      [-0.016, 0, 0.013],
      [0, 0.007, 0.017],
      [0.017, 0.001, 0.012],
    ]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), creamMat);
      m.position.set(x, y, 0);
      m.scale.set(1.1, 0.9, 0.7);
      pin.add(m);
    }
    pin.position.set(0.098, 0.095, 0.098);
    pin.rotation.set(-0.2, 0.6, -0.2);
    attach(bones.head, pin);
  } else if (accessoryId === 'acc-leaf-clip') {
    const clip = new THREE.Group();
    const leafShape = createHeartPetalShape(1.4);
    const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.005,
      bevelEnabled: true,
      bevelSize: 0.002,
      bevelThickness: 0.002,
    });
    const m1 = new THREE.Mesh(leafGeo, leafMat);
    m1.rotation.z = 0.4;
    const m2 = new THREE.Mesh(leafGeo, leafMat);
    m2.scale.setScalar(0.75);
    m2.rotation.z = -0.35;
    m2.position.set(0.012, -0.006, 0.002);
    clip.add(m1, m2);
    clip.position.set(-0.105, 0.088, 0.095);
    clip.rotation.set(-0.15, -0.65, 0.2);
    attach(bones.head, clip);
  } else if (accessoryId === 'acc-star-brooch') {
    const brooch = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 20), outlineDarkMat);
    base.rotation.x = Math.PI / 2;
    const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.019, 0.007, 4), {
      depth: 0.006,
      bevelEnabled: true,
      bevelSize: 0.0015,
      bevelThickness: 0.0015,
    });
    const star = new THREE.Mesh(starGeo, goldMat);
    star.position.z = 0.003;
    brooch.add(base, star);
    brooch.position.set(0, 0.068, 0.095);
    attach(bones.chest, brooch);
  } else if (accessoryId === 'acc-ribbon') {
    const bow = new THREE.Group();
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.058, 12), roseMat);
      wing.scale.set(0.55, 1, 0.45);
      wing.rotation.z = side * (Math.PI / 2 + 0.15);
      wing.position.x = side * 0.028;
      bow.add(wing);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 14, 12), goldMat);
    bow.add(knot);
    bow.position.set(0, 0.158, 0.02);
    attach(bones.head, bow);
  } else if (accessoryId === 'acc-lantern-bag') {
    const bag = new THREE.Group();
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.004, 8, 20, Math.PI), outlineDarkMat);
    strap.position.y = 0.02;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.038, 0.072, 16),
      goldMat,
    );
    body.scale.set(1.1, 1, 0.72);
    body.position.y = -0.025;
    const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 16), creamMat);
    medallion.rotation.x = Math.PI / 2;
    medallion.position.set(0, -0.024, 0.027);
    bag.add(strap, body, medallion);
    bag.position.set(-0.024, -0.055, 0.01);
    attach(bones.handR, bag);
  } else if (accessoryId === 'acc-blue-scarf') {
    const scarf = new THREE.Group();
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.022, 14, 28), blueMat);
    collar.rotation.x = Math.PI / 2 + 0.12;
    scarf.add(collar);

    const tailGeo = buildTaperedStrandGeometry(
      [
        new THREE.Vector3(0.025, -0.005, 0.066),
        new THREE.Vector3(0.042, -0.085, 0.098),
        new THREE.Vector3(0.055, -0.175, 0.085),
      ],
      0.026,
      0.032,
      0.012,
      0.009,
      16,
      8,
    );
    const tail = new THREE.Mesh(tailGeo, blueMat);
    scarf.add(tail);
    scarf.position.set(0, 0.122, 0.005);
    attach(bones.chest, scarf);
  } else if (accessoryId === 'acc-flower-crown') {
    const crown = new THREE.Group();
    const vine = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.008, 8, 32), leafMat);
    vine.rotation.x = Math.PI / 2 - 0.18;
    crown.add(vine);
    const flowerSpecs: Array<[number, string]> = [
      [-0.55, '#D76F85'],
      [-0.22, '#FFF8EC'],
      [0, '#F5C76B'],
      [0.24, '#FFF8EC'],
      [0.55, '#D76F85'],
    ];
    for (const [ang, col] of flowerSpecs) {
      const fMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 });
      const flower = new THREE.Group();
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), fMat);
        pet.scale.set(1, 0.45, 1);
        pet.position.set(Math.cos(pa) * 0.013, 0, Math.sin(pa) * 0.013);
        flower.add(pet);
      }
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), goldMat);
      flower.add(center);
      const r = 0.134;
      flower.position.set(Math.sin(ang) * r, 0.025, Math.cos(ang) * r);
      flower.rotation.set(-0.55, ang, 0);
      crown.add(flower);
    }
    crown.position.set(0, 0.115, 0.004);
    attach(bones.head, crown);
  } else if (accessoryId === 'acc-moon-pin') {
    const crescentGeo = new THREE.ExtrudeGeometry(createCrescentShape(0.02, 0.015), {
      depth: 0.006,
      bevelEnabled: true,
      bevelSize: 0.0015,
      bevelThickness: 0.0015,
    });
    const moon = new THREE.Mesh(crescentGeo, goldMat);
    moon.position.set(0.048, 0.068, 0.088);
    moon.rotation.z = -0.3;
    attach(bones.chest, moon);
  } else if (accessoryId === 'acc-knit-hat') {
    const beret = new THREE.Group();
    const crownGeo = new THREE.SphereGeometry(0.148, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56);
    crownGeo.scale(1.08, 0.62, 1.08);
    const crownMesh = new THREE.Mesh(crownGeo, roseMat);
    crownMesh.position.set(-0.01, 0.03, 0);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.134, 0.016, 10, 32), creamMat);
    band.rotation.x = Math.PI / 2;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 12), creamMat);
    pom.position.set(-0.015, 0.125, -0.01);
    beret.add(crownMesh, band, pom);
    beret.position.set(-0.01, 0.105, -0.006);
    beret.rotation.set(-0.18, 0, 0.14);
    attach(bones.head, beret);
  } else if (accessoryId === 'acc-kite-pouch') {
    const pouch = new THREE.Group();
    const diamond = new THREE.Shape();
    diamond.moveTo(0, 0.044);
    diamond.lineTo(0.036, 0);
    diamond.lineTo(0, -0.048);
    diamond.lineTo(-0.036, 0);
    diamond.closePath();
    const body = new THREE.Mesh(
      new THREE.ExtrudeGeometry(diamond, {
        depth: 0.018,
        bevelEnabled: true,
        bevelSize: 0.004,
        bevelThickness: 0.004,
      }),
      leafMat,
    );
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.078, 0.024), goldMat);
    crossV.position.z = 0.009;
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.005, 0.024), goldMat);
    crossH.position.z = 0.009;
    pouch.add(body, crossV, crossH);
    pouch.position.set(0.02, -0.048, 0.01);
    attach(bones.handL, pouch);
  }

  return created;
}

/**
 * Attaches all interchangeable 3D clothing, hair, footwear, and accessories
 * directly onto the character's skeletal bones so outfits move smoothly without clipping.
 */
export function createWardrobeAttachmentManager(
  bones: RigBonesMap,
  skeleton: THREE.Skeleton,
): AttachedWardrobeHandle {
  const activeObjects: THREE.Object3D[] = [];
  const skirtRefs: THREE.Object3D[] = [];

  const clearAll = () => {
    for (const obj of activeObjects) {
      obj.parent?.remove(obj);
      disposeObjectTree(obj);
    }
    activeObjects.length = 0;
    skirtRefs.length = 0;
  };

  const addToBone = (bone: THREE.Bone, obj: THREE.Object3D) => {
    bone.add(obj);
    activeObjects.push(obj);
  };

  const update = (recipe: OutfitRecipe, textureSize: number, maxAnisotropy: number) => {
    clearAll();

    const clothesItem = WARDROBE_BY_ID[recipe.clothesId] ?? WARDROBE_BY_ID['dress-lantern'];
    const palette = getWardrobePalette(clothesItem.id, recipe.paletteId);
    const normalMap = getFabricNormalMap(maxAnisotropy);
    const fabricMap = getOutfitFabricTexture(
      clothesItem.id,
      palette.primary,
      palette.accent,
      textureSize,
      maxAnisotropy,
    );

    const isGlossyRaincoat = clothesItem.id === 'outfit-raincoat';
    const isVelvet =
      clothesItem.id === 'dress-constellation' ||
      clothesItem.id === 'outfit-stage' ||
      clothesItem.id === 'dress-parade';

    const primaryClothMat = new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      map: fabricMap,
      normalMap,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: isGlossyRaincoat ? 0.24 : isVelvet ? 0.78 : 0.64,
      metalness: 0.02,
      clearcoat: isGlossyRaincoat ? 0.75 : 0,
      sheen: isGlossyRaincoat ? 0 : 0.65,
      sheenColor: new THREE.Color(palette.accent),
      sheenRoughness: 0.65,
      side: THREE.DoubleSide,
    });

    const solidPrimaryMat = new THREE.MeshPhysicalMaterial({
      color: palette.primary,
      normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: isGlossyRaincoat ? 0.24 : 0.64,
      clearcoat: isGlossyRaincoat ? 0.75 : 0,
      sheen: isGlossyRaincoat ? 0 : 0.55,
      sheenColor: new THREE.Color(palette.accent),
    });

    const accentClothMat = new THREE.MeshPhysicalMaterial({
      color: palette.accent,
      normalMap,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughness: 0.58,
      sheen: 0.45,
      sheenColor: new THREE.Color('#FFFFFF'),
    });

    const creamMat = new THREE.MeshStandardMaterial({ color: '#FFF8EC', roughness: 0.65 });
    const darkTightsMat = new THREE.MeshStandardMaterial({ color: '#412C55', roughness: 0.75 });
    const goldMetalMat = new THREE.MeshStandardMaterial({
      color: '#F5C76B',
      roughness: 0.28,
      metalness: 0.5,
    });

    // 1. Tailored Skinned Bodice hugging Torso Bones (Spine 1, Chest 2)
    // Uses slightly larger radial dimensions (+0.011m) than base body so zero clipping ever occurs!
    const isBlousePinafore = clothesItem.id === 'dress-garden';
    const isWhiteShirt = clothesItem.id === 'outfit-kite' || clothesItem.id === 'outfit-stage';
    const bodiceMat = isBlousePinafore || isWhiteShirt ? accentClothMat : solidPrimaryMat;

    const bodiceGeo = buildLoftedSkinnedMeshGeometry(
      [
        {
          center: [0, 0.69, 0],
          rx: 0.118,
          rz: 0.088,
          frontPush: 0.008,
          bones: [{ index: 0, weight: 0.8 }, { index: 1, weight: 0.2 }],
        },
        {
          center: [0, 0.84, 0],
          rx: 0.094,
          rz: 0.072,
          frontPush: 0.006,
          bones: [{ index: 1, weight: 0.7 }, { index: 2, weight: 0.3 }],
        },
        {
          center: [0, 0.99, 0.004],
          rx: 0.116,
          rz: 0.084,
          frontPush: 0.022,
          bones: [{ index: 2, weight: 1 }],
        },
        {
          center: [0, 1.095, 0],
          rx: 0.125,
          rz: 0.076,
          frontPush: 0.005,
          bones: [{ index: 2, weight: 1 }],
        },
      ],
      28,
      false,
      false,
    );
    const bodiceMesh = new THREE.SkinnedMesh(bodiceGeo, bodiceMat);
    bodiceMesh.castShadow = true;
    bodiceMesh.receiveShadow = true;
    bodiceMesh.bind(skeleton);
    // Attach directly to scene root sibling via hips parent (character root)
    if (bones.hips.parent) {
      bones.hips.parent.add(bodiceMesh);
      activeObjects.push(bodiceMesh);
    }

    // 2. Bodice Tailored Details (Collars, Bibs, Belts, Lapels, Buttons) attached to Chest/Spine
    const chestGroup = new THREE.Group();
    if (clothesItem.id === 'dress-lantern') {
      // Cozy Peter Pan collar + waist sash + ribbon bow
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.014, 10, 24),
        accentClothMat,
      );
      collar.rotation.x = Math.PI / 2 + 0.15;
      collar.position.set(0, 0.095, 0.006);
      chestGroup.add(collar);

      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.098, 0.04, 24), accentClothMat);
      belt.scale.set(1, 1, 0.8);
      belt.position.set(0, -0.11, 0.005);
      chestGroup.add(belt);
    } else if (clothesItem.id === 'dress-garden') {
      // Pinafore bib & shoulder straps + wooden buttons + embroidered blossom
      const bib = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.03), solidPrimaryMat);
      bib.position.set(0, -0.02, 0.076);
      chestGroup.add(bib);
      for (const sx of [-0.056, 0.056]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.14, 0.12), solidPrimaryMat);
        strap.position.set(sx, 0.04, 0.01);
        chestGroup.add(strap);
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 12), accentClothMat);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(sx, 0.04, 0.093);
        chestGroup.add(btn);
      }
    } else if (clothesItem.id === 'outfit-raincoat' || clothesItem.id === 'outfit-lantern-coat') {
      // Toggle buttons + cozy hood collar + pockets
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.08, 0.02, 10, 24),
        accentClothMat,
      );
      collar.rotation.x = Math.PI / 2 + 0.15;
      collar.position.set(0, 0.098, 0);
      chestGroup.add(collar);
      for (let b = 0; b < 3; b++) {
        const toggle = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.005, 0.018, 4, 8),
          accentClothMat,
        );
        toggle.rotation.z = Math.PI / 2;
        toggle.position.set(0, 0.045 - b * 0.06, 0.095);
        chestGroup.add(toggle);
      }
    } else if (clothesItem.id === 'outfit-stage' || clothesItem.id === 'outfit-library') {
      // Tailored V-neck vest lapels + front pocket squares
      for (const side of [-1, 1]) {
        const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.19, 0.025), solidPrimaryMat);
        lapel.position.set(side * 0.056, -0.02, 0.075);
        lapel.rotation.z = side * -0.14;
        chestGroup.add(lapel);
      }
      if (clothesItem.id === 'outfit-stage') {
        const bowtie = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.04, 8), accentClothMat);
        bowtie.rotation.z = Math.PI / 2;
        bowtie.position.set(0, 0.085, 0.082);
        chestGroup.add(bowtie);
      }
    } else if (clothesItem.id === 'dress-moon' || clothesItem.id === 'dress-constellation') {
      const emblemGeo =
        clothesItem.id === 'dress-moon'
          ? new THREE.ExtrudeGeometry(createCrescentShape(0.026, 0.019), { depth: 0.006, bevelEnabled: true, bevelSize: 0.001, bevelThickness: 0.001 })
          : new THREE.ExtrudeGeometry(createStarShape(0.026, 0.009, 4), { depth: 0.006, bevelEnabled: true, bevelSize: 0.001, bevelThickness: 0.001 });
      const emblem = new THREE.Mesh(emblemGeo, goldMetalMat);
      emblem.position.set(0, 0.02, 0.092);
      chestGroup.add(emblem);
    } else {
      // Classic waist sash
      const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.098, 0.036, 24), accentClothMat);
      sash.scale.set(1, 1, 0.82);
      sash.position.set(0, -0.11, 0.004);
      chestGroup.add(sash);
    }
    addToBone(bones.chest, chestGroup);

    // 3. Sleeves on UpperArm & Forearm Bones (Long, Puffed, or Flutter)
    const isPuffedSleeve =
      clothesItem.id === 'dress-garden' ||
      clothesItem.id === 'dress-flower' ||
      clothesItem.id === 'dress-petal' ||
      clothesItem.id === 'dress-moon' ||
      clothesItem.id === 'dress-constellation' ||
      clothesItem.id === 'dress-kite';
    const isShortFlutter = clothesItem.id === 'dress-parade';
    const sleeveMat =
      clothesItem.id === 'dress-garden' ||
      clothesItem.id === 'outfit-kite' ||
      clothesItem.id === 'dress-flower' ||
      clothesItem.id === 'dress-constellation' ||
      clothesItem.id === 'dress-kite' ||
      clothesItem.id === 'dress-parade'
        ? accentClothMat
        : clothesItem.id === 'outfit-stage'
          ? creamMat
          : solidPrimaryMat;

    for (const side of [
      { upper: bones.upperArmL, fore: bones.forearmL, sign: 1 },
      { upper: bones.upperArmR, fore: bones.forearmR, sign: -1 },
    ]) {
      const sGroup = new THREE.Group();
      if (isPuffedSleeve || isShortFlutter) {
        const puffGeo = new THREE.SphereGeometry(isShortFlutter ? 0.048 : 0.056, 16, 14);
        puffGeo.scale(1, 1.25, 1);
        const puff = new THREE.Mesh(puffGeo, sleeveMat);
        puff.position.set(0, -0.055, 0);
        puff.castShadow = true;
        sGroup.add(puff);
      } else {
        const upperSleeve = new THREE.Mesh(
          new THREE.CylinderGeometry(0.044, 0.038, 0.21, 16),
          side.sign === -1 && clothesItem.id === 'outfit-patchwork' ? accentClothMat : sleeveMat,
        );
        upperSleeve.position.set(0, -0.105, 0);
        upperSleeve.castShadow = true;
        sGroup.add(upperSleeve);

        const foreGroup = new THREE.Group();
        const foreSleeve = new THREE.Mesh(
          new THREE.CylinderGeometry(0.038, 0.034, 0.19, 16),
          side.sign === -1 && clothesItem.id === 'outfit-patchwork' ? accentClothMat : sleeveMat,
        );
        foreSleeve.position.set(0, -0.095, 0);
        foreSleeve.castShadow = true;
        foreGroup.add(foreSleeve);

        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 8, 18), accentClothMat);
        cuff.rotation.x = Math.PI / 2;
        cuff.position.set(0, -0.185, 0);
        foreGroup.add(cuff);
        addToBone(side.fore, foreGroup);
      }
      addToBone(side.upper, sGroup);
    }

    // 4. Lower Garment (Pleated Skirt, Tiered Dress, Long Coat Skirt, or Tailored Trousers)
    const isPants =
      clothesItem.id === 'outfit-kite' ||
      clothesItem.id === 'outfit-library' ||
      clothesItem.id === 'outfit-stage' ||
      clothesItem.id === 'outfit-moon';
    const isCoatOverPants =
      clothesItem.id === 'outfit-raincoat' || clothesItem.id === 'outfit-lantern-coat';

    if (isPants || isCoatOverPants) {
      const pantMat =
        clothesItem.id === 'outfit-library'
          ? accentClothMat
          : isCoatOverPants
            ? darkTightsMat
            : solidPrimaryMat;
      // Hip shorts shell + tailored trouser legs skinned/attached to Thigh & Shin
      const pelvisShell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.116, 0.128, 0.13, 24),
        pantMat,
      );
      pelvisShell.scale.set(1, 1, 0.84);
      pelvisShell.position.set(0, 0.02, 0.004);
      addToBone(bones.hips, pelvisShell);

      for (const leg of [
        { thigh: bones.thighL, shin: bones.shinL },
        { thigh: bones.thighR, shin: bones.shinR },
      ]) {
        const thighPant = new THREE.Mesh(
          new THREE.CylinderGeometry(0.064, 0.054, 0.31, 18),
          pantMat,
        );
        thighPant.position.set(0, -0.155, 0);
        thighPant.castShadow = true;
        addToBone(leg.thigh, thighPant);

        const shinPant = new THREE.Mesh(
          new THREE.CylinderGeometry(0.053, 0.044, 0.25, 18),
          pantMat,
        );
        shinPant.position.set(0, -0.125, 0);
        shinPant.castShadow = true;
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 18), accentClothMat);
        cuff.rotation.x = Math.PI / 2;
        cuff.position.set(0, -0.245, 0);
        const shinWrap = new THREE.Group();
        shinWrap.add(shinPant, cuff);
        addToBone(leg.shin, shinWrap);
      }
    }

    if (!isPants) {
      // Draped pleated skirt / coat skirt attached to Hips
      const skirtRoot = new THREE.Group();
      const skirtHeight =
        clothesItem.id === 'dress-moon' ||
        clothesItem.id === 'dress-constellation' ||
        clothesItem.id === 'dress-parade'
          ? 0.45
          : isCoatOverPants
            ? 0.33
            : 0.37;

      const skirtGeo = buildPleatedSkirtGeometry({
        topY: 0.145,
        bottomY: 0.145 - skirtHeight,
        topRx: 0.108,
        topRz: 0.084,
        bottomRx: isCoatOverPants ? 0.21 : 0.275,
        bottomRz: isCoatOverPants ? 0.18 : 0.255,
        pleatCount: clothesItem.id === 'dress-petal' ? 10 : 16,
        pleatDepth: isCoatOverPants ? 0.01 : 0.018,
        flareCurve: 0.82,
        scallopCount: clothesItem.id === 'dress-flower' || clothesItem.id === 'dress-petal' ? 10 : 0,
        scallopAmp: 0.025,
        radialSegments: 48,
        heightSegments: 12,
      });
      const skirtMesh = new THREE.Mesh(skirtGeo, primaryClothMat);
      skirtMesh.castShadow = true;
      skirtMesh.receiveShadow = true;
      skirtRoot.add(skirtMesh);

      if (clothesItem.id === 'dress-petal') {
        const underSkirtGeo = buildPleatedSkirtGeometry({
          topY: 0.06,
          bottomY: -0.27,
          topRx: 0.125,
          topRz: 0.1,
          bottomRx: 0.295,
          bottomRz: 0.27,
          pleatCount: 14,
          pleatDepth: 0.016,
          flareCurve: 0.8,
          radialSegments: 40,
          heightSegments: 10,
        });
        const underSkirt = new THREE.Mesh(underSkirtGeo, accentClothMat);
        underSkirt.castShadow = true;
        skirtRoot.add(underSkirt);
      }

      skirtRoot.position.set(0, 0.02, 0.004);
      addToBone(bones.hips, skirtRoot);
      skirtRefs.push(skirtRoot);
    }

    // 5. Matching Shoes
    const shoeStyle =
      clothesItem.id === 'outfit-kite'
        ? 'sneaker'
        : clothesItem.id === 'dress-garden' ||
            clothesItem.id === 'outfit-raincoat' ||
            clothesItem.id === 'outfit-patchwork' ||
            clothesItem.id === 'outfit-lantern-coat' ||
            clothesItem.id === 'outfit-moon'
          ? 'boot'
          : 'maryjane';
    const shoeObjects = buildShoePair(shoeStyle, palette.primary, palette.accent, bones);
    activeObjects.push(...shoeObjects);

    // 6. Volumetric Hairstyle attached to Head bone
    const hairObj = buildHairMesh(recipe.hairId, recipe.customerId);
    addToBone(bones.head, hairObj);

    // 7. Accessories attached to exact bones
    const accObjs = buildAccessoryAttachments(recipe.accessoryId, bones);
    activeObjects.push(...accObjs);
  };

  const setSkirtSway = (time: number, swayStrength: number) => {
    for (const skirt of skirtRefs) {
      skirt.rotation.z = Math.sin(time * 2.1) * 0.022 * swayStrength;
      skirt.rotation.x = Math.cos(time * 1.6) * 0.018 * swayStrength;
    }
  };

  return {
    update,
    setSkirtSway,
    dispose: clearAll,
  };
}
