import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeMadrasaAccountReport,
  createDefaultMadrasaAccount,
  formatMadrasaAmount,
  parseLocalizedNumber,
} from './madrasaAccountLogic.ts';

describe('madrasaAccountLogic', () => {
  it('reproduces the exact Nilkanthpur April–June 2025 carry-forward figures', () => {
    const config = createDefaultMadrasaAccount();
    const report = computeMadrasaAccountReport(config);

    assert.equal(report.months.length, 3);

    // April 25
    assert.equal(report.months[0].totalIncome, 73480);
    assert.equal(report.months[0].totalExpense, 72260);
    assert.equal(report.months[0].monthDiff, 1220);
    assert.equal(report.months[0].prevBalance, 0);
    assert.equal(report.months[0].endingBalance, 1220);

    // May 25
    assert.equal(report.months[1].totalIncome, 38790);
    assert.equal(report.months[1].totalExpense, 42935);
    assert.equal(report.months[1].monthDiff, -4145);
    assert.equal(report.months[1].prevBalance, 1220);
    assert.equal(report.months[1].endingBalance, -2925);

    // June 25
    assert.equal(report.months[2].totalIncome, 41400);
    assert.equal(report.months[2].totalExpense, 58240);
    assert.equal(report.months[2].monthDiff, -16840);
    assert.equal(report.months[2].prevBalance, -2925);
    assert.equal(report.months[2].endingBalance, -19765);

    // Grand totals
    assert.equal(report.grandTotalIncome, 153670);
    assert.equal(report.grandTotalExpense, 173435);
    assert.equal(report.finalBalance, -19765);
  });

  it('supports opening balance and disabling carry-forward cleanly', () => {
    const base = createDefaultMadrasaAccount();
    const withOpening = computeMadrasaAccountReport({ ...base, openingBalance: 5000 });
    assert.equal(withOpening.months[0].prevBalance, 5000);
    assert.equal(withOpening.months[0].endingBalance, 6220);
    assert.equal(withOpening.finalBalance, -14765);

    const noCarry = computeMadrasaAccountReport({ ...base, showCarryForward: false, openingBalance: 5000 });
    assert.equal(noCarry.months[1].prevBalance, 0);
    assert.equal(noCarry.months[1].endingBalance, -4145);
    assert.equal(noCarry.finalBalance, -19765);
  });

  it('parses Bengali and English digits and formats South Asian grouped currency amounts', () => {
    assert.equal(parseLocalizedNumber('২২,০০০'), 22000);
    assert.equal(parseLocalizedNumber('15,400.5'), 15400.5);
    assert.equal(parseLocalizedNumber('-2925'), -2925);
    assert.equal(parseLocalizedNumber('abc'), 0);

    assert.equal(formatMadrasaAmount(153670, true, '/='), '১,৫৩,৬৭০/=');
    assert.equal(formatMadrasaAmount(1220, true, '/='), '১,২২০/=');
    assert.equal(formatMadrasaAmount(19765, false, ' ৳'), '19,765 ৳');
  });
});
