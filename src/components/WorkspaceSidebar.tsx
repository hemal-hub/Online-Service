import React from 'react';
import { ActiveWorkspace, ThemeMode } from '../types';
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
  Wrench,
  X,
} from 'lucide-react';

interface WorkspaceSidebarProps {
  brandName: string;
  userName: string;
  userPhotoUrl?: string;
  activeWorkspace: ActiveWorkspace;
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
    badge: 'bg-blue-100 text-blue-600 dark:bg-blue-950/70 dark:text-blue-300',
    activeBg: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/25',
    activeText: 'text-white',
    chevron: 'text-blue-100',
  },
  pos: {
    badge: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-300',
    activeBg: 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/25',
    activeText: 'text-white',
    chevron: 'text-indigo-100',
  },
  customers: {
    badge: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300',
    activeBg: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/25',
    activeText: 'text-white',
    chevron: 'text-emerald-100',
  },
  inventory: {
    badge: 'bg-amber-100 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300',
    activeBg: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25',
    activeText: 'text-white',
    chevron: 'text-amber-100',
  },
  reports: {
    badge: 'bg-rose-100 text-rose-600 dark:bg-rose-950/70 dark:text-rose-300',
    activeBg: 'bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-md shadow-rose-600/25',
    activeText: 'text-white',
    chevron: 'text-rose-100',
  },
  voucher: {
    badge: 'bg-pink-100 text-pink-600 dark:bg-pink-950/70 dark:text-pink-300',
    activeBg: 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-md shadow-pink-600/25',
    activeText: 'text-white',
    chevron: 'text-pink-100',
  },
  'cv-1page': {
    badge: 'bg-cyan-100 text-cyan-600 dark:bg-cyan-950/70 dark:text-cyan-300',
    activeBg: 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-600/25',
    activeText: 'text-white',
    chevron: 'text-cyan-100',
  },
  'cv-2page': {
    badge: 'bg-sky-100 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300',
    activeBg: 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-md shadow-sky-600/25',
    activeText: 'text-white',
    chevron: 'text-sky-100',
  },
  institutional: {
    badge: 'bg-teal-100 text-teal-600 dark:bg-teal-950/70 dark:text-teal-300',
    activeBg: 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-md shadow-teal-600/25',
    activeText: 'text-white',
    chevron: 'text-teal-100',
  },
  'digital-tools': {
    badge: 'bg-violet-100 text-violet-600 dark:bg-violet-950/70 dark:text-violet-300',
    activeBg: 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-600/25',
    activeText: 'text-white',
    chevron: 'text-violet-100',
  },
  'date-maker': {
    badge: 'bg-orange-100 text-orange-600 dark:bg-orange-950/70 dark:text-orange-300',
    activeBg: 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25',
    activeText: 'text-white',
    chevron: 'text-orange-100',
  },
  'poster-maker': {
    badge: 'bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-950/70 dark:text-fuchsia-300',
    activeBg: 'bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white shadow-md shadow-fuchsia-600/25',
    activeText: 'text-white',
    chevron: 'text-fuchsia-100',
  },
  'result-sheet': {
    badge: 'bg-lime-100 text-lime-700 dark:bg-lime-950/70 dark:text-lime-300',
    activeBg: 'bg-gradient-to-r from-emerald-600 to-lime-600 text-white shadow-md shadow-emerald-600/25',
    activeText: 'text-white',
    chevron: 'text-lime-100',
  },
  'madrasa-work': {
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
    activeBg: 'bg-gradient-to-r from-[#065F46] to-teal-600 text-white shadow-md shadow-emerald-700/30',
    activeText: 'text-white',
    chevron: 'text-emerald-100',
  },
  prompts: {
    badge: 'bg-purple-100 text-purple-600 dark:bg-purple-950/70 dark:text-purple-300',
    activeBg: 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/25',
    activeText: 'text-white',
    chevron: 'text-purple-100',
  },
  'chat-admin': {
    badge: 'bg-blue-100 text-blue-600 dark:bg-blue-950/70 dark:text-blue-300',
    activeBg: 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-600/25',
    activeText: 'text-white',
    chevron: 'text-blue-100',
  },
  archive: {
    badge: 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    activeBg: 'bg-gradient-to-r from-slate-700 to-slate-900 dark:from-slate-600 dark:to-slate-700 text-white shadow-md shadow-slate-700/25',
    activeText: 'text-white',
    chevron: 'text-slate-200',
  },
};

export const WorkspaceSidebar: React.FC<WorkspaceSidebarProps> = ({
  brandName,
  userName,
  userPhotoUrl,
  activeWorkspace,
  unreadAdminChatCount = 0,
  themeMode,
  mobileOpen,
  onCloseMobile,
  onSelectWorkspace,
  onToggleTheme,
  onSignOut,
}) => {
  const handleSelect = (id: ActiveWorkspace) => {
    onSelectWorkspace(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="h-full flex flex-col bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-r border-slate-200/80 dark:border-slate-800 select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between gap-2.5 border-b border-slate-200/80 dark:border-slate-800 shrink-0 bg-gradient-to-r from-blue-50/60 via-white to-violet-50/60 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/40">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="group flex items-center gap-2.5 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl p-1"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/30 shrink-0 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
            <Briefcase className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold bg-gradient-to-r from-[#0B162C] via-indigo-900 to-violet-800 dark:from-white dark:via-blue-100 dark:to-violet-200 bg-clip-text text-transparent truncate">
              {brandName || 'Hemal Online Service'}
            </div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              ডিজিটাল বিজনেস ও সার্ভিস সুইট
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="মেনু বন্ধ করুন"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav aria-label="প্রধান সাইডবার মেনু" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {SIDEBAR_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="px-3 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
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
                    className={`nav-btn-anim group w-full px-2.5 py-1.5 rounded-xl text-[13px] font-semibold flex items-center justify-between gap-2 ${
                      isActive
                        ? accent.activeBg
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/90 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3 ${
                          isActive ? 'bg-white/20 text-white' : accent.badge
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
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0 bg-slate-50/70 dark:bg-slate-900/80">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          {userPhotoUrl ? (
            <img
              src={userPhotoUrl}
              alt={userName}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm">
              {(userName || brandName || 'H').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {userName || brandName}
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
              সক্রিয় অ্যাকাউন্ট
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="btn-anim-soft group px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-600 text-xs font-semibold flex items-center justify-center gap-1.5"
            title={themeMode === 'dark' ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
          >
            {themeMode === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400 transition-transform duration-300 group-hover:rotate-45" />
                <span>লাইট</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-indigo-600 transition-transform duration-300 group-hover:-rotate-12" />
                <span>ডার্ক</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="btn-anim btn-anim-rose px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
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
  onOpenMobileMenu: () => void;
  onToggleTheme: () => void;
  onQuickCreateInvoice: () => void;
}

export const WorkspaceTopBar: React.FC<WorkspaceTopBarProps> = ({
  activeWorkspace,
  brandName,
  themeMode,
  enableDarkModeToggle = true,
  onOpenMobileMenu,
  onToggleTheme,
  onQuickCreateInvoice,
}) => {
  return (
    <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-blue-500/70 via-violet-500/70 to-emerald-500/70"
      />
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="সাইডবার মেনু খুলুন"
          className="btn-anim-soft lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400 shrink-0"
        >
          <Menu className="w-4.5 h-4.5" />
        </button>

        <div className="min-w-0">
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500 truncate">
            <span>{brandName}</span>
            <span>/</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
              {WORKSPACE_LABELS[activeWorkspace]}
            </span>
          </div>
          <h1 className="text-sm sm:text-base font-extrabold text-[#0B162C] dark:text-white truncate">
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
            className="btn-anim-soft group p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400 dark:hover:border-amber-400"
            title={themeMode === 'dark' ? 'লাইট মোড' : 'ডার্ক মোড'}
          >
            {themeMode === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400 transition-transform duration-300 group-hover:rotate-45" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-600 transition-transform duration-300 group-hover:-rotate-12" />
            )}
          </button>
        )}

        {activeWorkspace !== 'pos' && (
          <button
            type="button"
            onClick={onQuickCreateInvoice}
            className="btn-anim btn-anim-primary group px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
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
