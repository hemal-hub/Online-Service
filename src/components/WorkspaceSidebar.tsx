import React from 'react';
import { ActiveWorkspace, ThemeMode } from '../types';
import { isWorkspaceVisible } from '../utils/featureVisibilityLogic';
import {
  Archive,
  BarChart3,
  BookOpenCheck,
  Briefcase,
  Building2,
  CalendarClock,
  ChevronRight,
  ClipboardList,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  HandCoins,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Package,
  Palette,
  Plus,
  Receipt,
  Sparkles,
  Sun,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { HemalHexLogo } from './HemalHexLogo';

interface WorkspaceSidebarProps {
  brandName: string;
  userName: string;
  userPhotoUrl?: string;
  activeWorkspace: ActiveWorkspace;
  hiddenWorkspaces?: ActiveWorkspace[];
  unreadAdminChatCount?: number;
  themeMode: ThemeMode;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectWorkspace: (ws: ActiveWorkspace) => void;
  onToggleTheme: () => void;
  onSignOut: () => void;
}

interface SidebarGroup {
  title: string;
  items: Array<{
    id: ActiveWorkspace;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

export const SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    title: 'ব্যবসা ও অপারেশন',
    items: [
      { id: 'dashboard', label: 'বিজনেস ড্যাশবোর্ড', icon: LayoutDashboard },
      { id: 'daily-income', label: 'দৈনিক ইনকাম', icon: Wallet },
      { id: 'due-ledger', label: 'বাকির খাতা', icon: HandCoins },
      { id: 'pos', label: 'POS ও ইনভয়েস', icon: FileSpreadsheet },
      { id: 'customers', label: 'গ্রাহক ব্যবস্থাপনা', icon: Users },
      { id: 'inventory', label: 'ইনভেন্টরি ও স্টক', icon: Package },
      { id: 'reports', label: 'বিজনেস রিপোর্ট', icon: BarChart3 },
    ],
  },
  {
    title: 'ডিজাইন ও সার্ভিস স্টুডিও',
    items: [
      { id: 'voucher', label: 'প্রিমিয়াম ভাউচার', icon: Receipt },
      { id: 'cv-1page', label: 'এক পাতার সিভি', icon: FileText },
      { id: 'cv-2page', label: 'দুই পাতার সিভি', icon: FileCheck2 },
      { id: 'institutional', label: 'প্রাতিষ্ঠানিক কাজ', icon: Building2 },
      { id: 'digital-tools', label: 'ডিজিটাল সার্ভিস টুলস', icon: Wrench },
      { id: 'date-maker', label: 'Date Maker', icon: CalendarClock },
      { id: 'poster-maker', label: 'Poster Making', icon: Palette },
      { id: 'result-sheet', label: 'রেজাল্ট শিট', icon: ClipboardList },
      { id: 'madrasa-work', label: 'মাদ্রাসার কাজ', icon: BookOpenCheck },
    ],
  },
  {
    title: 'সাহায্য ও আর্কাইভ',
    items: [
      { id: 'prompts', label: 'Prompts লাইব্রেরি', icon: Sparkles },
      { id: 'chat-admin', label: 'Chat With Admin', icon: MessageSquare },
      { id: 'archive', label: 'সংরক্ষিত তালিকা', icon: Archive },
    ],
  },
];

export const WORKSPACE_LABELS: Record<ActiveWorkspace, string> = {
  dashboard: 'বিজনেস ড্যাশবোর্ড',
  'daily-income': 'দৈনিক ইনকাম ও খরচ হিসাব',
  'due-ledger': 'বাকির খাতা (বকেয়া ও আদায় হিসাব)',
  pos: 'POS ও ইনভয়েস ম্যানেজমেন্ট',
  customers: 'গ্রাহক ব্যবস্থাপনা',
  inventory: 'ইনভেন্টরি ও স্টক ম্যানেজমেন্ট',
  'digital-tools': 'ডিজিটাল সার্ভিস টুলস',
  reports: 'বিজনেস রিপোর্ট ও হিসাব',
  voucher: 'প্রিমিয়াম ভাউচার স্টুডিও',
  'cv-1page': 'এক পাতার প্রফেশনাল সিভি',
  'cv-2page': 'দুই পাতার প্রফেশনাল সিভি',
  institutional: 'প্রাতিষ্ঠানিক ডকুমেন্ট স্টুডিও',
  'date-maker': 'Date Maker (MFG / Exp)',
  'poster-maker': 'Poster Making স্টুডিও',
  'result-sheet': 'রেজাল্ট শিট মেকার (A4 Landscape ×২)',
  'madrasa-work': 'মাদ্রাসার কাজ — সাপ্তাহিক পরিক্ষার তালিকা',
  prompts: 'প্রফেশনাল Prompts লাইব্রেরি',
  'chat-admin': 'এডমিনের সাথে সরাসরি কথা (Chat)',
  archive: 'সংরক্ষিত ডকুমেন্ট আর্কাইভ',
};

const WORKSPACE_ACCENTS: Record<
  ActiveWorkspace,
  { badge: string; activeBg: string; activeText: string; chevron: string }
> = {
  dashboard: {
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-[#2bf2b6]/12 dark:text-[#74f7b6] dark:border dark:border-[#2bf2b6]/25',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  'daily-income': {
    badge: 'bg-lime-100 text-lime-700 dark:bg-[#8dff5e]/14 dark:text-[#b6ff8f] dark:border dark:border-[#8dff5e]/30',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  'due-ledger': {
    badge: 'bg-rose-100 text-rose-700 dark:bg-rose-500/16 dark:text-rose-300 dark:border dark:border-rose-400/30',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  pos: {
    badge: 'bg-cyan-100 text-cyan-700 dark:bg-[#34e7ff]/12 dark:text-[#7cecff] dark:border dark:border-[#34e7ff]/25',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  customers: {
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-[#8dff5e]/12 dark:text-[#b6ff8f] dark:border dark:border-[#8dff5e]/25',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  inventory: {
    badge: 'bg-teal-100 text-teal-700 dark:bg-[#2bf2b6]/12 dark:text-[#74f7b6] dark:border dark:border-[#2bf2b6]/25',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  reports: {
    badge: 'bg-cyan-100 text-cyan-700 dark:bg-[#34e7ff]/12 dark:text-[#7cecff] dark:border dark:border-[#34e7ff]/25',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  voucher: {
    badge: 'bg-lime-100 text-lime-700 dark:bg-[#c4ff64]/12 dark:text-[#d2ff82] dark:border dark:border-[#c4ff64]/25',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  'cv-1page': {
    badge: 'bg-cyan-100 text-cyan-700 dark:bg-[#34e7ff]/12 dark:text-[#7cecff] dark:border dark:border-[#34e7ff]/25',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  'cv-2page': {
    badge: 'bg-sky-100 text-sky-700 dark:bg-[#34e7ff]/12 dark:text-[#7cecff] dark:border dark:border-[#34e7ff]/25',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  institutional: {
    badge: 'bg-teal-100 text-teal-700 dark:bg-[#2bf2b6]/12 dark:text-[#74f7b6] dark:border dark:border-[#2bf2b6]/25',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  'digital-tools': {
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-[#8dff5e]/12 dark:text-[#a5ffb2] dark:border dark:border-[#8dff5e]/25',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  'date-maker': {
    badge: 'bg-lime-100 text-lime-700 dark:bg-[#c4ff64]/12 dark:text-[#d2ff82] dark:border dark:border-[#c4ff64]/25',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  'poster-maker': {
    badge: 'bg-cyan-100 text-cyan-700 dark:bg-[#34e7ff]/12 dark:text-[#7cecff] dark:border dark:border-[#34e7ff]/25',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  'result-sheet': {
    badge: 'bg-lime-100 text-lime-700 dark:bg-[#8dff5e]/12 dark:text-[#b6ff8f] dark:border dark:border-[#8dff5e]/25',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  'madrasa-work': {
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-[#2bf2b6]/14 dark:text-[#8ff7c8] dark:border dark:border-[#2bf2b6]/30',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  prompts: {
    badge: 'bg-teal-100 text-teal-700 dark:bg-[#34e7ff]/12 dark:text-[#7cecff] dark:border dark:border-[#34e7ff]/25',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  'chat-admin': {
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-[#2bf2b6]/12 dark:text-[#74f7b6] dark:border dark:border-[#2bf2b6]/25',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
  archive: {
    badge: 'bg-slate-200/80 text-slate-600 dark:bg-white/6 dark:text-[#b6d8dc] dark:border dark:border-white/12',
    activeBg: 'cyber-cta font-bold',
    activeText: 'text-[#03150c]',
    chevron: 'text-[#03150c]/80',
  },
};

export const WorkspaceSidebar: React.FC<WorkspaceSidebarProps> = ({
  brandName,
  userName,
  userPhotoUrl,
  activeWorkspace,
  hiddenWorkspaces = [],
  unreadAdminChatCount = 0,
  themeMode,
  mobileOpen,
  onCloseMobile,
  onSelectWorkspace,
  onToggleTheme,
  onSignOut,
}) => {
  const visibleGroups = SIDEBAR_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => isWorkspaceVisible(item.id, hiddenWorkspaces)),
  })).filter((group) => group.items.length > 0);

  const handleSelect = (id: ActiveWorkspace) => {
    onSelectWorkspace(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="h-full flex flex-col bg-white/95 dark:bg-[#040d13]/92 backdrop-blur-2xl border-r border-slate-200/80 dark:border-[#8cffd4]/14 select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between gap-2.5 border-b border-slate-200/80 dark:border-[#8cffd4]/14 shrink-0 bg-gradient-to-r from-emerald-50/70 via-white to-cyan-50/60 dark:from-[#07161d] dark:via-[#040d13] dark:to-[#07191e]">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="group flex items-center gap-2.5 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2bf2b6] rounded-xl p-1 cursor-pointer"
        >
          <HemalHexLogo
            className="w-9 h-9 shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-6 drop-shadow-[0_0_10px_rgba(43,242,182,0.4)]"
            idSuffix="sidebar"
          />
          <div className="min-w-0">
            <div className="text-sm font-extrabold tracking-wide text-[#062022] dark:text-[#f4fdff] truncate">
              {brandName || 'HEMAL'}
            </div>
            <div className="font-mono text-[9.5px] tracking-[0.12em] uppercase text-emerald-700 dark:text-[#74f7b6]/80 truncate">
              DIGITAL STUDIO
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="মেনু বন্ধ করুন"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-[#9cd5d1] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav aria-label="প্রধান সাইডবার মেনু" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {visibleGroups.map((group) => (
          <div key={group.title}>
            <div className="px-3 mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-[#74f7b6]/55">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeWorkspace === item.id;
                const accent = WORKSPACE_ACCENTS[item.id];
                const showUnread = item.id === 'chat-admin' && unreadAdminChatCount > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`nav-btn-anim group w-full px-2.5 py-1.5 rounded-xl text-[13px] font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                      isActive
                        ? accent.activeBg
                        : 'text-slate-700 dark:text-[#d0e8eb]/80 hover:bg-emerald-50 dark:hover:bg-[#2bf2b6]/8 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                          isActive ? 'bg-[#03150c]/15 text-[#03150c]' : accent.badge
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {showUnread ? (
                      <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold font-mono-num leading-none shrink-0 shadow-sm">
                        {unreadAdminChatCount}
                      </span>
                    ) : isActive ? (
                      <ChevronRight
                        className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${accent.chevron}`}
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Profile & Controls */}
      <div className="p-3 border-t border-slate-200 dark:border-[#8cffd4]/14 space-y-2.5 shrink-0 bg-slate-50/70 dark:bg-[#02080d]/90">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          {userPhotoUrl ? (
            <img
              src={userPhotoUrl}
              alt={userName}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-[#8cffd4]/30 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#c4ff64] via-[#2bf2b6] to-[#34e7ff] text-[#03150c] text-xs font-extrabold flex items-center justify-center shrink-0 shadow-sm">
              {(userName || brandName || 'H').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-slate-900 dark:text-[#f2fbff] truncate">
              {userName || brandName}
            </div>
            <div className="text-[10.5px] text-emerald-700 dark:text-[#74f7b6] font-mono truncate">
              ACTIVE ACCOUNT
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="btn-anim-soft group px-2.5 py-2 rounded-xl border border-slate-200 dark:border-[#8cffd4]/20 bg-white dark:bg-[#08161c] text-slate-700 dark:text-[#d8f8ef] hover:border-emerald-400 dark:hover:border-[#2bf2b6]/50 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            title={themeMode === 'dark' ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
          >
            {themeMode === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[#c4ff64] transition-transform duration-300 group-hover:rotate-45" />
                <span>লাইট</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-emerald-700 transition-transform duration-300 group-hover:-rotate-12" />
                <span>ডার্ক</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="btn-anim btn-anim-rose px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>লগআউট</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Fixed Desktop Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 h-screen sticky top-0 z-30">
        {navContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full shadow-2xl z-10">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};

interface WorkspaceTopBarProps {
  activeWorkspace: ActiveWorkspace;
  brandName: string;
  themeMode: ThemeMode;
  enableDarkModeToggle?: boolean;
  showQuickInvoice?: boolean;
  onOpenMobileMenu: () => void;
  onToggleTheme: () => void;
  onQuickCreateInvoice: () => void;
}

export const WorkspaceTopBar: React.FC<WorkspaceTopBarProps> = ({
  activeWorkspace,
  brandName,
  themeMode,
  enableDarkModeToggle = true,
  showQuickInvoice = true,
  onOpenMobileMenu,
  onToggleTheme,
  onQuickCreateInvoice,
}) => {
  return (
    <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/90 dark:bg-[#040d13]/82 backdrop-blur-2xl border-b border-slate-200/80 dark:border-[#8cffd4]/14 px-4 sm:px-6 flex items-center justify-between gap-3">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-[#8dff5e]/0 via-[#2bf2b6]/65 to-[#34e7ff]/0"
      />
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="সাইডবার মেনু খুলুন"
          className="btn-anim-soft lg:hidden p-2 rounded-xl border border-slate-200 dark:border-[#8cffd4]/20 bg-white dark:bg-[#08161c] text-slate-700 dark:text-[#d8f8ef] shrink-0"
        >
          <Menu className="w-4.5 h-4.5" />
        </button>

        <div className="min-w-0">
          <div className="hidden sm:flex items-center gap-1.5 font-mono text-[10px] tracking-[0.08em] text-slate-400 dark:text-[#9dc7c9]/65 truncate">
            <span>{brandName}</span>
            <span>/</span>
            <span className="text-emerald-700 dark:text-[#74f7b6] font-semibold">
              {WORKSPACE_LABELS[activeWorkspace]}
            </span>
          </div>
          <h1 className="text-sm sm:text-base font-extrabold text-[#062022] dark:text-[#f4fdff] truncate">
            {WORKSPACE_LABELS[activeWorkspace]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {enableDarkModeToggle && (
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={themeMode === 'dark' ? 'লাইট মোড' : 'ডার্ক মোড'}
            className="btn-anim-soft group p-2 rounded-xl border border-slate-200 dark:border-[#8cffd4]/20 bg-white dark:bg-[#08161c] text-slate-700 dark:text-[#d8f8ef] hover:border-emerald-400 dark:hover:border-[#2bf2b6]/50 cursor-pointer"
            title={themeMode === 'dark' ? 'লাইট মোড' : 'ডার্ক মোড'}
          >
            {themeMode === 'dark' ? (
              <Sun className="w-4 h-4 text-[#c4ff64] transition-transform duration-300 group-hover:rotate-45" />
            ) : (
              <Moon className="w-4 h-4 text-emerald-700 transition-transform duration-300 group-hover:-rotate-12" />
            )}
          </button>
        )}

        {activeWorkspace !== 'pos' && showQuickInvoice && (
          <button
            type="button"
            onClick={onQuickCreateInvoice}
            className="cyber-cta group px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-90" />
            <span className="hidden sm:inline">নতুন ইনভয়েস</span>
            <span className="sm:hidden">ইনভয়েস</span>
          </button>
        )}
      </div>
    </header>
  );
};
