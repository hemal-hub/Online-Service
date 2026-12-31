import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  HandCoins,
  History,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { CustomerRecord, DueLedgerEntry } from '../types';
import {
  buildDueCsvContent,
  computeDueLedgerSummary,
  createDueLedgerEntry,
  DueLedgerFilter,
  filterDueLedgerEntries,
  getTodayDueIsoLocal,
  groupDueByCustomer,
  recordDuePayment,
  sanitizeDueAmount,
} from '../utils/dueLedgerLogic';
import { formatDisplayDate, formatTaka } from '../utils/documentLogic';

interface DueLedgerWorkspaceProps {
  ownerId: string;
  entries: DueLedgerEntry[];
  customers?: CustomerRecord[];
  onSaveEntry: (entry: DueLedgerEntry) => Promise<void> | void;
  onDeleteEntry: (entryId: string) => Promise<void> | void;
}

export const DueLedgerWorkspace: React.FC<DueLedgerWorkspaceProps> = ({
  ownerId,
  entries,
  customers = [],
  onSaveEntry,
  onDeleteEntry,
}) => {
  const todayIso = getTodayDueIsoLocal();

  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState<string>(todayIso);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [totalAmountInput, setTotalAmountInput] = useState<string>('');
  const [initialPaidInput, setInitialPaidInput] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');

  // List & View State
  const [viewMode, setViewMode] = useState<'entries' | 'customers'>('entries');
  const [filter, setFilter] = useState<DueLedgerFilter>('unpaid');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Payment Collection & History Modal State
  const [activePayEntryId, setActivePayEntryId] = useState<string | null>(null);
  const [payDate, setPayDate] = useState<string>(todayIso);
  const [payAmountInput, setPayAmountInput] = useState<string>('');
  const [payNote, setPayNote] = useState<string>('');
  const [payError, setPayError] = useState<string>('');
  const [paySaving, setPaySaving] = useState<boolean>(false);

  const summary = useMemo(() => computeDueLedgerSummary(entries, todayIso), [entries, todayIso]);

  const filteredEntries = useMemo(
    () => filterDueLedgerEntries(entries, filter, searchQuery),
    [entries, filter, searchQuery]
  );

  const groupedCustomers = useMemo(() => {
    const allGrouped = groupDueByCustomer(entries);
    const q = searchQuery.trim().toLowerCase();
    return allGrouped.filter((g) => {
      if (filter === 'unpaid' && g.remainingDue <= 0) return false;
      if (filter === 'paid' && g.remainingDue > 0) return false;
      if (filter === 'partial' && !(g.remainingDue > 0 && g.paidAmount > 0)) return false;
      if (!q) return true;
      return (
        g.customerName.toLowerCase().includes(q) ||
        g.customerPhone.toLowerCase().includes(q)
      );
    });
  }, [entries, filter, searchQuery]);

  const nameSuggestions = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of customers) {
      if (c.name.trim()) map.set(c.name.trim().toLowerCase(), c.name.trim());
    }
    for (const e of entries) {
      if (e.customerName.trim()) map.set(e.customerName.trim().toLowerCase(), e.customerName.trim());
    }
    return Array.from(map.values()).slice(0, 60);
  }, [customers, entries]);

  const activePayEntry = useMemo(
    () => (activePayEntryId ? entries.find((e) => e.id === activePayEntryId) || null : null),
    [activePayEntryId, entries]
  );

  const previewTotal = sanitizeDueAmount(totalAmountInput);
  const previewPaid = Math.min(previewTotal, sanitizeDueAmount(initialPaidInput));
  const previewRemaining = Math.max(0, Math.round((previewTotal - previewPaid) * 100) / 100);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? '' : prev));
    }, 3500);
  };

  const handleCustomerNameChange = (val: string) => {
    setCustomerName(val);
    if (!customerPhone.trim()) {
      const lower = val.trim().toLowerCase();
      const matchedCust = customers.find((c) => c.name.trim().toLowerCase() === lower && c.mobile);
      if (matchedCust) {
        setCustomerPhone(matchedCust.mobile);
        return;
      }
      const matchedDue = entries.find(
        (e) => e.customerName.trim().toLowerCase() === lower && e.customerPhone
      );
      if (matchedDue) {
        setCustomerPhone(matchedDue.customerPhone);
      }
    }
  };

  const handleResetForm = () => {
    setEditingId(null);
    setDate(todayIso);
    setCustomerName('');
    setCustomerPhone('');
    setTotalAmountInput('');
    setInitialPaidInput('');
    setDescription('');
    setFormError('');
  };

  const handleEditEntry = (entry: DueLedgerEntry) => {
    setEditingId(entry.id);
    setDate(entry.date);
    setCustomerName(entry.customerName);
    setCustomerPhone(entry.customerPhone);
    setTotalAmountInput(String(entry.totalAmount));
    setInitialPaidInput(String(entry.paidAmount));
    setDescription(entry.description);
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (customerName.trim().length < 2) {
      setFormError('অনুগ্রহ করে ক্রেতা বা ব্যক্তির নাম লিখুন।');
      return;
    }
    const cleanTotal = sanitizeDueAmount(totalAmountInput);
    if (cleanTotal <= 0) {
      setFormError('বাকির পরিমাণ ০ টাকার বেশি হতে হবে।');
      return;
    }
    setFormError('');
    setSaving(true);
    try {
      const existing = editingId ? entries.find((x) => x.id === editingId) : undefined;
      let nextEntry: DueLedgerEntry;
      if (existing) {
        const cleanPaid = Math.min(cleanTotal, sanitizeDueAmount(initialPaidInput));
        const rem = Math.max(0, Math.round((cleanTotal - cleanPaid) * 100) / 100);
        nextEntry = {
          ...existing,
          date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayIso,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          description: description.trim(),
          totalAmount: cleanTotal,
          paidAmount: cleanPaid,
          remainingDue: rem,
          status: rem <= 0 ? 'paid' : cleanPaid > 0 ? 'partial' : 'due',
          updatedAt: new Date().toISOString(),
        };
      } else {
        nextEntry = createDueLedgerEntry(ownerId, {
          date,
          customerName,
          customerPhone,
          description,
          totalAmount: cleanTotal,
          initialPaidAmount: sanitizeDueAmount(initialPaidInput),
        });
      }
      await onSaveEntry(nextEntry);
      handleResetForm();
      showToast(
        existing
          ? `${nextEntry.customerName}-এর বাকির হিসাব আপডেট হয়েছে।`
          : `${nextEntry.customerName}-এর বাকি (${formatTaka(nextEntry.remainingDue)}) খাতায় যুক্ত হয়েছে।`
      );
    } finally {
      setSaving(false);
    }
  };

  const openPaymentModal = (entry: DueLedgerEntry) => {
    setActivePayEntryId(entry.id);
    setPayDate(todayIso);
    setPayAmountInput(entry.remainingDue > 0 ? String(entry.remainingDue) : '');
    setPayNote('');
    setPayError('');
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePayEntry) return;
    const amt = sanitizeDueAmount(payAmountInput);
    if (amt <= 0) {
      setPayError('আদায়ের পরিমাণ ০ টাকার বেশি লিখুন।');
      return;
    }
    setPayError('');
    setPaySaving(true);
    try {
      const { entry: updated, collectedAmount } = recordDuePayment(activePayEntry, {
        date: payDate,
        amount: amt,
        note: payNote,
      });
      await onSaveEntry(updated);
      setActivePayEntryId(null);
      showToast(
        updated.remainingDue === 0
          ? `${updated.customerName}-এর সম্পূর্ণ বাকি (${formatTaka(collectedAmount)}) পরিশোধিত হয়েছে।`
          : `${updated.customerName} থেকে ${formatTaka(collectedAmount)} আদায় হয়েছে। বাকি: ${formatTaka(updated.remainingDue)}`
      );
    } finally {
      setPaySaving(false);
    }
  };

  const handleExportCsv = () => {
    if (entries.length === 0) return;
    const csv = buildDueCsvContent(filteredEntries.length > 0 ? filteredEntries : entries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Baki_Khata_${todayIso}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleSelectGroupedCustomer = (name: string) => {
    setViewMode('entries');
    setFilter('all');
    setSearchQuery(name);
  };

  return (
    <div className="panel-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden cyber-glass-strong cyber-hairline-top text-[#f2fbff] rounded-2xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div
          aria-hidden="true"
          className="hero-orb pointer-events-none absolute -top-20 -right-14 w-64 h-64 rounded-full bg-rose-500/18 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="hero-orb-delay pointer-events-none absolute -bottom-24 left-1/4 w-72 h-72 rounded-full bg-[#2bf2b6]/14 blur-3xl"
        />
        <div className="relative space-y-1.5">
          <div className="font-mono text-[10.5px] font-semibold text-[#8ff7c8] uppercase tracking-[0.16em]">
            BAKI &amp; DUE LEDGER
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#f4fdff]">
            বাকির খাতা (বকেয়া ও আদায় হিসাব)
          </h2>
          <p className="text-xs sm:text-sm text-[#c8e6ea]/80 max-w-2xl">
            ছোট-বড় যেকোনো কাজের বাকি দ্রুত লিখে রাখুন — কার কাছে কত পাওনা, আংশিক বা পূর্ণ আদায় ও পেমেন্টের ইতিহাস সব এক জায়গায় থাকবে।
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={entries.length === 0}
          className="relative cyber-ghost px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#8dff5e]" />
          CSV ডাউনলোড
        </button>
      </div>

      {/* Inline Toast */}
      {statusMessage && (
        <div
          role="status"
          data-testid="due-status-toast"
          className="rounded-xl border border-emerald-300 dark:border-[#2bf2b6]/40 bg-emerald-50 dark:bg-[#2bf2b6]/12 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-[#8ff7c8] flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {statusMessage}
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage('')}
            aria-label="বন্ধ করুন"
            className="p-1 rounded-lg hover:bg-emerald-200/50 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="card-interactive relative overflow-hidden bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-rose-500 via-pink-500 to-transparent" />
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-semibold text-slate-500 dark:text-[#9dc7c9]">
              মোট অবশিষ্ট বাকি
            </div>
            <div
              data-testid="due-kpi-outstanding"
              className="text-2xl font-extrabold font-mono-num text-rose-600 dark:text-rose-400"
            >
              {formatTaka(summary.totalOutstandingDue)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-[#9dc7c9]/75 font-mono-num">
              মোট বাকি দেওয়া: {formatTaka(summary.totalGivenDue)}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>

        <div className="card-interactive relative overflow-hidden bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-amber-400 via-orange-400 to-transparent" />
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-semibold text-slate-500 dark:text-[#9dc7c9]">
              বাকি রাখা ব্যক্তি
            </div>
            <div
              data-testid="due-kpi-debtors"
              className="text-2xl font-extrabold font-mono-num text-[#062022] dark:text-[#f4fdff]"
            >
              {summary.uniqueDebtorsCount} জন
            </div>
            <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold font-mono-num">
              চলমান বাকি হিসাব: {summary.unpaidCount} টি
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="card-interactive relative overflow-hidden bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#8dff5e] via-[#2bf2b6] to-transparent" />
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-semibold text-slate-500 dark:text-[#9dc7c9]">
              আজকের আদায়
            </div>
            <div
              data-testid="due-kpi-today-collected"
              className="text-2xl font-extrabold font-mono-num text-emerald-700 dark:text-[#8dff5e]"
            >
              {formatTaka(summary.todayCollected)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-[#9dc7c9]/75 font-mono-num">
              তারিখ: {formatDisplayDate(todayIso)}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#2bf2b6]/15 border border-[#2bf2b6]/35 text-emerald-700 dark:text-[#8dff5e] flex items-center justify-center shrink-0">
            <HandCoins className="w-5 h-5" />
          </div>
        </div>

        <div className="card-interactive relative overflow-hidden bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#34e7ff] via-[#2bf2b6] to-transparent" />
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-semibold text-slate-500 dark:text-[#9dc7c9]">
              মোট আদায় হয়েছে
            </div>
            <div
              data-testid="due-kpi-total-collected"
              className="text-2xl font-extrabold font-mono-num text-cyan-700 dark:text-[#7cecff]"
            >
              {formatTaka(summary.totalCollected)}
            </div>
            <div className="text-[11px] text-emerald-700 dark:text-[#74f7b6] font-mono-num">
              পরিশোধিত: {summary.paidCount} টি হিসাব
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#34e7ff]/15 border border-[#34e7ff]/35 text-cyan-700 dark:text-[#7cecff] flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Quick Add/Edit Due Form */}
        <form
          onSubmit={handleSubmitEntry}
          className="lg:col-span-4 bg-white dark:bg-[#07141a]/92 border border-slate-200/80 dark:border-[#8cffd4]/18 rounded-2xl p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#062022] dark:text-[#f4fdff]">
                {editingId ? 'বাকির হিসাব আপডেট করুন' : 'নতুন বাকি যোগ করুন'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#9dc7c9]/80 mt-0.5">
                ক্রেতার নাম ও টাকার পরিমাণ লিখে দ্রুত খাতায় তুলে রাখুন।
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={handleResetForm}
                className="text-xs font-semibold text-rose-600 dark:text-rose-300 hover:underline cursor-pointer"
              >
                বাতিল
              </button>
            )}
          </div>

          {formError && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/12 border border-rose-200 dark:border-rose-400/30 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {formError}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="due-date" className="block text-xs font-bold text-slate-700 dark:text-[#cfe9ec]">
              তারিখ
            </label>
            <input
              id="due-date"
              data-testid="due-input-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 dark:border-[#8cffd4]/22 bg-slate-50 dark:bg-[#041016] px-3.5 py-2.5 text-sm font-mono-num text-slate-900 dark:text-[#f4fdff] focus:outline-none focus:ring-2 focus:ring-[#2bf2b6]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="due-name" className="block text-xs font-bold text-slate-700 dark:text-[#cfe9ec]">
              ক্রেতা / ব্যক্তির নাম *
            </label>
            <input
              id="due-name"
              data-testid="due-input-name"
              list="due-customer-suggestions"
              type="text"
              value={customerName}
              onChange={(e) => handleCustomerNameChange(e.target.value)}
              placeholder="যেমন: মো: রফিকুল ইসলাম"
              required
              className="w-full rounded-xl border border-slate-300 dark:border-[#8cffd4]/22 bg-slate-50 dark:bg-[#041016] px-3.5 py-2.5 text-sm text-slate-900 dark:text-[#f4fdff] focus:outline-none focus:ring-2 focus:ring-[#2bf2b6]"
            />
            <datalist id="due-customer-suggestions">
              {nameSuggestions.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="due-phone" className="block text-xs font-bold text-slate-700 dark:text-[#cfe9ec]">
              মোবাইল নম্বর (ঐচ্ছিক)
            </label>
            <input
              id="due-phone"
              data-testid="due-input-phone"
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full rounded-xl border border-slate-300 dark:border-[#8cffd4]/22 bg-slate-50 dark:bg-[#041016] px-3.5 py-2.5 text-sm font-mono-num text-slate-900 dark:text-[#f4fdff] focus:outline-none focus:ring-2 focus:ring-[#2bf2b6]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="due-total" className="block text-xs font-bold text-rose-700 dark:text-rose-300">
                মোট বাকির টাকা (৳) *
              </label>
              <input
                id="due-total"
                data-testid="due-input-total"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={totalAmountInput}
                onChange={(e) => setTotalAmountInput(e.target.value)}
                placeholder="0"
                required
                className="w-full rounded-xl border border-rose-300 dark:border-rose-400/35 bg-rose-50/40 dark:bg-rose-500/8 px-3.5 py-2.5 text-sm font-extrabold font-mono-num text-slate-900 dark:text-[#f4fdff] focus:outline-none focus:ring-2 focus:ring-rose-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="due-paid" className="block text-xs font-bold text-emerald-700 dark:text-[#8dff5e]">
                এখন জমা (৳)
              </label>
              <input
                id="due-paid"
                data-testid="due-input-paid"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={initialPaidInput}
                onChange={(e) => setInitialPaidInput(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-emerald-300 dark:border-[#2bf2b6]/35 bg-emerald-50/40 dark:bg-[#2bf2b6]/8 px-3.5 py-2.5 text-sm font-extrabold font-mono-num text-slate-900 dark:text-[#f4fdff] focus:outline-none focus:ring-2 focus:ring-[#2bf2b6]"
              />
            </div>
          </div>

          <div className="rounded-xl border border-rose-200 dark:border-rose-400/25 bg-rose-50/70 dark:bg-rose-500/10 px-4 py-3 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700 dark:text-[#cfe9ec]">
              অবশিষ্ট বাকি থাকবে
            </span>
            <span
              data-testid="due-live-remaining"
              className={`text-base font-extrabold font-mono-num ${
                previewRemaining > 0
                  ? 'text-rose-600 dark:text-rose-300'
                  : 'text-emerald-700 dark:text-[#8dff5e]'
              }`}
            >
              {formatTaka(previewRemaining)}
            </span>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="due-desc" className="block text-xs font-bold text-slate-700 dark:text-[#cfe9ec]">
              বিবরণ / কী কাজের বাকি (ঐচ্ছিক)
            </label>
            <textarea
              id="due-desc"
              data-testid="due-input-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="যেমন: ফটোকপি, সিভি প্রিন্ট, লেমিনেটিং..."
              className="w-full rounded-xl border border-slate-300 dark:border-[#8cffd4]/22 bg-slate-50 dark:bg-[#041016] px-3.5 py-2 text-sm text-slate-900 dark:text-[#f4fdff] focus:outline-none focus:ring-2 focus:ring-[#2bf2b6]"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              data-testid="due-save-btn"
              disabled={saving}
              className="cyber-cta flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'সেভ হচ্ছে...' : editingId ? 'হিসাব আপডেট করুন' : 'বাকি খাতায় যোগ করুন'}
            </button>
            <button
              type="button"
              onClick={handleResetForm}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-[#8cffd4]/22 text-xs font-bold text-slate-700 dark:text-[#cfe9ec] hover:bg-slate-100 dark:hover:bg-white/8 cursor-pointer"
            >
              ক্লিয়ার
            </button>
          </div>
        </form>

        {/* Right: Ledger Table & Customer-wise Summary */}
        <div className="lg:col-span-8 bg-white dark:bg-[#07141a]/92 border border-slate-200/80 dark:border-[#8cffd4]/18 rounded-2xl overflow-hidden shadow-xs">
          {/* Controls Header */}
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-[#8cffd4]/14 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-xl border border-slate-200 dark:border-[#8cffd4]/20 p-1 bg-slate-100/80 dark:bg-[#020a0e]/80 gap-1">
                <button
                  type="button"
                  data-testid="due-view-entries"
                  onClick={() => setViewMode('entries')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    viewMode === 'entries'
                      ? 'bg-gradient-to-r from-[#c4ff64] via-[#75fc8c] to-[#2df1bd] text-[#03150c] shadow-sm'
                      : 'text-slate-600 dark:text-[#9dc7c9] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  সকল এন্ট্রি ({filteredEntries.length})
                </button>
                <button
                  type="button"
                  data-testid="due-view-customers"
                  onClick={() => setViewMode('customers')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    viewMode === 'customers'
                      ? 'bg-gradient-to-r from-[#75fc8c] via-[#2bf2b6] to-[#34e7ff] text-[#03150c] shadow-sm'
                      : 'text-slate-600 dark:text-[#9dc7c9] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  ব্যক্তি অনুযায়ী ({groupedCustomers.length})
                </button>
              </div>

              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="search"
                  data-testid="due-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="নাম, মোবাইল বা বিবরণ খুঁজুন..."
                  className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-[#8cffd4]/20 bg-slate-50 dark:bg-[#041016] text-slate-900 dark:text-[#f4fdff] focus:outline-none focus:ring-2 focus:ring-[#2bf2b6]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'unpaid', label: `বাকি আছে (${summary.unpaidCount})` },
                  { id: 'all', label: `সবগুলো (${entries.length})` },
                  { id: 'partial', label: `আংশিক (${summary.partialCount})` },
                  { id: 'paid', label: `পরিশোধিত (${summary.paidCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`due-filter-${tab.id}`}
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    filter === tab.id
                      ? 'border-emerald-500 dark:border-[#2bf2b6] bg-emerald-50 dark:bg-[#2bf2b6]/15 text-emerald-800 dark:text-[#8ff7c8]'
                      : 'border-slate-200 dark:border-[#8cffd4]/14 text-slate-600 dark:text-[#9dc7c9] hover:border-slate-300 dark:hover:border-[#8cffd4]/30'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {viewMode === 'entries' ? (
            filteredEntries.length === 0 ? (
              <div className="p-10 text-center space-y-1.5">
                <div className="text-sm font-bold text-slate-700 dark:text-[#d8f8ef]">
                  {entries.length === 0
                    ? 'এখনো কোনো বাকির হিসাব যোগ করা হয়নি'
                    : 'এই ফিল্টারে কোনো বাকির হিসাব পাওয়া যায়নি'}
                </div>
                <p className="text-xs text-slate-500 dark:text-[#9dc7c9]/75">
                  বাম পাশের ফর্মে ক্রেতার নাম ও বাকির পরিমাণ লিখে সেভ করলেই এখানে তালিকা দেখা যাবে।
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/90 dark:bg-[#040e14]/85 text-slate-500 dark:text-[#86aeb3] border-b border-slate-200 dark:border-[#8cffd4]/12">
                      <th className="py-3 px-4 font-semibold">ক্রেতা ও তারিখ</th>
                      <th className="py-3 px-4 font-semibold">বিবরণ</th>
                      <th className="py-3 px-4 font-semibold text-right">মোট / জমা</th>
                      <th className="py-3 px-4 font-semibold text-right">অবশিষ্ট বাকি</th>
                      <th className="py-3 px-4 font-semibold text-right">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#8cffd4]/10">
                    {filteredEntries.map((row) => (
                      <tr
                        key={row.id}
                        data-testid={`due-row-${row.id}`}
                        className="hover:bg-emerald-50/40 dark:hover:bg-[#2bf2b6]/5 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900 dark:text-[#f4fdff]">
                            {row.customerName}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-[#9dc7c9]/80 font-mono-num mt-0.5">
                            <span>{formatDisplayDate(row.date)}</span>
                            {row.customerPhone && (
                              <span className="inline-flex items-center gap-1">
                                <Phone className="w-3 h-3" />
                                {row.customerPhone}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-[#b7d6da] max-w-[200px]">
                          <div className="truncate">{row.description || '—'}</div>
                          {row.payments && row.payments.length > 0 && (
                            <div className="text-[10.5px] text-emerald-700 dark:text-[#74f7b6] mt-0.5">
                              {row.payments.length} বার জমা রেকর্ড আছে
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num whitespace-nowrap">
                          <div className="font-bold text-slate-900 dark:text-[#f4fdff]">
                            {formatTaka(row.totalAmount)}
                          </div>
                          <div className="text-[11px] text-emerald-700 dark:text-[#74f7b6]">
                            জমা: {formatTaka(row.paidAmount)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {row.remainingDue > 0 ? (
                            <div className="space-y-0.5">
                              <div className="font-extrabold font-mono-num text-rose-600 dark:text-rose-400">
                                {formatTaka(row.remainingDue)}
                              </div>
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  row.status === 'partial'
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                    : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                                }`}
                              >
                                {row.status === 'partial' ? 'আংশিক' : 'বাকি'}
                              </span>
                            </div>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-[#2bf2b6]/18 dark:text-[#8ff7c8] text-[11px] font-bold">
                              পরিশোধিত
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {confirmDeleteId === row.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteEntry(row.id);
                                  setConfirmDeleteId(null);
                                  showToast(`${row.customerName}-এর বাকির এন্ট্রি মুছে ফেলা হয়েছে।`);
                                }}
                                className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                নিশ্চিত
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-lg border border-slate-300 dark:border-white/20 text-[11px] font-semibold cursor-pointer"
                              >
                                না
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              {row.remainingDue > 0 ? (
                                <button
                                  type="button"
                                  data-testid={`due-collect-btn-${row.id}`}
                                  onClick={() => openPaymentModal(row)}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-[#2bf2b6] dark:text-[#03150c] dark:hover:bg-[#75fc8c] text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <HandCoins className="w-3.5 h-3.5" />
                                  আদায়
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openPaymentModal(row)}
                                  className="px-2 py-1 rounded-lg border border-slate-200 dark:border-[#8cffd4]/20 text-slate-600 dark:text-[#9dc7c9] hover:text-slate-900 dark:hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <History className="w-3.5 h-3.5" />
                                  ইতিহাস
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleEditEntry(row)}
                                aria-label={`${row.customerName} সম্পাদনা`}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 dark:text-[#9dc7c9] dark:hover:text-[#8dff5e] hover:bg-emerald-50 dark:hover:bg-[#2bf2b6]/10 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(row.id)}
                                aria-label={`${row.customerName} মুছুন`}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : groupedCustomers.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-[#9dc7c9]/75">
              এই ফিল্টারে কোনো ব্যক্তির বাকির হিসাব পাওয়া যায়নি।
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#8cffd4]/10">
              {groupedCustomers.map((g) => (
                <div
                  key={g.key}
                  className="p-4 sm:px-5 flex flex-wrap items-center justify-between gap-3 hover:bg-emerald-50/40 dark:hover:bg-[#2bf2b6]/5 transition-colors text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-bold text-sm text-slate-900 dark:text-[#f4fdff]">
                      {g.customerName}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-[#9dc7c9]/80 font-mono-num">
                      {g.customerPhone || 'মোবাইল নেই'} · {g.entryCount} টি হিসাব · সর্বশেষ:{' '}
                      {formatDisplayDate(g.latestDate)}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right font-mono-num">
                      <div
                        className={`text-sm font-extrabold ${
                          g.remainingDue > 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-700 dark:text-[#8dff5e]'
                        }`}
                      >
                        {g.remainingDue > 0 ? `বাকি: ${formatTaka(g.remainingDue)}` : 'পরিশোধিত'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-[#9dc7c9]/75">
                        মোট {formatTaka(g.totalAmount)} · জমা {formatTaka(g.paidAmount)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectGroupedCustomer(g.customerName)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#8cffd4]/22 text-[11px] font-bold text-emerald-700 dark:text-[#74f7b6] hover:bg-emerald-50 dark:hover:bg-[#2bf2b6]/10 cursor-pointer"
                    >
                      বিস্তারিত
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Payment Collection & History Modal */}
      {activePayEntry && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg bg-white dark:bg-[#07141a] border border-slate-200 dark:border-[#8cffd4]/24 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-[#8cffd4]/14 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[#062022] dark:text-[#f4fdff]">
                  {activePayEntry.customerName} — বাকি আদায় ও ইতিহাস
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#9dc7c9] font-mono-num mt-0.5">
                  মোট: {formatTaka(activePayEntry.totalAmount)} · জমা:{' '}
                  {formatTaka(activePayEntry.paidAmount)} · বাকি:{' '}
                  <strong className="text-rose-600 dark:text-rose-400">
                    {formatTaka(activePayEntry.remainingDue)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePayEntryId(null)}
                aria-label="বন্ধ করুন"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
              {activePayEntry.remainingDue > 0 && (
                <form
                  onSubmit={handleConfirmPayment}
                  className="p-4 rounded-xl border border-emerald-200 dark:border-[#2bf2b6]/30 bg-emerald-50/50 dark:bg-[#2bf2b6]/8 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-emerald-900 dark:text-[#8ff7c8]">
                      নতুন জমা / বাকি আদায়
                    </span>
                    <button
                      type="button"
                      onClick={() => setPayAmountInput(String(activePayEntry.remainingDue))}
                      className="text-[11px] font-bold text-emerald-700 dark:text-[#8dff5e] hover:underline cursor-pointer"
                    >
                      সম্পূর্ণ পরিশোধ ({formatTaka(activePayEntry.remainingDue)})
                    </button>
                  </div>

                  {payError && (
                    <div className="text-xs font-semibold text-rose-600 dark:text-rose-300">
                      {payError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-[#cfe9ec] mb-1">
                        আদায়ের তারিখ
                      </label>
                      <input
                        type="date"
                        value={payDate}
                        onChange={(e) => setPayDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-[#8cffd4]/22 bg-white dark:bg-[#041016] px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-[#f4fdff]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-[#cfe9ec] mb-1">
                        জমার পরিমাণ (৳) *
                      </label>
                      <input
                        type="number"
                        data-testid="due-pay-amount"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        value={payAmountInput}
                        onChange={(e) => setPayAmountInput(e.target.value)}
                        placeholder="0"
                        required
                        className="w-full rounded-lg border border-emerald-400 dark:border-[#2bf2b6]/45 bg-white dark:bg-[#041016] px-3 py-2 text-xs font-extrabold font-mono-num text-slate-900 dark:text-[#f4fdff]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-[#cfe9ec] mb-1">
                      নোট (ঐচ্ছিক)
                    </label>
                    <input
                      type="text"
                      value={payNote}
                      onChange={(e) => setPayNote(e.target.value)}
                      placeholder="যেমন: নগদ / বিকাশ / নগদ অ্যাপ"
                      className="w-full rounded-lg border border-slate-300 dark:border-[#8cffd4]/22 bg-white dark:bg-[#041016] px-3 py-2 text-xs text-slate-900 dark:text-[#f4fdff]"
                    />
                  </div>

                  <button
                    type="submit"
                    data-testid="due-pay-submit"
                    disabled={paySaving}
                    className="cyber-cta w-full py-2.5 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-60"
                  >
                    {paySaving ? 'জমা হচ্ছে...' : 'টাকা আদায় নিশ্চিত করুন'}
                  </button>
                </form>
              )}

              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-700 dark:text-[#cfe9ec] flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-emerald-600 dark:text-[#2bf2b6]" />
                  পরিশোধের ইতিহাস ({(activePayEntry.payments || []).length} বার)
                </div>
                {!activePayEntry.payments || activePayEntry.payments.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-[#8cffd4]/16 text-xs text-slate-500 dark:text-[#9dc7c9]/75 text-center">
                    এখনো কোনো টাকা জমা হয়নি।
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-[#8cffd4]/12 rounded-xl border border-slate-200 dark:border-[#8cffd4]/16 overflow-hidden">
                    {[...activePayEntry.payments].reverse().map((p) => (
                      <div
                        key={p.id}
                        className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs bg-slate-50/70 dark:bg-[#041016]"
                      >
                        <div>
                          <div className="font-mono-num font-bold text-slate-800 dark:text-[#f4fdff]">
                            {formatDisplayDate(p.date)}
                          </div>
                          {p.note && (
                            <div className="text-[11px] text-slate-500 dark:text-[#9dc7c9]">
                              {p.note}
                            </div>
                          )}
                        </div>
                        <div className="font-mono-num font-extrabold text-emerald-700 dark:text-[#8dff5e]">
                          + {formatTaka(p.amount)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
