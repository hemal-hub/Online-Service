import type { DailyLedgerEntry } from '../types';

export function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildDailyEntryId(dateIso: string): string {
  const cleaned = (dateIso || getTodayIsoLocal()).replace(/[^0-9-]/g, '').slice(0, 10);
  return `day_${cleaned || getTodayIsoLocal()}`;
}

export function sanitizeMoneyAmount(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(Math.min(100_000_000, n) * 100) / 100;
}

export function createDailyLedgerEntry(input: {
  ownerId: string;
  date: string;
  income: number;
  expense: number;
  cashIncome?: number;
  onlineIncome?: number;
  note?: string;
  existingCreatedAt?: string;
}): DailyLedgerEntry {
  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : getTodayIsoLocal();
  const income = sanitizeMoneyAmount(input.income);
  const expense = sanitizeMoneyAmount(input.expense);
  const nowIso = new Date().toISOString();
  const cashIncome = input.cashIncome !== undefined ? sanitizeMoneyAmount(input.cashIncome) : undefined;
  const onlineIncome = input.onlineIncome !== undefined ? sanitizeMoneyAmount(input.onlineIncome) : undefined;

  return {
    id: buildDailyEntryId(cleanDate),
    ownerId: input.ownerId,
    date: cleanDate,
    income,
    expense,
    netProfit: Math.round((income - expense) * 100) / 100,
    ...(cashIncome !== undefined ? { cashIncome } : {}),
    ...(onlineIncome !== undefined ? { onlineIncome } : {}),
    note: (input.note || '').trim().slice(0, 300),
    createdAt: input.existingCreatedAt || nowIso,
    updatedAt: nowIso,
  };
}

export function upsertDailyLedgerEntry(
  entries: readonly DailyLedgerEntry[],
  next: DailyLedgerEntry
): DailyLedgerEntry[] {
  const filtered = entries.filter((item) => item.id !== next.id && item.date !== next.date);
  return [next, ...filtered].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export interface DailyLedgerSummary {
  todayIncome: number;
  todayExpense: number;
  todayProfit: number;
  monthIncome: number;
  monthExpense: number;
  monthProfit: number;
  monthDaysCount: number;
  avgDailyIncome: number;
  allTimeIncome: number;
  allTimeExpense: number;
  allTimeProfit: number;
}

export function computeDailyLedgerSummary(
  entries: readonly DailyLedgerEntry[],
  todayIso: string = getTodayIsoLocal(),
  selectedMonthPrefix?: string
): DailyLedgerSummary {
  const monthPrefix =
    selectedMonthPrefix && /^\d{4}-\d{2}$/.test(selectedMonthPrefix)
      ? selectedMonthPrefix
      : todayIso.slice(0, 7);

  let todayIncome = 0;
  let todayExpense = 0;
  let monthIncome = 0;
  let monthExpense = 0;
  let monthDaysCount = 0;
  let allTimeIncome = 0;
  let allTimeExpense = 0;

  for (const e of entries) {
    const inc = sanitizeMoneyAmount(e.income);
    const exp = sanitizeMoneyAmount(e.expense);
    allTimeIncome += inc;
    allTimeExpense += exp;
    if (e.date === todayIso) {
      todayIncome += inc;
      todayExpense += exp;
    }
    if (e.date.startsWith(monthPrefix)) {
      monthIncome += inc;
      monthExpense += exp;
      monthDaysCount += 1;
    }
  }

  const r = (n: number) => Math.round(n * 100) / 100;
  return {
    todayIncome: r(todayIncome),
    todayExpense: r(todayExpense),
    todayProfit: r(todayIncome - todayExpense),
    monthIncome: r(monthIncome),
    monthExpense: r(monthExpense),
    monthProfit: r(monthIncome - monthExpense),
    monthDaysCount,
    avgDailyIncome: monthDaysCount > 0 ? r(monthIncome / monthDaysCount) : 0,
    allTimeIncome: r(allTimeIncome),
    allTimeExpense: r(allTimeExpense),
    allTimeProfit: r(allTimeIncome - allTimeExpense),
  };
}

export function filterDailyLedgerEntries(
  entries: readonly DailyLedgerEntry[],
  monthPrefix: string,
  searchQuery: string
): DailyLedgerEntry[] {
  const q = searchQuery.trim().toLowerCase();
  return [...entries]
    .filter((entry) => {
      const monthMatch = !monthPrefix || monthPrefix === 'all' || entry.date.startsWith(monthPrefix);
      const searchMatch =
        !q ||
        entry.date.includes(q) ||
        (entry.note || '').toLowerCase().includes(q);
      return monthMatch && searchMatch;
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function getAvailableMonths(
  entries: readonly DailyLedgerEntry[],
  todayIso: string = getTodayIsoLocal()
): string[] {
  const set = new Set<string>([todayIso.slice(0, 7)]);
  for (const e of entries) {
    if (typeof e.date === 'string' && /^\d{4}-\d{2}/.test(e.date)) {
      set.add(e.date.slice(0, 7));
    }
  }
  return Array.from(set).sort((a, b) => (a < b ? 1 : -1));
}

export function buildDailyCsvContent(entries: readonly DailyLedgerEntry[]): string {
  const escapeCsv = (val: string) => {
    const safe = val.replace(/"/g, '""');
    return `"${safe}"`;
  };
  const header = ['তারিখ', 'মোট ইনকাম', 'মোট খরচ', 'নিট লাভ', 'নোট'].join(',');
  const rows = entries.map((e) =>
    [
      escapeCsv(e.date),
      String(sanitizeMoneyAmount(e.income)),
      String(sanitizeMoneyAmount(e.expense)),
      String(Math.round((sanitizeMoneyAmount(e.income) - sanitizeMoneyAmount(e.expense)) * 100) / 100),
      escapeCsv(e.note || ''),
    ].join(',')
  );
  return `\uFEFF${[header, ...rows].join('\n')}`;
}
