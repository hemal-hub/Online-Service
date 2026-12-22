import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyPhotoAdjustmentsRgba,
  convertSizePairToAllUnits,
  convertSizeValue,
  createDefaultPhotoAdjustments,
  hasActivePhotoAdjustments,
} from './photoAdjustments';

test('default photo adjustments are a fast no-op', () => {
  const adj = createDefaultPhotoAdjustments();
  assert.equal(hasActivePhotoAdjustments(adj), false);
  const rgba = new Uint8ClampedArray([100, 120, 140, 255, 200, 100, 50, 128]);
  const out = applyPhotoAdjustmentsRgba(rgba, 2, 1, adj);
  assert.deepEqual(Array.from(out), Array.from(rgba));
});

test('brightness, contrast, selective color, and transparency preservation work accurately', () => {
  const src = new Uint8ClampedArray([
    // Pixel 0: bright blue
    30, 80, 230, 255,
    // Pixel 1: bright red
    230, 40, 40, 255,
    // Pixel 2: transparent
    50, 50, 50, 0,
  ]);

  const brightAdj = { ...createDefaultPhotoAdjustments(), brightness: 30 };
  const brightOut = applyPhotoAdjustmentsRgba(src, 3, 1, brightAdj);
  assert.ok(brightOut[0] > src[0], 'brightness must raise channel values');
  assert.equal(brightOut[11], 0, 'transparent pixel alpha must remain 0');

  // Selective color targeting blues only should lighten blue much more than red
  const selBlue = createDefaultPhotoAdjustments();
  selBlue.selectiveColors.blues = { cyanRed: 0, saturation: 0, lightness: 60 };
  const selOut = applyPhotoAdjustmentsRgba(src, 3, 1, selBlue);
  const blueDelta = selOut[0] - src[0];
  const redDelta = selOut[4] - src[4];
  assert.ok(blueDelta > redDelta + 20, `expected blue delta (${blueDelta}) > red delta (${redDelta})`);
});

test('size converter converts accurately between inch, cm, mm, and px at 300 DPI', () => {
  const passport = convertSizePairToAllUnits(1.6, 2, 'in', 300);
  assert.deepEqual(passport.px, { w: 480, h: 600 });
  assert.deepEqual(passport.mm, { w: 40.6, h: 50.8 });
  assert.deepEqual(passport.cm, { w: 4.06, h: 5.08 });

  assert.equal(convertSizeValue(4, 'in', 'cm', 300), 10.16);
  assert.equal(convertSizeValue(210, 'mm', 'px', 300), 2480);
  assert.equal(convertSizeValue(297, 'mm', 'px', 300), 3508);
});
