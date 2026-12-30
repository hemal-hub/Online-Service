import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DOCUMENT_FONT_OPTIONS,
  formatFontScalePercent,
  resolveDocumentFontFamily,
  resolveDocumentFontId,
  resolveDocumentFontScale,
  scaleFontPx,
  stepDocumentFontScale,
} from './documentFontLogic.ts';

describe('documentFontLogic', () => {
  it('resolves known font IDs and falls back safely', () => {
    assert.ok(DOCUMENT_FONT_OPTIONS.length >= 6);
    assert.equal(resolveDocumentFontId('noto-serif-bengali'), 'noto-serif-bengali');
    assert.equal(resolveDocumentFontId('unknown-font'), 'hind-siliguri');
    assert.ok(resolveDocumentFontFamily('tiro-bangla').includes('Tiro Bangla'));
    assert.ok(resolveDocumentFontFamily(undefined, 'noto-sans-bengali').includes('Noto Sans Bengali'));
  });

  it('clamps font size scale within supported bounds', () => {
    assert.equal(resolveDocumentFontScale(undefined), 1);
    assert.equal(resolveDocumentFontScale(NaN), 1);
    assert.equal(resolveDocumentFontScale(0.3), 0.75);
    assert.equal(resolveDocumentFontScale(2.5), 1.4);
    assert.equal(resolveDocumentFontScale(1.15), 1.15);
  });

  it('steps and formats scale percentages cleanly', () => {
    assert.equal(stepDocumentFontScale(1, 1), 1.05);
    assert.equal(stepDocumentFontScale(1, -1), 0.95);
    assert.equal(stepDocumentFontScale(1.4, 1), 1.4);
    assert.equal(scaleFontPx(14, 1.1), '15.40px');
    assert.equal(formatFontScalePercent(1.2), '120%');
  });
});
