import React, { useMemo, useState } from 'react';
import {
  ActiveWorkspace,
  CustomerRecord,
  DailyLedgerEntry,
  DueLedgerEntry,
  ExpenseRecord,
  InventoryItem,
  PosInvoice,
  PremiumVoucher,
  PrintScanOrder,
} from '../types';
import { computeBusinessDashboardMetrics } from '../utils/businessLogic';
import { formatDisplayDate, formatTaka } from '../utils/documentLogic';
import { isWorkspaceVisible } from '../utils/featureVisibilityLogic';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  FileSpreadsheet,
  HandCoins,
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
  dailyLedger?: DailyLedgerEntry[];
  dueLedger?: DueLedgerEntry[];
  hiddenWorkspaces?: ActiveWorkspace[];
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
  dailyLedger = [],
  dueLedger = [],
  hiddenWorkspaces = [],
  onNavigateWorkspace,
}) => {
  const canSee = (ws: ActiveWorkspace) => isWorkspaceVisible(ws, hiddenWorkspaces);
  const [chartWindow, setChartWindow] = useState<'7d' | '6m'>('7d');

  const metrics = useMemo(
    () =>
      computeBusinessDashboardMetrics(
        vouchers,
        invoices,
        customers,
        inventory,
        expenses,
        printOrders,
        undefined,
        dailyLedger,
        dueLedger
      ),
    [vouchers, invoices, customers, inventory, expenses, printOrders, dailyLedger, dueLedger]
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
    <div className="panel-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header Banner Card */}
      <div className="relative overflow-hidden cyber-glass-strong cyber-hairline-top text-[#f2fbff] rounded-2xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div
          aria-hidden="true"
          className="hero-orb pointer-events-none absolute -top-20 -right-14 w-64 h-64 rounded-full bg-[#2bf2b6]/18 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="hero-orb-delay pointer-events-none absolute -bottom-24 left-1/4 w-72 h-72 rounded-full bg-[#34e7ff]/14 blur-3xl"
        />
        <div className="relative space-y-1.5">
          <p className="font-mono text-[10.5px] font-semibold text-[#8ff7c8] uppercase tracking-[0.16em]">
            বিজনেস ওভারভিউ ও অপারেশন
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#f4fdff]">
            {shopName || 'Hemal Online Service'}
          </h2>
          <p className="text-xs sm:text-sm text-[#c8e6ea]/78 max-w-xl">
            আজকের বিক্রয়, মাসিক আয়-ব্যয়, বকেয়া হিসাব এবং স্টক অবস্থা এক নজরে দেখুন।
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-3 shrink-0">
          {canSee('daily-income') && (
            <button
              type="button"
              onClick={() => onNavigateWorkspace('daily-income')}
              className="cyber-cta group px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Wallet className="w-4 h-4 transition-transform duration-200 group-hover:scale-110" />
              দৈনিক হিসাব
            </button>
          )}
          {canSee('due-ledger') && (
            <button
              type="button"
              onClick={() => onNavigateWorkspace('due-ledger')}
              className="cyber-ghost group px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <HandCoins className="w-4 h-4 text-rose-400 transition-transform duration-200 group-hover:scale-110" />
              বাকির খাতা
            </button>
          )}
          {canSee('pos') && (
            <button
              type="button"
              onClick={() => onNavigateWorkspace('pos')}
              className={`${canSee('daily-income') ? 'cyber-ghost' : 'cyber-cta'} group px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer`}
            >
              <Plus className="w-4 h-4 transition-transform duration-200 group-hover:rotate-90" />
              নতুন POS ইনভয়েস
            </button>
          )}
          {canSee('voucher') && (
            <button
              type="button"
              onClick={() => onNavigateWorkspace('voucher')}
              className="cyber-ghost group px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Receipt className="w-4 h-4 text-[#8dff5e] transition-transform duration-200 group-hover:-rotate-6" />
              ভাউচার স্টুডিও
            </button>
          )}
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="card-interactive relative overflow-hidden bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#8dff5e] via-[#2bf2b6] to-transparent" />
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-semibold text-slate-500 dark:text-[#9dc7c9]">
              আজকের বিক্রয় (Daily Sales)
            </div>
            <div className="text-2xl font-extrabold font-mono-num text-[#062022] dark:text-[#f4fdff]">
              {formatTaka(metrics.todaySales)}
            </div>
            <div className="text-[11px] text-emerald-700 dark:text-[#74f7b6] font-semibold font-mono-num">
              আদায়: {formatTaka(metrics.todayCollected)} · খরচ: {formatTaka(metrics.todayExpenses)}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#2bf2b6]/15 border border-[#2bf2b6]/35 text-emerald-700 dark:text-[#8dff5e] flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="card-interactive relative overflow-hidden bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#34e7ff] via-[#2bf2b6] to-transparent" />
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-semibold text-slate-500 dark:text-[#9dc7c9]">
              মাসিক বিক্রয় (Monthly Sales)
            </div>
            <div className="text-2xl font-extrabold font-mono-num text-[#062022] dark:text-[#f4fdff]">
              {formatTaka(metrics.monthlySales)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-[#9dc7c9]/75 font-medium font-mono-num">
              মাসিক খরচ: {formatTaka(metrics.monthlyExpenses)}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#34e7ff]/15 border border-[#34e7ff]/35 text-cyan-700 dark:text-[#7cecff] flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
        </div>

        <div className="card-interactive relative overflow-hidden bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#c4ff64] via-[#2bf2b6] to-transparent" />
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-semibold text-slate-500 dark:text-[#9dc7c9]">
              মোট অর্ডার ও গ্রাহক
            </div>
            <div className="text-2xl font-extrabold font-mono-num text-[#062022] dark:text-[#f4fdff]">
              {metrics.totalOrders} অর্ডার
            </div>
            <div className="text-[11px] text-slate-500 dark:text-[#9dc7c9]/75 font-medium font-mono-num">
              মোট গ্রাহক: {metrics.totalCustomers} জন
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#c4ff64]/15 border border-[#c4ff64]/35 text-lime-700 dark:text-[#d2ff82] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="card-interactive relative overflow-hidden bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl p-5 flex items-start justify-between gap-3">
          <div
            className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
              metrics.monthlyProfit >= 0
                ? 'bg-gradient-to-r from-[#2bf2b6] via-[#8dff5e] to-transparent'
                : 'bg-gradient-to-r from-rose-500 via-pink-500 to-transparent'
            }`}
          />
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-semibold text-slate-500 dark:text-[#9dc7c9]">
              মাসিক নিট লাভ ও বকেয়া
            </div>
            <div
              className={`text-2xl font-extrabold font-mono-num ${
                metrics.monthlyProfit >= 0
                  ? 'text-emerald-700 dark:text-[#8dff5e]'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatTaka(metrics.monthlyProfit)}
            </div>
            <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold font-mono-num">
              মোট বকেয়া পাওনা: {formatTaka(metrics.totalDueOutstanding)}
            </div>
          </div>
          <div
            className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
              metrics.monthlyProfit >= 0
                ? 'bg-[#2bf2b6]/15 border-[#2bf2b6]/35 text-emerald-700 dark:text-[#74f7b6]'
                : 'bg-rose-500/15 border-rose-500/35 text-rose-600 dark:text-rose-300'
            }`}
          >
            <Wallet className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Analytics Chart + Alerts / Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Income vs Expense SVG Bar Chart */}
        <div className="lg:col-span-8 bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl p-5 space-y-5 shadow-xs dark:backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-[#f2fbff]">
                আয় ও ব্যয় বিশ্লেষণ চার্ট (Revenue vs Expense)
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#9cb6c0] mt-0.5">
                মিন্ট-লাইম বার: মোট বিক্রয় · রোজ বার: পরিচালনা খরচ
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 dark:border-[#8cffd4]/18 p-1 bg-slate-100/80 dark:bg-[#020a0e]/80 gap-1">
              <button
                type="button"
                onClick={() => setChartWindow('7d')}
                className={`btn-anim-soft px-3 py-1.5 rounded-lg text-xs font-bold ${
                  chartWindow === '7d'
                    ? 'bg-gradient-to-r from-[#c4ff64] via-[#75fc8c] to-[#2df1bd] text-[#03150c] shadow-sm'
                    : 'text-slate-600 dark:text-[#9cb6c0] hover:text-slate-900 dark:hover:text-[#f2fbff]'
                }`}
              >
                গত ৭ দিন
              </button>
              <button
                type="button"
                onClick={() => setChartWindow('6m')}
                className={`btn-anim-soft px-3 py-1.5 rounded-lg text-xs font-bold ${
                  chartWindow === '6m'
                    ? 'bg-gradient-to-r from-[#75fc8c] via-[#2bf2b6] to-[#34e7ff] text-[#03150c] shadow-sm'
                    : 'text-slate-600 dark:text-[#9cb6c0] hover:text-slate-900 dark:hover:text-[#f2fbff]'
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
                key={chartWindow}
                viewBox={`0 0 ${series.length * 86} 210`}
                className="w-full h-52"
                role="img"
                aria-label="আয় ও ব্যয় তুলনামূলক চার্ট"
              >
                <defs>
                  <linearGradient id="dash-inc-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#c4ff64" />
                    <stop offset="55%" stopColor="#2bf2b6" />
                    <stop offset="100%" stopColor="#34e7ff" />
                  </linearGradient>
                  <linearGradient id="dash-exp-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fb7185" />
                    <stop offset="100%" stopColor="#e11d48" />
                  </linearGradient>
                </defs>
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
                      className="text-slate-200 dark:text-[#8cffd4]/12"
                      strokeDasharray="3 3"
                    />
                  );
                })}

                {series.map((point, idx) => {
                  const xBase = idx * 86 + 18;
                  const incHeight = Math.max(6, Math.round((point.income / maxVal) * 140));
                  const expHeight = Math.max(
                    point.expense > 0 ? 6 : 0,
                    Math.round((point.expense / maxVal) * 140)
                  );
                  return (
                    <g key={point.date} className="group">
                      <rect
                        x={xBase}
                        y={172 - incHeight}
                        width="22"
                        height={incHeight}
                        rx="6"
                        fill="url(#dash-inc-grad)"
                        className="chart-bar-anim transition-opacity duration-200 hover:opacity-85 cursor-pointer"
                        style={{ animationDelay: `${idx * 45}ms` }}
                      >
                        <title>{`${point.label}: আয় ${formatTaka(point.income)}`}</title>
                      </rect>
                      {expHeight > 0 && (
                        <rect
                          x={xBase + 26}
                          y={172 - expHeight}
                          width="22"
                          height={expHeight}
                          rx="6"
                          fill="url(#dash-exp-grad)"
                          className="chart-bar-anim transition-opacity duration-200 hover:opacity-85 cursor-pointer"
                          style={{ animationDelay: `${idx * 45 + 60}ms` }}
                        >
                          <title>{`${point.label}: ব্যয় ${formatTaka(point.expense)}`}</title>
                        </rect>
                      )}
                      <text
                        x={xBase + 23}
                        y="194"
                        textAnchor="middle"
                        className="fill-slate-500 dark:fill-[#7d97a1] text-[11px] font-semibold"
                      >
                        {point.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-[#8cffd4]/12 text-xs">
            <div className="p-3.5 rounded-xl bg-blue-50/80 dark:bg-[#34e7ff]/10 border border-blue-100 dark:border-[#34e7ff]/24">
              <div className="text-blue-700/80 dark:text-[#9cb6c0] font-medium">মাসিক মোট আয়</div>
              <div className="font-extrabold font-mono-num text-sm text-blue-700 dark:text-[#34e7ff] mt-0.5">
                {formatTaka(metrics.monthlySales)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50/80 dark:bg-[#2bf2b6]/10 border border-emerald-100 dark:border-[#2bf2b6]/24">
              <div className="text-emerald-700/80 dark:text-[#9cb6c0] font-medium">মাসিক আদায়কৃত টাকা</div>
              <div className="font-extrabold font-mono-num text-sm text-emerald-700 dark:text-[#8dff5e] mt-0.5">
                {formatTaka(metrics.monthlyCollected)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-rose-50/80 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-400/24 col-span-2 sm:col-span-1">
              <div className="text-rose-700/80 dark:text-rose-300/90 font-medium flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400" />
                মাসিক খরচ
              </div>
              <div className="font-extrabold font-mono-num text-sm text-rose-600 dark:text-rose-300 mt-0.5">
                {formatTaka(metrics.monthlyExpenses)}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Low Stock Alerts & Quick Shortcuts */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl p-5 space-y-3 shadow-xs dark:backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-[#f2fbff] flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-400/15 text-amber-600 dark:text-amber-300 flex items-center justify-center border border-transparent dark:border-amber-400/25">
                  <AlertTriangle className="w-4 h-4" />
                </span>
                লো-স্টক সতর্কতা ({metrics.lowStockCount})
              </h3>
              {canSee('inventory') && (
                <button
                  type="button"
                  onClick={() => onNavigateWorkspace('inventory')}
                  className="btn-anim-soft group text-xs font-bold text-indigo-600 dark:text-[#2bf2b6] hover:text-indigo-800 dark:hover:text-[#8dff5e] flex items-center gap-0.5 px-2 py-1 rounded-lg hover:bg-indigo-50 dark:hover:bg-[#2bf2b6]/10"
                >
                  স্টক দেখুন
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
              )}
            </div>

            {metrics.lowStockItems.length === 0 ? (
              <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-[#2bf2b6]/8 border border-emerald-100 dark:border-[#2bf2b6]/22 text-xs font-medium text-emerald-800 dark:text-[#9ef8d8]">
                বর্তমানে কোনো পণ্যের স্টক বিপদসীমার নিচে নেই।
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#8cffd4]/10">
                {metrics.lowStockItems.slice(0, 4).map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-[#f2fbff] truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-[#7d97a1]">
                        সতর্কতা সীমা: {item.minStockAlert} {item.unit}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold font-mono-num shrink-0 border border-transparent dark:border-rose-400/25">
                      {item.stockQty} {item.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {(canSee('pos') || canSee('customers') || canSee('inventory') || canSee('digital-tools')) && (
            <div className="bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl p-5 space-y-3 shadow-xs dark:backdrop-blur-md">
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-[#f2fbff]">দ্রুত শর্টকাট</h3>
              <div className="grid grid-cols-2 gap-3">
                {canSee('pos') && (
                  <button
                    type="button"
                    onClick={() => onNavigateWorkspace('pos')}
                    className="card-interactive group p-3.5 rounded-xl border border-blue-100 dark:border-[#34e7ff]/22 bg-gradient-to-br from-blue-50/90 to-indigo-50/60 dark:from-[#34e7ff]/10 dark:to-[#07141a]/80 hover:border-blue-400 dark:hover:border-[#34e7ff]/55 text-left"
                  >
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#34e7ff] to-[#2bf2b6] text-[#03150c] flex items-center justify-center mb-2 shadow-sm transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3">
                      <FileSpreadsheet className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-[#f2fbff]">POS বিল তৈরি</div>
                  </button>
                )}
                {canSee('customers') && (
                  <button
                    type="button"
                    onClick={() => onNavigateWorkspace('customers')}
                    className="card-interactive group p-3.5 rounded-xl border border-emerald-100 dark:border-[#2bf2b6]/22 bg-gradient-to-br from-emerald-50/90 to-teal-50/60 dark:from-[#2bf2b6]/10 dark:to-[#07141a]/80 hover:border-emerald-400 dark:hover:border-[#2bf2b6]/55 text-left"
                  >
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#c4ff64] to-[#2bf2b6] text-[#03150c] flex items-center justify-center mb-2 shadow-sm transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3">
                      <Users className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-[#f2fbff]">গ্রাহক ও বকেয়া</div>
                  </button>
                )}
                {canSee('inventory') && (
                  <button
                    type="button"
                    onClick={() => onNavigateWorkspace('inventory')}
                    className="card-interactive group p-3.5 rounded-xl border border-amber-100 dark:border-[#8dff5e]/22 bg-gradient-to-br from-amber-50/90 to-orange-50/60 dark:from-[#8dff5e]/10 dark:to-[#07141a]/80 hover:border-amber-400 dark:hover:border-[#8dff5e]/55 text-left"
                  >
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#8dff5e] to-[#2df1bd] text-[#03150c] flex items-center justify-center mb-2 shadow-sm transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3">
                      <Package className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-[#f2fbff]">স্টক ও পণ্য</div>
                  </button>
                )}
                {canSee('digital-tools') && (
                  <button
                    type="button"
                    onClick={() => onNavigateWorkspace('digital-tools')}
                    className="card-interactive group p-3.5 rounded-xl border border-violet-100 dark:border-[#34e7ff]/22 bg-gradient-to-br from-violet-50/90 to-fuchsia-50/60 dark:from-[#2bf2b6]/10 dark:to-[#34e7ff]/8 hover:border-violet-400 dark:hover:border-[#2bf2b6]/55 text-left"
                  >
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#2bf2b6] to-[#34e7ff] text-[#03150c] flex items-center justify-center mb-2 shadow-sm transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3">
                      <BarChart3 className="w-4 h-4" />
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-[#f2fbff]">PDF ও ইমেজ টুল</div>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="bg-white dark:bg-[#07141a]/90 border border-slate-200/80 dark:border-[#8cffd4]/16 rounded-2xl overflow-hidden shadow-xs dark:backdrop-blur-md">
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-[#8cffd4]/14 flex items-center justify-between gap-3 bg-gradient-to-r from-slate-50/80 via-white to-blue-50/40 dark:from-[#040e14]/90 dark:via-[#07141a]/90 dark:to-[#072026]/80">
          <h3 className="text-sm font-bold text-[#0B162C] dark:text-[#f2fbff]">
            সাম্প্রতিক লেনদেন ও অর্ডার
          </h3>
          {canSee('reports') && (
            <button
              type="button"
              onClick={() => onNavigateWorkspace('reports')}
              className="btn-anim-soft text-xs font-bold text-indigo-600 dark:text-[#2bf2b6] hover:bg-indigo-50 dark:hover:bg-[#2bf2b6]/10 px-2.5 py-1 rounded-lg"
            >
              সম্পূর্ণ রিপোর্ট দেখুন
            </button>
          )}
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-[#7d97a1]">
            এখনো কোনো ইনভয়েস বা ভাউচার তৈরি হয়নি। সারাদিনের মোট ইনকাম ও খরচ যোগ করতে “দৈনিক ইনকাম” বাটনে ক্লিক করুন অথবা “নতুন POS ইনভয়েস” তৈরি করুন।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 dark:bg-[#040e14]/80 text-slate-500 dark:text-[#7d97a1] border-b border-slate-200 dark:border-[#8cffd4]/12">
                  <th className="py-3 px-4 font-semibold">নম্বর</th>
                  <th className="py-3 px-4 font-semibold">ধরন</th>
                  <th className="py-3 px-4 font-semibold">গ্রাহক</th>
                  <th className="py-3 px-4 font-semibold">তারিখ</th>
                  <th className="py-3 px-4 font-semibold text-right">মোট বিল</th>
                  <th className="py-3 px-4 font-semibold text-right">বকেয়া</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#8cffd4]/10">
                {recentOrders.map((row) => (
                  <tr
                    key={`${row.kind}-${row.id}`}
                    className="transition-colors hover:bg-indigo-50/50 dark:hover:bg-[#2bf2b6]/6"
                  >
                    <td className="py-3 px-4 font-mono-num font-bold text-indigo-600 dark:text-[#34e7ff]">
                      {row.refNo}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-[#9cb6c0]">{row.kind}</td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-[#f2fbff]">
                      {row.customerName}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-slate-500 dark:text-[#7d97a1]">
                      {formatDisplayDate(row.date)}
                    </td>
                    <td className="py-3 px-4 font-mono-num font-bold text-right text-slate-900 dark:text-[#f2fbff]">
                      {formatTaka(row.total)}
                    </td>
                    <td
                      className={`py-3 px-4 font-mono-num font-semibold text-right ${
                        row.due > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-700 dark:text-[#8dff5e]'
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
