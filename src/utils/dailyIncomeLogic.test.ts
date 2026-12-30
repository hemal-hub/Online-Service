import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailyCsvContent,
  buildDailyEntryId,
  computeDailyLedgerSummary,
  createDailyLedgerEntry,
  filterDailyLedgerEntries,
  upsertDailyLedgerEntry,
} from './dailyIncomeLogic.ts';

describe('dailyIncomeLogic', () => {
  it('builds stable date-based entry IDs and computes net profit accurately', () => {
    assert.equal(buildDailyEntryId('2026-12-30'), 'day_2026-12-30');
    const entry = createDailyLedgerEntry({
      ownerId: 'u1',
      date: '2026-12-30',
      income: 3500,
      expense: 750.5,
      note: 'ফটোকপি ও প্রিন্ট',
    });
    assert.equal(entry.id, 'day_2026-12-30');
    assert.equal(entry.income, 3500);
    assert.equal(entry.expense, 750.5);
    assert.equal(entry.netProfit, 2749.5);
  });

  it('sanitizes negative or invalid amounts safely to 0', () => {
    const entry = createDailyLedgerEntry({
      ownerId: 'u1',
      date: '2026-12-30',
      income: -100,
      expense: Number.NaN,
    });
    assert.equal(entry.income, 0);
    assert.equal(entry.expense, 0);
    assert.equal(entry.netProfit, 0);
  });

  it('upserts by date without duplicating entries and keeps newest date first', () => {
    const day1 = createDailyLedgerEntry({ ownerId: 'u1', date: '2026-12-28', income: 1200, expense: 200 });
    const day2 = createDailyLedgerEntry({ ownerId: 'u1', date: '2026-12-30', income: 2000, expense: 500 });
    const day2Updated = createDailyLedgerEntry({ ownerId: 'u1', date: '2026-12-30', income: 2600, expense: 600 });

    const list1 = upsertDailyLedgerEntry([day1], day2);
    const list2 = upsertDailyLedgerEntry(list1, day2Updated);
    assert.equal(list2.length, 2);
    assert.equal(list2[0].date, '2026-12-30');
    assert.equal(list2[0].income, 2600);
    assert.equal(list2[0].netProfit, 2000);
  });

  it('computes today, monthly, average, and all-time totals', () => {
    const entries = [
      createDailyLedgerEntry({ ownerId: 'u1', date: '2026-12-30', income: 4000, expense: 1000 }),
      createDailyLedgerEntry({ ownerId: 'u1', date: '2026-12-29', income: 2000, expense: 500 }),
      createDailyLedgerEntry({ ownerId: 'u1', date: '2026-11-15', income: 1500, expense: 300 }),
    ];
    const s = computeDailyLedgerSummary(entries, '2026-12-30', '2026-12');
    assert.equal(s.todayIncome, 4000);
    assert.equal(s.todayExpense, 1000);
    assert.equal(s.todayProfit, 3000);
    assert.equal(s.monthIncome, 6000);
    assert.equal(s.monthExpense, 1500);
    assert.equal(s.monthProfit, 4500);
    assert.equal(s.monthDaysCount, 2);
    assert.equal(s.avgDailyIncome, 3000);
    assert.equal(s.allTimeIncome, 7500);
    assert.equal(s.allTimeExpense, 1800);
  });

  it('filters by month and note search and builds valid UTF-8 BOM CSV', () => {
    const entries = [
      createDailyLedgerEntry({ ownerId: 'u1', date: '2026-12-30', income: 4000, expense: 500, note: 'বিদ্যুৎ বিল' }),
      createDailyLedgerEntry({ ownerId: 'u1', date: '2026-11-20', income: 1200, expense: 200, note: 'কাগজ কেনা' }),
    ];
    const filtered = filterDailyLedgerEntries(entries, '2026-12', 'বিদ্যুৎ');
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].date, '2026-12-30');

    const csv = buildDailyCsvContent(filtered);
    assert.ok(csv.startsWith('\uFEFF'));
    assert.ok(csv.includes('2026-12-30'));
    assert.ok(csv.includes('3500'));
  });
});
