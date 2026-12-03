import React from 'react';
import { ActiveWorkspace } from '../types';
import { Lock } from 'lucide-react';

interface NavbarProps {
  activeWorkspace: ActiveWorkspace;
  onSelectWorkspace: (ws: ActiveWorkspace) => void;
  onLock: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveWorkspace; label: string }> = [
  { id: 'voucher', label: 'প্রিমিয়াম ভাউচার' },
  { id: 'cv-1page', label: 'এক পাতার সিভি' },
  { id: 'cv-2page', label: 'দুই পাতার সিভি' },
  { id: 'archive', label: 'সংরক্ষিত তালিকা' },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeWorkspace,
  onSelectWorkspace,
  onLock,
}) => {
  return (
    <header className="no-print sticky top-0 z-40 h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8">
      {/* Zone 1: Single-line Brand Wordmark */}
      <button
        type="button"
        onClick={() => onSelectWorkspace('voucher')}
        className="text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] rounded"
      >
        মা বাবা কম্পিউটার
      </button>

      {/* Zone 2: Clean Single-Line Text Navigation */}
      <nav
        aria-label="প্রধান মেনু"
        className="flex items-center gap-6 overflow-x-auto no-scrollbar"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeWorkspace === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectWorkspace(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`h-16 flex items-center text-sm font-semibold transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                isActive
                  ? 'border-[#1E3A8A] text-[#1E3A8A]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single Primary Action */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onLock}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          লক করুন
        </button>
      </div>
    </header>
  );
};
