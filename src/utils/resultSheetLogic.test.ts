import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addResultColumn,
  addResultRow,
  clearAllResultMarks,
  createDefaultResultSheetConfig,
  moveResultColumn,
  moveResultRow,
  removeResultColumn,
  removeResultRow,
} from './resultSheetLogic';

test('createDefaultResultSheetConfig matches attached Rainbow Academy 5-column x 14-row sheet', () => {
  const cfg = createDefaultResultSheetConfig();
  assert.equal(cfg.layoutMode, 'dual-same');
  assert.equal(cfg.institutionName, 'দি রেইনবো একাডেমি');
  assert.equal(cfg.examTitle, 'চূড়ান্ত সেমিস্টার পরীক্ষার রেজাল্ট- ২০২৬ খ্রি.');
  assert.equal(cfg.classText, 'শ্রেণি: ৩য়/৪র্থ/৫ম');
  assert.equal(cfg.columns.length, 5);
  assert.equal(cfg.rows.length, 14);
  assert.equal(cfg.rows[0].cells.col_subject, 'বাংলা ১ম');
  assert.equal(cfg.rows[13].cells.col_subject, 'মোট নম্বর');
  assert.equal(cfg.rows[13].isTotalRow, true);
});

test('dynamic column add, reorder, and safe delete preserve row consistency', () => {
  let cfg = createDefaultResultSheetConfig();
  cfg = addResultColumn(cfg, 'সর্বোচ্চ নম্বর');
  assert.equal(cfg.columns.length, 6);
  const newColId = cfg.columns[5].id;
  assert.equal(cfg.columns[5].label, 'সর্বোচ্চ নম্বর');
  assert.ok(Object.prototype.hasOwnProperty.call(cfg.rows[0].cells, newColId));

  cfg = moveResultColumn(cfg, newColId, -1);
  assert.equal(cfg.columns[4].id, newColId);

  cfg = removeResultColumn(cfg, newColId);
  assert.equal(cfg.columns.length, 5);
  assert.equal(Object.prototype.hasOwnProperty.call(cfg.rows[0].cells, newColId), false);
});

test('dynamic row add inserts before total row, reorders, and clearAllResultMarks preserves subjects', () => {
  let cfg = createDefaultResultSheetConfig();
  cfg = addResultRow(cfg, 'তথ্য ও যোগাযোগ প্রযুক্তি');
  assert.equal(cfg.rows.length, 15);
  assert.equal(cfg.rows[13].cells.col_subject, 'তথ্য ও যোগাযোগ প্রযুক্তি');
  assert.equal(cfg.rows[14].cells.col_subject, 'মোট নম্বর');

  const addedId = cfg.rows[13].id;
  cfg = moveResultRow(cfg, addedId, -1);
  assert.equal(cfg.rows[12].id, addedId);

  cfg.rows[0].cells.col_obtained = '88';
  cfg.student1.name = 'আরিফ';
  cfg = clearAllResultMarks(cfg);
  assert.equal(cfg.rows[0].cells.col_subject, 'বাংলা ১ম');
  assert.equal(cfg.rows[0].cells.col_obtained, '');
  assert.equal(cfg.student1.name, '');

  cfg = removeResultRow(cfg, addedId);
  assert.equal(cfg.rows.length, 14);
});
