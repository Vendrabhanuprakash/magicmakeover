import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  tex: THREE.CanvasTexture,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 || repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatX > 1 || repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an expressive high-resolution anime/storybook eye iris texture
 * with gradient depth, pupil, starlight catchlights, and upper lid shadow.
 */
export function getEyeIrisTexture(customerId: string, maxAnisotropy = 4): THREE.CanvasTexture {
  const key = `iris:${customerId}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(256, 256);
  const cx = 128;
  const cy = 128;

  // Iris color themes per character
  const themes: Record<string, { outer: string; inner: string; ring: string }> = {
    mira: { outer: '#2B4C4A', inner: '#68B49E', ring: '#1B3130' },
    pip: { outer: '#2B4E78', inner: '#73B2E8', ring: '#18304F' },
    nia: { outer: '#472556', inner: '#A26DC4', ring: '#2B1336' },
  };
  const theme = themes[customerId] ?? themes.mira;

  // Clean sclera background
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, 256, 256);

  // Soft upper sclera shadow
  const scleraGrad = ctx.createLinearGradient(0, 0, 0, 150);
  scleraGrad.addColorStop(0, 'rgba(182, 165, 198, 0.45)');
  scleraGrad.addColorStop(1, 'rgba(255, 253, 249, 0)');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(0, 0, 256, 150);

  // Outer iris ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 82, 0, Math.PI * 2);
  ctx.fillStyle = theme.ring;
  ctx.fill();

  // Radial iris body gradient
  const irisGrad = ctx.createRadialGradient(cx, cy + 16, 16, cx, cy + 4, 78);
  irisGrad.addColorStop(0, theme.inner);
  irisGrad.addColorStop(0.55, theme.outer);
  irisGrad.addColorStop(1, theme.ring);
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 77, 0, Math.PI * 2);
  ctx.fillStyle = irisGrad;
  ctx.fill();

  // Fine iris fibers
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.28)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * 28, cy + 4 + Math.sin(angle) * 28);
    ctx.lineTo(cx + Math.cos(angle) * 70, cy + 4 + Math.sin(angle) * 70);
    ctx.stroke();
  }

  // Deep pupil
  ctx.beginPath();
  ctx.arc(cx, cy + 2, 31, 0, Math.PI * 2);
  ctx.fillStyle = '#1B1126';
  ctx.fill();

  // Warm lower iris bounce crescent
  const bounceGrad = ctx.createRadialGradient(cx, cy + 46, 4, cx, cy + 46, 42);
  bounceGrad.addColorStop(0, 'rgba(255, 232, 178, 0.85)');
  bounceGrad.addColorStop(1, 'rgba(255, 232, 178, 0)');
  ctx.fillStyle = bounceGrad;
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 74, 0, Math.PI * 2);
  ctx.fill();

  // Top lid ambient cast shadow over iris
  const lidShadow = ctx.createLinearGradient(0, cy - 82, 0, cy + 12);
  lidShadow.addColorStop(0, 'rgba(28, 16, 42, 0.65)');
  lidShadow.addColorStop(1, 'rgba(28, 16, 42, 0)');
  ctx.fillStyle = lidShadow;
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 80, 0, Math.PI * 2);
  ctx.fill();

  // Crisp glossy storybook catchlights
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(cx - 28, cy - 24, 21, 15, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx + 26, cy + 25, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.arc(cx + 32, cy - 20, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  const tex = configureTexture(new THREE.CanvasTexture(canvas), true, 1, 1, maxAnisotropy);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Generates face skin diffuse texture with natural blush, rosy cheek glow, soft nose bridge highlight,
 * character charm (Pip freckles / Mira subtle freckles), and fantasy face paint overlay!
 */
export function getFaceSkinTexture(
  customerId: string,
  skinTone: string,
  paintId: string | null,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const key = `face:${customerId}:${skinTone}:${paintId ?? 'none'}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = skinTone;
  ctx.fillRect(0, 0, 512, 512);

  // Soft warm forehead/crown shading & chin warmth
  const topGrad = ctx.createLinearGradient(0, 0, 0, 512);
  topGrad.addColorStop(0, 'rgba(255, 244, 232, 0.18)');
  topGrad.addColorStop(0.52, 'rgba(255, 240, 224, 0)');
  topGrad.addColorStop(1, 'rgba(130, 62, 52, 0.16)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft cheek blush centered on front face UVs (u = 0.25)
  const cx = 512 * 0.25;
  const cheekY = 512 * 0.54;
  const leftCheekX = cx - 44;
  const rightCheekX = cx + 44;

  for (const bx of [leftCheekX, rightCheekX]) {
    const blush = ctx.createRadialGradient(bx, cheekY, 2, bx, cheekY, 38);
    blush.addColorStop(0, 'rgba(232, 114, 134, 0.5)');
    blush.addColorStop(1, 'rgba(232, 114, 134, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(bx, cheekY, 38, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pip's signature freckles & Mira's light sunlit freckles across cheeks/nose bridge
  if (customerId === 'pip' || customerId === 'mira') {
    ctx.fillStyle = customerId === 'pip' ? 'rgba(164, 96, 62, 0.58)' : 'rgba(176, 108, 82, 0.28)';
    const freckles = [
      [leftCheekX - 10, cheekY - 6],
      [leftCheekX + 4, cheekY - 2],
      [leftCheekX - 2, cheekY + 6],
      [rightCheekX + 10, cheekY - 6],
      [rightCheekX - 4, cheekY - 2],
      [rightCheekX + 2, cheekY + 6],
      [cx - 6, cheekY - 12],
      [cx + 6, cheekY - 12],
    ];
    for (const [fx, fy] of freckles) {
      ctx.beginPath();
      ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle nose highlight
  const noseGlow = ctx.createRadialGradient(cx, 512 * 0.545, 1, cx, 512 * 0.545, 12);
  noseGlow.addColorStop(0, 'rgba(255, 244, 232, 0.25)');
  noseGlow.addColorStop(1, 'rgba(255, 244, 232, 0)');
  ctx.fillStyle = noseGlow;
  ctx.beginPath();
  ctx.arc(cx, 512 * 0.545, 12, 0, Math.PI * 2);
  ctx.fill();

  // Fantasy face paint decals painted directly onto cheeks
  if (paintId === 'paint-gold-dots') {
    for (const side of [-1, 1]) {
      const ox = cx + side * 42;
      const oy = cheekY - 4;
      const dots = [
        [0, 0, 5.2],
        [side * 12, 5, 3.8],
        [-side * 10, 9, 3.1],
      ];
      for (const [dx, dy, r] of dots) {
        ctx.fillStyle = '#F5C76B';
        ctx.beginPath();
        ctx.arc(ox + dx, oy + dy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#9C6B19';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
  } else if (paintId === 'paint-petal-confetti') {
    const colors = ['#D76F85', '#397F79', '#F5C76B'];
    for (const side of [-1, 1]) {
      const ox = cx + side * 42;
      const oy = cheekY - 2;
      for (let p = 0; p < 3; p++) {
        ctx.save();
        ctx.translate(ox + side * (p - 1) * 9, oy + (p % 2) * 7);
        ctx.rotate(side * (p * 0.55 - 0.4));
        ctx.fillStyle = colors[p];
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.5, 3.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  } else if (paintId === 'paint-star-motif') {
    for (const side of [-1, 1]) {
      const ox = cx + side * 43;
      const oy = cheekY - 4;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.fillStyle = '#F5C76B';
      ctx.strokeStyle = '#412C55';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? 10 : 3.8;
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (paintId === 'paint-blue-swirls') {
    for (const side of [-1, 1]) {
      const ox = cx + side * 42;
      const oy = cheekY - 2;
      ctx.strokeStyle = '#5385B8';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ox - side * 12, oy + 2);
      ctx.quadraticCurveTo(ox, oy - 10, ox + side * 11, oy + 2);
      ctx.quadraticCurveTo(ox + side * 3, oy + 10, ox - side * 3, oy + 3);
      ctx.stroke();
    }
  }

  const tex = configureTexture(new THREE.CanvasTexture(canvas), true, 1, 1, maxAnisotropy);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Generates seamless woven fabric normal map for tactile textile realism.
 */
export function getFabricNormalMap(maxAnisotropy = 4): THREE.CanvasTexture {
  const key = 'fabric-normal-v1';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const threadX = Math.sin((x / size) * Math.PI * 32);
      const threadY = Math.sin((y / size) * Math.PI * 32);
      const checker = ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0 ? 1 : -1) * 0.35;
      const nx = Math.max(-1, Math.min(1, threadX * 0.25 + checker * 0.15));
      const ny = Math.max(-1, Math.min(1, threadY * 0.25 - checker * 0.15));
      const nz = Math.sqrt(Math.max(0.01, 1 - nx * nx - ny * ny));
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  // Store in a compatible way? Let's return CanvasTexture-free or cast carefully:
  const [canvas, ctx] = makeCanvas(size, size);
  const imgData = ctx.createImageData(size, size);
  imgData.data.set(data);
  ctx.putImageData(imgData, 0, 0);
  const canvasTex = configureTexture(new THREE.CanvasTexture(canvas), false, 8, 8, maxAnisotropy);
  tex.dispose();
  textureCache.set(key, canvasTex);
  return canvasTex;
}

/**
 * Generates customized patterned & embroidered fabric textures per outfit + palette!
 */
export function getOutfitFabricTexture(
  outfitId: string,
  primary: string,
  accent: string,
  size = 512,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const key = `fabric:${outfitId}:${primary}:${accent}:${size}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(size, size);
  const s = size;

  // Base cloth color
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, s, s);

  // Subtle woven linen/silk shading gradient from top to hem
  const foldGrad = ctx.createLinearGradient(0, 0, 0, s);
  foldGrad.addColorStop(0, 'rgba(255,255,255,0.08)');
  foldGrad.addColorStop(0.5, 'rgba(0,0,0,0)');
  foldGrad.addColorStop(1, 'rgba(24, 14, 36, 0.16)');
  ctx.fillStyle = foldGrad;
  ctx.fillRect(0, 0, s, s);

  // Micro-weave texture lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = Math.max(1, s / 256);
  const step = Math.max(6, Math.floor(s / 64));
  for (let i = 0; i < s; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, s);
    ctx.stroke();
  }

  // Outfit-specific embroidery, scalloped hems, constellations, patchwork & stripes
  if (outfitId === 'dress-lantern') {
    // Scalloped cream hem band
    ctx.fillStyle = accent;
    ctx.fillRect(0, s * 0.86, s, s * 0.14);
    ctx.strokeStyle = '#412C55';
    ctx.lineWidth = s * 0.008;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.86);
    ctx.lineTo(s, s * 0.86);
    ctx.stroke();

    // Embroidered glowing paper lanterns around lower skirt
    for (let i = 0; i < 6; i++) {
      const lx = (i + 0.5) * (s / 6);
      const ly = s * 0.72;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(lx, ly, s * 0.036, s * 0.046, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#412C55';
      ctx.lineWidth = s * 0.006;
      ctx.stroke();
      // Tassel
      ctx.strokeStyle = '#D76F85';
      ctx.beginPath();
      ctx.moveTo(lx, ly + s * 0.048);
      ctx.lineTo(lx, ly + s * 0.085);
      ctx.stroke();
    }
  } else if (outfitId === 'dress-garden' || outfitId === 'dress-flower' || outfitId === 'dress-petal') {
    // Dashed embroidered botanical border + blossoms
    ctx.strokeStyle = accent;
    ctx.lineWidth = s * 0.014;
    ctx.setLineDash([s * 0.03, s * 0.02]);
    ctx.beginPath();
    ctx.moveTo(0, s * 0.88);
    ctx.lineTo(s, s * 0.88);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 8; i++) {
      const fx = (i + 0.5) * (s / 8);
      const fy = s * (0.64 + (i % 2) * 0.12);
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * s * 0.02, fy + Math.sin(a) * s * 0.02, s * 0.014, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#D76F85';
      ctx.beginPath();
      ctx.arc(fx, fy, s * 0.01, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (outfitId === 'dress-moon' || outfitId === 'dress-constellation' || outfitId === 'dress-parade') {
    // Golden celestial constellations & stars
    ctx.strokeStyle = accent;
    ctx.lineWidth = s * 0.006;
    ctx.setLineDash([s * 0.018, s * 0.015]);
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const sx = (i / 8) * s;
      const sy = s * (0.58 + Math.sin(i * 1.4) * 0.14);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 10; i++) {
      const sx = ((i + 0.4) / 10) * s;
      const sy = s * (0.45 + ((i * 37) % 40) * 0.01);
      ctx.fillStyle = accent;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const r = k % 2 === 0 ? s * 0.022 : s * 0.008;
        const a = (k / 8) * Math.PI * 2;
        if (k === 0) ctx.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
        else ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = accent;
    ctx.fillRect(0, s * 0.91, s, s * 0.045);
  } else if (outfitId === 'outfit-patchwork') {
    // Hand-stitched cozy quilt squares
    const cols = 4;
    const cell = s / cols;
    for (let r = 0; r < cols; r++) {
      for (let c = 0; c < cols; c++) {
        if ((r + c) % 2 === 0) {
          ctx.fillStyle = accent;
          ctx.fillRect(c * cell + 4, r * cell + 4, cell - 8, cell - 8);
        } else if ((r * 3 + c) % 3 === 0) {
          ctx.fillStyle = '#FFF8EC';
          ctx.fillRect(c * cell + 4, r * cell + 4, cell - 8, cell - 8);
        }
        ctx.strokeStyle = 'rgba(65, 44, 85, 0.45)';
        ctx.lineWidth = s * 0.006;
        ctx.setLineDash([s * 0.02, s * 0.015]);
        ctx.strokeRect(c * cell + 6, r * cell + 6, cell - 12, cell - 12);
        ctx.setLineDash([]);
      }
    }
  } else if (outfitId === 'dress-kite' || outfitId === 'outfit-kite') {
    // Diagonal festive ribbon stripe + kite diamonds
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.62);
    ctx.lineTo(s, s * 0.82);
    ctx.lineTo(s, s * 0.92);
    ctx.lineTo(0, s * 0.72);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 4; i++) {
      const kx = (i + 0.5) * (s / 4);
      const ky = s * 0.52;
      ctx.fillStyle = '#FFF8EC';
      ctx.beginPath();
      ctx.moveTo(kx, ky - s * 0.045);
      ctx.lineTo(kx + s * 0.035, ky);
      ctx.lineTo(kx, ky + s * 0.045);
      ctx.lineTo(kx - s * 0.035, ky);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#412C55';
      ctx.lineWidth = s * 0.006;
      ctx.stroke();
    }
  } else {
    // Tailored trim border for coats, cardigans, waistcoats, raincoats
    ctx.fillStyle = accent;
    ctx.fillRect(0, s * 0.88, s, s * 0.06);
  }

  const tex = configureTexture(new THREE.CanvasTexture(canvas), true, 1, 1, maxAnisotropy);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Hardwood plank parquet floor texture for the boutique studio.
 */
export function getWoodFloorTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const key = 'wood-floor-v1';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#D9B68C';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  const tones = ['#D6AE80', '#DFBA8E', '#CE9F70', '#E2BF96'];
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const offset = (row % 2) * 128;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + offset;
      ctx.fillStyle = tones[(row + col + 4) % tones.length];
      ctx.fillRect(x, y, 254, plankH - 2);
      // Subtle grain lines
      ctx.strokeStyle = 'rgba(130, 82, 42, 0.16)';
      ctx.lineWidth = 1.5;
      for (let g = 8; g < plankH - 6; g += 11) {
        ctx.beginPath();
        ctx.moveTo(x + 4, y + g);
        ctx.bezierCurveTo(x + 80, y + g + 3, x + 170, y + g - 3, x + 250, y + g);
        ctx.stroke();
      }
      // Seam bevel
      ctx.strokeStyle = 'rgba(84, 52, 32, 0.25)';
      ctx.strokeRect(x, y, 256, plankH);
    }
  }

  const tex = configureTexture(new THREE.CanvasTexture(canvas), true, 3, 3, maxAnisotropy);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Woven circular patchwork rug texture (for Floor Decor slot).
 */
export function getPatchworkRugTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const key = 'patchwork-rug-v1';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#D76F85';
  ctx.fillRect(0, 0, 512, 512);

  const rings = [
    { r: 245, color: '#D76F85' },
    { r: 205, color: '#FFF8EC' },
    { r: 175, color: '#F5C76B' },
    { r: 122, color: '#397F79' },
    { r: 70, color: '#5385B8' },
    { r: 30, color: '#F5C76B' },
  ];
  for (const ring of rings) {
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    ctx.arc(256, 256, ring.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Woven radial stitches
  ctx.strokeStyle = 'rgba(65, 44, 85, 0.22)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);
  for (const r of [190, 145, 95]) {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const tex = configureTexture(new THREE.CanvasTexture(canvas), true, 1, 1, maxAnisotropy);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Starlight Tapestry texture (for Wall Decor slot).
 */
export function getStarTapestryTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const key = 'star-tapestry-v1';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(256, 384);
  const grad = ctx.createLinearGradient(0, 0, 0, 384);
  grad.addColorStop(0, '#362348');
  grad.addColorStop(1, '#583B73');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);

  ctx.strokeStyle = '#F5C76B';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 232, 360);

  // Center crescent + north star
  ctx.fillStyle = '#F5C76B';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 48 : 16;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    if (i === 0) ctx.moveTo(128 + Math.cos(a) * r, 165 + Math.sin(a) * r);
    else ctx.lineTo(128 + Math.cos(a) * r, 165 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();

  // Scattered small stars
  ctx.fillStyle = '#FFF8EC';
  for (const [sx, sy, sr] of [
    [54, 72, 4],
    [204, 88, 5],
    [68, 286, 4.5],
    [192, 296, 4],
    [128, 318, 5],
  ]) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = configureTexture(new THREE.CanvasTexture(canvas), true, 1, 1, maxAnisotropy);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Postcard illustration texture rendered inside boutique window frames when unlocked.
 */
export function getPostcardTexture(customerId: string, maxAnisotropy = 4): THREE.CanvasTexture {
  const key = `postcard:${customerId}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(256, 192);
  const bgMap: Record<string, [string, string, string]> = {
    mira: ['#E3F3EE', '#397F79', '#F5C76B'],
    pip: ['#E5EFF9', '#376193', '#F5C76B'],
    nia: ['#FCE8EC', '#D76F85', '#F5C76B'],
  };
  const [sky, hill, accent] = bgMap[customerId] ?? bgMap.mira;

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 192);

  // Rolling hills / stage curtain
  ctx.fillStyle = hill;
  ctx.beginPath();
  ctx.moveTo(0, 140);
  ctx.quadraticCurveTo(90, 100, 160, 134);
  ctx.quadraticCurveTo(215, 155, 256, 120);
  ctx.lineTo(256, 192);
  ctx.lineTo(0, 192);
  ctx.closePath();
  ctx.fill();

  // Golden sun/moon/star badge
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(185, 62, 24, 0, Math.PI * 2);
  ctx.fill();

  // Border
  ctx.strokeStyle = '#FFF8EC';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 182);

  const tex = configureTexture(new THREE.CanvasTexture(canvas), true, 1, 1, maxAnisotropy);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Sunlit European-storybook town garden vista texture seen through the boutique arched window.
 */
export function getGardenVistaTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const key = 'garden-vista-v1';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 512);
  const sky = ctx.createLinearGradient(0, 0, 0, 320);
  sky.addColorStop(0, '#B8E0F4');
  sky.addColorStop(0.6, '#E4F3FA');
  sky.addColorStop(1, '#FFF4DA');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 512);

  // Soft sunlit clouds
  ctx.fillStyle = 'rgba(255, 252, 245, 0.85)';
  for (const [cx, cy, rx, ry] of [
    [135, 98, 62, 24],
    [175, 90, 48, 22],
    [355, 118, 56, 20],
    [390, 110, 42, 18],
  ]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Storybook cottage & cypress hills
  ctx.fillStyle = '#E8D4B7';
  ctx.fillRect(280, 210, 128, 130);
  ctx.fillStyle = '#D27D6B';
  ctx.beginPath();
  ctx.moveTo(268, 216);
  ctx.lineTo(344, 154);
  ctx.lineTo(420, 216);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FBF0D6';
  ctx.fillRect(306, 242, 24, 30);
  ctx.fillRect(356, 242, 24, 30);

  // Lush rolling garden hills & blossom bushes
  ctx.fillStyle = '#9BC8A6';
  ctx.beginPath();
  ctx.moveTo(0, 340);
  ctx.quadraticCurveTo(150, 285, 310, 325);
  ctx.quadraticCurveTo(420, 350, 512, 312);
  ctx.lineTo(512, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#7FB48E';
  ctx.beginPath();
  ctx.moveTo(0, 392);
  ctx.quadraticCurveTo(230, 358, 512, 398);
  ctx.lineTo(512, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  // Warm blossom dots along garden hedge
  for (const [bx, by, c] of [
    [76, 365, '#F5C76B'],
    [104, 378, '#E78FA4'],
    [142, 358, '#FFF8EC'],
    [396, 372, '#E78FA4'],
    [438, 356, '#F5C76B'],
    [468, 378, '#FFF8EC'],
  ] as const) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = configureTexture(new THREE.CanvasTexture(canvas), true, 1, 1, maxAnisotropy);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Woven textured cream boutique area rug with soft braided border (for default floor styling).
 */
export function getWovenCreamRugTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const key = 'woven-cream-rug-v1';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#EDE0CA';
  ctx.fillRect(0, 0, 512, 512);

  // Braided woven stripes
  for (let y = 0; y < 512; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? 'rgba(255, 250, 240, 0.55)' : 'rgba(196, 168, 128, 0.25)';
    ctx.fillRect(0, y, 512, 8);
  }
  for (let x = 0; x < 512; x += 20) {
    ctx.fillStyle = 'rgba(182, 152, 114, 0.14)';
    ctx.fillRect(x, 0, 4, 512);
  }

  // Soft gold-ochre woven trim inset
  ctx.strokeStyle = 'rgba(186, 146, 94, 0.45)';
  ctx.lineWidth = 10;
  ctx.strokeRect(22, 22, 468, 468);

  const tex = configureTexture(new THREE.CanvasTexture(canvas), true, 1, 1, maxAnisotropy);
  textureCache.set(key, tex);
  return tex;
}

export function disposeAllCachedTextures(): void {
  textureCache.forEach((tex) => tex.dispose());
  textureCache.clear();
}
