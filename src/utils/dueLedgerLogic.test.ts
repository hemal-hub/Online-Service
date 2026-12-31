import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDueCsvContent,
  computeDueLedgerSummary,
  createDueLedgerEntry,
  filterDueLedgerEntries,
  groupDueByCustomer,
  recordDuePayment,
  sanitizeDueAmount,
  upsertDueLedgerEntry,
} from './dueLedgerLogic.ts';

describe('dueLedgerLogic', () => {
  it('sanitizes invalid or negative amounts safely to 0', () => {
    assert.equal(sanitizeDueAmount(-50), 0);
    assert.equal(sanitizeDueAmount(NaN), 0);
    assert.equal(sanitizeDueAmount('abc'), 0);
    assert.equal(sanitizeDueAmount(125.456), 125.46);
  });

  it('creates due entry with optional initial paid amount and accurate status', () => {
    const unpaid = createDueLedgerEntry('u1', {
      id: 'd1',
      date: '2026-12-30',
      customerName: 'করিম মিয়া',
      customerPhone: '01711000000',
      description: 'ফটোকপি বাকি',
      totalAmount: 500,
    });
    assert.equal(unpaid.remainingDue, 500);
    assert.equal(unpaid.status, 'due');
    assert.equal(unpaid.payments.length, 0);

    const partial = createDueLedgerEntry('u1', {
      id: 'd2',
      date: '2026-12-30',
      customerName: 'রহিম ভাই',
      totalAmount: 1000,
      initialPaidAmount: 300,
    });
    assert.equal(partial.paidAmount, 300);
    assert.equal(partial.remainingDue, 700);
    assert.equal(partial.status, 'partial');
    assert.equal(partial.payments.length, 1);
  });

  it('records partial and full payments and caps overpayment', () => {
    const entry = createDueLedgerEntry('u1', {
      id: 'd1',
      date: '2026-12-29',
      customerName: 'জহির',
      totalAmount: 600,
    });

    const step1 = recordDuePayment(entry, {
      date: '2026-12-30',
      amount: 250,
      note: 'নগদ',
    });
    assert.equal(step1.collectedAmount, 250);
    assert.equal(step1.entry.remainingDue, 350);
    assert.equal(step1.entry.status, 'partial');
    assert.equal(step1.entry.payments.length, 1);

    const step2 = recordDuePayment(step1.entry, {
      date: '2026-12-30',
      amount: 999,
      note: 'বিকাশ',
    });
    assert.equal(step2.collectedAmount, 350);
    assert.equal(step2.entry.paidAmount, 600);
    assert.equal(step2.entry.remainingDue, 0);
    assert.equal(step2.entry.status, 'paid');
    assert.equal(step2.entry.payments.length, 2);
  });

  it('computes summary, groups by customer phone/name, and sorts unpaid first', () => {
    const e1 = createDueLedgerEntry('u1', {
      id: 'd1',
      date: '2026-12-28',
      customerName: 'সালমা',
      customerPhone: '01811223344',
      totalAmount: 400,
    });
    const e2 = createDueLedgerEntry('u1', {
      id: 'd2',
      date: '2026-12-29',
      customerName: 'সালমা আক্তার',
      customerPhone: '01811-223344',
      totalAmount: 300,
      initialPaidAmount: 100,
    });
    const e3 = createDueLedgerEntry('u1', {
      id: 'd3',
      date: '2026-12-30',
      customerName: 'তানভীর',
      customerPhone: '01900112233',
      totalAmount: 200,
      initialPaidAmount: 200,
    });

    let list = upsertDueLedgerEntry([], e3);
    list = upsertDueLedgerEntry(list, e1);
    list = upsertDueLedgerEntry(list, e2);

    assert.equal(list[0].id, 'd2');
    assert.equal(list[2].id, 'd3');

    const summary = computeDueLedgerSummary(list, '2026-12-30');
    assert.equal(summary.totalGivenDue, 900);
    assert.equal(summary.totalCollected, 300);
    assert.equal(summary.totalOutstandingDue, 600);
    assert.equal(summary.todayCollected, 200);
    assert.equal(summary.unpaidCount, 2);
    assert.equal(summary.partialCount, 1);
    assert.equal(summary.paidCount, 1);
    assert.equal(summary.uniqueDebtorsCount, 1);

    const grouped = groupDueByCustomer(list);
    assert.equal(grouped.length, 2);
    assert.equal(grouped[0].remainingDue, 600);
    assert.equal(grouped[0].entryCount, 2);
  });

  it('filters entries and produces UTF-8 BOM CSV', () => {
    const e1 = createDueLedgerEntry('u1', {
      id: 'd1',
      date: '2026-12-30',
      customerName: 'মাসুদ রানা',
      customerPhone: '01755667788',
      description: 'স্ট্যাম্প, প্রিন্ট',
      totalAmount: 350,
    });
    const e2 = createDueLedgerEntry('u1', {
      id: 'd2',
      date: '2026-12-30',
      customerName: 'হাসান',
      totalAmount: 200,
      initialPaidAmount: 200,
    });

    assert.equal(filterDueLedgerEntries([e1, e2], 'unpaid', '').length, 1);
    assert.equal(filterDueLedgerEntries([e1, e2], 'paid', '').length, 1);
    assert.equal(filterDueLedgerEntries([e1, e2], 'all', '01755').length, 1);

    const csv = buildDueCsvContent([e1]);
    assert.ok(csv.startsWith('\uFEFF'));
    assert.ok(csv.includes('"স্ট্যাম্প, প্রিন্ট"'));
    assert.ok(csv.includes('বাকি আছে'));
  });

  it('builds deduplicated saved customers across due entries and customer directory', async () => {
    const {
      buildSavedDueCustomers,
      filterSavedDueCustomers,
      shouldAutoRegisterCustomer,
    } = await import('./dueLedgerLogic.ts');

    const e1 = createDueLedgerEntry('u1', {
      id: 'd1',
      date: '2026-12-28',
      customerName: 'করিম মিয়া',
      customerPhone: '01711-223344',
      totalAmount: 500,
    });
    const e2 = createDueLedgerEntry('u1', {
      id: 'd2',
      date: '2026-12-30',
      customerName: 'করিম মিয়া',
      customerPhone: '',
      totalAmount: 300,
      initialPaidAmount: 100,
    });
    const e3 = createDueLedgerEntry('u1', {
      id: 'd3',
      date: '2026-12-29',
      customerName: 'রফিক ভাই',
      customerPhone: '',
      totalAmount: 200,
      initialPaidAmount: 200,
    });

    const customers = [
      { name: 'করিম মিয়া', mobile: '01711223344' },
      { name: 'রফিক ভাই', mobile: '01855667788' },
      { name: 'নতুন গ্রাহক', mobile: '01911000000' },
    ];

    const saved = buildSavedDueCustomers([e1, e2, e3], customers);
    assert.equal(saved.length, 3);
    assert.equal(saved[0].name, 'করিম মিয়া');
    assert.equal(saved[0].phone, '01711-223344');
    assert.equal(saved[0].remainingDue, 700);
    assert.equal(saved[0].entryCount, 2);

    const rafiq = saved.find((c) => c.name === 'রফিক ভাই');
    assert.ok(rafiq);
    assert.equal(rafiq.phone, '01855667788');
    assert.equal(rafiq.remainingDue, 0);

    assert.equal(filterSavedDueCustomers(saved, '0171122').length, 1);
    assert.equal(filterSavedDueCustomers(saved, 'রফিক')[0].name, 'রফিক ভাই');
    assert.equal(shouldAutoRegisterCustomer(customers, 'করিম মিয়া', ''), false);
    assert.equal(shouldAutoRegisterCustomer(customers, 'অন্য নাম', '01711-223344'), false);
    assert.equal(shouldAutoRegisterCustomer(customers, 'জামাল উদ্দিন', '01600112233'), true);
  });
});
