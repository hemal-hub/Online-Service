import React from 'react';
import { Minus, RotateCcw, Plus, Type } from 'lucide-react';
import {
  DOCUMENT_FONT_OPTIONS,
  DOCUMENT_FONT_SIZE_MAX,
  DOCUMENT_FONT_SIZE_MIN,
  DOCUMENT_FONT_SIZE_STEP,
  formatFontScalePercent,
  resolveDocumentFontId,
  resolveDocumentFontScale,
  stepDocumentFontScale,
} from '../utils/documentFontLogic';

interface DocumentFontControlsProps {
  fontFamily?: string;
  fontSizeScale?: number;
  onChangeFontFamily: (fontId: string) => void;
  onChangeFontSizeScale: (scale: number) => void;
  tone?: 'light' | 'dark' | 'auto';
  testIdPrefix?: string;
  compact?: boolean;
}

export const DocumentFontControls: React.FC<DocumentFontControlsProps> = ({
  fontFamily,
  fontSizeScale,
  onChangeFontFamily,
  onChangeFontSizeScale,
  tone = 'light',
  testIdPrefix = 'doc-font',
  compact = false,
}) => {
  const activeFontId = resolveDocumentFontId(fontFamily);
  const scale = resolveDocumentFontScale(fontSizeScale);

  const isDark = tone === 'dark';
  const wrapClass = isDark
    ? 'bg-[#040d13]/85 border-[#8cffd4]/20 text-[#f2fbff]'
    : tone === 'auto'
      ? 'bg-slate-50 dark:bg-[#040d13]/85 border-slate-200 dark:border-[#8cffd4]/20 text-slate-800 dark:text-[#f2fbff]'
      : 'bg-slate-50/90 border-slate-200 text-slate-800';

  const selectClass = isDark
    ? 'bg-[#07161e] border-[#8cffd4]/25 text-[#f2fbff] focus:border-[#2bf2b6]'
    : tone === 'auto'
      ? 'bg-white dark:bg-[#07161e] border-slate-300 dark:border-[#8cffd4]/25 text-slate-900 dark:text-[#f2fbff] focus:border-emerald-500'
      : 'bg-white border-slate-300 text-slate-900 focus:border-emerald-600';

  const btnClass = isDark
    ? 'bg-[#081a22] hover:bg-[#0f2b36] border-[#8cffd4]/22 text-[#d8f8ef]'
    : tone === 'auto'
      ? 'bg-white dark:bg-[#081a22] hover:bg-slate-100 dark:hover:bg-[#0f2b36] border-slate-300 dark:border-[#8cffd4]/22 text-slate-700 dark:text-[#d8f8ef]'
      : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700';

  const labelClass = isDark
    ? 'text-[#9cb6c0]'
    : tone === 'auto'
      ? 'text-slate-600 dark:text-[#9cb6c0]'
      : 'text-slate-600';

  return (
    <div
      className={`rounded-xl border ${compact ? 'px-2.5 py-2' : 'px-3 py-2.5'} flex flex-wrap items-center gap-2.5 ${wrapClass}`}
      data-testid={`${testIdPrefix}-controls`}
    >
      {/* Font Family Picker */}
      <label className="flex items-center gap-1.5 min-w-0">
        <span className={`text-[11px] font-bold flex items-center gap-1 whitespace-nowrap ${labelClass}`}>
          <Type className="w-3.5 h-3.5 text-emerald-600 dark:text-[#2bf2b6]" />
          ফন্ট:
        </span>
        <select
          data-testid={`${testIdPrefix}-select`}
          aria-label="ডকুমেন্ট ফন্ট নির্বাচন"
          value={activeFontId}
          onChange={(e) => onChangeFontFamily(e.target.value)}
          className={`h-8 px-2 rounded-lg border text-xs font-semibold outline-none max-w-[205px] cursor-pointer ${selectClass}`}
        >
          {DOCUMENT_FONT_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id} style={{ fontFamily: opt.cssFamily }}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      {/* Font Size Scale Controls */}
      <div className="flex items-center gap-1.5">
        <span className={`text-[11px] font-bold whitespace-nowrap ${labelClass}`}>
          সাইজ:
        </span>
        <button
          type="button"
          data-testid={`${testIdPrefix}-size-dec`}
          aria-label="ফন্ট সাইজ কমান"
          title="ফন্ট ছোট করুন"
          disabled={scale <= DOCUMENT_FONT_SIZE_MIN}
          onClick={() => onChangeFontSizeScale(stepDocumentFontScale(scale, -1))}
          className={`w-7 h-7 rounded-lg border flex items-center justify-center disabled:opacity-40 cursor-pointer transition-colors ${btnClass}`}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        <input
          type="range"
          data-testid={`${testIdPrefix}-size-slider`}
          aria-label="ফন্ট সাইজ স্কেল"
          min={DOCUMENT_FONT_SIZE_MIN}
          max={DOCUMENT_FONT_SIZE_MAX}
          step={DOCUMENT_FONT_SIZE_STEP}
          value={scale}
          onChange={(e) => onChangeFontSizeScale(resolveDocumentFontScale(Number(e.target.value)))}
          className="w-20 sm:w-24 accent-emerald-600 cursor-pointer"
        />

        <button
          type="button"
          data-testid={`${testIdPrefix}-size-inc`}
          aria-label="ফন্ট সাইজ বাড়ান"
          title="ফন্ট বড় করুন"
          disabled={scale >= DOCUMENT_FONT_SIZE_MAX}
          onClick={() => onChangeFontSizeScale(stepDocumentFontScale(scale, 1))}
          className={`w-7 h-7 rounded-lg border flex items-center justify-center disabled:opacity-40 cursor-pointer transition-colors ${btnClass}`}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>

        <span
          data-testid={`${testIdPrefix}-size-value`}
          className="min-w-[42px] text-center text-[11px] font-mono-num font-bold"
        >
          {formatFontScalePercent(scale)}
        </span>

        {scale !== 1 && (
          <button
            type="button"
            data-testid={`${testIdPrefix}-size-reset`}
            aria-label="ফন্ট সাইজ ১০০% করুন"
            title="১০০% ডিফল্ট সাইজে ফিরুন"
            onClick={() => onChangeFontSizeScale(1)}
            className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${btnClass}`}
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};
