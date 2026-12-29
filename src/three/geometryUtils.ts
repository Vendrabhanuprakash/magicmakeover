import * as THREE from 'three';

export interface LoftRing {
  center: [number, number, number];
  rx: number;
  rz: number;
  /** Optional sagittal Z asymmetry (e.g. bust/hip/calf curve), positive = front */
  frontPush?: number;
  /** Optional twist or superellipse exponent (2 = ellipse, >2 = squircle) */
  power?: number;
  /** Up to 2 bone influences blended per ring for clean skeletal skinning */
  bones: Array<{ index: number; weight: number }>;
  /** V coordinate override (0..1) */
  v?: number;
}

/**
 * Generates a smooth, watertight, UV-mapped, skinned BufferGeometry by lofting
 * elliptical/sculpted anatomical cross-section rings with Catmull-Rom vertical
 * subdivision when extra smoothness is needed.
 */
export function buildLoftedSkinnedMeshGeometry(
  rings: LoftRing[],
  radialSegments = 24,
  capBottom = true,
  capTop = true,
): THREE.BufferGeometry {
  const ringCount = rings.length;
  const cols = radialSegments + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < ringCount; r++) {
    const ring = rings[r];
    const v = ring.v ?? (ringCount > 1 ? r / (ringCount - 1) : 0);
    const p = ring.power ?? 2;

    const b0 = ring.bones[0] ?? { index: 0, weight: 1 };
    const b1 = ring.bones[1] ?? { index: 0, weight: 0 };
    const wSum = b0.weight + b1.weight || 1;
    const w0 = b0.weight / wSum;
    const w1 = b1.weight / wSum;

    for (let c = 0; c < cols; c++) {
      const u = c / radialSegments;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Superellipse shaping for subtle anatomical squircle contours where needed
      const sx = Math.sign(cosT) * Math.pow(Math.abs(cosT), 2 / p);
      const sz = Math.sign(sinT) * Math.pow(Math.abs(sinT), 2 / p);

      const frontBoost = ring.frontPush ? Math.max(0, sinT) * ring.frontPush : 0;
      const x = ring.center[0] + sx * ring.rx;
      const y = ring.center[1];
      const z = ring.center[2] + sz * ring.rz + frontBoost;

      positions.push(x, y, z);
      uvs.push(u, v);
      skinIndices.push(b0.index, b1.index, 0, 0);
      skinWeights.push(w0, w1, 0, 0);
    }
  }

  for (let r = 0; r < ringCount - 1; r++) {
    for (let c = 0; c < radialSegments; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, d, b);
      indices.push(b, d, e);
    }
  }

  if (capBottom && ringCount > 0) {
    const first = rings[0];
    const centerIdx = positions.length / 3;
    const b0 = first.bones[0] ?? { index: 0, weight: 1 };
    const b1 = first.bones[1] ?? { index: 0, weight: 0 };
    const wSum = b0.weight + b1.weight || 1;
    positions.push(first.center[0], first.center[1], first.center[2]);
    uvs.push(0.5, 0);
    skinIndices.push(b0.index, b1.index, 0, 0);
    skinWeights.push(b0.weight / wSum, b1.weight / wSum, 0, 0);
    for (let c = 0; c < radialSegments; c++) {
      indices.push(centerIdx, c + 1, c);
    }
  }

  if (capTop && ringCount > 0) {
    const last = rings[ringCount - 1];
    const base = (ringCount - 1) * cols;
    const centerIdx = positions.length / 3;
    const b0 = last.bones[0] ?? { index: 0, weight: 1 };
    const b1 = last.bones[1] ?? { index: 0, weight: 0 };
    const wSum = b0.weight + b1.weight || 1;
    positions.push(last.center[0], last.center[1], last.center[2]);
    uvs.push(0.5, 1);
    skinIndices.push(b0.index, b1.index, 0, 0);
    skinWeights.push(b0.weight / wSum, b1.weight / wSum, 0, 0);
    for (let c = 0; c < radialSegments; c++) {
      indices.push(centerIdx, base + c, base + c + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a draped pleated garment (skirt, tunic hem, coat skirt, tiered flounce)
 * with realistic radial fabric folds, subtle thickness/lining, and smooth vertex normals.
 */
export function buildPleatedSkirtGeometry(options: {
  topY: number;
  bottomY: number;
  topRx: number;
  topRz: number;
  bottomRx: number;
  bottomRz: number;
  pleatCount?: number;
  pleatDepth?: number;
  flareCurve?: number; // < 1 bell, > 1 A-line
  scallopCount?: number;
  scallopAmp?: number;
  radialSegments?: number;
  heightSegments?: number;
}): THREE.BufferGeometry {
  const {
    topY,
    bottomY,
    topRx,
    topRz,
    bottomRx,
    bottomRz,
    pleatCount = 14,
    pleatDepth = 0.016,
    flareCurve = 0.78,
    scallopCount = 0,
    scallopAmp = 0,
    radialSegments = 48,
    heightSegments = 12,
  } = options;

  const cols = radialSegments + 1;
  const rows = heightSegments + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    const t = r / heightSegments; // 0 = top waist, 1 = hem
    const curvedT = Math.pow(t, flareCurve);
    const rx = THREE.MathUtils.lerp(topRx, bottomRx, curvedT);
    const rz = THREE.MathUtils.lerp(topRz, bottomRz, curvedT);
    const baseY = THREE.MathUtils.lerp(topY, bottomY, t);

    for (let c = 0; c < cols; c++) {
      const u = c / radialSegments;
      const theta = u * Math.PI * 2;
      const pleat =
        Math.sin(theta * pleatCount) * pleatDepth * (0.15 + 0.85 * Math.pow(t, 1.25));
      const secondaryFold =
        Math.cos(theta * 5 + 0.4) * (pleatDepth * 0.45) * Math.pow(t, 1.1);
      const scallopY =
        scallopCount > 0
          ? Math.abs(Math.sin(theta * scallopCount * 0.5)) * scallopAmp * Math.pow(t, 3)
          : 0;

      const x = Math.cos(theta) * (rx + pleat + secondaryFold);
      const z = Math.sin(theta) * (rz + pleat + secondaryFold) + t * 0.012;
      const y = baseY - scallopY;

      positions.push(x, y, z);
      uvs.push(u, 1 - t);
    }
  }

  for (let r = 0; r < heightSegments; r++) {
    for (let c = 0; c < radialSegments; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, d, b);
      indices.push(b, d, e);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a tapered volumetric ribbon/strand along a 3D CatmullRomCurve3,
 * giving stylized anime/storybook hair strands & ribbons sharp sculpted tips
 * instead of uniform sausages.
 */
export function buildTaperedStrandGeometry(
  points: THREE.Vector3[],
  widthStart: number,
  widthEnd: number,
  thicknessStart: number,
  thicknessEnd: number,
  tubularSegments = 20,
  radialSegments = 8,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const cols = radialSegments + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const vPos = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Smooth swell near 25% length then graceful taper to tip
    const swell = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.72 + 0.28);
    const w = THREE.MathUtils.lerp(widthStart, widthEnd, t) * (0.65 + 0.35 * swell);
    const th = THREE.MathUtils.lerp(thicknessStart, thicknessEnd, t);

    for (let j = 0; j < cols; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      // Slight crescent cross-section for silky hair strand glint
      vPos.copy(pt).addScaledVector(N, cosT * th).addScaledVector(B, sinT * w);
      positions.push(vPos.x, vPos.y, vPos.z);
      uvs.push(u, t);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an anatomical sculpted stylized head mesh with eye-socket recesses,
 * nose bridge, gentle cheekbones, chin taper, and soft jawline.
 */
export function buildSculptedHeadGeometry(radialSegments = 40, heightSegments = 28): THREE.BufferGeometry {
  const baseR = 0.112;
  const geo = new THREE.SphereGeometry(baseR, radialSegments, heightSegments);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const ny = v.y / baseR;
    const nz = v.z / baseR;
    const nx = v.x / baseR;

    // Graceful oval storybook head + slender tapered jawline & soft chin
    let scaleX = 0.92;
    let scaleY = 1.09;
    let scaleZ = 0.97;

    if (ny < 0) {
      const jawT = Math.abs(ny);
      scaleX *= THREE.MathUtils.lerp(1.0, 0.52, Math.pow(jawT, 1.3));
      scaleZ *= THREE.MathUtils.lerp(1.0, 0.68, Math.pow(jawT, 1.25));
    } else {
      scaleX *= THREE.MathUtils.lerp(1.0, 1.02, Math.sin(ny * Math.PI * 0.6));
    }

    v.x *= scaleX;
    v.y *= scaleY;
    v.z *= scaleZ;

    // Front face sculpting (+Z)
    if (nz > 0.25) {
      // Soft rosy cheekbones
      const cheekDist = Math.hypot(Math.abs(nx) - 0.36, ny + 0.18);
      if (cheekDist < 0.42) {
        const boost = Math.cos((cheekDist / 0.42) * Math.PI * 0.5);
        v.z += 0.009 * boost * boost;
      }

      // Gentle orbital recess for large expressive eyes
      const eyeDist = Math.hypot(Math.abs(nx) - 0.31, ny + 0.02);
      if (eyeDist < 0.26) {
        const indent = Math.cos((eyeDist / 0.26) * Math.PI * 0.5);
        v.z -= 0.007 * indent;
      }

      // Delicate sculpted nose bridge & tip
      const noseDist = Math.hypot(nx / 0.14, (ny + 0.15) / 0.18);
      if (noseDist < 1.0) {
        const nosePush = Math.cos(noseDist * Math.PI * 0.5);
        v.z += 0.012 * nosePush * nosePush;
      }

      // Soft chin & mouth pillow
      const chinDist = Math.hypot(nx / 0.25, (ny + 0.54) / 0.22);
      if (chinDist < 1.0) {
        v.z += 0.006 * Math.cos(chinDist * Math.PI * 0.5);
      }
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  return geo;
}
