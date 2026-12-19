import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyHomography,
  applyPhotocopyEnhancement,
  buildColorKeyBackgroundMask,
  buildSignatureAlphaMask,
  compositeForegroundWithBackground,
  computeCoverCropRect,
  computeHomographyMatrix,
  QuadCorners,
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
