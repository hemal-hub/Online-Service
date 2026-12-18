import React, { useMemo, useState } from 'react';
import {
  ExpenseCategory,
  ExpenseRecord,
  PosInvoice,
  PremiumVoucher,
  PrintScanOrder,
} from '../types';
import {
  ReportRange,
  buildCsvContent,
  computeBusinessReport,
  triggerCsvDownload,
  validateExpenseInput,
} from '../utils/businessLogic';
import { formatDisplayDate, formatTaka, getLocalIsoDate } from '../utils/documentLogic';
import { generateBusinessReportPdfBytes, triggerBinaryDownload } from '../utils/pdfTools';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Plus,
  Printer,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

interface BusinessReportsViewProps {
  ownerId: string;
  shopName: string;
  vouchers: PremiumVoucher[];
  invoices: PosInvoice[];
  expenses: ExpenseRecord[];
  printOrders: PrintScanOrder[];
  onSaveExpense: (expense: ExpenseRecord) => Promise<void> | void;
  onDeleteExpense: (id: string) => Promise<void> | void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'দোকান ভাড়া',
  'বিদ্যুৎ ও ইন্টারনেট',
  'কাগজ ও কালি ক্রয়',
  'স্টাফ বেতন',
  'যন্ত্রপাতি মেরামত',
  'অন্যান্য খরচ',
];

export const BusinessReportsView: React.FC<BusinessReportsViewProps> = ({
  ownerId,
  shopName,
  vouchers,
  invoices,
  expenses,
  printOrders,
  onSaveExpense,
  onDeleteExpense,
}) => {
  const [range, setRange] = useState<ReportRange>('monthly');
  const [refDate, setRefDate] = useState<string>(() => getLocalIsoDate());

  // Add Expense form
  const [expDate, setExpDate] = useState<string>(() => getLocalIsoDate());
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('কাগজ ও কালি ক্রয়');
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState<number>(0);
  const [expNote, setExpNote] = useState('');
  const [expErr, setExpErr] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);

  const report = useMemo(
    () => computeBusinessReport(vouchers, invoices, expenses, printOrders, range, refDate),
    [vouchers, invoices, expenses, printOrders, range, refDate]
  );

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateExpenseInput({ title: expTitle, amount: expAmount });
    if (err) {
      setExpErr(err);
      return;
    }
    setExpErr('');
    const record: ExpenseRecord = {
      id: `exp-${Date.now()}`,
      ownerId,
      date: expDate || getLocalIsoDate(),
      category: expCategory,
      title: expTitle.trim(),
      amount: Math.round(Number(expAmount) * 100) / 100,
      note: expNote.trim(),
      createdAt: new Date().toISOString(),
    };
    await onSaveExpense(record);
    setExpTitle('');
    setExpAmount(0);
    setExpNote('');
    setStatusMsg('খরচের হিসাব সংরক্ষিত হয়েছে।');
    window.setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleExportExcelCsv = () => {
    const headers = ['ধরন', 'তারিখ', 'বিবরণ / নম্বর', 'ক্যাটাগরি / গ্রাহক', 'আয় (৳)', 'ব্যয় (৳)'];
    const rows: Array<Array<string | number>> = [
      ...report.filteredInvoices.map((inv) => [
        'POS ইনভয়েস',
        inv.date,
        inv.invoiceNo,
        inv.customerName,
        inv.grandTotal,
        0,
      ]),
      ...report.filteredVouchers.map((v) => [
        'ভাউচার',
        v.date,
        v.voucherNo,
        v.customerName,
        v.grandTotal,
        0,
      ]),
      ...report.filteredExpenses.map((e) => [
        'খরচ',
        e.date,
        e.title,
        e.category,
        0,
        e.amount,
      ]),
      ['সারাংশ', `${report.startDate}..${report.endDate}`, 'নিট লাভ / ক্ষতি', '', report.totalRevenue, report.totalExpenses],
    ];
    const csv = buildCsvContent(headers, rows);
    triggerCsvDownload(`BusinessReport_${range}_${refDate}`, csv);
    setStatusMsg('Excel (CSV) রিপোর্ট ডাউনলোড হয়েছে।');
    window.setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleExportPdf = async () => {
    setPdfBusy(true);
    try {
      const bytes = await generateBusinessReportPdfBytes(report, shopName);
      triggerBinaryDownload(bytes, `BusinessReport_${range}_${refDate}.pdf`);
      setStatusMsg('PDF রিপোর্ট ডাউনলোড হয়েছে।');
      window.setTimeout(() => setStatusMsg(''), 3000);
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Filter & Export Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800 text-xs">
            {(
              [
                ['daily', 'দৈনিক রিপোর্ট'],
                ['weekly', 'সাপ্তাহিক রিপোর্ট'],
                ['monthly', 'মাসিক রিপোর্ট'],
              ] as Array<[ReportRange, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setRange(id)}
                className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
                  range === id
                    ? 'bg-white dark:bg-slate-900 text-[#1E3A8A] dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <input
            type="date"
            aria-label="রিপোর্টের তারিখ"
            value={refDate}
            onChange={(e) => setRefDate(e.target.value)}
            className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono-num"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcelCsv}
            className="px-3.5 py-2 rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-semibold flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Excel (CSV) এক্সপোর্ট
          </button>

          <button
            type="button"
            disabled={pdfBusy}
            onClick={handleExportPdf}
            className="px-3.5 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            {pdfBusy ? 'PDF তৈরি হচ্ছে...' : 'PDF রিপোর্ট'}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-lg bg-[#0B162C] dark:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            প্রিন্ট
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          role="status"
          className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-4 h-4" />
          {statusMsg}
        </div>
      )}

      {/* Profit & Loss KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
            মোট আয় (Total Income)
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-[#1E3A8A] dark:text-blue-400 mt-1.5">
            {formatTaka(report.totalRevenue)}
          </div>
          <div className="text-[11px] font-mono-num text-slate-500 mt-1">
            মোট অর্ডার: {report.orderCount}টি · আদায়: {formatTaka(report.collectedAmount)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <TrendingDown className="w-4 h-4 text-rose-500" />
            মোট ব্যয় (Total Expenses)
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-rose-600 dark:text-rose-400 mt-1.5">
            {formatTaka(report.totalExpenses)}
          </div>
          <div className="text-[11px] font-mono-num text-slate-500 mt-1">
            ব্যয় এন্ট্রি: {report.filteredExpenses.length}টি
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            নিট লাভ / ক্ষতি (Profit & Loss)
          </div>
          <div
            className={`text-2xl font-extrabold font-mono-num mt-1.5 ${
              report.netProfit >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatTaka(report.netProfit)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            সময়কাল: {formatDisplayDate(report.startDate)} — {formatDisplayDate(report.endDate)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            বকেয়া পাওনা (Receivable)
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-amber-600 dark:text-amber-400 mt-1.5">
            {formatTaka(report.dueAmount)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">গ্রাহকদের কাছ থেকে আদায়যোগ্য</div>
        </div>
      </div>

      {/* Expense Entry + P&L Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleAddExpense}
          className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs"
        >
          <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">
            নতুন খরচ যুক্ত করুন (Expense Entry)
          </h3>

          {expErr && (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-semibold">
              {expErr}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                তারিখ
              </label>
              <input
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                খাত (Category)
              </label>
              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              খরচের বিবরণ *
            </label>
            <input
              type="text"
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              placeholder="উদাহরণ: A4 কাগজ ও প্রিন্টার কালি ক্রয়"
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              টাকার পরিমাণ (৳) *
            </label>
            <input
              type="number"
              min={1}
              value={expAmount}
              onChange={(e) => setExpAmount(Number(e.target.value))}
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              মন্তব্য
            </label>
            <input
              type="text"
              value={expNote}
              onChange={(e) => setExpNote(e.target.value)}
              placeholder="ঐচ্ছিক নোট"
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#1E3A8A] text-white font-semibold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            খরচ সেভ করুন
          </button>
        </form>

        <div className="lg:col-span-8 space-y-6">
          {/* Revenue Source Breakdown */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">
              আয়ের উৎস ও লাভ-ক্ষতি বিবরণী
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              <div className="py-2.5 flex justify-between">
                <span>প্রিমিয়াম ভাউচার থেকে আয়</span>
                <span className="font-mono-num font-bold">{formatTaka(report.voucherRevenue)}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span>POS সেলস ইনভয়েস থেকে আয়</span>
                <span className="font-mono-num font-bold">{formatTaka(report.invoiceRevenue)}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span>প্রিন্ট ও স্ক্যান অর্ডার থেকে আয়</span>
                <span className="font-mono-num font-bold">
                  {formatTaka(report.printOrderRevenue)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between text-rose-600 dark:text-rose-400">
                <span>বাদ: মোট পরিচালনা খরচ</span>
                <span className="font-mono-num font-bold">-{formatTaka(report.totalExpenses)}</span>
              </div>
              <div className="py-3 flex justify-between text-sm font-extrabold text-[#1E3A8A] dark:text-blue-400">
                <span>নিট লাভ / ক্ষতি</span>
                <span className="font-mono-num">{formatTaka(report.netProfit)}</span>
              </div>
            </div>
          </div>

          {/* Filtered Expenses Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">
                নির্বাচিত সময়ের খরচ সমূহ ({report.filteredExpenses.length})
              </h3>
            </div>

            {report.filteredExpenses.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                এই সময়কালে কোনো খরচের এন্ট্রি নেই।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <th className="py-3 px-4 font-semibold">তারিখ</th>
                      <th className="py-3 px-4 font-semibold">বিবরণ ও খাত</th>
                      <th className="py-3 px-4 font-semibold text-right">পরিমাণ</th>
                      <th className="py-3 px-4 font-semibold text-right">মুছুন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {report.filteredExpenses.map((exp) => (
                      <tr key={exp.id}>
                        <td className="py-3 px-4 font-mono-num text-slate-500">
                          {formatDisplayDate(exp.date)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">{exp.title}</div>
                          <div className="text-[11px] text-slate-500">{exp.category}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-bold text-rose-600 dark:text-rose-400">
                          {formatTaka(exp.amount)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteExpense(exp.id)}
                            aria-label="মুছুন"
                            className="p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
