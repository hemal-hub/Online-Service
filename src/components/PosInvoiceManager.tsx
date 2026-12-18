import React, { useMemo, useState } from 'react';
import {
  CustomerRecord,
  InventoryItem,
  PaymentMethod,
  PosInvoice,
  PosInvoiceItem,
  ServicePreset,
  ShopProfile,
} from '../types';
import {
  computeInvoiceTotals,
  generateNextInvoiceNumber,
  validatePosInvoiceInput,
} from '../utils/businessLogic';
import { formatDisplayDate, formatTaka, getLocalIsoDate } from '../utils/documentLogic';
import { generatePosInvoicePdfBytes, triggerBinaryDownload } from '../utils/pdfTools';
import { PosInvoiceSheet } from './PosInvoiceSheet';
import {
  CheckCircle2,
  Download,
  FileText,
  Package,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';

interface PosInvoiceManagerProps {
  ownerId: string;
  shop: ShopProfile;
  presets: ServicePreset[];
  customers: CustomerRecord[];
  inventory: InventoryItem[];
  invoices: PosInvoice[];
  draftInvoice: PosInvoice;
  defaultTaxPercent?: number;
  invoicePrefix?: string;
  onChangeDraftInvoice: (inv: PosInvoice) => void;
  onSaveInvoice: (inv: PosInvoice) => Promise<void> | void;
  onDeleteInvoice: (id: string) => Promise<void> | void;
  onPrintInvoice: (inv: PosInvoice) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  'নগদ (Cash)',
  'বিকাশ (bKash)',
  'নগদ (Nagad)',
  'রকেট (Rocket)',
  'ব্যাংক (Bank)',
  'বাকি (Due)',
];

export function createFreshPosInvoice(
  ownerId: string,
  existingInvoices: PosInvoice[],
  prefix = 'INV',
  defaultTaxPercent = 0
): PosInvoice {
  const today = getLocalIsoDate();
  return {
    id: `inv-${Date.now()}`,
    ownerId,
    invoiceNo: generateNextInvoiceNumber(existingInvoices, prefix, today),
    date: today,
    customerName: '',
    customerPhone: '',
    customerAddress: '',
    paymentMethod: 'নগদ (Cash)',
    items: [
      { id: `item-${Date.now()}`, name: 'কম্পিউটার কম্পোজ ও প্রিন্ট', qty: 1, unitPrice: 50, total: 50 },
    ],
    subtotal: 50,
    discount: 0,
    taxPercent: defaultTaxPercent,
    taxAmount: Math.round(((50 * defaultTaxPercent) / 100) * 100) / 100,
    grandTotal: 50 + Math.round(((50 * defaultTaxPercent) / 100) * 100) / 100,
    paidAmount: 50 + Math.round(((50 * defaultTaxPercent) / 100) * 100) / 100,
    dueAmount: 0,
    paymentStatus: 'paid',
    note: '',
    createdAt: new Date().toISOString(),
  };
}

export const PosInvoiceManager: React.FC<PosInvoiceManagerProps> = ({
  ownerId,
  shop,
  presets,
  customers,
  inventory,
  invoices,
  draftInvoice,
  defaultTaxPercent = 0,
  invoicePrefix = 'INV',
  onChangeDraftInvoice,
  onSaveInvoice,
  onDeleteInvoice,
  onPrintInvoice,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [exportingPdf, setExportingPdf] = useState(false);

  const recalcInvoice = (
    items: PosInvoiceItem[],
    discount: number,
    taxPercent: number,
    paidAmount?: number,
    overrides?: Partial<PosInvoice>
  ) => {
    const totals = computeInvoiceTotals(items, discount, taxPercent, paidAmount);
    onChangeDraftInvoice({
      ...draftInvoice,
      ...overrides,
      items,
      ...totals,
    });
  };

  const handleSelectCustomer = (customerId: string) => {
    const found = customers.find((c) => c.id === customerId);
    if (!found) return;
    onChangeDraftInvoice({
      ...draftInvoice,
      customerId: found.id,
      customerName: found.name,
      customerPhone: found.mobile,
      customerAddress: found.address,
    });
  };

  const handleAddPresetOrInventoryItem = (name: string, unitPrice: number, inventoryId?: string) => {
    const cleanItems = draftInvoice.items.filter((i) => i.name.trim() !== '');
    const nextItem: PosInvoiceItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      inventoryId,
      name,
      qty: 1,
      unitPrice,
      total: unitPrice,
    };
    const nextItems = [...cleanItems, nextItem];
    const wasFullyPaid = draftInvoice.paidAmount >= draftInvoice.grandTotal;
    const nextTotals = computeInvoiceTotals(
      nextItems,
      draftInvoice.discount,
      draftInvoice.taxPercent,
      wasFullyPaid ? undefined : draftInvoice.paidAmount
    );
    onChangeDraftInvoice({
      ...draftInvoice,
      items: nextItems,
      ...nextTotals,
    });
  };

  const handleUpdateItem = (id: string, patch: Partial<PosInvoiceItem>) => {
    const nextItems = draftInvoice.items.map((item) => {
      if (item.id !== id) return item;
      const merged = { ...item, ...patch };
      const qty = Math.max(0, Number(merged.qty) || 0);
      const unitPrice = Math.max(0, Number(merged.unitPrice) || 0);
      return {
        ...merged,
        qty,
        unitPrice,
        total: Math.round(qty * unitPrice * 100) / 100,
      };
    });
    const wasFullyPaid = draftInvoice.paidAmount >= draftInvoice.grandTotal;
    recalcInvoice(
      nextItems,
      draftInvoice.discount,
      draftInvoice.taxPercent,
      wasFullyPaid ? undefined : draftInvoice.paidAmount
    );
  };

  const handleRemoveItem = (id: string) => {
    const remaining = draftInvoice.items.filter((i) => i.id !== id);
    const nextItems =
      remaining.length > 0
        ? remaining
        : [{ id: `item-${Date.now()}`, name: '', qty: 1, unitPrice: 0, total: 0 }];
    recalcInvoice(nextItems, draftInvoice.discount, draftInvoice.taxPercent);
  };

  const handleSave = async () => {
    const err = validatePosInvoiceInput(draftInvoice);
    if (err) {
      setErrorMsg(err);
      setStatusMsg('');
      return;
    }
    setErrorMsg('');
    await onSaveInvoice({
      ...draftInvoice,
      ownerId,
      updatedAt: new Date().toISOString(),
    });
    setStatusMsg(`ইনভয়েস #${draftInvoice.invoiceNo} সংরক্ষিত হয়েছে।`);
    window.setTimeout(() => setStatusMsg(''), 3500);
  };

  const handleResetNew = () => {
    setErrorMsg('');
    setStatusMsg('');
    onChangeDraftInvoice(
      createFreshPosInvoice(ownerId, invoices, invoicePrefix, defaultTaxPercent)
    );
  };

  const handleExportPdf = async () => {
    const err = validatePosInvoiceInput(draftInvoice);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg('');
    setExportingPdf(true);
    try {
      const pdfBytes = await generatePosInvoicePdfBytes(draftInvoice, shop);
      triggerBinaryDownload(pdfBytes, `Invoice_${draftInvoice.invoiceNo}.pdf`);
      setStatusMsg(`PDF ইনভয়েস (${draftInvoice.invoiceNo}.pdf) ডাউনলোড হয়েছে।`);
      window.setTimeout(() => setStatusMsg(''), 3500);
    } catch {
      setErrorMsg('PDF তৈরি করতে সমস্যা হয়েছে। প্রিন্ট বাটন ব্যবহার করুন।');
    } finally {
      setExportingPdf(false);
    }
  };

  const filteredHistory = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter(
      (i) =>
        i.invoiceNo.toLowerCase().includes(q) ||
        i.customerName.toLowerCase().includes(q) ||
        i.customerPhone.toLowerCase().includes(q)
    );
  }, [invoices, searchTerm]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Action Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-[#0B162C] dark:text-white">
            POS ও সেলস ইনভয়েস বিলিং
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ইনভয়েস নম্বর: <span className="font-mono-num font-bold">{draftInvoice.invoiceNo}</span> ·
            স্টক যুক্ত পণ্য সিলেক্ট করলে অটো স্টক সমন্বয় হবে
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetNew}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            নতুন বিল
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="px-3.5 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            ইনভয়েস সেভ করুন
          </button>

          <button
            type="button"
            onClick={() => onPrintInvoice(draftInvoice)}
            className="px-3.5 py-2 rounded-lg bg-[#0B162C] dark:bg-slate-800 hover:bg-[#162849] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            প্রিন্ট
          </button>

          <button
            type="button"
            disabled={exportingPdf}
            onClick={handleExportPdf}
            className="px-3.5 py-2 rounded-lg border border-[#1E3A8A] dark:border-blue-500 text-[#1E3A8A] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            {exportingPdf ? 'PDF হচ্ছে...' : 'PDF ডাউনলোড'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300"
        >
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div
          role="status"
          className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
        >
          {statusMsg}
        </div>
      )}

      {/* Editor + Live A4 Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: POS Form Controls */}
        <div className="xl:col-span-6 space-y-5">
          {/* Customer & Invoice Info */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">
                গ্রাহক ও ইনভয়েস তথ্য
              </h3>
              {customers.length > 0 && (
                <select
                  aria-label="সেভ করা গ্রাহক নির্বাচন করুন"
                  defaultValue=""
                  onChange={(e) => handleSelectCustomer(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
                >
                  <option value="">সেভ করা গ্রাহক বাছুন...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.mobile})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  গ্রাহকের নাম *
                </label>
                <input
                  type="text"
                  value={draftInvoice.customerName}
                  onChange={(e) =>
                    onChangeDraftInvoice({ ...draftInvoice, customerName: e.target.value })
                  }
                  placeholder="গ্রাহকের নাম লিখুন"
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  মোবাইল নম্বর
                </label>
                <input
                  type="text"
                  value={draftInvoice.customerPhone}
                  onChange={(e) =>
                    onChangeDraftInvoice({ ...draftInvoice, customerPhone: e.target.value })
                  }
                  placeholder="01XXXXXXXXX"
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  তারিখ
                </label>
                <input
                  type="date"
                  value={draftInvoice.date}
                  onChange={(e) =>
                    onChangeDraftInvoice({ ...draftInvoice, date: e.target.value })
                  }
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  পেমেন্ট মাধ্যম
                </label>
                <select
                  value={draftInvoice.paymentMethod}
                  onChange={(e) =>
                    onChangeDraftInvoice({
                      ...draftInvoice,
                      paymentMethod: e.target.value as PaymentMethod,
                    })
                  }
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  ঠিকানা
                </label>
                <input
                  type="text"
                  value={draftInvoice.customerAddress}
                  onChange={(e) =>
                    onChangeDraftInvoice({ ...draftInvoice, customerAddress: e.target.value })
                  }
                  placeholder="গ্রাহকের ঠিকানা"
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Quick Pickers: Inventory Products & Service Presets */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#0B162C] dark:text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
              দ্রুত পণ্য ও সার্ভিস যোগ করুন
            </h3>

            {inventory.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  ইনভেন্টরি পণ্য (অটো স্টক সমন্বয় হবে):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {inventory.slice(0, 8).map((inv) => (
                    <button
                      key={inv.id}
                      type="button"
                      disabled={inv.stockQty <= 0}
                      onClick={() =>
                        handleAddPresetOrInventoryItem(inv.name, inv.sellingPrice, inv.id)
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/50 text-[#1E3A8A] dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-[11px] font-semibold disabled:opacity-40"
                    >
                      + {inv.name} ({formatTaka(inv.sellingPrice)} · স্টক {inv.stockQty})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                সেবা প্রিসেট:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {presets.slice(0, 8).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleAddPresetOrInventoryItem(p.name, p.defaultPrice)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-[11px] font-semibold"
                  >
                    + {p.name} ({formatTaka(p.defaultPrice)})
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Line Items & Payment Breakdown */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">
                পণ্য / সেবার তালিকা
              </h3>
              <button
                type="button"
                onClick={() =>
                  onChangeDraftInvoice({
                    ...draftInvoice,
                    items: [
                      ...draftInvoice.items,
                      { id: `item-${Date.now()}`, name: '', qty: 1, unitPrice: 0, total: 0 },
                    ],
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/60 text-[#1E3A8A] dark:text-blue-300 text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                সারি যোগ করুন
              </button>
            </div>

            <div className="space-y-2.5">
              {draftInvoice.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <div className="col-span-12 sm:col-span-6">
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => handleUpdateItem(item.id, { name: e.target.value })}
                      placeholder={`পণ্য/সেবা #${idx + 1}`}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <input
                      type="number"
                      min={1}
                      value={item.qty}
                      onChange={(e) => handleUpdateItem(item.id, { qty: Number(e.target.value) })}
                      aria-label="পরিমাণ"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md px-2 py-1.5 font-mono-num text-right text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-6 sm:col-span-3">
                    <input
                      type="number"
                      min={0}
                      value={item.unitPrice}
                      onChange={(e) =>
                        handleUpdateItem(item.id, { unitPrice: Number(e.target.value) })
                      }
                      aria-label="দর"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md px-2 py-1.5 font-mono-num text-right text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      aria-label="মুছুন"
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  ছাড় (Discount ৳)
                </label>
                <input
                  type="number"
                  min={0}
                  value={draftInvoice.discount}
                  onChange={(e) =>
                    recalcInvoice(
                      draftInvoice.items,
                      Number(e.target.value),
                      draftInvoice.taxPercent
                    )
                  }
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  ভ্যাট / ট্যাক্স (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={draftInvoice.taxPercent}
                  onChange={(e) =>
                    recalcInvoice(
                      draftInvoice.items,
                      draftInvoice.discount,
                      Number(e.target.value)
                    )
                  }
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  পরিশোধিত টাকা (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  value={draftInvoice.paidAmount}
                  onChange={(e) =>
                    recalcInvoice(
                      draftInvoice.items,
                      draftInvoice.discount,
                      draftInvoice.taxPercent,
                      Number(e.target.value)
                    )
                  }
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                সর্বমোট:{' '}
                <strong className="font-mono-num text-sm text-[#1E3A8A] dark:text-blue-400">
                  {formatTaka(draftInvoice.grandTotal)}
                </strong>
              </div>
              <div>
                পরিশোধ:{' '}
                <strong className="font-mono-num text-emerald-700 dark:text-emerald-400">
                  {formatTaka(draftInvoice.paidAmount)}
                </strong>
              </div>
              <div>
                বকেয়া:{' '}
                <strong className="font-mono-num text-rose-600 dark:text-rose-400">
                  {formatTaka(draftInvoice.dueAmount)}
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Fluid Live A4 Invoice Preview */}
        <div className="xl:col-span-6 bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3 text-xs text-slate-600 dark:text-slate-300">
            <span className="font-bold flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
              লাইভ ইনভয়েস প্রিভিউ (A4)
            </span>
            <span className="font-mono-num">{draftInvoice.invoiceNo}</span>
          </div>
          <PosInvoiceSheet invoice={draftInvoice} shop={shop} fluidPreview />
        </div>
      </div>

      {/* Saved Invoice History */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">
            সংরক্ষিত POS ইনভয়েস তালিকা ({invoices.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="নম্বর বা গ্রাহক খুঁজুন..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            কোনো সংরক্ষিত POS ইনভয়েস পাওয়া যায়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3 px-4 font-semibold">ইনভয়েস নং</th>
                  <th className="py-3 px-4 font-semibold">গ্রাহক ও মোবাইল</th>
                  <th className="py-3 px-4 font-semibold">তারিখ</th>
                  <th className="py-3 px-4 font-semibold text-right">সর্বমোট</th>
                  <th className="py-3 px-4 font-semibold text-right">বকেয়া</th>
                  <th className="py-3 px-4 font-semibold text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredHistory.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono-num font-bold text-[#1E3A8A] dark:text-blue-400">
                      {inv.invoiceNo}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {inv.customerName}
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                        {inv.customerPhone || '—'}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono-num text-slate-600 dark:text-slate-300">
                      {formatDisplayDate(inv.date)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-slate-900 dark:text-white">
                      {formatTaka(inv.grandTotal)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono-num font-semibold ${
                        inv.dueAmount > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {inv.dueAmount > 0 ? formatTaka(inv.dueAmount) : 'পরিশোধিত'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onChangeDraftInvoice(inv)}
                          className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
                        >
                          লোড
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintInvoice(inv)}
                          className="px-2.5 py-1 rounded bg-[#1E3A8A] text-white hover:bg-[#172D6B] font-semibold"
                        >
                          প্রিন্ট
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteInvoice(inv.id)}
                          aria-label="ডিলিট"
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
