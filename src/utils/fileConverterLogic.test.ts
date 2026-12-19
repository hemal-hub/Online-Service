import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeImagePdfPlacement,
  computeScaledDimensions,
  formatFileSizeKb,
  sanitizeOutputBaseName,
} from './fileConverterLogic';

test('computeImagePdfPlacement preserves aspect ratio on A4 portrait and landscape', () => {
  const portrait = computeImagePdfPlacement(1000, 500, 'a4-portrait', 10, 'contain');
  assert.ok(Math.abs(portrait.drawW / portrait.drawH - 2) < 0.001);
  assert.ok(portrait.pageHeightPt > portrait.pageWidthPt);
  assert.ok(portrait.drawX > 0 && portrait.drawY > 0);

  const landscape = computeImagePdfPlacement(1000, 500, 'a4-landscape', 10, 'contain');
  assert.ok(Math.abs(landscape.drawW / landscape.drawH - 2) < 0.001);
  assert.ok(landscape.pageWidthPt > landscape.pageHeightPt);
});

test('computeImagePdfPlacement fit-image wraps page tightly around image size', () => {
  const fit = computeImagePdfPlacement(800, 600, 'fit-image', 0);
  assert.equal(fit.pageWidthPt, 600);
  assert.equal(fit.pageHeightPt, 450);
  assert.equal(fit.drawW, 600);
  assert.equal(fit.drawH, 450);
});

test('computeScaledDimensions caps longest side without distortion', () => {
  assert.deepEqual(computeScaledDimensions(4000, 2000, 1600), { width: 1600, height: 800 });
  assert.deepEqual(computeScaledDimensions(800, 600, 1600), { width: 800, height: 600 });
  assert.deepEqual(computeScaledDimensions(1920, 1080, 0), { width: 1920, height: 1080 });
});

test('sanitizeOutputBaseName and formatFileSizeKb format cleanly', () => {
  assert.equal(sanitizeOutputBaseName('my photo:test.webp'), 'my_photo_test');
  assert.equal(sanitizeOutputBaseName('   '), 'converted');
  assert.equal(formatFileSizeKb(2048), '2.0 KB');
  assert.equal(formatFileSizeKb(1024 * 1024 * 1.5), '1.50 MB');
});
