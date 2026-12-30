import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeFeatureVisibilitySummary,
  createDefaultFeatureVisibility,
  HIDEABLE_WORKSPACE_IDS,
  isWorkspaceVisible,
  normalizeHiddenWorkspaces,
  resolveSafeWorkspace,
  toggleWorkspaceHidden,
} from './featureVisibilityLogic.ts';

describe('featureVisibilityLogic', () => {
  it('defaults to all workspaces visible', () => {
    const def = createDefaultFeatureVisibility();
    assert.equal(def.id, 'featureVisibility');
    assert.deepEqual(def.hiddenWorkspaces, []);
    assert.equal(isWorkspaceVisible('madrasa-work', def.hiddenWorkspaces), true);
  });

  it('never allows dashboard to be hidden and filters invalid entries', () => {
    const cleaned = normalizeHiddenWorkspaces([
      'dashboard',
      'date-maker',
      'date-maker',
      'poster-maker',
      'not-a-real-id',
      123,
    ]);
    assert.deepEqual(cleaned, ['date-maker', 'poster-maker']);
    assert.equal(isWorkspaceVisible('dashboard', ['dashboard' as any]), true);
  });

  it('toggles visibility cleanly', () => {
    const hidden1 = toggleWorkspaceHidden([], 'madrasa-work');
    assert.deepEqual(hidden1, ['madrasa-work']);
    assert.equal(isWorkspaceVisible('madrasa-work', hidden1), false);

    const hidden2 = toggleWorkspaceHidden(hidden1, 'madrasa-work');
    assert.deepEqual(hidden2, []);
    assert.equal(isWorkspaceVisible('madrasa-work', hidden2), true);

    const stillNoDash = toggleWorkspaceHidden([], 'dashboard');
    assert.deepEqual(stillNoDash, []);
  });

  it('redirects hidden active workspace safely to dashboard', () => {
    assert.equal(resolveSafeWorkspace('date-maker', ['date-maker']), 'dashboard');
    assert.equal(resolveSafeWorkspace('voucher', ['date-maker']), 'voucher');
  });

  it('computes accurate visibility summary', () => {
    const s = computeFeatureVisibilitySummary(['pos', 'date-maker']);
    assert.equal(s.total, HIDEABLE_WORKSPACE_IDS.length);
    assert.equal(s.hidden, 2);
    assert.equal(s.visible, HIDEABLE_WORKSPACE_IDS.length - 2);
  });
});
