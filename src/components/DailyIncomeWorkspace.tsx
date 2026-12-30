import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Download,
  Pencil,
  Save,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { DailyLedgerEntry } from '../types';
import {
  buildDailyCsvContent,
  computeDailyLedgerSummary,
  createDailyLedgerEntry,
  filterDailyLedgerEntries,
  getAvailableMonths,
  getTodayIsoLocal,
  sanitizeMoneyAmount,
} from '../utils/dailyIncomeLogic';
import { formatDisplayDate, formatTaka } from '../utils/documentLogic';

interface DailyIncomeWorkspaceProps {
  ownerId: string;
  entries: DailyLedgerEntry[];
  onSaveEntry: (entry: DailyLedgerEntry) => Promise<void> | void;
  onDeleteEntry: (entryId: string) => Promise<void> | void;
}

function formatMonthLabel(monthPrefix: string): string {
  if (!/^\d{4}-\d{2}$/.test(monthPrefix)) return monthPrefix;
  const [y, m] = monthPrefix.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('bn-BD', { month: 'long', year: 'numeric' });
}

export const DailyIncomeWorkspace: React.FC<DailyIncomeWorkspaceProps> = ({
  ownerId,
  entries,
  onSaveEntry,
  onDeleteEntry,
}) => {
  const todayIso = getTodayIsoLocal();
  const initialToday = entries.find((e) => e.date === todayIso);

  const [date, setDate] = useState<string>(todayIso);
  const [incomeInput, setIncomeInput] = useState<string>(
    initialToday ? String(initialToday.income) : ''
  );
  const [expenseInput, setExpenseInput] = useState<string>(
    initialToday ? String(initialToday.expense) : ''
  );
  const [noteInput, setNoteInput] = useState<string>(initialToday?.note || '');
  const [selectedMonth, setSelectedMonth] = useState<string>(todayIso.slice(0, 7));
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const existingForSelectedDate = useMemo(
    () => entries.find((e) => e.date === date),
    [entries, date]
  );

  const availableMonths = useMemo(
    () => getAvailableMonths(entries, todayIso),
    [entries, todayIso]
  );

  const summary = useMemo(
    () =>
      computeDailyLedgerSummary(
        entries,
        todayIso,
        selectedMonth === 'all' ? todayIso.slice(0, 7) : selectedMonth
      ),
    [entries, todayIso, selectedMonth]
  );

  const filteredEntries = useMemo(
    () => filterDailyLedgerEntries(entries, selectedMonth, searchQuery),
    [entries, selectedMonth, searchQuery]
  );

  const filteredTotals = useMemo(() => {
    const inc = filteredEntries.reduce((s, e) => s + sanitizeMoneyAmount(e.income), 0);
    const exp = filteredEntries.reduce((s, e) => s + sanitizeMoneyAmount(e.expense), 0);
    return {
      income: Math.round(inc * 100) / 100,
      expense: Math.round(exp * 100) / 100,
      profit: Math.round((inc - exp) * 100) / 100,
    };
  }, [filteredEntries]);

  const draftIncome = sanitizeMoneyAmount(incomeInput);
  const draftExpense = sanitizeMoneyAmount(expenseInput);
  const draftProfit = Math.round((draftIncome - draftExpense) * 100) / 100;

  const showToast = (text: string, isError = false) => {
    setFeedback({ text, isError });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  };

  const loadDateIntoForm = (targetDate: string) => {
    setDate(targetDate);
    const found = entries.find((e) => e.date === targetDate);
    if (found) {
      setIncomeInput(String(found.income));
      setExpenseInput(String(found.expense));
      setNoteInput(found.note || '');
    } else {
      setIncomeInput('');
      setExpenseInput('');
      setNoteInput('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      showToast('সঠিক তারিখ নির্বাচন করুন।', true);
      return;
    }
    if (incomeInput.trim() === '' && expenseInput.trim() === '') {
      showToast('অন্তত ইনকাম বা খরচের পরিমাণ লিখুন।', true);
      return;
    }

    setSaving(true);
    try {
      const record = createDailyLedgerEntry({
        ownerId,
        date,
        income: draftIncome,
        expense: draftExpense,
        note: noteInput,
        existingCreatedAt: existingForSelectedDate?.createdAt,
      });
      await onSaveEntry(record);
      if (selectedMonth !== 'all' && !date.startsWith(selectedMonth)) {
        setSelectedMonth(date.slice(0, 7));
      }
      showToast(
        existingForSelectedDate
          ? `${formatDisplayDate(date)} তারিখের হিসাব আপডেট হয়েছে।`
          : `${formatDisplayDate(date)} তারিখের দৈনিক হিসাব সংরক্ষিত হয়েছে।`
      );
    } catch {
      showToast('হিসাব সংরক্ষণ করতে সমস্যা হয়েছে।', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await onDeleteEntry(id);
    setConfirmDeleteId(null);
    showToast('হিসাবের এন্ট্রি মুছে ফেলা হয়েছে।');
  };

  const handleExportCsv = () => {
    const csv = buildDailyCsvContent(filteredEntries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daily-income-${selectedMonth}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('CSV রিপোর্ট ডাউনলোড হয়েছে।');
  };

  return (
    <div className="panel-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden cyber-glass-strong cyber-hairline-top text-[#f2fbff] rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-14 w-64 h-64 rounded-full bg-[#2bf2b6]/16 blur-3xl"
        />
        <div className="relative space-y-1">
          <div className="font-mono text-[10.5px] font-semibold text-[#8ff7c8] uppercase tracking-[0.16em]">
            DAILY CLOSING LEDGER
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#f4fdff]">
            দৈনিক ইনকাম ও খরচ হিসাব
          </h2>
          <p className="text-xs sm:text-sm text-[#c8e6ea]/80 max-w-2xl">
            প্রতি অর্ডারে এন্ট্রি ছাড়াই সারাদিন ব্যবসা শেষে মোট কত ইনকাম হয়েছে এবং কত খরচ হয়েছে তা এখানে লিখে রাখুন — নিট লাভ ও মাসিক হিসাব অটোমেটিক তৈরি হবে।
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredEntries.length === 0}
          className="relative cyber-ghost px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-45"
        >
          <Download className="w-4 h-4 text-[#2bf2b6]" />
          CSV ডাউনলোড
        </button>
      </div>

      {/* Inline Toast Feedback */}
      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-xs font-bold ${
            feedback.isError
              ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-500/40 text-rose-700 dark:text-rose-200'
              : 'bg-emerald-50 dark:bg-[#2bf2b6]/12 border-emerald-200 dark:border-[#2bf2b6]/35 text-emerald-800 dark:text-[#8dff5e]'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="বন্ধ করুন"
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="card-interactive bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-slate-500 dark:text-[#9dc7c9]">
              আজকের ইনকাম
            </div>
            <div
              data-testid="daily-kpi-today-income"
              className="text-2xl font-extrabold font-mono-num text-[#062022] dark:text-[#f4fdff]"
            >
              {formatTaka(summary.todayIncome)}
            </div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-[#7d97a1]">
              তারিখ: {formatDisplayDate(todayIso)}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-[#2bf2b6]/15 border border-emerald-200 dark:border-[#2bf2b6]/30 text-emerald-700 dark:text-[#8dff5e] flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="card-interactive bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-slate-500 dark:text-[#9dc7c9]">
              আজকের খরচ
            </div>
            <div
              data-testid="daily-kpi-today-expense"
              className="text-2xl font-extrabold font-mono-num text-rose-600 dark:text-rose-300"
            >
              {formatTaka(summary.todayExpense)}
            </div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-[#7d97a1]">
              সকল ছোট-বড় খরচসহ
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>

        <div className="card-interactive bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-slate-500 dark:text-[#9dc7c9]">
              আজকের নিট লাভ
            </div>
            <div
              data-testid="daily-kpi-today-profit"
              className={`text-2xl font-extrabold font-mono-num ${
                summary.todayProfit >= 0
                  ? 'text-emerald-700 dark:text-[#8dff5e]'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatTaka(summary.todayProfit)}
            </div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-[#7d97a1]">
              আয় − খরচ = হাতে থাকা টাকা
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-[#34e7ff]/15 border border-cyan-200 dark:border-[#34e7ff]/30 text-cyan-700 dark:text-[#34e7ff] flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        <div className="card-interactive bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-slate-500 dark:text-[#9dc7c9]">
              মাসিক নিট লাভ ({summary.monthDaysCount} দিন)
            </div>
            <div
              data-testid="daily-kpi-month-profit"
              className={`text-2xl font-extrabold font-mono-num ${
                summary.monthProfit >= 0
                  ? 'text-emerald-700 dark:text-[#2bf2b6]'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatTaka(summary.monthProfit)}
            </div>
            <div className="text-[11px] font-mono-num font-medium text-slate-500 dark:text-[#9cb6c0]">
              আয় {formatTaka(summary.monthIncome)} · গড় {formatTaka(summary.avgDailyIncome)}/দিন
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-lime-100 dark:bg-[#c4ff64]/15 border border-lime-200 dark:border-[#c4ff64]/30 text-lime-700 dark:text-[#c4ff64] flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Split: Entry Form + History Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Quick End-of-Day Entry Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/18 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#8cffd4]/12">
            <div>
              <h3 className="text-base font-extrabold text-[#062022] dark:text-[#f4fdff]">
                {existingForSelectedDate ? 'দিনের হিসাব আপডেট করুন' : 'নতুন দৈনিক হিসাব যোগ করুন'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#7d97a1] mt-0.5">
                {existingForSelectedDate
                  ? 'এই তারিখের আগের হিসাব লোড করা হয়েছে — পরিবর্তন করে সেভ করুন।'
                  : 'দিন শেষে শুধু মোট আয় ও মোট খরচ বসিয়ে সেভ করুন।'}
              </p>
            </div>
            {date !== todayIso && (
              <button
                type="button"
                onClick={() => loadDateIntoForm(todayIso)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#0e242e] text-[11px] font-bold text-emerald-700 dark:text-[#2bf2b6] hover:bg-emerald-50 dark:hover:bg-[#143542] cursor-pointer shrink-0"
              >
                আজকে
              </button>
            )}
          </div>

          {/* Date Picker */}
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-[#d0e8eb]">তারিখ</span>
            <input
              type="date"
              data-testid="daily-input-date"
              value={date}
              onChange={(e) => loadDateIntoForm(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#040d13] border border-slate-300 dark:border-[#8cffd4]/22 text-sm font-mono-num font-bold text-slate-900 dark:text-[#f2fbff] focus:outline-none focus:border-emerald-500 dark:focus:border-[#2bf2b6]"
            />
          </label>

          {/* Daily Total Income */}
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-emerald-700 dark:text-[#8dff5e]">
              সারাদিনের মোট ইনকাম (৳)
            </span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="যেমন: 3500"
              data-testid="daily-input-income"
              value={incomeInput}
              onChange={(e) => setIncomeInput(e.target.value)}
              className="w-full h-12 px-4 rounded-xl bg-emerald-50/50 dark:bg-[#061812] border border-emerald-300 dark:border-[#2bf2b6]/35 text-lg font-mono-num font-extrabold text-emerald-900 dark:text-[#8dff5e] placeholder:text-emerald-700/40 dark:placeholder:text-[#8dff5e]/30 focus:outline-none focus:border-emerald-600 dark:focus:border-[#2bf2b6]"
            />
          </label>

          {/* Daily Total Expense */}
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
              সারাদিনের মোট খরচ (৳)
            </span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="যেমন: 650"
              data-testid="daily-input-expense"
              value={expenseInput}
              onChange={(e) => setExpenseInput(e.target.value)}
              className="w-full h-12 px-4 rounded-xl bg-rose-50/50 dark:bg-[#190c11] border border-rose-300 dark:border-rose-400/35 text-lg font-mono-num font-extrabold text-rose-900 dark:text-rose-300 placeholder:text-rose-700/40 dark:placeholder:text-rose-300/30 focus:outline-none focus:border-rose-500 dark:focus:border-rose-400"
            />
          </label>

          {/* Live Calculated Net Profit Box */}
          <div
            className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 ${
              draftProfit >= 0
                ? 'bg-emerald-50 dark:bg-[#2bf2b6]/10 border-emerald-200 dark:border-[#2bf2b6]/30'
                : 'bg-rose-50 dark:bg-rose-500/12 border-rose-200 dark:border-rose-400/30'
            }`}
          >
            <div>
              <div className="text-[11px] font-bold text-slate-600 dark:text-[#9cb6c0]">
                হিসাবকৃত নিট লাভ (ইনকাম − খরচ)
              </div>
              <div className="text-[10.5px] font-mono-num text-slate-500 dark:text-[#7d97a1]">
                {formatTaka(draftIncome)} − {formatTaka(draftExpense)}
              </div>
            </div>
            <div
              data-testid="daily-live-profit"
              className={`text-xl font-extrabold font-mono-num ${
                draftProfit >= 0
                  ? 'text-emerald-700 dark:text-[#8dff5e]'
                  : 'text-rose-600 dark:text-rose-300'
              }`}
            >
              {formatTaka(draftProfit)}
            </div>
          </div>

          {/* Note */}
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-[#d0e8eb]">
              সংক্ষিপ্ত নোট / বিবরণ (ঐচ্ছিক)
            </span>
            <textarea
              rows={2}
              maxLength={300}
              data-testid="daily-input-note"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="যেমন: ফটোকপি, প্রিন্ট, কাগজ কেনা ও বিদ্যুৎ বিল..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#040d13] border border-slate-300 dark:border-[#8cffd4]/20 text-xs sm:text-sm text-slate-900 dark:text-[#f2fbff] placeholder:text-slate-400 dark:placeholder:text-[#5c7883] focus:outline-none focus:border-emerald-500 dark:focus:border-[#2bf2b6] resize-none"
            />
          </label>

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="submit"
              disabled={saving}
              data-testid="daily-save-btn"
              className="cyber-cta flex-1 h-11 rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
            >
              <Save className="w-4 h-4" />
              {saving
                ? 'সেভ হচ্ছে...'
                : existingForSelectedDate
                  ? 'হিসাব আপডেট করুন'
                  : 'দৈনিক হিসাব সেভ করুন'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIncomeInput('');
                setExpenseInput('');
                setNoteInput('');
              }}
              className="px-3.5 h-11 rounded-xl border border-slate-300 dark:border-[#8cffd4]/20 text-xs font-bold text-slate-700 dark:text-[#9cb6c0] hover:bg-slate-100 dark:hover:bg-[#0c2028] cursor-pointer"
            >
              ক্লিয়ার
            </button>
          </div>
        </form>

        {/* Right: History Table & Filters */}
        <div className="lg:col-span-7 bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-[#8cffd4]/12 space-y-3 bg-slate-50/70 dark:bg-[#040e14]/70">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm sm:text-base font-extrabold text-[#062022] dark:text-[#f4fdff]">
                দৈনিক হিসাবের তালিকা ({filteredEntries.length} দিন)
              </h3>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  aria-label="মাস নির্বাচন"
                  className="h-9 px-3 rounded-xl bg-white dark:bg-[#07161e] border border-slate-300 dark:border-[#8cffd4]/22 text-xs font-bold text-slate-800 dark:text-[#f2fbff] focus:outline-none focus:border-emerald-500 dark:focus:border-[#2bf2b6] cursor-pointer"
                >
                  <option value="all">সকল মাস</option>
                  {availableMonths.map((m) => (
                    <option key={m} value={m}>
                      {formatMonthLabel(m)}
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 dark:text-[#7d97a1] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="তারিখ বা নোট খুঁজুন..."
                    className="h-9 pl-8 pr-3 rounded-xl bg-white dark:bg-[#07161e] border border-slate-300 dark:border-[#8cffd4]/22 text-xs text-slate-800 dark:text-[#f2fbff] placeholder:text-slate-400 dark:placeholder:text-[#5c7883] focus:outline-none focus:border-emerald-500 dark:focus:border-[#2bf2b6] w-44"
                  />
                </div>
              </div>
            </div>

            {/* Filtered Totals Strip */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-[#2bf2b6]/10 border border-emerald-100 dark:border-[#2bf2b6]/22">
                <div className="text-[10.5px] text-slate-500 dark:text-[#9cb6c0]">মোট আয়</div>
                <div className="font-mono-num font-extrabold text-emerald-700 dark:text-[#8dff5e]">
                  {formatTaka(filteredTotals.income)}
                </div>
              </div>
              <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-400/22">
                <div className="text-[10.5px] text-slate-500 dark:text-[#9cb6c0]">মোট খরচ</div>
                <div className="font-mono-num font-extrabold text-rose-600 dark:text-rose-300">
                  {formatTaka(filteredTotals.expense)}
                </div>
              </div>
              <div className="px-3 py-2 rounded-xl bg-cyan-50 dark:bg-[#34e7ff]/10 border border-cyan-100 dark:border-[#34e7ff]/22">
                <div className="text-[10.5px] text-slate-500 dark:text-[#9cb6c0]">নিট লাভ</div>
                <div
                  className={`font-mono-num font-extrabold ${
                    filteredTotals.profit >= 0
                      ? 'text-cyan-700 dark:text-[#34e7ff]'
                      : 'text-rose-600 dark:text-rose-300'
                  }`}
                >
                  {formatTaka(filteredTotals.profit)}
                </div>
              </div>
            </div>
          </div>

          {filteredEntries.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <div className="text-sm font-bold text-slate-700 dark:text-[#d0e8eb]">
                এখনো কোনো দৈনিক হিসাব যোগ করা হয়নি
              </div>
              <p className="text-xs text-slate-500 dark:text-[#7d97a1]">
                বাম পাশের ফর্মে আজকের মোট ইনকাম ও খরচ লিখে সেভ করলেই এখানে তালিকা ও হিসাব দেখা যাবে।
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#040d13]/80 text-slate-500 dark:text-[#7d97a1] border-b border-slate-200 dark:border-[#8cffd4]/12">
                    <th className="py-3 px-4 font-semibold">তারিখ</th>
                    <th className="py-3 px-3 font-semibold text-right">ইনকাম</th>
                    <th className="py-3 px-3 font-semibold text-right">খরচ</th>
                    <th className="py-3 px-3 font-semibold text-right">নিট লাভ</th>
                    <th className="py-3 px-3 font-semibold">নোট</th>
                    <th className="py-3 px-3 font-semibold text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#8cffd4]/10">
                  {filteredEntries.map((row) => {
                    const profit = Math.round((row.income - row.expense) * 100) / 100;
                    const isConfirming = confirmDeleteId === row.id;
                    return (
                      <tr
                        key={row.id}
                        data-testid={`daily-row-${row.date}`}
                        className="hover:bg-emerald-50/40 dark:hover:bg-[#2bf2b6]/6 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono-num font-bold text-slate-900 dark:text-[#f2fbff] whitespace-nowrap">
                          {formatDisplayDate(row.date)}
                          {row.date === todayIso && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-[#2bf2b6]/15 text-[10px] font-bold text-emerald-700 dark:text-[#8dff5e]">
                              আজ
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num font-bold text-emerald-700 dark:text-[#8dff5e] whitespace-nowrap">
                          {formatTaka(row.income)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num font-semibold text-rose-600 dark:text-rose-300 whitespace-nowrap">
                          {formatTaka(row.expense)}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-mono-num font-extrabold whitespace-nowrap ${
                            profit >= 0
                              ? 'text-cyan-700 dark:text-[#34e7ff]'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {formatTaka(profit)}
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-[#9cb6c0] max-w-[180px] truncate" title={row.note}>
                          {row.note || '—'}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          {isConfirming ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void handleDelete(row.id)}
                                className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10.5px] font-bold cursor-pointer"
                              >
                                নিশ্চিত
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10.5px] font-bold cursor-pointer"
                              >
                                না
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => loadDateIntoForm(row.date)}
                                aria-label={`${row.date} সম্পাদনা`}
                                title="সম্পাদনা করুন"
                                className="p-1.5 rounded-lg text-slate-500 dark:text-[#9cb6c0] hover:text-emerald-600 dark:hover:text-[#2bf2b6] hover:bg-emerald-50 dark:hover:bg-[#2bf2b6]/12 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(row.id)}
                                aria-label={`${row.date} মুছুন`}
                                title="মুছে ফেলুন"
                                className="p-1.5 rounded-lg text-slate-500 dark:text-[#7d97a1] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/12 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
