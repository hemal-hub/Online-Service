import React, { useMemo, useState } from 'react';
import {
  convertSizePairToAllUnits,
  DPI_OPTIONS,
  SizeUnit,
} from '../utils/photoAdjustments';
import { ArrowLeftRight, Check, Lock, Ruler, Unlock, X } from 'lucide-react';

interface SizeConverterModalProps {
  open: boolean;
  initialWidthMm: number;
  initialHeightMm: number;
  onClose: () => void;
  onApply: (result: { w: number; h: number; widthMm: number; heightMm: number; label?: string }) => void;
}

const UNIT_LABELS: Array<{ id: SizeUnit; label: string; short: string }> = [
  { id: 'in', label: 'ইঞ্চি (Inch)', short: 'in' },
  { id: 'cm', label: 'সেন্টিমিটার (cm)', short: 'cm' },
  { id: 'mm', label: 'মিলিমিটার (mm)', short: 'mm' },
  { id: 'px', label: 'পিক্সেল (px)', short: 'px' },
];

const QUICK_CONVERTER_PRESETS: Array<{
  label: string;
  w: number;
  h: number;
  unit: SizeUnit;
}> = [
  { label: 'পাসপোর্ট 1.6×2 in', w: 1.6, h: 2, unit: 'in' },
  { label: 'পাসপোর্ট 45×55 mm', w: 45, h: 55, unit: 'mm' },
  { label: 'পাসপোর্ট 35×45 mm', w: 35, h: 45, unit: 'mm' },
  { label: 'স্ট্যাম্প 25×30 mm', w: 25, h: 30, unit: 'mm' },
  { label: '4R (4×6 in)', w: 4, h: 6, unit: 'in' },
  { label: 'A4 (210×297 mm)', w: 210, h: 297, unit: 'mm' },
  { label: '300×300 px', w: 300, h: 300, unit: 'px' },
];

export const SizeConverterModal: React.FC<SizeConverterModalProps> = ({
  open,
  initialWidthMm,
  initialHeightMm,
  onClose,
  onApply,
}) => {
  const [unit, setUnit] = useState<SizeUnit>('in');
  const [dpi, setDpi] = useState<number>(300);
  const [widthVal, setWidthVal] = useState<number>(() =>
    Math.round(((initialWidthMm || 40.6) / 25.4) * 100) / 100
  );
  const [heightVal, setHeightVal] = useState<number>(() =>
    Math.round(((initialHeightMm || 50.8) / 25.4) * 100) / 100
  );
  const [lockRatio, setLockRatio] = useState<boolean>(false);

  const ratio = widthVal > 0 && heightVal > 0 ? widthVal / heightVal : 0.8;

  const converted = useMemo(
    () => convertSizePairToAllUnits(widthVal || 0, heightVal || 0, unit, dpi),
    [widthVal, heightVal, unit, dpi]
  );

  if (!open) return null;

  const handleSwitchUnit = (nextUnit: SizeUnit) => {
    const nextPair = converted[nextUnit];
    setUnit(nextUnit);
    setWidthVal(nextPair.w);
    setHeightVal(nextPair.h);
  };

  const handleWidthChange = (val: number) => {
    const safe = Number.isFinite(val) ? Math.max(0, val) : 0;
    setWidthVal(safe);
    if (lockRatio && safe > 0 && ratio > 0) {
      const nextH = safe / ratio;
      setHeightVal(unit === 'px' ? Math.round(nextH) : Math.round(nextH * 100) / 100);
    }
  };

  const handleHeightChange = (val: number) => {
    const safe = Number.isFinite(val) ? Math.max(0, val) : 0;
    setHeightVal(safe);
    if (lockRatio && safe > 0 && ratio > 0) {
      const nextW = safe * ratio;
      setWidthVal(unit === 'px' ? Math.round(nextW) : Math.round(nextW * 100) / 100);
    }
  };

  const handleSwap = () => {
    const prevW = widthVal;
    setWidthVal(heightVal);
    setHeightVal(prevW);
  };

  const handleApplySize = () => {
    const pxW = Math.max(16, Math.min(4000, converted.px.w || 480));
    const pxH = Math.max(16, Math.min(4000, converted.px.h || 600));
    const mmW = Math.max(5, Math.min(297, converted.mm.w || 40.6));
    const mmH = Math.max(5, Math.min(297, converted.mm.h || 50.8));
    onApply({
      w: pxW,
      h: pxH,
      widthMm: mmW,
      heightMm: mmH,
      label: `${widthVal}×${heightVal} ${unit}`,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-converter-title"
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden text-xs">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#1E3A8A] text-white flex items-center justify-center shrink-0">
              <Ruler className="w-4 h-4" />
            </div>
            <div>
              <h2 id="size-converter-title" className="text-sm font-bold text-[#0B162C] dark:text-white">
                Size Converter (সাইজ কনভার্টার)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Inch, cm, mm ও px এককে সাথে সাথে সাইজ কনভার্ট করে ছবিতে প্রয়োগ করুন
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Quick Presets */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_CONVERTER_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setUnit(p.unit);
                  setWidthVal(p.w);
                  setHeightVal(p.h);
                }}
                className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-[#1E3A8A] text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Unit Tabs & DPI */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-800">
              {UNIT_LABELS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleSwitchUnit(u.id)}
                  className={`px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    unit === u.id
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {u.short.toUpperCase()}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              <span>DPI:</span>
              <select
                value={dpi}
                onChange={(e) => setDpi(Number(e.target.value))}
                className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono-num"
              >
                {DPI_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d} DPI
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Inputs */}
          <div className="grid grid-cols-[1fr_auto_1fr] gap-2.5 items-end">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                প্রস্থ (Width — {unit})
              </label>
              <input
                type="number"
                step={unit === 'px' ? 1 : 0.05}
                min={0}
                value={widthVal}
                onChange={(e) => handleWidthChange(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono-num font-bold text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
              />
            </div>

            <div className="flex flex-col gap-1 pb-0.5">
              <button
                type="button"
                onClick={handleSwap}
                title="প্রস্থ ও উচ্চতা অদল-বদল করুন"
                className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-[#1E3A8A] text-slate-700 dark:text-slate-200"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setLockRatio((l) => !l)}
                title={lockRatio ? 'অনুপাত আনলক করুন' : 'অনুপাত লক করুন'}
                className={`p-2 rounded-lg border transition-colors ${
                  lockRatio
                    ? 'border-[#1E3A8A] bg-blue-50 dark:bg-blue-950/60 text-[#1E3A8A] dark:text-blue-300'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {lockRatio ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                উচ্চতা (Height — {unit})
              </label>
              <input
                type="number"
                step={unit === 'px' ? 1 : 0.05}
                min={0}
                value={heightVal}
                onChange={(e) => handleHeightChange(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono-num font-bold text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/25 focus:border-[#1E3A8A]"
              />
            </div>
          </div>

          {/* All Units Live Conversion Table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="bg-slate-100 dark:bg-slate-800 px-3 py-2 font-bold text-slate-700 dark:text-slate-200 text-[11px] flex justify-between">
              <span>একক (Unit)</span>
              <span>রূপান্তরিত সাইজ ({dpi} DPI)</span>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
              {UNIT_LABELS.map((u) => {
                const pair = converted[u.id];
                const isActive = unit === u.id;
                return (
                  <div
                    key={u.id}
                    className={`px-3 py-2 flex items-center justify-between text-xs ${
                      isActive ? 'bg-blue-50/80 dark:bg-blue-950/30 font-bold text-[#1E3A8A] dark:text-blue-300' : ''
                    }`}
                  >
                    <span>{u.label}</span>
                    <span className="font-mono-num font-semibold">
                      {pair.w} × {pair.h} {u.short}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={handleApplySize}
              className="px-4 py-2 rounded-lg bg-[#1E3A8A] hover:bg-blue-900 text-white font-semibold flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              ছবিতে প্রয়োগ করুন ({converted.px.w}×{converted.px.h} px)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
