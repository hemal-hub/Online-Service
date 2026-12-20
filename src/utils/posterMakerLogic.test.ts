import assert from 'node:assert/strict';
import test from 'node:test';
import { createDefaultPosterConfig, isSafePosterLogoUrl } from './posterMakerLogic';

test('createDefaultPosterConfig reproduces exact Butterfly Study Point structure', () => {
  const cfg = createDefaultPosterConfig();
  assert.equal(cfg.brandLine1, 'BUTTERFLY');
  assert.equal(cfg.brandLine2, 'STUDY POINT');
  assert.equal(cfg.subjects.length, 4);
  assert.equal(cfg.facilities.length, 8);
  assert.equal(cfg.batches.length, 2);
  assert.equal(cfg.teachers.length, 6);
  assert.deepEqual(cfg.bookSpines, ['Dream', 'Study', 'Grow', 'Succeed']);
  assert.equal(cfg.showMemorialRibbon, true);
});

test('isSafePosterLogoUrl allows image data URLs and blocks unsafe schemes', () => {
  assert.equal(isSafePosterLogoUrl(''), true);
  assert.equal(isSafePosterLogoUrl('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isSafePosterLogoUrl('data:image/jpeg;base64,/9j/4AAQ='), true);
  assert.equal(isSafePosterLogoUrl('javascript:alert(1)'), false);
  assert.equal(isSafePosterLogoUrl('https://evil.example/logo.png'), false);
});
