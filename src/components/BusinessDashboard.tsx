import React, { useMemo, useState } from 'react';
import {
  ActiveWorkspace,
  CustomerRecord,
  ExpenseRecord,
  InventoryItem,
  PosInvoice,
  PremiumVoucher,
  PrintScanOrder,
} from '../types';
import { computeBusinessDashboardMetrics } from '../utils/businessLogic';
import { formatDisplayDate, formatTaka } from '../utils/documentLogic';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  FileSpreadsheet,
  Package,
  Plus,
  Receipt,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';

interface BusinessDashboardProps {
  shopName: string;
  currencySymbol?: string;
  loading?: boolean;
  vouchers: PremiumVoucher[];
  invoices: PosInvoice[];
  customers: CustomerRecord[];
  inventory: InventoryItem[];
  expenses: ExpenseRecord[];
  printOrders: PrintScanOrder[];
  onNavigateWorkspace: (ws: ActiveWorkspace) => void;
}

export const BusinessDashboard: React.FC<BusinessDashboardProps> = ({
  shopName,
  loading = false,
  vouchers,
  invoices,
  customers,
  inventory,
  expenses,
  printOrders,
  onNavigateWorkspace,
}) => {
  const [chartWindow, setChartWindow] = useState<'7d' | '6m'>('7d');

  const metrics = useMemo(
    () =>
      computeBusinessDashboardMetrics(
        vouchers,
        invoices,
        customers,
        inventory,
        expenses,
        printOrders
      ),
    [vouchers, invoices, customers, inventory, expenses, printOrders]
  );

  const series = chartWindow === '7d' ? metrics.chart7Days : metrics.chart6Months;
  const maxVal = useMemo(() => {
    const m = Math.max(100, ...series.map((p) => Math.max(p.income, p.expense)));
    return Math.ceil(m * 1.15);
  }, [series]);

  const recentOrders = useMemo(() => {
    const combined = [
      ...invoices.map((i) => ({
        id: i.id,
        refNo: i.invoiceNo,
        customerName: i.customerName,
        date: i.date,
        total: i.grandTotal,
        due: i.dueAmount,
        kind: 'POS ইনভয়েস' as const,
      })),
      ...vouchers.map((v) => ({
        id: v.id,
        refNo: v.voucherNo,
        customerName: v.customerName,
        date: v.date,
        total: v.grandTotal,
        due: typeof v.dueAmount === 'number' ? v.dueAmount : 0,
        kind: 'ভাউচার' as const,
      })),
      ...printOrders.map((o) => ({
        id: o.id,
        refNo: o.orderNo,
        customerName: o.customerName,
        date: o.date,
        total: o.totalFee,
        due: o.dueAmount,
        kind: 'প্রিন্ট/স্ক্যান' as const,
      })),
    ];
    return combined.sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
  }, [invoices, vouchers, printOrders]);

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6 animate-pulse">
        <div className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-28 rounded-xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
        <div className="h-72 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header Banner Card */}
      <div className="bg-gradient-to-r from-[#0B162C] via-[#132954] to-[#1E3A8A] text-white rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-blue-200 uppercase tracking-wider">
            বিজনেস ওভারভিউ ও অপারেশন
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {shopName || 'Hemal Online Service'}
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/90">
            আজকের বিক্রয়, মাসিক আয়-ব্যয়, বকেয়া হিসাব এবং স্টক অবস্থা এক নজরে দেখুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateWorkspace('pos')}
            className="px-4 py-2.5 rounded-lg bg-white text-[#0B162C] hover:bg-blue-50 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4 text-[#1E3A8A]" />
            নতুন POS ইনভয়েস
          </button>
          <button
            type="button"
            onClick={() => onNavigateWorkspace('voucher')}
            className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Receipt className="w-4 h-4" />
            ভাউচার স্টুডিও
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              আজকের বিক্রয় (Daily Sales)
            </div>
            <div className="text-2xl font-extrabold font-mono-num text-[#0B162C] dark:text-white">
              {formatTaka(metrics.todaySales)}
            </div>
            <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium font-mono-num">
              আদায়: {formatTaka(metrics.todayCollected)} · খরচ: {formatTaka(metrics.todayExpenses)}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#1E3A8A] dark:text-blue-400 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              মাসিক বিক্রয় (Monthly Sales)
            </div>
            <div className="text-2xl font-extrabold font-mono-num text-[#0B162C] dark:text-white">
              {formatTaka(metrics.monthlySales)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium font-mono-num">
              মাসিক খরচ: {formatTaka(metrics.monthlyExpenses)}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              মোট অর্ডার ও গ্রাহক
            </div>
            <div className="text-2xl font-extrabold font-mono-num text-[#0B162C] dark:text-white">
              {metrics.totalOrders} অর্ডার
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium font-mono-num">
              মোট গ্রাহক: {metrics.totalCustomers} জন
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              মাসিক নিট লাভ ও বকেয়া
            </div>
            <div
              className={`text-2xl font-extrabold font-mono-num ${
                metrics.monthlyProfit >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatTaka(metrics.monthlyProfit)}
            </div>
            <div className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold font-mono-num">
              মোট বকেয়া পাওনা: {formatTaka(metrics.totalDueOutstanding)}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Analytics Chart + Alerts / Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Income vs Expense SVG Bar Chart */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">
                আয় ও ব্যয় বিশ্লেষণ চার্ট (Revenue vs Expense)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                নীল বার: মোট বিক্রয় · লাল বার: পরিচালনা খরচ
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setChartWindow('7d')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  chartWindow === '7d'
                    ? 'bg-white dark:bg-slate-900 text-[#1E3A8A] dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                গত ৭ দিন
              </button>
              <button
                type="button"
                onClick={() => setChartWindow('6m')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  chartWindow === '6m'
                    ? 'bg-white dark:bg-slate-900 text-[#1E3A8A] dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                গত ৬ মাস
              </button>
            </div>
          </div>

          {/* Crisp SVG Chart */}
          <div className="w-full overflow-x-auto">
            <div className="min-w-[460px]">
              <svg
                viewBox={`0 0 ${series.length * 86} 210`}
                className="w-full h-52"
                role="img"
                aria-label="আয় ও ব্যয় তুলনামূলক চার্ট"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                  const y = 172 - step * 140;
                  return (
                    <line
                      key={step}
                      x1="0"
                      y1={y}
                      x2={series.length * 86}
                      y2={y}
                      stroke="currentColor"
                      className="text-slate-200 dark:text-slate-800"
                      strokeDasharray="3 3"
                    />
                  );
                })}

                {series.map((point, idx) => {
                  const xBase = idx * 86 + 18;
                  const incHeight = Math.max(4, Math.round((point.income / maxVal) * 140));
                  const expHeight = Math.max(
                    point.expense > 0 ? 4 : 0,
                    Math.round((point.expense / maxVal) * 140)
                  );
                  return (
                    <g key={point.date}>
                      <rect
                        x={xBase}
                        y={172 - incHeight}
                        width="22"
                        height={incHeight}
                        rx="4"
                        className="fill-[#1E3A8A] dark:fill-blue-500"
                      >
                        <title>{`${point.label}: আয় ${formatTaka(point.income)}`}</title>
                      </rect>
                      {expHeight > 0 && (
                        <rect
                          x={xBase + 26}
                          y={172 - expHeight}
                          width="22"
                          height={expHeight}
                          rx="4"
                          className="fill-rose-500 dark:fill-rose-400"
                        >
                          <title>{`${point.label}: ব্যয় ${formatTaka(point.expense)}`}</title>
                        </rect>
                      )}
                      <text
                        x={xBase + 23}
                        y="194"
                        textAnchor="middle"
                        className="fill-slate-500 dark:fill-slate-400 text-[11px] font-medium"
                      >
                        {point.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <div className="text-slate-500 dark:text-slate-400">মাসিক মোট আয়</div>
              <div className="font-bold font-mono-num text-sm text-[#1E3A8A] dark:text-blue-400 mt-0.5">
                {formatTaka(metrics.monthlySales)}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <div className="text-slate-500 dark:text-slate-400">মাসিক আদায়কৃত টাকা</div>
              <div className="font-bold font-mono-num text-sm text-emerald-700 dark:text-emerald-400 mt-0.5">
                {formatTaka(metrics.monthlyCollected)}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 col-span-2 sm:col-span-1">
              <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5 text-rose-500" />
                মাসিক খরচ
              </div>
              <div className="font-bold font-mono-num text-sm text-rose-600 dark:text-rose-400 mt-0.5">
                {formatTaka(metrics.monthlyExpenses)}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Low Stock Alerts & Quick Shortcuts */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                লো-স্টক সতর্কতা ({metrics.lowStockCount})
              </h3>
              <button
                type="button"
                onClick={() => onNavigateWorkspace('inventory')}
                className="text-xs font-semibold text-[#1E3A8A] dark:text-blue-400 hover:underline flex items-center gap-0.5"
              >
                স্টক দেখুন
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {metrics.lowStockItems.length === 0 ? (
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500 dark:text-slate-400">
                বর্তমানে কোনো পণ্যের স্টক বিপদসীমার নিচে নেই।
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {metrics.lowStockItems.slice(0, 4).map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        সতর্কতা সীমা: {item.minStockAlert} {item.unit}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold font-mono-num shrink-0">
                      {item.stockQty} {item.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">দ্রুত শর্টকাট</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigateWorkspace('pos')}
                className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#1E3A8A] dark:hover:border-blue-500 text-left transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400 mb-1.5" />
                <div className="text-xs font-bold text-slate-900 dark:text-white">POS বিল তৈরি</div>
              </button>
              <button
                type="button"
                onClick={() => onNavigateWorkspace('customers')}
                className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#1E3A8A] dark:hover:border-blue-500 text-left transition-colors"
              >
                <Users className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400 mb-1.5" />
                <div className="text-xs font-bold text-slate-900 dark:text-white">গ্রাহক ও বকেয়া</div>
              </button>
              <button
                type="button"
                onClick={() => onNavigateWorkspace('inventory')}
                className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#1E3A8A] dark:hover:border-blue-500 text-left transition-colors"
              >
                <Package className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400 mb-1.5" />
                <div className="text-xs font-bold text-slate-900 dark:text-white">স্টক ও পণ্য</div>
              </button>
              <button
                type="button"
                onClick={() => onNavigateWorkspace('digital-tools')}
                className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#1E3A8A] dark:hover:border-blue-500 text-left transition-colors"
              >
                <BarChart3 className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400 mb-1.5" />
                <div className="text-xs font-bold text-slate-900 dark:text-white">PDF ও ইমেজ টুল</div>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">
            সাম্প্রতিক লেনদেন ও অর্ডার
          </h3>
          <button
            type="button"
            onClick={() => onNavigateWorkspace('reports')}
            className="text-xs font-semibold text-[#1E3A8A] dark:text-blue-400 hover:underline"
          >
            সম্পূর্ণ রিপোর্ট দেখুন
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            এখনো কোনো ইনভয়েস বা ভাউচার তৈরি হয়নি। উপরে “নতুন POS ইনভয়েস” বাটনে ক্লিক করে শুরু করুন।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3 px-4 font-semibold">নম্বর</th>
                  <th className="py-3 px-4 font-semibold">ধরন</th>
                  <th className="py-3 px-4 font-semibold">গ্রাহক</th>
                  <th className="py-3 px-4 font-semibold">তারিখ</th>
                  <th className="py-3 px-4 font-semibold text-right">মোট বিল</th>
                  <th className="py-3 px-4 font-semibold text-right">বকেয়া</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentOrders.map((row) => (
                  <tr key={`${row.kind}-${row.id}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono-num font-bold text-[#1E3A8A] dark:text-blue-400">
                      {row.refNo}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{row.kind}</td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                      {row.customerName}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-slate-500 dark:text-slate-400">
                      {formatDisplayDate(row.date)}
                    </td>
                    <td className="py-3 px-4 font-mono-num font-bold text-right text-slate-900 dark:text-white">
                      {formatTaka(row.total)}
                    </td>
                    <td
                      className={`py-3 px-4 font-mono-num font-semibold text-right ${
                        row.due > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {row.due > 0 ? formatTaka(row.due) : 'পরিশোধিত'}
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
