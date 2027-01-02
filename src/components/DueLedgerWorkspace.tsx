import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  Download,
  HandCoins,
  History,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { CustomerRecord, DueLedgerEntry } from '../types';
import {
  buildDueCsvContent,
  buildSavedDueCustomers,
  computeDueLedgerSummary,
  createDueLedgerEntry,
  DueLedgerFilter,
  filterDueLedgerEntries,
  filterSavedDueCustomers,
  getTodayDueIsoLocal,
  groupDueByCustomer,
  recordDuePayment,
  sanitizeDueAmount,
  SavedDueCustomer,
  shouldAutoRegisterCustomer,
} from '../utils/dueLedgerLogic';
import { formatDisplayDate, formatTaka } from '../utils/documentLogic';
import { compressCustomerPhotoFile } from '../utils/customerPhoto';
import { formatUserSafeErrorMessage } from '../utils/userErrorMessage';
import { CustomerAvatar } from './CustomerAvatar';

interface DueLedgerWorkspaceProps {
  ownerId: string;
  entries: DueLedgerEntry[];
  customers?: CustomerRecord[];
  onSaveEntry: (entry: DueLedgerEntry) => Promise<void> | void;
  onDeleteEntry: (entryId: string) => Promise<void> | void;
  onSaveCustomer?: (customer: CustomerRecord) => Promise<{ localOnlyPhoto?: boolean } | void> | void;
}

export const DueLedgerWorkspace: React.FC<DueLedgerWorkspaceProps> = ({
  ownerId,
  entries,
  customers = [],
  onSaveEntry,
  onDeleteEntry,
  onSaveCustomer,
}) => {
  const todayIso = getTodayDueIsoLocal();
  const formRef = useRef<HTMLFormElement | null>(null);
  const amountInputRef = useRef<HTMLInputElement | null>(null);
  const pickerRef = useRef<HTMLDivElement | null>(null);

  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedCustomerKey, setSelectedCustomerKey] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [pickerQuery, setPickerQuery] = useState<string>('');
  const [autoSaveCustomer, setAutoSaveCustomer] = useState<boolean>(true);
  const [date, setDate] = useState<string>(todayIso);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [customerPhoto, setCustomerPhoto] = useState<string>('');
  const [photoBusy, setPhotoBusy] = useState<boolean>(false);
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

  const savedCustomers = useMemo(
    () => buildSavedDueCustomers(entries, customers),
    [entries, customers]
  );

  const getCustomerPhoto = (name: string, phone: string): string => {
    const digits = (phone || '').replace(/\D+/g, '');
    const lower = (name || '').trim().toLowerCase();
    const matched = savedCustomers.find(
      (c) =>
        (digits.length >= 7 && c.phone.replace(/\D+/g, '') === digits) ||
        c.name.trim().toLowerCase() === lower
    );
    return matched?.photoDataUrl || '';
  };

  const selectedCustomer = useMemo(
    () =>
      selectedCustomerKey
        ? savedCustomers.find((c) => c.key === selectedCustomerKey) || null
        : null,
    [selectedCustomerKey, savedCustomers]
  );

  const pickerFilteredCustomers = useMemo(
    () => filterSavedDueCustomers(savedCustomers, pickerQuery).slice(0, 30),
    [savedCustomers, pickerQuery]
  );

  const inlineNameMatches = useMemo(() => {
    if (selectedCustomer || editingId) return [];
    const q = customerName.trim();
    if (q.length < 1) return [];
    return filterSavedDueCustomers(savedCustomers, q).slice(0, 5);
  }, [savedCustomers, customerName, selectedCustomer, editingId]);

  const showSaveToDirectoryToggle =
    !editingId &&
    !selectedCustomer &&
    Boolean(onSaveCustomer) &&
    customerName.trim().length >= 2 &&
    shouldAutoRegisterCustomer(customers, customerName, customerPhone);

  useEffect(() => {
    if (!pickerOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [pickerOpen]);

  const activePayEntry = useMemo(
    () => (activePayEntryId ? entries.find((e) => e.id === activePayEntryId) || null : null),
    [activePayEntryId, entries]
  );

  const previewTotal = sanitizeDueAmount(totalAmountInput);
  const previewPaid = Math.min(previewTotal, sanitizeDueAmount(initialPaidInput));
  const previewRemaining = Math.max(0, Math.round((previewTotal - previewPaid) * 100) / 100);
  const projectedCustomerDue = selectedCustomer
    ? Math.round((selectedCustomer.remainingDue + previewRemaining) * 100) / 100
    : previewRemaining;

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? '' : prev));
    }, 3500);
  };

  const selectSavedCustomer = (cust: SavedDueCustomer) => {
    setEditingId(null);
    setSelectedCustomerKey(cust.key);
    setCustomerName(cust.name);
    setCustomerPhone(cust.phone);
    setPickerOpen(false);
    setPickerQuery('');
    setFormError('');
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      amountInputRef.current?.focus();
    });
  };

  const handleRepeatCustomerFromEntry = (name: string, phone: string) => {
    const cleanDigits = (phone || '').replace(/\D+/g, '');
    const lowerName = (name || '').trim().toLowerCase();
    const matched = savedCustomers.find(
      (c) =>
        (cleanDigits.length >= 7 && c.phone.replace(/\D+/g, '') === cleanDigits) ||
        c.name.trim().toLowerCase() === lowerName
    );
    if (matched) {
      selectSavedCustomer(matched);
      return;
    }
    setEditingId(null);
    setSelectedCustomerKey(null);
    setCustomerName(name);
    setCustomerPhone(phone);
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      amountInputRef.current?.focus();
    });
  };

  const handleCustomerNameChange = (val: string) => {
    setCustomerName(val);
    if (!customerPhone.trim()) {
      const lower = val.trim().toLowerCase();
      const matched = savedCustomers.find((c) => c.name.trim().toLowerCase() === lower && c.phone);
      if (matched) {
        setCustomerPhone(matched.phone);
      }
    }
  };

  const handleResetForm = () => {
    setEditingId(null);
    setSelectedCustomerKey(null);
    setPickerOpen(false);
    setPickerQuery('');
    setDate(todayIso);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerPhoto('');
    setTotalAmountInput('');
    setInitialPaidInput('');
    setDescription('');
    setFormError('');
  };

  const handleNewCustomerPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError('');
    setPhotoBusy(true);
    try {
      const compressed = await compressCustomerPhotoFile(file);
      setCustomerPhoto(compressed);
    } catch (err) {
      setFormError(formatUserSafeErrorMessage(err, 'ছবি আপলোড করা যায়নি।'));
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleLockedCustomerPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedCustomer || !onSaveCustomer) return;
    setFormError('');
    setPhotoBusy(true);
    try {
      const compressed = await compressCustomerPhotoFile(file);
      const existingCust = selectedCustomer.customerId
        ? customers.find((c) => c.id === selectedCustomer.customerId)
        : customers.find((c) => {
            const digits = selectedCustomer.phone.replace(/\D+/g, '');
            const cDigits = (c.mobile || '').replace(/\D+/g, '');
            if (digits.length >= 7 && cDigits === digits) return true;
            return c.name.trim().toLowerCase() === selectedCustomer.name.trim().toLowerCase();
          });
      const nowIso = new Date().toISOString();
      const res = await onSaveCustomer(
        existingCust
          ? { ...existingCust, photoDataUrl: compressed, updatedAt: nowIso }
          : {
              id: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              ownerId: ownerId || 'local',
              name: selectedCustomer.name,
              shopOrOrg: '',
              mobile: selectedCustomer.phone,
              email: '',
              address: '',
              notes: 'বাকির খাতা থেকে স্বয়ংক্রিয়ভাবে সংরক্ষিত',
              photoDataUrl: compressed,
              createdAt: nowIso,
              updatedAt: nowIso,
            }
      );
      showToast(
        res && res.localOnlyPhoto
          ? `${selectedCustomer.name}-এর ছবিটি এই ডিভাইসে সংরক্ষিত হয়েছে।`
          : `${selectedCustomer.name}-এর ছবি আপডেট হয়েছে।`
      );
    } catch (err) {
      setFormError(formatUserSafeErrorMessage(err, 'ছবি আপলোড করা যায়নি।'));
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleEditEntry = (entry: DueLedgerEntry) => {
    setEditingId(entry.id);
    setSelectedCustomerKey(null);
    setPickerOpen(false);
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
    const resolvedName = selectedCustomer ? selectedCustomer.name : customerName.trim();
    const resolvedPhone = selectedCustomer ? selectedCustomer.phone : customerPhone.trim();
    if (resolvedName.length < 2) {
      setFormError('অনুগ্রহ করে ক্রেতা বা ব্যক্তির নাম লিখুন বা পুরনো কাস্টমার বাছাই করুন।');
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
          customerName: resolvedName,
          customerPhone: resolvedPhone,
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
          customerName: resolvedName,
          customerPhone: resolvedPhone,
          description,
          totalAmount: cleanTotal,
          initialPaidAmount: sanitizeDueAmount(initialPaidInput),
        });
      }
      await onSaveEntry(nextEntry);

      // Auto-register brand-new customer once so user never has to re-type name/mobile again
      if (
        !existing &&
        !selectedCustomer &&
        onSaveCustomer &&
        autoSaveCustomer &&
        shouldAutoRegisterCustomer(customers, resolvedName, resolvedPhone)
      ) {
        const nowIso = new Date().toISOString();
        await onSaveCustomer({
          id: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ownerId: ownerId || 'local',
          name: resolvedName,
          shopOrOrg: '',
          mobile: resolvedPhone,
          email: '',
          address: '',
          notes: 'বাকির খাতা থেকে স্বয়ংক্রিয়ভাবে সংরক্ষিত',
          photoDataUrl: customerPhoto,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }

      const prevDueForMsg = selectedCustomer ? selectedCustomer.remainingDue : 0;
      handleResetForm();
      showToast(
        existing
          ? `${nextEntry.customerName}-এর বাকির হিসাব আপডেট হয়েছে।`
          : prevDueForMsg > 0
            ? `${nextEntry.customerName}-এর নতুন বাকি (${formatTaka(nextEntry.remainingDue)}) যুক্ত হয়েছে। মোট বাকি: ${formatTaka(prevDueForMsg + nextEntry.remainingDue)}`
            : `${nextEntry.customerName}-এর বাকি (${formatTaka(nextEntry.remainingDue)}) খাতায় যুক্ত হয়েছে।`
      );
    } catch (err) {
      setFormError(formatUserSafeErrorMessage(err, 'বাকির হিসাব সেভ করা যায়নি।'));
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
    } catch (err) {
      setPayError(formatUserSafeErrorMessage(err, 'আদায়ের হিসাব সেভ করা যায়নি।'));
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
          ref={formRef}
          onSubmit={handleSubmitEntry}
          className="lg:col-span-4 bg-white dark:bg-[#07141a]/92 border border-slate-200/80 dark:border-[#8cffd4]/18 rounded-2xl p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#062022] dark:text-[#f4fdff]">
                {editingId ? 'বাকির হিসাব আপডেট করুন' : 'নতুন বাকি যোগ করুন'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#9dc7c9]/80 mt-0.5">
                {selectedCustomer
                  ? 'কাস্টমার নির্বাচিত — শুধু টাকার পরিমাণ লিখে যোগ করুন।'
                  : 'পুরনো কাস্টমার বাছাই করুন অথবা নতুন কাস্টমার লিখুন।'}
              </p>
            </div>
            {(editingId || selectedCustomer) && (
              <button
                type="button"
                onClick={handleResetForm}
                className="text-xs font-semibold text-rose-600 dark:text-rose-300 hover:underline cursor-pointer shrink-0"
              >
                {editingId ? 'বাতিল' : 'রিসেট'}
              </button>
            )}
          </div>

          {formError && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/12 border border-rose-200 dark:border-rose-400/30 text-xs font-semibold text-rose-700 dark:text-rose-300 break-words overflow-hidden leading-relaxed">
              {formError}
            </div>
          )}

          {/* Saved Customer Quick Picker (when adding new due and not locked) */}
          {!editingId && !selectedCustomer && savedCustomers.length > 0 && (
            <div ref={pickerRef} className="space-y-2.5">
              <div className="relative">
                <button
                  type="button"
                  data-testid="due-customer-picker-btn"
                  onClick={() => setPickerOpen((prev) => !prev)}
                  className="w-full rounded-xl border border-emerald-300 dark:border-[#2bf2b6]/40 bg-emerald-50/70 dark:bg-[#2bf2b6]/10 px-3.5 py-2.5 text-xs font-bold text-emerald-900 dark:text-[#8ff7c8] flex items-center justify-between gap-2 hover:bg-emerald-100/70 dark:hover:bg-[#2bf2b6]/15 cursor-pointer"
                >
                  <span className="flex items-center gap-2 truncate">
                    <Users className="w-4 h-4 shrink-0 text-emerald-700 dark:text-[#8dff5e]" />
                    <span>পুরনো কাস্টমার বাছাই করুন ({savedCustomers.length} জন)</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${pickerOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {pickerOpen && (
                  <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 rounded-xl border border-slate-200 dark:border-[#8cffd4]/30 bg-white dark:bg-[#06151b] shadow-2xl overflow-hidden">
                    <div className="p-2 border-b border-slate-100 dark:border-[#8cffd4]/14">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                        <input
                          type="search"
                          data-testid="due-customer-picker-search"
                          value={pickerQuery}
                          onChange={(e) => setPickerQuery(e.target.value)}
                          placeholder="নাম বা মোবাইল লিখে খুঁজুন..."
                          autoFocus
                          className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-[#8cffd4]/22 bg-slate-50 dark:bg-[#030d12] text-slate-900 dark:text-[#f4fdff] focus:outline-none focus:ring-2 focus:ring-[#2bf2b6]"
                        />
                      </div>
                    </div>
                    <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-[#8cffd4]/10">
                      {pickerFilteredCustomers.length === 0 ? (
                        <div className="p-3 text-center text-xs text-slate-500 dark:text-[#9dc7c9]">
                          এই নামে বা নম্বরে কোনো সংরক্ষিত কাস্টমার নেই।
                        </div>
                      ) : (
                        pickerFilteredCustomers.map((c) => (
                          <button
                            key={c.key}
                            type="button"
                            data-testid={`due-picker-item-${c.key}`}
                            onClick={() => selectSavedCustomer(c)}
                            className="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-emerald-50 dark:hover:bg-[#2bf2b6]/12 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <CustomerAvatar name={c.name} photoDataUrl={c.photoDataUrl} size="sm" />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 dark:text-[#f4fdff] truncate">
                                  {c.name}
                                </div>
                                <div className="text-[10.5px] text-slate-500 dark:text-[#9dc7c9]/80 font-mono-num">
                                  {c.phone || 'মোবাইল নেই'}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`text-[10.5px] font-bold font-mono-num shrink-0 px-2 py-0.5 rounded-md ${
                                c.remainingDue > 0
                                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                                  : 'bg-emerald-100 text-emerald-700 dark:bg-[#2bf2b6]/16 dark:text-[#8ff7c8]'
                              }`}
                            >
                              {c.remainingDue > 0 ? `বাকি ${formatTaka(c.remainingDue)}` : 'পরিশোধিত'}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-[#9dc7c9]/80">
                  দ্রুত বাছাই (১ ক্লিকে নাম ও মোবাইল বসে যাবে):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {savedCustomers.slice(0, 6).map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      data-testid={`due-quick-chip-${c.name}`}
                      onClick={() => selectSavedCustomer(c)}
                      className="pl-1.5 pr-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#8cffd4]/20 bg-slate-50 dark:bg-[#041016] hover:border-emerald-400 dark:hover:border-[#2bf2b6] hover:bg-emerald-50 dark:hover:bg-[#2bf2b6]/12 text-[11px] font-bold text-slate-800 dark:text-[#e6fbff] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <CustomerAvatar name={c.name} photoDataUrl={c.photoDataUrl} size="xs" />
                      <span className="truncate max-w-[120px]">{c.name}</span>
                      {c.remainingDue > 0 && (
                        <span className="font-mono-num text-[10px] text-rose-600 dark:text-rose-300">
                          {formatTaka(c.remainingDue)}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative flex items-center py-0.5">
                <div className="flex-1 border-t border-slate-200 dark:border-[#8cffd4]/14" />
                <span className="px-2.5 text-[10.5px] font-semibold text-slate-400 dark:text-[#86aeb3]">
                  অথবা নতুন কাস্টমার লিখুন
                </span>
                <div className="flex-1 border-t border-slate-200 dark:border-[#8cffd4]/14" />
              </div>
            </div>
          )}

          {/* Locked Customer Card (when an existing customer is selected) */}
          {!editingId && selectedCustomer ? (
            <div
              data-testid="due-selected-customer-card"
              className="rounded-xl border border-emerald-400/70 dark:border-[#2bf2b6]/45 bg-emerald-50/75 dark:bg-[#2bf2b6]/10 p-3.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative shrink-0">
                    <CustomerAvatar
                      name={selectedCustomer.name}
                      photoDataUrl={selectedCustomer.photoDataUrl}
                      size="md"
                    />
                    {onSaveCustomer && (
                      <label
                        title="ছবি যোগ বা পরিবর্তন করুন"
                        className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-600 dark:bg-[#2bf2b6] text-white dark:text-[#03150c] border border-white dark:border-[#07141a] flex items-center justify-center cursor-pointer hover:scale-105 transition-transform"
                      >
                        <Camera className="w-2.5 h-2.5" />
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          data-testid="due-locked-photo-input"
                          onChange={handleLockedCustomerPhoto}
                          disabled={photoBusy}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-slate-900 dark:text-[#f4fdff] truncate">
                      {selectedCustomer.name}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-[#b7d6da] font-mono-num flex items-center gap-1">
                      <Phone className="w-3 h-3 shrink-0" />
                      <span>{selectedCustomer.phone || 'মোবাইল নম্বর নেই'}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="due-change-customer-btn"
                  onClick={() => {
                    setSelectedCustomerKey(null);
                    setCustomerName('');
                    setCustomerPhone('');
                  }}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-[#8cffd4]/28 bg-white/80 dark:bg-[#041016] text-[11px] font-bold text-slate-700 dark:text-[#cfe9ec] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer shrink-0"
                >
                  পরিবর্তন
                </button>
              </div>
              <div className="pt-2 border-t border-emerald-200/80 dark:border-[#2bf2b6]/20 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-600 dark:text-[#cfe9ec]">
                  আগের অবশিষ্ট বাকি
                </span>
                <span
                  className={`font-extrabold font-mono-num ${
                    selectedCustomer.remainingDue > 0
                      ? 'text-rose-600 dark:text-rose-300'
                      : 'text-emerald-700 dark:text-[#8dff5e]'
                  }`}
                >
                  {selectedCustomer.remainingDue > 0
                    ? formatTaka(selectedCustomer.remainingDue)
                    : 'কোনো বাকি নেই'}
                </span>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1.5 relative">
                <label htmlFor="due-name" className="block text-xs font-bold text-slate-700 dark:text-[#cfe9ec]">
                  ক্রেতা / ব্যক্তির নাম *
                </label>
                <input
                  id="due-name"
                  data-testid="due-input-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => handleCustomerNameChange(e.target.value)}
                  placeholder="যেমন: মো: রফিকুল ইসলাম"
                  required
                  className="w-full rounded-xl border border-slate-300 dark:border-[#8cffd4]/22 bg-slate-50 dark:bg-[#041016] px-3.5 py-2.5 text-sm text-slate-900 dark:text-[#f4fdff] focus:outline-none focus:ring-2 focus:ring-[#2bf2b6]"
                />
                {inlineNameMatches.length > 0 && (
                  <div className="rounded-xl border border-emerald-300/70 dark:border-[#2bf2b6]/30 bg-emerald-50/70 dark:bg-[#06181f] p-1.5 space-y-1">
                    <div className="px-2 pt-0.5 text-[10px] font-bold text-emerald-800 dark:text-[#8ff7c8]">
                      সংরক্ষিত কাস্টমার পাওয়া গেছে — ক্লিক করে বাছাই করুন:
                    </div>
                    {inlineNameMatches.map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => selectSavedCustomer(m)}
                        className="w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 text-xs hover:bg-emerald-100/80 dark:hover:bg-[#2bf2b6]/15 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <CustomerAvatar name={m.name} photoDataUrl={m.photoDataUrl} size="xs" />
                          <span className="truncate font-bold text-slate-900 dark:text-[#f4fdff]">
                            {m.name}
                            {m.phone && (
                              <span className="ml-1.5 font-normal font-mono-num text-[10.5px] text-slate-500 dark:text-[#9dc7c9]">
                                ({m.phone})
                              </span>
                            )}
                          </span>
                        </span>
                        {m.remainingDue > 0 && (
                          <span className="font-mono-num text-[10.5px] font-bold text-rose-600 dark:text-rose-300 shrink-0">
                            বাকি {formatTaka(m.remainingDue)}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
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

              {!editingId && onSaveCustomer && (
                <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 dark:border-[#8cffd4]/22 bg-slate-50/70 dark:bg-[#041016]/70 px-3 py-2.5">
                  <CustomerAvatar name={customerName || 'গ'} photoDataUrl={customerPhoto} size="md" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-[11px] font-bold text-slate-700 dark:text-[#cfe9ec]">
                      গ্রাহকের ছবি (ঐচ্ছিক)
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/12 dark:bg-[#2bf2b6]/15 text-emerald-800 dark:text-[#8ff7c8] text-[11px] font-bold cursor-pointer hover:bg-emerald-600/20 dark:hover:bg-[#2bf2b6]/22">
                        <Camera className="w-3 h-3" />
                        <span>
                          {photoBusy
                            ? 'প্রসেস হচ্ছে...'
                            : customerPhoto
                              ? 'ছবি বদলান'
                              : 'ছবি যোগ করুন'}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          data-testid="due-photo-input"
                          onChange={handleNewCustomerPhoto}
                          disabled={photoBusy}
                          className="sr-only"
                        />
                      </label>
                      {customerPhoto && (
                        <button
                          type="button"
                          onClick={() => setCustomerPhoto('')}
                          className="text-[11px] font-semibold text-rose-600 dark:text-rose-300 hover:underline cursor-pointer"
                        >
                          মুছুন
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {showSaveToDirectoryToggle && (
                <label className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-[#8cffd4]/16 bg-slate-50/70 dark:bg-[#041016]/70 px-3 py-2 text-[11px] font-semibold text-slate-700 dark:text-[#cfe9ec] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoSaveCustomer}
                    onChange={(e) => setAutoSaveCustomer(e.target.checked)}
                    className="rounded accent-emerald-600"
                  />
                  <UserPlus className="w-3.5 h-3.5 text-emerald-600 dark:text-[#2bf2b6] shrink-0" />
                  <span>ভবিষ্যতের জন্য কাস্টমার তালিকায় সেভ রাখুন</span>
                </label>
              )}
            </>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="due-total" className="block text-xs font-bold text-rose-700 dark:text-rose-300">
                মোট বাকির টাকা (৳) *
              </label>
              <input
                ref={amountInputRef}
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

          <div className="rounded-xl border border-rose-200 dark:border-rose-400/25 bg-rose-50/70 dark:bg-rose-500/10 px-4 py-3 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-[#cfe9ec]">
                {selectedCustomer ? 'এই এন্ট্রির বাকি' : 'অবশিষ্ট বাকি থাকবে'}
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
            {selectedCustomer && selectedCustomer.remainingDue > 0 && previewRemaining > 0 && (
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-rose-200/70 dark:border-rose-400/20 text-[11px]">
                <span className="font-semibold text-slate-600 dark:text-[#cfe9ec]">
                  আগের বাকি সহ মোট হবে
                </span>
                <span className="font-extrabold font-mono-num text-rose-700 dark:text-rose-300">
                  {formatTaka(projectedCustomerDue)}
                </span>
              </div>
            )}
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
                          <div className="flex items-center gap-2.5">
                            <CustomerAvatar
                              name={row.customerName}
                              photoDataUrl={getCustomerPhoto(row.customerName, row.customerPhone)}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 dark:text-[#f4fdff] truncate">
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
                            </div>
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
                              <button
                                type="button"
                                data-testid={`due-repeat-btn-${row.id}`}
                                onClick={() =>
                                  handleRepeatCustomerFromEntry(row.customerName, row.customerPhone)
                                }
                                title="একই কাস্টমারে নতুন বাকি যোগ করুন"
                                aria-label={`${row.customerName}-এর নতুন বাকি`}
                                className="px-2 py-1.5 rounded-lg border border-emerald-300 dark:border-[#2bf2b6]/35 bg-emerald-50/70 dark:bg-[#2bf2b6]/10 text-emerald-800 dark:text-[#8ff7c8] hover:bg-emerald-100 dark:hover:bg-[#2bf2b6]/20 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                বাকি
                              </button>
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
                  <div className="flex items-center gap-3 min-w-0">
                    <CustomerAvatar
                      name={g.customerName}
                      photoDataUrl={getCustomerPhoto(g.customerName, g.customerPhone)}
                      size="md"
                    />
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-bold text-sm text-slate-900 dark:text-[#f4fdff] truncate">
                        {g.customerName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-[#9dc7c9]/80 font-mono-num">
                        {g.customerPhone || 'মোবাইল নেই'} · {g.entryCount} টি হিসাব · সর্বশেষ:{' '}
                        {formatDisplayDate(g.latestDate)}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
                    <div className="text-right font-mono-num mr-1">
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
                      data-testid={`due-group-repeat-btn-${g.key}`}
                      onClick={() =>
                        handleRepeatCustomerFromEntry(g.customerName, g.customerPhone)
                      }
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-[#2bf2b6] dark:text-[#03150c] dark:hover:bg-[#75fc8c] text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      নতুন বাকি
                    </button>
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
