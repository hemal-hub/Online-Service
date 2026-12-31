import type { DueLedgerEntry, DuePaymentRecord } from '../types';

export type DueLedgerFilter = 'all' | 'unpaid' | 'partial' | 'paid';

export interface DueLedgerInput {
  id?: string;
  date: string;
  customerName: string;
  customerPhone?: string;
  description?: string;
  totalAmount: number;
  initialPaidAmount?: number;
  createdAt?: string;
}

export interface DuePaymentInput {
  date: string;
  amount: number;
  note?: string;
}

export interface DueLedgerSummary {
  totalGivenDue: number;
  totalCollected: number;
  totalOutstandingDue: number;
  todayCollected: number;
  unpaidCount: number;
  partialCount: number;
  paidCount: number;
  uniqueDebtorsCount: number;
}

export interface GroupedDueCustomer {
  key: string;
  customerName: string;
  customerPhone: string;
  totalAmount: number;
  paidAmount: number;
  remainingDue: number;
  entryCount: number;
  unpaidEntryCount: number;
  latestDate: string;
}

export interface SavedDueCustomer {
  key: string;
  name: string;
  phone: string;
  photoDataUrl?: string;
  customerId?: string;
  remainingDue: number;
  entryCount: number;
  latestDate: string;
  source: 'due' | 'customer';
}

export function getTodayDueIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function sanitizeDueAmount(raw: unknown): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num * 100) / 100;
}

export function computeDueStatus(
  totalAmount: number,
  paidAmount: number
): 'due' | 'partial' | 'paid' {
  const total = sanitizeDueAmount(totalAmount);
  const paid = Math.min(total, sanitizeDueAmount(paidAmount));
  if (total <= 0 || paid >= total) return 'paid';
  if (paid > 0) return 'partial';
  return 'due';
}

export function createDueLedgerEntry(
  ownerId: string,
  input: DueLedgerInput,
  nowIso: string = new Date().toISOString()
): DueLedgerEntry {
  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(input.date)
    ? input.date
    : getTodayDueIsoLocal();
  const totalAmount = sanitizeDueAmount(input.totalAmount);
  const paidAmount = Math.min(totalAmount, sanitizeDueAmount(input.initialPaidAmount ?? 0));
  const remainingDue = Math.max(0, Math.round((totalAmount - paidAmount) * 100) / 100);
  const status = computeDueStatus(totalAmount, paidAmount);
  const id =
    input.id && input.id.trim().length > 0
      ? input.id.trim()
      : `due-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const payments: DuePaymentRecord[] =
    paidAmount > 0
      ? [
          {
            id: `pay-${Date.now()}`,
            date: cleanDate,
            amount: paidAmount,
            note: 'প্রাথমিক জমা',
          },
        ]
      : [];

  return {
    id,
    ownerId: ownerId || 'local',
    date: cleanDate,
    customerName: (input.customerName || '').trim().slice(0, 120),
    customerPhone: (input.customerPhone || '').trim().slice(0, 25),
    description: (input.description || '').trim().slice(0, 300),
    totalAmount,
    paidAmount,
    remainingDue,
    status,
    payments,
    createdAt: input.createdAt || nowIso,
    updatedAt: nowIso,
  };
}

export function recordDuePayment(
  entry: DueLedgerEntry,
  paymentInput: DuePaymentInput,
  nowIso: string = new Date().toISOString()
): { entry: DueLedgerEntry; collectedAmount: number } {
  const currentRemaining = Math.max(
    0,
    Math.round((sanitizeDueAmount(entry.totalAmount) - sanitizeDueAmount(entry.paidAmount)) * 100) /
      100
  );
  const requested = sanitizeDueAmount(paymentInput.amount);
  const collectedAmount = Math.min(currentRemaining, requested);

  if (collectedAmount <= 0) {
    return { entry, collectedAmount: 0 };
  }

  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(paymentInput.date)
    ? paymentInput.date
    : getTodayDueIsoLocal();

  const nextPayment: DuePaymentRecord = {
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: cleanDate,
    amount: collectedAmount,
    note: (paymentInput.note || '').trim().slice(0, 120),
  };

  const nextPaid = Math.round((sanitizeDueAmount(entry.paidAmount) + collectedAmount) * 100) / 100;
  const nextRemaining = Math.max(
    0,
    Math.round((sanitizeDueAmount(entry.totalAmount) - nextPaid) * 100) / 100
  );

  return {
    collectedAmount,
    entry: {
      ...entry,
      paidAmount: nextPaid,
      remainingDue: nextRemaining,
      status: computeDueStatus(entry.totalAmount, nextPaid),
      payments: [...(entry.payments || []), nextPayment].slice(0, 100),
      updatedAt: nowIso,
    },
  };
}

export function upsertDueLedgerEntry(
  list: DueLedgerEntry[],
  next: DueLedgerEntry
): DueLedgerEntry[] {
  const idx = list.findIndex((item) => item.id === next.id);
  const merged =
    idx !== -1 ? list.map((item, i) => (i === idx ? next : item)) : [next, ...list];

  return [...merged].sort((a, b) => {
    const aUnpaid = a.remainingDue > 0 ? 0 : 1;
    const bUnpaid = b.remainingDue > 0 ? 0 : 1;
    if (aUnpaid !== bUnpaid) return aUnpaid - bUnpaid;
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.updatedAt || '').localeCompare(a.updatedAt || '');
  });
}

function debtorKey(entry: Pick<DueLedgerEntry, 'customerName' | 'customerPhone'>): string {
  const cleanPhone = (entry.customerPhone || '').replace(/\D+/g, '');
  if (cleanPhone.length >= 7) return `ph:${cleanPhone}`;
  return `nm:${(entry.customerName || '').trim().toLowerCase()}`;
}

export function computeDueLedgerSummary(
  entries: DueLedgerEntry[],
  todayIso: string = getTodayDueIsoLocal()
): DueLedgerSummary {
  let totalGivenDue = 0;
  let totalCollected = 0;
  let totalOutstandingDue = 0;
  let todayCollected = 0;
  let unpaidCount = 0;
  let partialCount = 0;
  let paidCount = 0;
  const activeDebtors = new Set<string>();

  for (const entry of entries) {
    const total = sanitizeDueAmount(entry.totalAmount);
    const paid = Math.min(total, sanitizeDueAmount(entry.paidAmount));
    const rem = Math.max(0, Math.round((total - paid) * 100) / 100);

    totalGivenDue += total;
    totalCollected += paid;
    totalOutstandingDue += rem;

    if (rem > 0) {
      unpaidCount += 1;
      activeDebtors.add(debtorKey(entry));
      if (paid > 0) partialCount += 1;
    } else {
      paidCount += 1;
    }

    for (const p of entry.payments || []) {
      if (p.date === todayIso) {
        todayCollected += sanitizeDueAmount(p.amount);
      }
    }
  }

  return {
    totalGivenDue: Math.round(totalGivenDue * 100) / 100,
    totalCollected: Math.round(totalCollected * 100) / 100,
    totalOutstandingDue: Math.round(totalOutstandingDue * 100) / 100,
    todayCollected: Math.round(todayCollected * 100) / 100,
    unpaidCount,
    partialCount,
    paidCount,
    uniqueDebtorsCount: activeDebtors.size,
  };
}

export function filterDueLedgerEntries(
  entries: DueLedgerEntry[],
  filter: DueLedgerFilter,
  searchQuery: string
): DueLedgerEntry[] {
  const q = (searchQuery || '').trim().toLowerCase();
  return entries.filter((entry) => {
    if (filter === 'unpaid' && entry.remainingDue <= 0) return false;
    if (filter === 'partial' && entry.status !== 'partial') return false;
    if (filter === 'paid' && entry.remainingDue > 0) return false;
    if (!q) return true;
    return (
      entry.customerName.toLowerCase().includes(q) ||
      entry.customerPhone.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q) ||
      entry.date.toLowerCase().includes(q)
    );
  });
}

export function groupDueByCustomer(entries: DueLedgerEntry[]): GroupedDueCustomer[] {
  const map = new Map<string, GroupedDueCustomer>();
  for (const entry of entries) {
    const key = debtorKey(entry);
    const total = sanitizeDueAmount(entry.totalAmount);
    const paid = Math.min(total, sanitizeDueAmount(entry.paidAmount));
    const rem = Math.max(0, Math.round((total - paid) * 100) / 100);
    const existing = map.get(key);
    if (existing) {
      existing.totalAmount = Math.round((existing.totalAmount + total) * 100) / 100;
      existing.paidAmount = Math.round((existing.paidAmount + paid) * 100) / 100;
      existing.remainingDue = Math.round((existing.remainingDue + rem) * 100) / 100;
      existing.entryCount += 1;
      if (rem > 0) existing.unpaidEntryCount += 1;
      if (entry.date > existing.latestDate) existing.latestDate = entry.date;
      if (!existing.customerPhone && entry.customerPhone) {
        existing.customerPhone = entry.customerPhone;
      }
    } else {
      map.set(key, {
        key,
        customerName: entry.customerName,
        customerPhone: entry.customerPhone,
        totalAmount: total,
        paidAmount: paid,
        remainingDue: rem,
        entryCount: 1,
        unpaidEntryCount: rem > 0 ? 1 : 0,
        latestDate: entry.date,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (b.remainingDue !== a.remainingDue) return b.remainingDue - a.remainingDue;
    return b.latestDate.localeCompare(a.latestDate);
  });
}

function escapeCsvCell(value: unknown): string {
  const text = String(value ?? '');
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildDueCsvContent(entries: DueLedgerEntry[]): string {
  const headers = ['তারিখ', 'ক্রেতার নাম', 'মোবাইল', 'বিবরণ', 'মোট বাকি', 'পরিশোধিত', 'অবশিষ্ট বাকি', 'অবস্থা'];
  const statusBn = (s: DueLedgerEntry['status']) =>
    s === 'paid' ? 'পরিশোধিত' : s === 'partial' ? 'আংশিক পরিশোধ' : 'বাকি আছে';

  const rows = entries.map((e) =>
    [
      e.date,
      e.customerName,
      e.customerPhone,
      e.description,
      e.totalAmount,
      e.paidAmount,
      e.remainingDue,
      statusBn(e.status),
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')}`;
}

export function buildSavedDueCustomers(
  entries: DueLedgerEntry[],
  customers: Array<{ id?: string; name: string; mobile?: string; photoDataUrl?: string }> = []
): SavedDueCustomer[] {
  const byKey = new Map<string, SavedDueCustomer>();
  const nameToPhoneKey = new Map<string, string>();

  const normalizeName = (n: string) => n.trim().toLowerCase();
  const cleanDigits = (p?: string) => (p || '').replace(/\D+/g, '');

  // First pass: register entries with valid phones so name-only entries can merge into them
  const grouped = groupDueByCustomer(entries);
  for (const g of grouped) {
    const nameLower = normalizeName(g.customerName);
    if (!nameLower) continue;
    const digits = cleanDigits(g.customerPhone);
    if (digits.length >= 7) {
      nameToPhoneKey.set(nameLower, `ph:${digits}`);
    }
  }

  for (const g of grouped) {
    const cleanName = g.customerName.trim();
    const nameLower = normalizeName(cleanName);
    if (!nameLower) continue;
    const digits = cleanDigits(g.customerPhone);
    const resolvedKey =
      digits.length >= 7 ? `ph:${digits}` : nameToPhoneKey.get(nameLower) || `nm:${nameLower}`;

    const existing = byKey.get(resolvedKey);
    if (existing) {
      existing.remainingDue = Math.round((existing.remainingDue + g.remainingDue) * 100) / 100;
      existing.entryCount += g.entryCount;
      if (g.latestDate > existing.latestDate) {
        existing.latestDate = g.latestDate;
        existing.name = cleanName;
      }
      if (!existing.phone && g.customerPhone.trim()) {
        existing.phone = g.customerPhone.trim();
      }
    } else {
      byKey.set(resolvedKey, {
        key: resolvedKey,
        name: cleanName,
        phone: g.customerPhone.trim(),
        remainingDue: g.remainingDue,
        entryCount: g.entryCount,
        latestDate: g.latestDate,
        source: 'due',
      });
    }
  }

  // Second pass: include saved customers who may not have any due entry yet
  for (const c of customers) {
    const cleanName = (c.name || '').trim();
    const nameLower = normalizeName(cleanName);
    if (!nameLower) continue;
    const rawPhone = (c.mobile || '').trim();
    const digits = cleanDigits(rawPhone);
    const key =
      digits.length >= 7 ? `ph:${digits}` : nameToPhoneKey.get(nameLower) || `nm:${nameLower}`;

    if (byKey.has(key)) {
      const existing = byKey.get(key)!;
      if (!existing.phone && rawPhone) existing.phone = rawPhone;
      if (c.photoDataUrl) existing.photoDataUrl = c.photoDataUrl;
      if (c.id) existing.customerId = c.id;
      continue;
    }

    // Avoid duplicating a name-only due entry when a customer record adds the same name with a phone
    const nameOnlyKey = `nm:${nameLower}`;
    if (digits.length >= 7 && byKey.has(nameOnlyKey)) {
      const moved = byKey.get(nameOnlyKey)!;
      byKey.delete(nameOnlyKey);
      byKey.set(key, {
        ...moved,
        key,
        phone: rawPhone,
        photoDataUrl: c.photoDataUrl || moved.photoDataUrl,
        customerId: c.id || moved.customerId,
      });
      nameToPhoneKey.set(nameLower, key);
      continue;
    }

    byKey.set(key, {
      key,
      name: cleanName,
      phone: rawPhone,
      photoDataUrl: c.photoDataUrl || '',
      customerId: c.id,
      remainingDue: 0,
      entryCount: 0,
      latestDate: '',
      source: 'customer',
    });
  }

  return Array.from(byKey.values()).sort((a, b) => {
    const aHasDue = a.remainingDue > 0 ? 1 : 0;
    const bHasDue = b.remainingDue > 0 ? 1 : 0;
    if (aHasDue !== bHasDue) return bHasDue - aHasDue;
    if (a.remainingDue !== b.remainingDue) return b.remainingDue - a.remainingDue;
    const aHasHist = a.entryCount > 0 ? 1 : 0;
    const bHasHist = b.entryCount > 0 ? 1 : 0;
    if (aHasHist !== bHasHist) return bHasHist - aHasHist;
    if (a.latestDate !== b.latestDate) return b.latestDate.localeCompare(a.latestDate);
    return a.name.localeCompare(b.name);
  });
}

export function filterSavedDueCustomers(
  list: SavedDueCustomer[],
  query: string
): SavedDueCustomer[] {
  const q = (query || '').trim().toLowerCase();
  if (!q) return list;
  const qDigits = q.replace(/\D+/g, '');
  return list.filter((c) => {
    if (c.name.toLowerCase().includes(q)) return true;
    if (c.phone.toLowerCase().includes(q)) return true;
    if (qDigits.length >= 2 && c.phone.replace(/\D+/g, '').includes(qDigits)) return true;
    return false;
  });
}

export function shouldAutoRegisterCustomer(
  existingCustomers: Array<{ name: string; mobile?: string }>,
  name: string,
  phone: string
): boolean {
  const nameLower = (name || '').trim().toLowerCase();
  if (nameLower.length < 2) return false;
  const digits = (phone || '').replace(/\D+/g, '');
  return !existingCustomers.some((c) => {
    const cDigits = (c.mobile || '').replace(/\D+/g, '');
    if (digits.length >= 7 && cDigits === digits) return true;
    return (c.name || '').trim().toLowerCase() === nameLower;
  });
}
