import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_PRESET_COMPUTER_SKILLS,
  insertBulletAtSelection,
  parseExperienceLines,
} from './cvSkillsLogic';

test('ALL_PRESET_COMPUTER_SKILLS provides comprehensive selectable skills without duplicates', () => {
  assert.ok(ALL_PRESET_COMPUTER_SKILLS.length >= 20);
  const unique = new Set(ALL_PRESET_COMPUTER_SKILLS);
  assert.equal(unique.size, ALL_PRESET_COMPUTER_SKILLS.length);
});

test('parseExperienceLines preserves multi-line text and detects bullet prefixes', () => {
  const sample = 'Computer Operator — ABC Ltd (2022-2025)\n• Managed daily reports\n- Handled customer billing\nAdditional note';
  const lines = parseExperienceLines(sample);
  assert.equal(lines.length, 4);
  assert.deepEqual(lines[0], { text: 'Computer Operator — ABC Ltd (2022-2025)', isBullet: false });
  assert.deepEqual(lines[1], { text: 'Managed daily reports', isBullet: true });
  assert.deepEqual(lines[2], { text: 'Handled customer billing', isBullet: true });
  assert.deepEqual(lines[3], { text: 'Additional note', isBullet: false });
});

test('insertBulletAtSelection adds bullet cleanly at empty text, mid-line, or after newline', () => {
  assert.deepEqual(insertBulletAtSelection('', 0, 0), { nextText: '• ', nextCursor: 2 });
  assert.deepEqual(insertBulletAtSelection('Job Title', 9, 9), {
    nextText: 'Job Title\n• ',
    nextCursor: 12,
  });
  assert.deepEqual(insertBulletAtSelection('Job Title\n', 10, 10), {
    nextText: 'Job Title\n• ',
    nextCursor: 12,
  });
});
