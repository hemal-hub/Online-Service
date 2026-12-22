import React from 'react';
import { ActiveWorkspace, ThemeMode } from '../types';
import {
  Archive,
  BarChart3,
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
  prompts: 'প্রফেশনাল Prompts লাইব্রেরি',
  'chat-admin': 'এডমিনের সাথে সরাসরি কথা (Chat)',
  archive: 'সংরক্ষিত ডকুমেন্ট আর্কাইভ',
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
    <div className="h-full flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between gap-2.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-2.5 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] rounded-lg p-1"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1E3A8A] to-[#2563EB] text-white flex items-center justify-center shadow-sm shrink-0">
            <Briefcase className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-[#0B162C] dark:text-white truncate">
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
                const showUnread = item.id === 'chat-admin' && unreadAdminChatCount > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full px-3 py-2 rounded-lg text-[13px] font-semibold flex items-center justify-between gap-2 transition-colors ${
                      isActive
                        ? 'bg-[#EFF6FF] dark:bg-blue-950/60 text-[#1E3A8A] dark:text-blue-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive
                            ? 'text-[#1E3A8A] dark:text-blue-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {showUnread ? (
                      <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold font-mono-num leading-none shrink-0">
                        {unreadAdminChatCount}
                      </span>
                    ) : isActive ? (
                      <ChevronRight className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-blue-400 shrink-0" />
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
            <div className="w-9 h-9 rounded-full bg-[#1E3A8A] text-white text-xs font-bold flex items-center justify-center shrink-0">
              {(userName || brandName || 'H').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {userName || brandName}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              সক্রিয় অ্যাকাউন্ট
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            title={themeMode === 'dark' ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
          >
            {themeMode === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>লাইট</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#1E3A8A]" />
                <span>ডার্ক</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="px-2.5 py-2 rounded-lg bg-[#0B162C] dark:bg-slate-800 hover:bg-[#162849] dark:hover:bg-rose-950/80 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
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
    <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="সাইডবার মেনু খুলুন"
          className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
        >
          <Menu className="w-4.5 h-4.5" />
        </button>

        <div className="min-w-0">
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500 truncate">
            <span>{brandName}</span>
            <span>/</span>
            <span className="text-[#1E3A8A] dark:text-blue-400 font-semibold">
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
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            title={themeMode === 'dark' ? 'লাইট মোড' : 'ডার্ক মোড'}
          >
            {themeMode === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-[#1E3A8A]" />
            )}
          </button>
        )}

        {activeWorkspace !== 'pos' && (
          <button
            type="button"
            onClick={onQuickCreateInvoice}
            className="px-3 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">নতুন ইনভয়েস</span>
            <span className="sm:hidden">ইনভয়েস</span>
          </button>
        )}
      </div>
    </header>
  );
};
