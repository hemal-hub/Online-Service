import {
  ActivityLogEntry,
  CustomerRecord,
  DailyLedgerEntry,
  DueLedgerEntry,
  ExpenseRecord,
  InventoryCategory,
  InventoryItem,
  InvoicePaymentStatus,
  PosInvoice,
  PosInvoiceItem,
  PremiumVoucher,
  PrintScanOrder,
  StaffMemberRecord,
  StaffPermissions,
  StaffRole,
  SystemSettingsConfig,
} from '../types';
import { getLocalIsoDate } from './documentLogic';

export const BUSINESS_SCHEMA_LIMITS = {
  ID_MAX: 128,
  NAME_MAX: 120,
  PHONE_MAX: 25,
  EMAIL_MAX: 150,
  ADDRESS_MAX: 250,
  NOTE_MAX: 500,
  SKU_MAX: 40,
  ITEMS_MAX: 60,
  TX_MAX: 100,
} as const;

export const INVENTORY_CATEGORIES: InventoryCategory[] = [
  'কাগজ ও প্রিন্টিং',
  'কার্ড ও লেমিনেটিং',
  'স্টেশনারি',
  'কম্পিউটার এক্সেসরিজ',
  'ডিজিটাল সেবা',
  'অন্যান্য',
];

export const DEFAULT_STAFF_PERMISSIONS_BY_ROLE: Record<StaffRole, StaffPermissions> = {
  owner_admin: {
    manageUsers: true,
    managePos: true,
    manageInventory: true,
    viewReports: true,
    manageContent: true,
    manageSettings: true,
  },
  manager: {
    manageUsers: true,
    managePos: true,
    manageInventory: true,
    viewReports: true,
    manageContent: true,
    manageSettings: false,
  },
  operator: {
    manageUsers: false,
    managePos: true,
    manageInventory: true,
    viewReports: false,
    manageContent: false,
    manageSettings: false,
  },
  accountant: {
    manageUsers: false,
    managePos: true,
    manageInventory: false,
    viewReports: true,
    manageContent: false,
    manageSettings: false,
  },
};

export function createDefaultSystemSettings(): SystemSettingsConfig {
  return {
    id: 'system',
    platformName: 'Hemal Online Service',
    currencySymbol: '৳',
    defaultTaxPercent: 0,
    invoicePrefix: 'INV',
    defaultLowStockAlert: 10,
    enableDarkModeToggle: true,
    maintenanceBanner: '',
    updatedAt: new Date().toISOString(),
  };
}

export function sanitizeBusinessId(raw: string, fallbackPrefix = 'rec'): string {
  const clean = (raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, BUSINESS_SCHEMA_LIMITS.ID_MAX);
  return clean || `${fallbackPrefix}-${Date.now()}`;
}

export function generateNextInvoiceNumber(
  existingInvoices: Pick<PosInvoice, 'invoiceNo'>[],
  prefix = 'INV',
  dateIso: string = getLocalIsoDate()
): string {
  const cleanPrefix = (prefix || 'INV').replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'INV';
  const compactDate = dateIso.replace(/-/g, '');
  const dayPrefix = `${cleanPrefix}-${compactDate}-`;
  let maxSeq = 0;
  for (const inv of existingInvoices) {
    if (inv.invoiceNo && inv.invoiceNo.startsWith(dayPrefix)) {
      const suffix = inv.invoiceNo.slice(dayPrefix.length);
      const parsed = parseInt(suffix, 10);
      if (Number.isFinite(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }
  return `${dayPrefix}${String(maxSeq + 1).padStart(4, '0')}`;
}

export function generateNextOrderNumber(
  existingOrders: Pick<PrintScanOrder, 'orderNo'>[],
  dateIso: string = getLocalIsoDate()
): string {
  const compact = dateIso.replace(/-/g, '').slice(2);
  const dayPrefix = `ORD-${compact}-`;
  let maxSeq = 0;
  for (const o of existingOrders) {
    if (o.orderNo && o.orderNo.startsWith(dayPrefix)) {
      const parsed = parseInt(o.orderNo.slice(dayPrefix.length), 10);
      if (Number.isFinite(parsed) && parsed > maxSeq) maxSeq = parsed;
    }
  }
  return `${dayPrefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

export interface InvoiceTotalsResult {
  subtotal: number;
  discount: number;
  taxPercent: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: InvoicePaymentStatus;
}

export function computeInvoiceTotals(
  items: Pick<PosInvoiceItem, 'qty' | 'unitPrice'>[],
  rawDiscount = 0,
  rawTaxPercent = 0,
  rawPaidAmount?: number
): InvoiceTotalsResult {
  const subtotal = Math.round(
    items.reduce((sum, item) => {
      const qty = Math.max(0, Number(item.qty) || 0);
      const price = Math.max(0, Number(item.unitPrice) || 0);
      return sum + qty * price;
    }, 0) * 100
  ) / 100;

  const discount = Math.min(subtotal, Math.max(0, Number(rawDiscount) || 0));
  const taxableBase = Math.max(0, subtotal - discount);
  const taxPercent = Math.min(100, Math.max(0, Number(rawTaxPercent) || 0));
  const taxAmount = Math.round(((taxableBase * taxPercent) / 100) * 100) / 100;
  const grandTotal = Math.round((taxableBase + taxAmount) * 100) / 100;

  const paidAmount =
    typeof rawPaidAmount === 'number' && Number.isFinite(rawPaidAmount)
      ? Math.min(grandTotal, Math.max(0, Math.round(rawPaidAmount * 100) / 100))
      : grandTotal;
  const dueAmount = Math.max(0, Math.round((grandTotal - paidAmount) * 100) / 100);

  let paymentStatus: InvoicePaymentStatus = 'paid';
  if (grandTotal > 0 && paidAmount <= 0) {
    paymentStatus = 'due';
  } else if (dueAmount > 0) {
    paymentStatus = 'partial';
  }

  return {
    subtotal,
    discount,
    taxPercent,
    taxAmount,
    grandTotal,
    paidAmount,
    dueAmount,
    paymentStatus,
  };
}

export function validatePosInvoiceInput(invoice: {
  customerName: string;
  items: PosInvoiceItem[];
}): string | null {
  if (!invoice.customerName.trim()) {
    return 'অনুগ্রহ করে গ্রাহকের নাম লিখুন।';
  }
  const activeItems = invoice.items.filter((i) => i.name.trim().length > 0 && i.qty > 0);
  if (activeItems.length === 0) {
    return 'কমপক্ষে একটি পণ্য বা সেবা যুক্ত করুন।';
  }
  return null;
}

export function validateCustomerInput(input: { name: string; mobile: string }): string | null {
  if (input.name.trim().length < 2) {
    return 'গ্রাহকের নাম কমপক্ষে ২ অক্ষরের হতে হবে।';
  }
  if (input.mobile.trim().length < 6) {
    return 'সঠিক মোবাইল নম্বর লিখুন।';
  }
  return null;
}

export function validateInventoryInput(input: {
  name: string;
  sellingPrice: number;
  stockQty: number;
}): string | null {
  if (input.name.trim().length < 2) {
    return 'পণ্যের নাম কমপক্ষে ২ অক্ষরের হতে হবে।';
  }
  if (!Number.isFinite(input.sellingPrice) || input.sellingPrice < 0) {
    return 'বিক্রয় মূল্য ০ বা তার বেশি হতে হবে।';
  }
  if (!Number.isFinite(input.stockQty) || input.stockQty < 0) {
    return 'স্টকের পরিমাণ ঋণাত্মক হতে পারবে না।';
  }
  return null;
}

export function validateExpenseInput(input: { title: string; amount: number }): string | null {
  if (input.title.trim().length < 2) {
    return 'খরচের বিবরণ লিখুন।';
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return 'খরচের পরিমাণ ০ টাকার বেশি হতে হবে।';
  }
  return null;
}

export function applyInventorySaleDeductions(
  inventory: InventoryItem[],
  soldItems: PosInvoiceItem[],
  invoiceNo: string,
  dateIso: string
): InventoryItem[] {
  const soldMap = new Map<string, number>();
  for (const item of soldItems) {
    if (item.inventoryId && item.qty > 0) {
      soldMap.set(item.inventoryId, (soldMap.get(item.inventoryId) || 0) + item.qty);
    }
  }
  if (soldMap.size === 0) return inventory;

  const nowIso = new Date().toISOString();
  return inventory.map((inv) => {
    const deductQty = soldMap.get(inv.id);
    if (!deductQty) return inv;
    const nextQty = Math.max(0, inv.stockQty - deductQty);
    const tx = {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: dateIso,
      type: 'sale' as const,
      qtyDelta: -deductQty,
      note: `POS ইনভয়েস ${invoiceNo}`,
    };
    return {
      ...inv,
      stockQty: nextQty,
      transactions: [tx, ...(inv.transactions || [])].slice(0, BUSINESS_SCHEMA_LIMITS.TX_MAX),
      updatedAt: nowIso,
    };
  });
}

export function adjustInventoryStockItem(
  item: InventoryItem,
  type: 'purchase' | 'sale' | 'adjustment',
  qtyAmount: number,
  note: string,
  dateIso: string = getLocalIsoDate()
): InventoryItem {
  const absQty = Math.max(0, Math.round(qtyAmount * 100) / 100);
  const delta = type === 'purchase' ? absQty : type === 'sale' ? -absQty : qtyAmount;
  const nextQty = Math.max(0, Math.round((item.stockQty + delta) * 100) / 100);
  const tx = {
    id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: dateIso,
    type,
    qtyDelta: delta,
    note: note.trim() || (type === 'purchase' ? 'নতুন ক্রয় (স্টক ইন)' : 'স্টক সমন্বয়'),
  };
  return {
    ...item,
    stockQty: nextQty,
    transactions: [tx, ...(item.transactions || [])].slice(0, BUSINESS_SCHEMA_LIMITS.TX_MAX),
    updatedAt: new Date().toISOString(),
  };
}

export interface MergedCustomerSummary {
  key: string;
  customerId?: string;
  name: string;
  shopOrOrg: string;
  mobile: string;
  email: string;
  address: string;
  notes: string;
  photoDataUrl?: string;
  totalOrders: number;
  totalSpend: number;
  totalPaid: number;
  totalDue: number;
  lastOrderDate: string;
  orders: Array<{
    id: string;
    source: 'voucher' | 'invoice' | 'print-order';
    refNo: string;
    date: string;
    summary: string;
    total: number;
    paid: number;
    due: number;
  }>;
}

export function mergeCustomersWithOrderHistory(
  customers: CustomerRecord[],
  vouchers: PremiumVoucher[],
  invoices: PosInvoice[],
  printOrders: PrintScanOrder[]
): MergedCustomerSummary[] {
  const map = new Map<string, MergedCustomerSummary>();

  const makeKey = (name: string, phone: string) => {
    const cleanPhone = (phone || '').replace(/\D/g, '');
    if (cleanPhone.length >= 6) return `p:${cleanPhone.slice(-10)}`;
    return `n:${(name || 'অজ্ঞাত').trim().toLowerCase()}`;
  };

  for (const c of customers) {
    const key = makeKey(c.name, c.mobile);
    map.set(key, {
      key,
      customerId: c.id,
      name: c.name,
      shopOrOrg: c.shopOrOrg,
      mobile: c.mobile,
      email: c.email,
      address: c.address,
      notes: c.notes,
      photoDataUrl: c.photoDataUrl || '',
      totalOrders: 0,
      totalSpend: 0,
      totalPaid: 0,
      totalDue: 0,
      lastOrderDate: c.updatedAt?.slice(0, 10) || c.createdAt.slice(0, 10),
      orders: [],
    });
  }

  const ensureEntry = (name: string, phone: string, address = '') => {
    const key = makeKey(name, phone);
    let entry = map.get(key);
    if (!entry) {
      entry = {
        key,
        name: name || 'সাধারণ গ্রাহক',
        shopOrOrg: '',
        mobile: phone || '',
        email: '',
        address,
        notes: '',
        totalOrders: 0,
        totalSpend: 0,
        totalPaid: 0,
        totalDue: 0,
        lastOrderDate: '',
        orders: [],
      };
      map.set(key, entry);
    } else if (!entry.address && address) {
      entry.address = address;
    }
    return entry;
  };

  for (const v of vouchers) {
    const entry = ensureEntry(v.customerName, v.customerPhone, v.customerAddress);
    const paid = typeof v.paidAmount === 'number' ? v.paidAmount : v.grandTotal;
    const due = typeof v.dueAmount === 'number' ? v.dueAmount : Math.max(0, v.grandTotal - paid);
    entry.totalOrders += 1;
    entry.totalSpend += v.grandTotal;
    entry.totalPaid += paid;
    entry.totalDue += due;
    if (!entry.lastOrderDate || v.date > entry.lastOrderDate) entry.lastOrderDate = v.date;
    entry.orders.push({
      id: v.id,
      source: 'voucher',
      refNo: v.voucherNo,
      date: v.date,
      summary: v.items.map((i) => i.name).filter(Boolean).join(', ') || 'ভাউচার সেবা',
      total: v.grandTotal,
      paid,
      due,
    });
  }

  for (const inv of invoices) {
    const entry = ensureEntry(inv.customerName, inv.customerPhone, inv.customerAddress);
    entry.totalOrders += 1;
    entry.totalSpend += inv.grandTotal;
    entry.totalPaid += inv.paidAmount;
    entry.totalDue += inv.dueAmount;
    if (!entry.lastOrderDate || inv.date > entry.lastOrderDate) entry.lastOrderDate = inv.date;
    entry.orders.push({
      id: inv.id,
      source: 'invoice',
      refNo: inv.invoiceNo,
      date: inv.date,
      summary: inv.items.map((i) => i.name).filter(Boolean).join(', ') || 'POS ইনভয়েস',
      total: inv.grandTotal,
      paid: inv.paidAmount,
      due: inv.dueAmount,
    });
  }

  for (const ord of printOrders) {
    const entry = ensureEntry(ord.customerName, ord.customerPhone);
    entry.totalOrders += 1;
    entry.totalSpend += ord.totalFee;
    entry.totalPaid += ord.paidAmount;
    entry.totalDue += ord.dueAmount;
    if (!entry.lastOrderDate || ord.date > entry.lastOrderDate) entry.lastOrderDate = ord.date;
    entry.orders.push({
      id: ord.id,
      source: 'print-order',
      refNo: ord.orderNo,
      date: ord.date,
      summary: `${ord.serviceType} (${ord.pageCount} পাতা)`,
      total: ord.totalFee,
      paid: ord.paidAmount,
      due: ord.dueAmount,
    });
  }

  return Array.from(map.values())
    .map((c) => ({
      ...c,
      orders: [...c.orders].sort((a, b) => (a.date < b.date ? 1 : -1)),
    }))
    .sort((a, b) => {
      if (b.totalDue !== a.totalDue) return b.totalDue - a.totalDue;
      return b.totalSpend - a.totalSpend;
    });
}

export interface DailySeriesPoint {
  date: string;
  label: string;
  income: number;
  expense: number;
}

export interface BusinessDashboardMetrics {
  todaySales: number;
  todayCollected: number;
  todayExpenses: number;
  monthlySales: number;
  monthlyCollected: number;
  monthlyExpenses: number;
  monthlyProfit: number;
  totalOrders: number;
  totalCustomers: number;
  totalDueOutstanding: number;
  lowStockCount: number;
  lowStockItems: InventoryItem[];
  chart7Days: DailySeriesPoint[];
  chart6Months: DailySeriesPoint[];
}

export function computeBusinessDashboardMetrics(
  vouchers: PremiumVoucher[],
  invoices: PosInvoice[],
  customers: CustomerRecord[],
  inventory: InventoryItem[],
  expenses: ExpenseRecord[],
  printOrders: PrintScanOrder[],
  todayIso: string = getLocalIsoDate(),
  dailyLedger: DailyLedgerEntry[] = [],
  dueLedger: DueLedgerEntry[] = []
): BusinessDashboardMetrics {
  const currentMonthPrefix = todayIso.slice(0, 7);

  let todaySales = 0;
  let todayCollected = 0;
  let monthlySales = 0;
  let monthlyCollected = 0;
  let totalDueOutstanding = 0;

  const recordIncome = (date: string, total: number, paid: number, due: number) => {
    if (date === todayIso) {
      todaySales += total;
      todayCollected += paid;
    }
    if (date.startsWith(currentMonthPrefix)) {
      monthlySales += total;
      monthlyCollected += paid;
    }
    totalDueOutstanding += Math.max(0, due);
  };

  for (const v of vouchers) {
    const paid = typeof v.paidAmount === 'number' ? v.paidAmount : v.grandTotal;
    const due = typeof v.dueAmount === 'number' ? v.dueAmount : Math.max(0, v.grandTotal - paid);
    recordIncome(v.date, v.grandTotal, paid, due);
  }
  for (const inv of invoices) {
    recordIncome(inv.date, inv.grandTotal, inv.paidAmount, inv.dueAmount);
  }
  for (const ord of printOrders) {
    recordIncome(ord.date, ord.totalFee, ord.paidAmount, ord.dueAmount);
  }

  let todayExpenses = 0;
  let monthlyExpenses = 0;
  for (const exp of expenses) {
    if (exp.date === todayIso) todayExpenses += exp.amount;
    if (exp.date.startsWith(currentMonthPrefix)) monthlyExpenses += exp.amount;
  }

  for (const entry of dailyLedger) {
    const inc = Math.max(0, Number(entry.income) || 0);
    const exp = Math.max(0, Number(entry.expense) || 0);
    if (entry.date === todayIso) {
      todaySales += inc;
      todayCollected += inc;
      todayExpenses += exp;
    }
    if (entry.date.startsWith(currentMonthPrefix)) {
      monthlySales += inc;
      monthlyCollected += inc;
      monthlyExpenses += exp;
    }
  }

  for (const dueEntry of dueLedger) {
    const rem = Math.max(0, Number(dueEntry.remainingDue) || 0);
    totalDueOutstanding += rem;
  }

  const mergedCustomers = mergeCustomersWithOrderHistory(
    customers,
    vouchers,
    invoices,
    printOrders
  );
  const lowStockItems = inventory.filter((i) => i.stockQty <= i.minStockAlert);

  // Build 7-day daily chart series
  const refDate = new Date(`${todayIso}T00:00:00`);
  const chart7Days: DailySeriesPoint[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(refDate);
    d.setDate(d.getDate() - offset);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(
      2,
      '0'
    )}`;
    const dayIncome =
      vouchers.filter((v) => v.date === iso).reduce((s, v) => s + v.grandTotal, 0) +
      invoices.filter((i) => i.date === iso).reduce((s, i) => s + i.grandTotal, 0) +
      printOrders.filter((o) => o.date === iso).reduce((s, o) => s + o.totalFee, 0) +
      dailyLedger.filter((dEntry) => dEntry.date === iso).reduce((s, dEntry) => s + Math.max(0, Number(dEntry.income) || 0), 0);
    const dayExpense =
      expenses.filter((e) => e.date === iso).reduce((s, e) => s + e.amount, 0) +
      dailyLedger.filter((dEntry) => dEntry.date === iso).reduce((s, dEntry) => s + Math.max(0, Number(dEntry.expense) || 0), 0);
    chart7Days.push({ date: iso, label, income: dayIncome, expense: dayExpense });
  }

  // Build 6-month chart series
  const chart6Months: DailySeriesPoint[] = [];
  for (let mOffset = 5; mOffset >= 0; mOffset--) {
    const d = new Date(refDate.getFullYear(), refDate.getMonth() - mOffset, 1);
    const mPrefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('bn-BD', { month: 'short' });
    const mIncome =
      vouchers.filter((v) => v.date.startsWith(mPrefix)).reduce((s, v) => s + v.grandTotal, 0) +
      invoices.filter((i) => i.date.startsWith(mPrefix)).reduce((s, i) => s + i.grandTotal, 0) +
      printOrders.filter((o) => o.date.startsWith(mPrefix)).reduce((s, o) => s + o.totalFee, 0) +
      dailyLedger.filter((dEntry) => dEntry.date.startsWith(mPrefix)).reduce((s, dEntry) => s + Math.max(0, Number(dEntry.income) || 0), 0);
    const mExpense =
      expenses.filter((e) => e.date.startsWith(mPrefix)).reduce((s, e) => s + e.amount, 0) +
      dailyLedger.filter((dEntry) => dEntry.date.startsWith(mPrefix)).reduce((s, dEntry) => s + Math.max(0, Number(dEntry.expense) || 0), 0);
    chart6Months.push({ date: mPrefix, label, income: mIncome, expense: mExpense });
  }

  return {
    todaySales: Math.round(todaySales * 100) / 100,
    todayCollected: Math.round(todayCollected * 100) / 100,
    todayExpenses: Math.round(todayExpenses * 100) / 100,
    monthlySales: Math.round(monthlySales * 100) / 100,
    monthlyCollected: Math.round(monthlyCollected * 100) / 100,
    monthlyExpenses: Math.round(monthlyExpenses * 100) / 100,
    monthlyProfit: Math.round((monthlySales - monthlyExpenses) * 100) / 100,
    totalOrders: vouchers.length + invoices.length + printOrders.length,
    totalCustomers: mergedCustomers.length,
    totalDueOutstanding: Math.round(totalDueOutstanding * 100) / 100,
    lowStockCount: lowStockItems.length,
    lowStockItems,
    chart7Days,
    chart6Months,
  };
}

export type ReportRange = 'daily' | 'weekly' | 'monthly';

export interface BusinessReportSummary {
  range: ReportRange;
  startDate: string;
  endDate: string;
  voucherRevenue: number;
  invoiceRevenue: number;
  printOrderRevenue: number;
  totalRevenue: number;
  collectedAmount: number;
  dueAmount: number;
  totalExpenses: number;
  netProfit: number;
  orderCount: number;
  filteredInvoices: PosInvoice[];
  filteredVouchers: PremiumVoucher[];
  filteredExpenses: ExpenseRecord[];
}

export function computeBusinessReport(
  vouchers: PremiumVoucher[],
  invoices: PosInvoice[],
  expenses: ExpenseRecord[],
  printOrders: PrintScanOrder[],
  range: ReportRange,
  refDateIso: string = getLocalIsoDate()
): BusinessReportSummary {
  const ref = new Date(`${refDateIso}T00:00:00`);
  let startDate = refDateIso;
  let endDate = refDateIso;

  if (range === 'weekly') {
    const start = new Date(ref);
    start.setDate(start.getDate() - 6);
    startDate = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(
      start.getDate()
    ).padStart(2, '0')}`;
  } else if (range === 'monthly') {
    const mPrefix = refDateIso.slice(0, 7);
    startDate = `${mPrefix}-01`;
    endDate = `${mPrefix}-31`;
  }

  const inRange = (d: string) => d >= startDate && d <= endDate;

  const filteredVouchers = vouchers.filter((v) => inRange(v.date));
  const filteredInvoices = invoices.filter((i) => inRange(i.date));
  const filteredOrders = printOrders.filter((o) => inRange(o.date));
  const filteredExpenses = expenses.filter((e) => inRange(e.date));

  const voucherRevenue = filteredVouchers.reduce((s, v) => s + v.grandTotal, 0);
  const invoiceRevenue = filteredInvoices.reduce((s, i) => s + i.grandTotal, 0);
  const printOrderRevenue = filteredOrders.reduce((s, o) => s + o.totalFee, 0);
  const totalRevenue = voucherRevenue + invoiceRevenue + printOrderRevenue;

  const collectedAmount =
    filteredVouchers.reduce(
      (s, v) => s + (typeof v.paidAmount === 'number' ? v.paidAmount : v.grandTotal),
      0
    ) +
    filteredInvoices.reduce((s, i) => s + i.paidAmount, 0) +
    filteredOrders.reduce((s, o) => s + o.paidAmount, 0);

  const dueAmount = Math.max(0, totalRevenue - collectedAmount);
  const totalExpenses = filteredExpenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = totalRevenue - totalExpenses;

  return {
    range,
    startDate,
    endDate,
    voucherRevenue: Math.round(voucherRevenue * 100) / 100,
    invoiceRevenue: Math.round(invoiceRevenue * 100) / 100,
    printOrderRevenue: Math.round(printOrderRevenue * 100) / 100,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    collectedAmount: Math.round(collectedAmount * 100) / 100,
    dueAmount: Math.round(dueAmount * 100) / 100,
    totalExpenses: Math.round(totalExpenses * 100) / 100,
    netProfit: Math.round(netProfit * 100) / 100,
    orderCount: filteredVouchers.length + filteredInvoices.length + filteredOrders.length,
    filteredInvoices,
    filteredVouchers,
    filteredExpenses,
  };
}

/* ---------- Digital Document Text Formatting Utilities ---------- */

const EN_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function convertDigitsToBengali(text: string): string {
  return text.replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function convertDigitsToEnglish(text: string): string {
  return text.replace(/[০-৯]/g, (d) => {
    const idx = BN_DIGITS.indexOf(d);
    return idx >= 0 ? EN_DIGITS[idx] : d;
  });
}

export function normalizeDocumentWhitespace(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function toTitleCaseEnglish(text: string): string {
  return text.replace(/\b([a-zA-Z])([a-zA-Z']*)/g, (_, first: string, rest: string) => {
    return first.toUpperCase() + rest.toLowerCase();
  });
}

export function buildCsvContent(headers: string[], rows: Array<Array<string | number>>): string {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))];
  return `\uFEFF${lines.join('\r\n')}`;
}

export function triggerCsvDownload(filenameBase: string, csvContent: string): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenameBase.replace(/[^a-zA-Z0-9_-]/g, '_')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function validateStaffInput(input: {
  name: string;
  email: string;
  mobile: string;
}): string | null {
  if (input.name.trim().length < 2) {
    return 'স্টাফের নাম কমপক্ষে ২ অক্ষরের হতে হবে।';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    return 'সঠিক ইমেইল ঠিকানা লিখুন।';
  }
  if (input.mobile.trim().length < 6) {
    return 'সঠিক মোবাইল নম্বর লিখুন।';
  }
  return null;
}

export function createSeedStaffMembers(): StaffMemberRecord[] {
  return [
    {
      id: 'staff-owner-1',
      name: 'Niloy Ahmed Hemal',
      email: 'dark24dark24dark@gmail.com',
      mobile: '01700-000000',
      role: 'owner_admin',
      status: 'active',
      permissions: { ...DEFAULT_STAFF_PERMISSIONS_BY_ROLE.owner_admin },
      createdAt: '2026-12-01T09:00:00.000Z',
    },
  ];
}

export function sortActivityLogsRecent(list: ActivityLogEntry[]): ActivityLogEntry[] {
  return [...list].sort(
    (a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0)
  );
}
