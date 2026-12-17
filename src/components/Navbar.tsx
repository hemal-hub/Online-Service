import React from 'react';
import { ActiveWorkspace } from '../types';
import { LogOut } from 'lucide-react';

interface NavbarProps {
  brandName: string;
  userPhotoUrl?: string;
  activeWorkspace: ActiveWorkspace;
  unreadAdminChatCount?: number;
  onSelectWorkspace: (ws: ActiveWorkspace) => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveWorkspace; label: string }> = [
  { id: 'voucher', label: 'প্রিমিয়াম ভাউচার' },
  { id: 'cv-1page', label: 'এক পাতার সিভি' },
  { id: 'cv-2page', label: 'দুই পাতার সিভি' },
  { id: 'institutional', label: 'প্রাতিষ্ঠানিক কাজ' },
  { id: 'date-maker', label: 'Date Maker' },
  { id: 'prompts', label: 'Prompts' },
  { id: 'chat-admin', label: 'Chat With Admin' },
  { id: 'archive', label: 'সংরক্ষিত তালিকা' },
];

export const Navbar: React.FC<NavbarProps> = ({
  brandName,
  userPhotoUrl,
  activeWorkspace,
  unreadAdminChatCount = 0,
  onSelectWorkspace,
  onSignOut,
}) => {
  return (
    <header className="no-print sticky top-0 z-40 h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-6">
      {/* Zone 1: Single-line Brand Wordmark */}
      <button
        type="button"
        onClick={() => onSelectWorkspace('voucher')}
        className="text-lg font-extrabold tracking-tight text-[#0B162C] whitespace-nowrap shrink-0 max-w-[250px] truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] rounded"
        title={brandName}
      >
        {brandName}
      </button>

      {/* Zone 2: Clean Single-Line Text Navigation */}
      <nav
        aria-label="প্রধান মেনু"
        className="flex items-center gap-4 overflow-x-auto no-scrollbar"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeWorkspace === item.id;
          const showUnread = item.id === 'chat-admin' && unreadAdminChatCount > 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectWorkspace(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`h-16 flex items-center gap-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                isActive
                  ? 'border-[#1E3A8A] text-[#1E3A8A]'
                  : 'border-transparent text-slate-600 hover:text-[#0B162C]'
              }`}
            >
              <span>{item.label}</span>
              {showUnread && (
                <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold font-mono-num leading-none">
                  {unreadAdminChatCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single Primary Action with User Avatar */}
      <div className="flex items-center gap-2.5 shrink-0">
        {userPhotoUrl && (
          <img
            src={userPhotoUrl}
            alt={brandName}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover border border-slate-200 hidden sm:block"
          />
        )}
        <button
          type="button"
          onClick={onSignOut}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#0B162C] hover:bg-[#162849] rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          লগআউট
        </button>
      </div>
    </header>
  );
};
