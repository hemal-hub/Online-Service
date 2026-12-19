import assert from 'node:assert/strict';
import test from 'node:test';
import {
  A4_HEIGHT_MM,
  A4_WIDTH_MM,
  computePhotoSheetLayout,
  PHOTO_PRINT_PRESETS,
} from './photoSheetLogic';

test('PHOTO_PRINT_PRESETS includes exact 55x45 mm (5.5x4.5 cm) passport format', () => {
  const passport = PHOTO_PRINT_PRESETS.find((p) => p.id === 'passport-55x45');
  assert.ok(passport, 'passport-55x45 preset must exist');
  assert.equal(passport.widthMm, 45);
  assert.equal(passport.heightMm, 55);
  assert.equal(passport.w, 531);
  assert.equal(passport.h, 650);
});

test('computePhotoSheetLayout packs mixed photo sizes with individual copy counts and zero overlaps', () => {
  const layout = computePhotoSheetLayout(
    [
      { id: 'a', dataUrl: 'data:image/jpeg;base64,AAA', label: 'Passport A', widthMm: 45, heightMm: 55, copies: 6 },
      { id: 'b', dataUrl: 'data:image/jpeg;base64,BBB', label: 'Stamp B', widthMm: 25, heightMm: 30, copies: 4 },
    ],
    { marginMm: 8, gapMm: 3, showBorder: true, showCutGuides: true, titleText: '' }
  );

  assert.equal(layout.totalPhotos, 10);
  assert.equal(layout.pageCount, 1);

  const page = layout.pages[0];
  assert.equal(page.length, 10);

  // Verify every slot fits cleanly inside A4 bounds
  for (const s of page) {
    assert.ok(s.xMm >= 8 && s.xMm + s.widthMm <= A4_WIDTH_MM - 8 + 0.05);
    assert.ok(s.yMm >= 8 && s.yMm + s.heightMm <= A4_HEIGHT_MM - 8 + 0.05);
  }

  // Verify no two slots overlap
  for (let i = 0; i < page.length; i++) {
    for (let j = i + 1; j < page.length; j++) {
      const a = page[i];
      const b = page[j];
      const separated =
        a.xMm + a.widthMm <= b.xMm + 0.01 ||
        b.xMm + b.widthMm <= a.xMm + 0.01 ||
        a.yMm + a.heightMm <= b.yMm + 0.01 ||
        b.yMm + b.heightMm <= a.yMm + 0.01;
      assert.ok(separated, `Slot ${i} overlaps slot ${j}`);
    }
  }
});

test('computePhotoSheetLayout paginates cleanly across multiple A4 sheets when full', () => {
  // With 45×55 mm + 8mm margin + 3mm gap: 4 across × 4 down = 16 per A4 page
  // (4*45 + 3*3 = 189 <= 194mm; 5th row would be 5*55 + 4*3 = 287 > 281mm)
  const layout = computePhotoSheetLayout(
    [{ id: 'p1', dataUrl: 'data:image/jpeg;base64,AAA', label: 'Passport', widthMm: 45, heightMm: 55, copies: 20 }],
    { marginMm: 8, gapMm: 3, showBorder: true, showCutGuides: false, titleText: '' }
  );

  assert.equal(layout.totalPhotos, 20);
  assert.equal(layout.pageCount, 2);
  assert.equal(layout.pages[0].length, 16);
  assert.equal(layout.pages[1].length, 4);
});
