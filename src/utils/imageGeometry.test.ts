import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyHomography,
  applyMagicEraseFloodFill,
  applyPhotocopyEnhancement,
  buildColorKeyBackgroundMask,
  buildSignatureAlphaMask,
  compositeForegroundWithBackground,
  computeCoverCropRect,
  computeHomographyMatrix,
  QuadCorners,
  refineAiWithColorCleanup,
  removeSmallForegroundIslands,
  warpRgbaPerspective,
} from './imageGeometry';

test('computeCoverCropRect preserves exact target aspect ratio without stretching', () => {
  // Portrait photo (800×1200) into square 300×300
  const cropSquare = computeCoverCropRect(800, 1200, 300, 300, 1, 0, 0);
  assert.equal(cropSquare.sw, 800);
  assert.equal(cropSquare.sh, 800);
  assert.equal(cropSquare.sx, 0);
  assert.equal(cropSquare.sy, 200);

  // Landscape photo (1600×900) into square 300×300 with pan to far right
  const cropRight = computeCoverCropRect(1600, 900, 300, 300, 1, 1, 0);
  assert.equal(cropRight.sw, 900);
  assert.equal(cropRight.sh, 900);
  assert.equal(cropRight.sx, 700);
  assert.equal(cropRight.sy, 0);

  // Signature strip (300×80) zoomed 2x stays inside source bounds
  const cropZoom = computeCoverCropRect(1000, 600, 300, 80, 2, -0.5, 0.5);
  assert.ok(cropZoom.sx >= 0 && cropZoom.sx + cropZoom.sw <= 1000);
  assert.ok(cropZoom.sy >= 0 && cropZoom.sy + cropZoom.sh <= 600);
  assert.ok(Math.abs(cropZoom.sw / cropZoom.sh - 300 / 80) < 0.001);
});

test('computeHomographyMatrix and warpRgbaPerspective map tilted quad corners accurately', () => {
  const srcQuad: QuadCorners = [
    { x: 10, y: 12 },
    { x: 88, y: 6 },
    { x: 94, y: 62 },
    { x: 4, y: 68 },
  ];
  const dstQuad: QuadCorners = [
    { x: 0, y: 0 },
    { x: 99, y: 0 },
    { x: 99, y: 59 },
    { x: 0, y: 59 },
  ];

  const H = computeHomographyMatrix(srcQuad, dstQuad);
  assert.ok(H !== null, 'homography matrix must solve');

  for (let i = 0; i < 4; i++) {
    const mapped = applyHomography(H!, srcQuad[i].x, srcQuad[i].y);
    assert.ok(Math.abs(mapped.x - dstQuad[i].x) < 1e-4);
    assert.ok(Math.abs(mapped.y - dstQuad[i].y) < 1e-4);
  }

  // Create synthetic 100×80 red canvas with blue tilted interior quad
  const w = 100;
  const h = 80;
  const src = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h * 4; i += 4) {
    src[i] = 20;
    src[i + 1] = 80;
    src[i + 2] = 220;
    src[i + 3] = 255;
  }
  const warped = warpRgbaPerspective(src, w, h, srcQuad, 40, 25);
  assert.equal(warped.length, 40 * 25 * 4);
  // Center pixel should be blue
  const mid = (12 * 40 + 20) * 4;
  assert.equal(warped[mid], 20);
  assert.equal(warped[mid + 2], 220);
});

test('buildColorKeyBackgroundMask removes border and enclosed background pockets cleanly', () => {
  const w = 20;
  const h = 20;
  const rgba = new Uint8ClampedArray(w * h * 4);
  // Fill entire image with off-white background (242, 244, 246)
  for (let i = 0; i < w * h * 4; i += 4) {
    rgba[i] = 242;
    rgba[i + 1] = 244;
    rgba[i + 2] = 246;
    rgba[i + 3] = 255;
  }
  // Draw dark navy subject ring around an enclosed off-white pocket at center (9..10, 9..10)
  for (let y = 5; y <= 14; y++) {
    for (let x = 5; x <= 14; x++) {
      const isPocket = x >= 9 && x <= 10 && y >= 9 && y <= 10;
      if (isPocket) continue;
      const idx = (y * w + x) * 4;
      rgba[idx] = 15;
      rgba[idx + 1] = 30;
      rgba[idx + 2] = 85;
    }
  }

  const mask = buildColorKeyBackgroundMask(
    rgba,
    w,
    h,
    [{ r: 242, g: 244, b: 246 }],
    35,
    10,
    true,
    0
  );

  // Outer corner removed
  assert.equal(mask[0], 0);
  // Enclosed background pocket also removed
  assert.equal(mask[9 * w + 9], 0);
  // Subject pixel preserved
  assert.ok(mask[6 * w + 6] > 0.9);

  // Composite onto crisp blue background (74, 144, 226)
  const composited = compositeForegroundWithBackground(
    rgba,
    mask,
    w,
    h,
    { r: 74, g: 144, b: 226 },
    true
  );
  assert.equal(composited[0], 74);
  assert.equal(composited[1], 144);
  assert.equal(composited[2], 226);
  // Enclosed pocket replaced cleanly with blue
  const pocketIdx = (9 * w + 9) * 4;
  assert.equal(composited[pocketIdx], 74);
  assert.equal(composited[pocketIdx + 2], 226);
});

test('buildSignatureAlphaMask and applyPhotocopyEnhancement produce clean scan outputs', () => {
  // 2 pixels: white paper + black pen ink
  const sig = new Uint8ClampedArray([250, 250, 250, 255, 20, 20, 25, 255]);
  const sigMask = buildSignatureAlphaMask(sig, 2, 1, 190);
  assert.equal(sigMask[0], 0);
  assert.equal(sigMask[1], 1);

  const bw = applyPhotocopyEnhancement(sig, 'bw-photocopy', 10, 10);
  assert.equal(bw[0], 255); // paper pushed to pure white
  assert.ok(bw[4] < 40); // dark ink stays crisp & dark
});

test('removeSmallForegroundIslands strips stray floating background patches while keeping main subject', () => {
  const w = 30;
  const h = 30;
  const mask = new Float32Array(w * h);
  // Main subject block (12x12 = 144 px)
  for (let y = 9; y < 21; y++) {
    for (let x = 9; x < 21; x++) {
      mask[y * w + x] = 1;
    }
  }
  // Small floating speck/patch in corner (2x2 = 4 px)
  mask[2 * w + 2] = 1;
  mask[2 * w + 3] = 1;
  mask[3 * w + 2] = 1;
  mask[3 * w + 3] = 1;

  const cleaned = removeSmallForegroundIslands(mask, w, h, 0.01);
  assert.equal(cleaned[15 * w + 15], 1);
  assert.equal(cleaned[2 * w + 2], 0);
});

test('refineAiWithColorCleanup removes leftover wall-colored fringe while protecting solid subject', () => {
  const w = 24;
  const h = 24;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const rawConf = new Float32Array(w * h);

  // Fill background with light gray-blue wall (210, 222, 234)
  for (let i = 0; i < w * h; i++) {
    rgba[i * 4] = 210;
    rgba[i * 4 + 1] = 222;
    rgba[i * 4 + 2] = 234;
    rgba[i * 4 + 3] = 255;
    rawConf[i] = 0.02;
  }

  // Uncertain leftover wall pocket at (7, 10) where AI mistakenly gave 0.65 confidence
  rawConf[10 * w + 7] = 0.65;

  // Solid dark navy subject center (9..14, 8..16) with high AI confidence (0.97)
  for (let y = 8; y <= 16; y++) {
    for (let x = 9; x <= 14; x++) {
      const p = y * w + x;
      rgba[p * 4] = 22;
      rgba[p * 4 + 1] = 42;
      rgba[p * 4 + 2] = 92;
      rawConf[p] = 0.97;
    }
  }

  const hybrid = refineAiWithColorCleanup(rawConf, rgba, w, h, {
    cutoff: 0.5,
    softness: 0.1,
    shrinkPx: 0,
    cleanupStrength: 65,
    removeIslands: true,
  });

  // Wall-colored uncertain pocket stripped completely
  assert.equal(hybrid[10 * w + 7], 0);
  // Solid subject stays fully opaque
  assert.ok(hybrid[12 * w + 12] > 0.95);
});

test('applyMagicEraseFloodFill clears only the clicked connected color patch', () => {
  const w = 16;
  const h = 16;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const manual = new Float32Array(w * h);
  manual.fill(NaN);

  // Dark foreground background
  for (let i = 0; i < w * h; i++) {
    rgba[i * 4] = 25;
    rgba[i * 4 + 1] = 35;
    rgba[i * 4 + 2] = 60;
    rgba[i * 4 + 3] = 255;
  }
  // Left leftover light patch (2..5, 2..5)
  for (let y = 2; y <= 5; y++) {
    for (let x = 2; x <= 5; x++) {
      const idx = (y * w + x) * 4;
      rgba[idx] = 230;
      rgba[idx + 1] = 235;
      rgba[idx + 2] = 240;
    }
  }
  // Separate light collar highlight on right (11..13, 11..13) — must NOT be erased
  for (let y = 11; y <= 13; y++) {
    for (let x = 11; x <= 13; x++) {
      const idx = (y * w + x) * 4;
      rgba[idx] = 230;
      rgba[idx + 1] = 235;
      rgba[idx + 2] = 240;
    }
  }

  const erased = applyMagicEraseFloodFill(manual, rgba, w, h, 3, 3, 32);
  assert.equal(erased, 16);
  assert.equal(manual[3 * w + 3], 0);
  assert.ok(Number.isNaN(manual[12 * w + 12]), 'disconnected region must stay untouched');
  assert.ok(Number.isNaN(manual[0]), 'dark subject pixel must stay untouched');
});
