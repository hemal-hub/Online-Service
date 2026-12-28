import React, { useState } from 'react';
import {
  addMonthsToShortDate,
  createDefaultDateMakerConfig,
  DATE_MAKER_PRESETS,
  DateMakerConfig,
  DateMakerFontStyle,
  formatIsoToShortDdMmYy,
  getTotalDateMakerStickers,
} from '../utils/dateMakerLogic';
import { AdminDateMakerSheet } from './AdminDateMakerSheet';
import { CalendarDays, Download, Printer, RotateCcw } from 'lucide-react';

interface AdminDateMakerProps {
  config: DateMakerConfig;
  onChangeConfig: (next: DateMakerConfig) => void;
  onPrint: () => void;
  onDownloadPrintFile: () => void;
  title?: string;
}

export const AdminDateMaker: React.FC<AdminDateMakerProps> = ({
  config,
  onChangeConfig,
  onPrint,
  onDownloadPrintFile,
  title = 'Date Maker (অ্যাডমিন)',
}) => {
  const [mfgPickerValue, setMfgPickerValue] = useState<string>('2027-01-01');
  const [expPickerValue, setExpPickerValue] = useState<string>('2027-02-01');

  const totalStickers = getTotalDateMakerStickers(config);

  const updateField = <K extends keyof DateMakerConfig>(key: K, value: DateMakerConfig[K]) => {
    onChangeConfig({ ...config, [key]: value });
  };

  const handleApplyExpiryOffset = (months: number) => {
    const computed = addMonthsToShortDate(config.date1, months);
    updateField('date2', computed);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Editor Column */}
      <aside className="lg:col-span-5 cyber-glass-strong cyber-hairline-top rounded-2xl p-5 space-y-5 text-[#f2fbff]">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#8cffd4]/14">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-[#f2fbff] flex items-center gap-2 whitespace-nowrap">
              <CalendarDays className="w-4 h-4 text-[#2bf2b6] shrink-0" />
              {title}
            </h1>
            <p className="text-xs text-[#7d97a1] mt-0.5 tabular-nums">
              {config.columns} কলাম × {config.rows} সারি · মোট {totalStickers}টি লেবেল · A4
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChangeConfig(createDefaultDateMakerConfig())}
            className="cyber-ghost px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#2bf2b6]" />
            রিসেট (PDF)
          </button>
        </div>

        {/* Section 1: MFG & Exp Dates */}
        <section className="space-y-3">
          <h2 className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-[#8dff5e]">
            ১. তারিখ ও লেবেল সেটআপ
          </h2>

          <div className="grid grid-cols-12 gap-2 items-end">
            <div className="col-span-3">
              <label
                htmlFor="dm-label1"
                className="block text-xs font-medium text-[#9cb6c0] mb-1"
              >
                ১ম লেবেল
              </label>
              <input
                id="dm-label1"
                type="text"
                value={config.label1}
                onChange={(e) => updateField('label1', e.target.value)}
                placeholder="MFG"
                className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-2 py-2 text-xs font-semibold text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
              />
            </div>
            <div className="col-span-4">
              <label
                htmlFor="dm-date1"
                className="block text-xs font-medium text-[#9cb6c0] mb-1"
              >
                ১ম তারিখ
              </label>
              <input
                id="dm-date1"
                type="text"
                value={config.date1}
                onChange={(e) => updateField('date1', e.target.value)}
                placeholder="01-01-27"
                className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-2 py-2 text-xs font-mono-num text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
              />
            </div>
            <div className="col-span-5">
              <label
                htmlFor="dm-picker1"
                className="block text-[11px] font-medium text-[#7d97a1] mb-1"
              >
                ক্যালেন্ডার
              </label>
              <input
                id="dm-picker1"
                type="date"
                aria-label="১ম তারিখ ক্যালেন্ডার থেকে বাছাই করুন"
                value={mfgPickerValue}
                onChange={(e) => {
                  setMfgPickerValue(e.target.value);
                  if (e.target.value) {
                    updateField('date1', formatIsoToShortDdMmYy(e.target.value));
                  }
                }}
                className="w-full bg-[#040d13] border border-[#8cffd4]/20 rounded-lg px-2 py-1.5 text-[11px] text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6] [color-scheme:dark]"
              />
            </div>
          </div>

          <div className="grid grid-cols-12 gap-2 items-end">
            <div className="col-span-3">
              <label
                htmlFor="dm-label2"
                className="block text-xs font-medium text-[#9cb6c0] mb-1"
              >
                ২য় লেবেল
              </label>
              <input
                id="dm-label2"
                type="text"
                value={config.label2}
                onChange={(e) => updateField('label2', e.target.value)}
                placeholder="Exp"
                className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-2 py-2 text-xs font-semibold text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
              />
            </div>
            <div className="col-span-4">
              <label
                htmlFor="dm-date2"
                className="block text-xs font-medium text-[#9cb6c0] mb-1"
              >
                ২য় তারিখ
              </label>
              <input
                id="dm-date2"
                type="text"
                value={config.date2}
                onChange={(e) => updateField('date2', e.target.value)}
                placeholder="01-02-27"
                className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-2 py-2 text-xs font-mono-num text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
              />
            </div>
            <div className="col-span-5">
              <label
                htmlFor="dm-picker2"
                className="block text-[11px] font-medium text-[#7d97a1] mb-1"
              >
                ক্যালেন্ডার
              </label>
              <input
                id="dm-picker2"
                type="date"
                aria-label="২য় তারিখ ক্যালেন্ডার থেকে বাছাই করুন"
                value={expPickerValue}
                onChange={(e) => {
                  setExpPickerValue(e.target.value);
                  if (e.target.value) {
                    updateField('date2', formatIsoToShortDdMmYy(e.target.value));
                  }
                }}
                className="w-full bg-[#040d13] border border-[#8cffd4]/20 rounded-lg px-2 py-1.5 text-[11px] text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6] [color-scheme:dark]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[11px] text-[#7d97a1] mr-1">দ্রুত Exp মেয়াদ:</span>
            {[
              { label: '+১ মাস', months: 1 },
              { label: '+৩ মাস', months: 3 },
              { label: '+৬ মাস', months: 6 },
              { label: '+১ বছর', months: 12 },
              { label: '+২ বছর', months: 24 },
            ].map((item) => (
              <button
                key={item.months}
                type="button"
                onClick={() => handleApplyExpiryOffset(item.months)}
                className="px-2.5 py-1 rounded-md border border-[#8cffd4]/18 bg-[#040d13] hover:bg-[#2bf2b6]/14 text-[11px] font-semibold text-[#9cb6c0] hover:text-[#8dff5e] whitespace-nowrap transition-colors"
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Optional 3rd line */}
          <div className="pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#d3e6ec] cursor-pointer">
              <input
                type="checkbox"
                checked={config.showThirdLine}
                onChange={(e) => updateField('showThirdLine', e.target.checked)}
                className="rounded border-[#8cffd4]/30 accent-[#2bf2b6]"
              />
              ৩য় লাইন যোগ করুন (যেমন Batch / MRP)
            </label>
            {config.showThirdLine && (
              <div className="grid grid-cols-12 gap-2.5 mt-2">
                <div className="col-span-5">
                  <input
                    type="text"
                    aria-label="৩য় লাইনের লেবেল"
                    value={config.label3}
                    onChange={(e) => updateField('label3', e.target.value)}
                    placeholder="Batch"
                    className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
                  />
                </div>
                <div className="col-span-7">
                  <input
                    type="text"
                    aria-label="৩য় লাইনের মান"
                    value={config.value3}
                    onChange={(e) => updateField('value3', e.target.value)}
                    placeholder="B-01"
                    className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-2.5 py-2 text-xs font-mono-num text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Section 2: Grid Presets & Columns/Rows */}
        <section className="space-y-3 pt-4 border-t border-[#8cffd4]/14">
          <h2 className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-[#8dff5e]">
            ২. পেজ গ্রিড ও প্রিসেট
          </h2>

          <div className="grid grid-cols-2 gap-2">
            {DATE_MAKER_PRESETS.map((preset) => {
              const isActive =
                config.columns === preset.columns && config.rows === preset.rows;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onChangeConfig({
                      ...config,
                      columns: preset.columns,
                      rows: preset.rows,
                      fontSizePt: preset.fontSizePt,
                      rowGapMm: preset.rowGapMm,
                      colGapMm: preset.colGapMm,
                      paddingTopMm: preset.paddingTopMm,
                      paddingXMm: preset.paddingXMm,
                    })
                  }
                  className={`px-3 py-2 rounded-lg border text-xs font-semibold text-left transition-colors whitespace-nowrap truncate ${
                    isActive
                      ? 'cyber-cta border-transparent font-bold'
                      : 'bg-[#040d13]/85 text-[#9cb6c0] border-[#8cffd4]/18 hover:border-[#2bf2b6]/40 hover:text-[#f2fbff]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="dm-columns"
                className="block text-xs font-medium text-[#9cb6c0] mb-1"
              >
                কলাম সংখ্যা (২–৮)
              </label>
              <input
                id="dm-columns"
                type="number"
                min={2}
                max={8}
                value={config.columns}
                onChange={(e) =>
                  updateField(
                    'columns',
                    Math.min(8, Math.max(2, Math.round(Number(e.target.value) || 2)))
                  )
                }
                className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-2.5 py-2 text-xs font-mono-num text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
              />
            </div>
            <div>
              <label
                htmlFor="dm-rows"
                className="block text-xs font-medium text-[#9cb6c0] mb-1"
              >
                সারি সংখ্যা (৪–২৫)
              </label>
              <input
                id="dm-rows"
                type="number"
                min={4}
                max={25}
                value={config.rows}
                onChange={(e) =>
                  updateField(
                    'rows',
                    Math.min(25, Math.max(4, Math.round(Number(e.target.value) || 4)))
                  )
                }
                className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-2.5 py-2 text-xs font-mono-num text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="dm-colgap"
                className="block text-xs font-medium text-[#9cb6c0] mb-1"
              >
                কলাম গ্যাপ ({config.colGapMm}mm)
              </label>
              <input
                id="dm-colgap"
                type="range"
                min={1}
                max={14}
                step={0.5}
                value={config.colGapMm}
                onChange={(e) => updateField('colGapMm', Number(e.target.value))}
                className="w-full accent-[#2bf2b6]"
              />
            </div>
            <div>
              <label
                htmlFor="dm-rowgap"
                className="block text-xs font-medium text-[#9cb6c0] mb-1"
              >
                সারি গ্যাপ ({config.rowGapMm}mm)
              </label>
              <input
                id="dm-rowgap"
                type="range"
                min={1}
                max={16}
                step={0.5}
                value={config.rowGapMm}
                onChange={(e) => updateField('rowGapMm', Number(e.target.value))}
                className="w-full accent-[#2bf2b6]"
              />
            </div>
          </div>
        </section>

        {/* Section 3: Font & Print Style */}
        <section className="space-y-3 pt-4 border-t border-[#8cffd4]/14">
          <h2 className="text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-[#8dff5e]">
            ৩. ফন্ট ও প্রিন্ট স্টাইল
          </h2>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'serif', label: 'Times Serif (PDF)' },
                { id: 'sans', label: 'Modern Sans' },
                { id: 'mono', label: 'Monospace' },
              ] as Array<{ id: DateMakerFontStyle; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateField('fontStyle', opt.id)}
                className={`px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap truncate ${
                  config.fontStyle === opt.id
                    ? 'cyber-cta border-transparent font-bold'
                    : 'bg-[#040d13]/85 text-[#9cb6c0] border-[#8cffd4]/18 hover:border-[#2bf2b6]/40 hover:text-[#f2fbff]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="dm-fontsize"
                className="block text-xs font-medium text-[#9cb6c0] mb-1"
              >
                ফন্ট সাইজ ({config.fontSizePt}pt)
              </label>
              <input
                id="dm-fontsize"
                type="range"
                min={8}
                max={16}
                step={0.5}
                value={config.fontSizePt}
                onChange={(e) => updateField('fontSizePt', Number(e.target.value))}
                className="w-full accent-[#2bf2b6]"
              />
            </div>
            <div>
              <label
                htmlFor="dm-margin"
                className="block text-xs font-medium text-[#9cb6c0] mb-1"
              >
                পাশের মার্জিন ({config.paddingXMm}mm)
              </label>
              <input
                id="dm-margin"
                type="range"
                min={5}
                max={22}
                step={1}
                value={config.paddingXMm}
                onChange={(e) => updateField('paddingXMm', Number(e.target.value))}
                className="w-full accent-[#2bf2b6]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#d3e6ec] cursor-pointer">
              <input
                type="checkbox"
                checked={config.isBold}
                onChange={(e) => updateField('isBold', e.target.checked)}
                className="rounded border-[#8cffd4]/30 accent-[#2bf2b6]"
              />
              বোল্ড লেখা (Bold)
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#d3e6ec] cursor-pointer">
              <input
                type="checkbox"
                checked={config.showCutGuides}
                onChange={(e) => updateField('showCutGuides', e.target.checked)}
                className="rounded border-[#8cffd4]/30 accent-[#2bf2b6]"
              />
              কাটিং বর্ডার লাইন দেখান
            </label>
          </div>
        </section>
      </aside>

      {/* Right A4 Live Preview & Print Column */}
      <section className="lg:col-span-7 cyber-glass-strong cyber-hairline-top rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#8cffd4]/14">
          <div className="text-xs text-[#9cb6c0] font-medium tabular-nums">
            <span>A4 প্রিন্ট প্রিভিউ</span>
            <span className="mx-1.5 text-[#2bf2b6]/45">·</span>
            <span className="text-[#34e7ff] font-mono-num">
              {config.columns} × {config.rows} = {totalStickers} টি
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onDownloadPrintFile}
              className="cyber-ghost px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#2bf2b6]" />
              প্রিন্ট ফাইল
            </button>
            <button
              type="button"
              onClick={onPrint}
              className="cyber-cta px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              প্রিন্ট / PDF (A4)
            </button>
          </div>
        </div>

        <div className="bg-[#020a0e]/90 border border-[#8cffd4]/14 rounded-xl p-3 sm:p-5 flex justify-center overflow-hidden">
          <div className="relative w-[334px] h-[472px] sm:w-[492px] sm:h-[696px] xl:w-[604px] xl:h-[854px]">
            <div className="origin-top-left scale-[0.42] sm:scale-[0.62] xl:scale-[0.76]">
              <AdminDateMakerSheet config={config} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
