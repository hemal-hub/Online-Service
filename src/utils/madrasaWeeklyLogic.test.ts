import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createBlankMadrasaWeeklyList,
  createDefaultMadrasaWeeklyList,
  loadDraftWeeklyList,
  MADRASA_PAGE_DIMENSIONS,
  resolvePageSize,
} from './madrasaWeeklyLogic.ts';

test('resolvePageSize defaults to a4 and accepts legal', () => {
  assert.equal(resolvePageSize(undefined), 'a4');
  assert.equal(resolvePageSize('a4'), 'a4');
  assert.equal(resolvePageSize('letter'), 'a4');
  assert.equal(resolvePageSize('legal'), 'legal');
});

test('MADRASA_PAGE_DIMENSIONS exposes accurate mm sizes for A4 and Legal', () => {
  assert.equal(MADRASA_PAGE_DIMENSIONS.a4.widthMm, 210);
  assert.equal(MADRASA_PAGE_DIMENSIONS.a4.heightMm, 297);
  assert.equal(MADRASA_PAGE_DIMENSIONS.a4.cssSize, 'A4');

  assert.equal(MADRASA_PAGE_DIMENSIONS.legal.widthMm, 215.9);
  assert.equal(MADRASA_PAGE_DIMENSIONS.legal.heightMm, 355.6);
  assert.equal(MADRASA_PAGE_DIMENSIONS.legal.cssSize, 'legal');
});

test('default and blank weekly lists disable dotted lines and default to a4', () => {
  const def = createDefaultMadrasaWeeklyList();
  assert.equal(def.showDottedLines, false);
  assert.equal(def.pageSize, 'a4');

  const blank = createBlankMadrasaWeeklyList();
  assert.equal(blank.showDottedLines, false);
  assert.equal(blank.pageSize, 'a4');
});

test('loadDraftWeeklyList forces showDottedLines false and preserves valid pageSize', () => {
  const storage = new Map<string, string>();
  const origLocalStorage = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => {
        storage.set(k, v);
      },
      removeItem: (k: string) => {
        storage.delete(k);
      },
    },
  });

  try {
    const oldDraft = {
      ...createDefaultMadrasaWeeklyList(),
      showDottedLines: true,
      pageSize: 'legal',
    };
    storage.set('hos_madrasa_weekly_draft_testuser', JSON.stringify(oldDraft));

    const loaded = loadDraftWeeklyList('testuser');
    assert.equal(loaded.showDottedLines, false);
    assert.equal(loaded.pageSize, 'legal');

    const badSizeDraft = {
      ...createDefaultMadrasaWeeklyList(),
      showDottedLines: true,
      pageSize: 'unknown',
    };
    storage.set('hos_madrasa_weekly_draft_testuser2', JSON.stringify(badSizeDraft));

    const loaded2 = loadDraftWeeklyList('testuser2');
    assert.equal(loaded2.showDottedLines, false);
    assert.equal(loaded2.pageSize, 'a4');
  } finally {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: origLocalStorage,
    });
  }
});
