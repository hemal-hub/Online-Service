import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Calculator,
  Check,
  Copy,
  Download,
  FilePlus2,
  FolderOpen,
  ImagePlus,
  PenTool,
  Plus,
  Printer,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  computeMadrasaAccountReport,
  createBlankMadrasaAccount,
  createDefaultMadrasaAccount,
  formatMadrasaAmount,
  MADRASA_ACCOUNT_DESIGNS,
  MadrasaAccountConfig,
  MadrasaAccountDesignId,
  MadrasaAccountLineItem,
  MadrasaAccountMonth,
  MadrasaAccountSignatory,
  parseLocalizedNumber,
} from '../utils/madrasaAccountLogic';
import {
  MADRASA_PAGE_DIMENSIONS,
  MadrasaPageSize,
  resolvePageSize,
} from '../utils/madrasaWeeklyLogic';
import { DocumentFontControls } from './DocumentFontControls';
import { MadrasaAccountSheet } from './MadrasaAccountSheet';
import { ScaledA4Preview } from './ScaledA4Preview';

interface MadrasaAccountEditorProps {
  config: MadrasaAccountConfig;
  savedList: MadrasaAccountConfig[];
  onChangeConfig: (next: MadrasaAccountConfig) => void;
  onSave: (item: MadrasaAccountConfig) => void;
  onLoad: (item: MadrasaAccountConfig) => void;
  onDelete: (id: string) => void;
  onPrint: () => void;
  onDownload: () => void;
}

type EditorTab = 'months' | 'header' | 'labels' | 'signatures';
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const ZOOM_STEPS = [0.45, 0.55, 0.65, 0.78, 0.9, 1.0];

export const MadrasaAccountEditor: React.FC<MadrasaAccountEditorProps> = ({
  config,
  savedList,
  onChangeConfig,
  onSave,
  onLoad,
  onDelete,
  onPrint,
  onDownload,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('months');
  const [selectedMonthId, setSelectedMonthId] = useState<string>(config.months[0]?.id || '');
  const [newMonthLabel, setNewMonthLabel] = useState('');
  const [showSavedList, setShowSavedList] = useState(false);
  const [zoomValue, setZoomValue] = useState<number | null>(null);
  const [effectiveScale, setEffectiveScale] = useState<number>(0.65);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const report = useMemo(() => computeMadrasaAccountReport(config), [config]);
  const activeMonthIndex = Math.max(
    0,
    config.months.findIndex((m) => m.id === selectedMonthId)
  );
  const activeMonth = config.months[activeMonthIndex] || config.months[0];
  const activeComputed = report.months[activeMonthIndex] || report.months[0];

  const pageSize = resolvePageSize(config.pageSize);
  const pageDim = MADRASA_PAGE_DIMENSIONS[pageSize];
  const fmt = (val: number) =>
    formatMadrasaAmount(val, config.useBanglaDigits, config.currencySuffix ?? '/=');

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  };

  const updateField = <K extends keyof MadrasaAccountConfig>(
    key: K,
    value: MadrasaAccountConfig[K]
  ) => {
    onChangeConfig({ ...config, [key]: value });
  };

  const handleZoomStep = (dir: -1 | 1) => {
    const base = zoomValue ?? effectiveScale;
    if (dir === -1) {
      const lower = [...ZOOM_STEPS].reverse().find((s) => s < base - 0.02);
      setZoomValue(lower ?? ZOOM_STEPS[0]);
    } else {
      const higher = ZOOM_STEPS.find((s) => s > base + 0.02);
      setZoomValue(higher ?? ZOOM_STEPS[ZOOM_STEPS.length - 1]);
    }
  };

  const handleUploadLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'অনুগ্রহ করে সঠিক ছবির ফাইল (PNG/JPG/WebP) নির্বাচন করুন।');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      showToast('error', 'লোগোর আকার ৪ MB-এর কম হতে হবে।');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField('logoDataUrl', reader.result);
        showToast('success', 'লোগো যুক্ত হয়েছে।');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSignature = (sigId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/') || file.size > MAX_UPLOAD_BYTES) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField(
          'signatories',
          config.signatories.map((s) =>
            s.id === sigId ? { ...s, signatureDataUrl: reader.result as string } : s
          )
        );
      }
    };
    reader.readAsDataURL(file);
  };

  // Month Operations
  const handleAddMonth = () => {
    const label = newMonthLabel.trim() || `মাস ${config.months.length + 1}`;
    const ts = Date.now();
    const nextMonth: MadrasaAccountMonth = {
      id: `m-${ts}`,
      monthLabel: label,
      note: '',
      incomeItems: [
        { id: `inc-1-${ts}`, label: 'ভর্তি বাবদ', amount: 0 },
        { id: `inc-2-${ts}`, label: 'বেতন বাবদ', amount: 0 },
        { id: `inc-3-${ts}`, label: 'দাতা বাবদ', amount: 0 },
      ],
      expenseItems: [
        { id: `exp-1-${ts}`, label: 'শিক্ষক বেতন', amount: 0 },
        { id: `exp-2-${ts}`, label: 'ইত্যাদি খরচ', amount: 0 },
      ],
    };
    updateField('months', [...config.months, nextMonth]);
    setSelectedMonthId(nextMonth.id);
    setNewMonthLabel('');
    showToast('success', `“${label}” মাসটি যুক্ত হয়েছে।`);
  };

  const handleUpdateMonth = (monthId: string, patch: Partial<MadrasaAccountMonth>) => {
    updateField(
      'months',
      config.months.map((m) => (m.id === monthId ? { ...m, ...patch } : m))
    );
  };

  const handleDuplicateMonth = (monthId: string) => {
    const idx = config.months.findIndex((m) => m.id === monthId);
    if (idx === -1) return;
    const src = config.months[idx];
    const ts = Date.now();
    const copy: MadrasaAccountMonth = {
      ...src,
      id: `m-${ts}`,
      monthLabel: `${src.monthLabel} (কপি)`,
      incomeItems: src.incomeItems.map((it, i) => ({ ...it, id: `inc-${i}-${ts}` })),
      expenseItems: src.expenseItems.map((it, i) => ({ ...it, id: `exp-${i}-${ts}` })),
    };
    const next = [...config.months];
    next.splice(idx + 1, 0, copy);
    updateField('months', next);
    setSelectedMonthId(copy.id);
  };

  const handleMoveMonth = (monthId: string, dir: -1 | 1) => {
    const idx = config.months.findIndex((m) => m.id === monthId);
    const target = idx + dir;
    if (idx === -1 || target < 0 || target >= config.months.length) return;
    const next = [...config.months];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    updateField('months', next);
  };

  const handleDeleteMonth = (monthId: string) => {
    if (config.months.length <= 1) {
      showToast('error', 'হিসাবে অন্তত একটি মাস রাখতে হবে।');
      return;
    }
    const next = config.months.filter((m) => m.id !== monthId);
    updateField('months', next);
    setSelectedMonthId(next[0]?.id || '');
  };

  // Line Item Operations
  const handleAddLineItem = (monthId: string, kind: 'incomeItems' | 'expenseItems') => {
    const month = config.months.find((m) => m.id === monthId);
    if (!month) return;
    const item: MadrasaAccountLineItem = {
      id: `${kind}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label: '',
      amount: 0,
    };
    handleUpdateMonth(monthId, { [kind]: [...month[kind], item] });
  };

  const handleUpdateLineItem = (
    monthId: string,
    kind: 'incomeItems' | 'expenseItems',
    itemId: string,
    patch: Partial<MadrasaAccountLineItem>
  ) => {
    const month = config.months.find((m) => m.id === monthId);
    if (!month) return;
    handleUpdateMonth(monthId, {
      [kind]: month[kind].map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
    });
  };

  const handleDeleteLineItem = (
    monthId: string,
    kind: 'incomeItems' | 'expenseItems',
    itemId: string
  ) => {
    const month = config.months.find((m) => m.id === monthId);
    if (!month) return;
    handleUpdateMonth(monthId, {
      [kind]: month[kind].filter((it) => it.id !== itemId),
    });
  };

  // Signatory Operations
  const handleAddSignatory = () => {
    const sig: MadrasaAccountSignatory = {
      id: `sig-${Date.now()}`,
      title: 'স্বাক্ষরকারী',
      name: '',
    };
    updateField('signatories', [...config.signatories, sig]);
  };

  const handleSaveAccount = () => {
    const payload: MadrasaAccountConfig = {
      ...config,
      id: config.id || `ma-${Date.now()}`,
      savedAt: new Date().toISOString(),
    };
    onChangeConfig(payload);
    onSave(payload);
    showToast('success', 'হিসাব বিবরণীটি সংরক্ষিত হয়েছে।');
  };

  const applyPreset = (preset: 'sample' | 'blank') => {
    const next = preset === 'sample' ? createDefaultMadrasaAccount() : createBlankMadrasaAccount();
    onChangeConfig(next);
    setSelectedMonthId(next.months[0]?.id || '');
    showToast(
      'success',
      preset === 'sample'
        ? 'নীলকণ্ঠপুর নমুনা হিসাব (এপ্রিল–জুন ২০২৫) লোড হয়েছে।'
        : 'নতুন ফাঁকা হিসাব তৈরি হয়েছে।'
    );
  };

  const baseInputClass =
    'px-3 py-2 text-[13px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500';
  const inputClass = `w-full ${baseInputClass}`;
  const labelClass = 'block text-[11.5px] font-bold text-slate-600 dark:text-slate-300 mb-1';

  const tabs: { id: EditorTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    [
      { id: 'months', label: `মাসের হিসাব (${config.months.length})`, icon: Calculator },
      { id: 'header', label: 'হেডার ও লোগো', icon: Building2 },
      { id: 'labels', label: 'লেবেল ও সেটিংস', icon: SlidersHorizontal },
      { id: 'signatures', label: 'স্বাক্ষর ও নোট', icon: PenTool },
    ];

  return (
    <div className="space-y-4">
      {/* Top Action & Preset Strip */}
      <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-3 sm:p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] font-extrabold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1 mr-1">
            <Sparkles className="w-3.5 h-3.5" />
            ফরম্যাট:
          </span>
          <button
            type="button"
            onClick={() => applyPreset('sample')}
            className="btn-anim btn-anim-emerald px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-bold cursor-pointer inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            নীলকণ্ঠপুর ২০২৫ নমুনা
          </button>
          <button
            type="button"
            onClick={() => applyPreset('blank')}
            className="btn-anim px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[12px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer inline-flex items-center gap-1.5"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            নতুন ফাঁকা হিসাব
          </button>
          {savedList.length > 0 && (
            <button
              type="button"
              onClick={() => setShowSavedList((v) => !v)}
              className="btn-anim px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-[12px] font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              সংরক্ষিত ({savedList.length})
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 p-0.5"
            role="group"
            aria-label="পেইজ সাইজ"
          >
            {(['a4', 'legal'] as MadrasaPageSize[]).map((sz) => {
              const active = pageSize === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => updateField('pageSize', sz)}
                  title={MADRASA_PAGE_DIMENSIONS[sz].label}
                  className={`px-2.5 py-1.5 rounded-lg text-[12px] font-extrabold cursor-pointer transition-all ${
                    active
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                  }`}
                >
                  {MADRASA_PAGE_DIMENSIONS[sz].shortLabel}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleSaveAccount}
            className="btn-anim btn-anim-soft px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            সংরক্ষণ
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="btn-anim btn-anim-soft px-3.5 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            প্রিন্ট ফাইল
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="btn-anim btn-anim-emerald px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-[12.5px] font-extrabold shadow-md shadow-emerald-600/20 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            প্রিন্ট ({pageDim.shortLabel})
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`panel-enter flex items-center gap-2 px-4 py-2.5 rounded-xl border text-[13px] font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          {feedback.type === 'success' && <Check className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Saved List Drawer */}
      {showSavedList && savedList.length > 0 && (
        <div className="panel-enter rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[14px] font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              সংরক্ষিত আয়-ব্যয়ের হিসাব
            </h2>
            <button
              type="button"
              onClick={() => setShowSavedList(false)}
              className="text-[12px] font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {savedList.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3 flex flex-col gap-2"
              >
                <div>
                  <p className="text-[13px] font-bold text-slate-900 dark:text-white truncate">
                    {item.reportTitle || 'হিসাব বিবরণী'}
                  </p>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {item.institutionNameBn} · {item.months.length}টি মাস
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onLoad(item);
                      setSelectedMonthId(item.months[0]?.id || '');
                      setShowSavedList(false);
                      showToast('success', 'সংরক্ষিত হিসাবটি লোড হয়েছে।');
                    }}
                    className="btn-anim flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11.5px] font-bold cursor-pointer"
                  >
                    লোড করুন
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    aria-label="মুছে ফেলুন"
                    className="btn-anim p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)] gap-5 items-start">
        {/* LEFT EDITOR */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/60 p-2 flex flex-wrap gap-1.5">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`btn-anim inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-bold cursor-pointer transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            {/* TAB 1: MONTHS & LINE ITEMS */}
            {activeTab === 'months' && (
              <div className="space-y-4">
                {/* Month Pills + Add Month */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {config.months.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMonthId(m.id)}
                      className={`px-3 py-1.5 rounded-xl text-[12px] font-bold cursor-pointer transition-all ${
                        activeMonth?.id === m.id
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                      }`}
                    >
                      {m.monthLabel || 'মাস'}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newMonthLabel}
                    onChange={(e) => setNewMonthLabel(e.target.value)}
                    placeholder="নতুন মাসের নাম (যেমন: জুলাই ২৫ইং)"
                    className={inputClass}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddMonth();
                      }
                    }}
                  />
                  <button
                    type="button"
                    data-testid="madrasa-account-add-month"
                    onClick={handleAddMonth}
                    className="btn-anim px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    মাস যোগ করুন
                  </button>
                </div>

                {activeMonth && activeComputed && (
                  <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-slate-50/60 dark:bg-slate-950/40 p-3.5 space-y-4">
                    {/* Month Title & Actions */}
                    <div className="flex flex-wrap items-end justify-between gap-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 min-w-[220px]">
                        <div>
                          <label className={labelClass}>মাসের নাম</label>
                          <input
                            type="text"
                            value={activeMonth.monthLabel}
                            onChange={(e) =>
                              handleUpdateMonth(activeMonth.id, { monthLabel: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>ছোট নোট (ঐচ্ছিক)</label>
                          <input
                            type="text"
                            value={activeMonth.note || ''}
                            onChange={(e) =>
                              handleUpdateMonth(activeMonth.id, { note: e.target.value })
                            }
                            placeholder="যেমন: রমজান মাস / অডিটকৃত"
                            className={inputClass}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveMonth(activeMonth.id, -1)}
                          title="উপরে নিন"
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveMonth(activeMonth.id, 1)}
                          title="নিচে নিন"
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateMonth(activeMonth.id)}
                          title="মাস কপি করুন"
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMonth(activeMonth.id)}
                          title="মাস মুছে ফেলুন"
                          className="p-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Income Items */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[12.5px] font-extrabold text-emerald-700 dark:text-emerald-300">
                          {config.incomeHeading || 'আয়'} ({fmt(activeComputed.totalIncome)})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAddLineItem(activeMonth.id, 'incomeItems')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200 text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          আয় যোগ করুন
                        </button>
                      </div>
                      {activeMonth.incomeItems.map((item) => (
                        <div key={item.id} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={item.label}
                            onChange={(e) =>
                              handleUpdateLineItem(activeMonth.id, 'incomeItems', item.id, {
                                label: e.target.value,
                              })
                            }
                            placeholder="বিবরণ (যেমন: ভর্তি বাবদ)"
                            className={`${baseInputClass} flex-1 min-w-0`}
                          />
                          <input
                            type="text"
                            inputMode="decimal"
                            value={item.amount === 0 ? '' : String(item.amount)}
                            onChange={(e) =>
                              handleUpdateLineItem(activeMonth.id, 'incomeItems', item.id, {
                                amount: Math.max(0, parseLocalizedNumber(e.target.value)),
                              })
                            }
                            placeholder="টাকা"
                            className={`${baseInputClass} w-28 sm:w-32 shrink-0 font-mono-num text-right`}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteLineItem(activeMonth.id, 'incomeItems', item.id)
                            }
                            aria-label="মুছে ফেলুন"
                            className="p-2 shrink-0 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Expense Items */}
                    <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                      <div className="flex items-center justify-between">
                        <span className="text-[12.5px] font-extrabold text-rose-700 dark:text-rose-300">
                          {config.expenseHeading || 'ব্যয়'} ({fmt(activeComputed.totalExpense)})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAddLineItem(activeMonth.id, 'expenseItems')}
                          className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          ব্যয় যোগ করুন
                        </button>
                      </div>
                      {activeMonth.expenseItems.map((item) => (
                        <div key={item.id} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={item.label}
                            onChange={(e) =>
                              handleUpdateLineItem(activeMonth.id, 'expenseItems', item.id, {
                                label: e.target.value,
                              })
                            }
                            placeholder="বিবরণ (যেমন: শিক্ষক বেতন)"
                            className={`${baseInputClass} flex-1 min-w-0`}
                          />
                          <input
                            type="text"
                            inputMode="decimal"
                            value={item.amount === 0 ? '' : String(item.amount)}
                            onChange={(e) =>
                              handleUpdateLineItem(activeMonth.id, 'expenseItems', item.id, {
                                amount: Math.max(0, parseLocalizedNumber(e.target.value)),
                              })
                            }
                            placeholder="টাকা"
                            className={`${baseInputClass} w-28 sm:w-32 shrink-0 font-mono-num text-right`}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteLineItem(activeMonth.id, 'expenseItems', item.id)
                            }
                            aria-label="মুছে ফেলুন"
                            className="p-2 shrink-0 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Live Month Summary Pill */}
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-center">
                      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2">
                        <div className="text-[10.5px] font-bold text-slate-500">
                          {activeComputed.monthDiff >= 0 ? config.surplusLabel : config.deficitLabel}
                        </div>
                        <div
                          className={`text-[13px] font-extrabold font-mono-num ${
                            activeComputed.monthDiff >= 0
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {fmt(activeComputed.monthDiff)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2">
                        <div className="text-[10.5px] font-bold text-slate-500">
                          {activeComputed.prevBalance >= 0
                            ? config.prevSurplusLabel
                            : config.prevDeficitLabel}
                        </div>
                        <div className="text-[13px] font-extrabold font-mono-num text-slate-800 dark:text-slate-200">
                          {fmt(activeComputed.prevBalance)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 p-2">
                        <div className="text-[10.5px] font-bold text-slate-500">
                          {activeComputed.endingBalance >= 0
                            ? config.netSurplusLabel
                            : config.netDeficitLabel}
                        </div>
                        <div
                          className={`text-[13px] font-extrabold font-mono-num ${
                            activeComputed.endingBalance >= 0
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {fmt(activeComputed.endingBalance)}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: HEADER & LOGO */}
            {activeTab === 'header' && (
              <div className="space-y-3.5">
                <div>
                  <label className={labelClass}>আরবি হেডার (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={config.arabicHeader}
                    onChange={(e) => updateField('arabicHeader', e.target.value)}
                    placeholder="بسم الله الرحمن الرحيم"
                    className={`${inputClass} text-right`}
                  />
                </div>
                <div>
                  <label className={labelClass}>মাদরাসার নাম (বাংলা)</label>
                  <input
                    type="text"
                    value={config.institutionNameBn}
                    onChange={(e) => updateField('institutionNameBn', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>মাদরাসার নাম (ইংরেজি — ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={config.institutionNameEn}
                    onChange={(e) => updateField('institutionNameEn', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>ঠিকানা</label>
                    <input
                      type="text"
                      value={config.address}
                      onChange={(e) => updateField('address', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>মোবাইল / যোগাযোগ (ঐচ্ছিক)</label>
                    <input
                      type="text"
                      value={config.contactInfo}
                      onChange={(e) => updateField('contactInfo', e.target.value)}
                      placeholder="০১৭০০-০০০০০০"
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>হিসাবের শিরোনাম</label>
                    <input
                      type="text"
                      value={config.reportTitle}
                      onChange={(e) => updateField('reportTitle', e.target.value)}
                      placeholder="২০২৫ইং এর হিসাব"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>উপ-শিরোনাম (ঐচ্ছিক)</label>
                    <input
                      type="text"
                      value={config.subtitle}
                      onChange={(e) => updateField('subtitle', e.target.value)}
                      placeholder="মাসওয়ারী আয় ও ব্যয়ের বিবরণী"
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Logo & Watermark */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl border border-dashed border-emerald-400 bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                        {config.logoDataUrl ? (
                          <img
                            src={config.logoDataUrl}
                            alt="Logo"
                            className="w-full h-full object-contain p-1"
                          />
                        ) : (
                          <ImagePlus className="w-5 h-5 text-emerald-500" />
                        )}
                      </div>
                      <div>
                        <div className="text-[12.5px] font-bold text-slate-900 dark:text-white">
                          লোগো ও জলছাপ
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          PNG/JPG লোগো আপলোড করুন।
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleUploadLogo}
                      />
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[12px] font-bold cursor-pointer"
                      >
                        লোগো যোগ করুন
                      </button>
                      {config.logoDataUrl && (
                        <button
                          type="button"
                          onClick={() => updateField('logoDataUrl', '')}
                          className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 text-[12px] font-bold cursor-pointer"
                        >
                          বাদ দিন
                        </button>
                      )}
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-[12.5px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showWatermark}
                      onChange={(e) => updateField('showWatermark', e.target.checked)}
                      className="rounded accent-emerald-600"
                    />
                    পৃষ্ঠার পেছনে হালকা জলছাপ (Watermark) দেখান
                  </label>
                  {config.showWatermark && !config.logoDataUrl && (
                    <input
                      type="text"
                      value={config.watermarkText}
                      onChange={(e) => updateField('watermarkText', e.target.value)}
                      placeholder="জলছাপের লেখা (যেমন: ২০২৫)"
                      className={inputClass}
                    />
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: LABELS & SETTINGS */}
            {activeTab === 'labels' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>আয় কলামের নাম</label>
                    <input
                      type="text"
                      value={config.incomeHeading}
                      onChange={(e) => updateField('incomeHeading', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>ব্যয় কলামের নাম</label>
                    <input
                      type="text"
                      value={config.expenseHeading}
                      onChange={(e) => updateField('expenseHeading', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>মোট আয় লেবেল</label>
                    <input
                      type="text"
                      value={config.totalIncomeLabel}
                      onChange={(e) => updateField('totalIncomeLabel', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>মোট ব্যয় লেবেল</label>
                    <input
                      type="text"
                      value={config.totalExpenseLabel}
                      onChange={(e) => updateField('totalExpenseLabel', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>অবশিষ্ট লেবেল (লাভ/উদ্বৃত্ত)</label>
                    <input
                      type="text"
                      value={config.surplusLabel}
                      onChange={(e) => updateField('surplusLabel', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>ঋণ লেবেল (ঘাটতি)</label>
                    <input
                      type="text"
                      value={config.deficitLabel}
                      onChange={(e) => updateField('deficitLabel', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>পূর্বের আয় লেবেল</label>
                    <input
                      type="text"
                      value={config.prevSurplusLabel}
                      onChange={(e) => updateField('prevSurplusLabel', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>পূর্বের ঋণ লেবেল</label>
                    <input
                      type="text"
                      value={config.prevDeficitLabel}
                      onChange={(e) => updateField('prevDeficitLabel', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>মোট অবশিষ্ট লেবেল</label>
                    <input
                      type="text"
                      value={config.netSurplusLabel}
                      onChange={(e) => updateField('netSurplusLabel', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>মোট ঋণ লেবেল</label>
                    <input
                      type="text"
                      value={config.netDeficitLabel}
                      onChange={(e) => updateField('netDeficitLabel', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>আয় চিহ্ন (Bullet)</label>
                    <input
                      type="text"
                      value={config.incomeBullet}
                      onChange={(e) => updateField('incomeBullet', e.target.value)}
                      placeholder="•"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>ব্যয় চিহ্ন (Bullet)</label>
                    <input
                      type="text"
                      value={config.expenseBullet}
                      onChange={(e) => updateField('expenseBullet', e.target.value)}
                      placeholder="*"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>টাকার শেষের চিহ্ন</label>
                    <input
                      type="text"
                      value={config.currencySuffix}
                      onChange={(e) => updateField('currencySuffix', e.target.value)}
                      placeholder="/= বা ৳ বা টাকা"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>শুরুর জের (আয় হলে +, ঋণ হলে -)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={config.openingBalance === 0 ? '' : String(config.openingBalance)}
                      onChange={(e) =>
                        updateField('openingBalance', parseLocalizedNumber(e.target.value))
                      }
                      placeholder="0"
                      className={`${inputClass} font-mono-num`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <label className="flex items-center gap-2 text-[12.5px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.useBanglaDigits}
                      onChange={(e) => updateField('useBanglaDigits', e.target.checked)}
                      className="rounded accent-emerald-600"
                    />
                    বাংলা সংখ্যায় দেখান (১,২২০/=)
                  </label>
                  <label className="flex items-center gap-2 text-[12.5px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showCarryForward}
                      onChange={(e) => updateField('showCarryForward', e.target.checked)}
                      className="rounded accent-emerald-600"
                    />
                    পূর্বের আয়/ঋণ পরের মাসে যোগ করুন
                  </label>
                  <label className="flex items-center gap-2 text-[12.5px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showSummaryStrip}
                      onChange={(e) => updateField('showSummaryStrip', e.target.checked)}
                      className="rounded accent-emerald-600"
                    />
                    উপরে সার্বিক হিসাব সারসংক্ষেপ দেখান
                  </label>
                  <label className="flex items-center gap-2 text-[12.5px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showSignatures}
                      onChange={(e) => updateField('showSignatures', e.target.checked)}
                      className="rounded accent-emerald-600"
                    />
                    নিচে স্বাক্ষরের জায়গা দেখান
                  </label>
                </div>
              </div>
            )}

            {/* TAB 4: SIGNATURES & FOOTER NOTE */}
            {activeTab === 'signatures' && (
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>ফুটার নোট (ঐচ্ছিক)</label>
                  <textarea
                    rows={2}
                    value={config.footerNote}
                    onChange={(e) => updateField('footerNote', e.target.value)}
                    placeholder="বিঃ দ্রঃ এই হিসাবটি মাদরাসার মূল ক্যাশ বই অনুযায়ী প্রস্তুতকৃত।"
                    className={inputClass}
                  />
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-extrabold text-slate-900 dark:text-white">
                      স্বাক্ষরকারীগণ ({config.signatories.length})
                    </span>
                    <button
                      type="button"
                      onClick={handleAddSignatory}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      নতুন স্বাক্ষরকারী
                    </button>
                  </div>

                  {config.signatories.map((sig) => (
                    <div
                      key={sig.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={sig.title}
                          onChange={(e) =>
                            updateField(
                              'signatories',
                              config.signatories.map((s) =>
                                s.id === sig.id ? { ...s, title: e.target.value } : s
                              )
                            )
                          }
                          placeholder="পদবি (যেমন: মুহতামিম)"
                          className={`${baseInputClass} flex-1 min-w-0`}
                        />
                        <input
                          type="text"
                          value={sig.name}
                          onChange={(e) =>
                            updateField(
                              'signatories',
                              config.signatories.map((s) =>
                                s.id === sig.id ? { ...s, name: e.target.value } : s
                              )
                            )
                          }
                          placeholder="নাম (ঐচ্ছিক)"
                          className={`${baseInputClass} flex-1 min-w-0`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'signatories',
                              config.signatories.filter((s) => s.id !== sig.id)
                            )
                          }
                          aria-label="মুছে ফেলুন"
                          className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-[11.5px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                          স্বাক্ষরের ছবি যোগ করুন
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(e) => handleUploadSignature(sig.id, e)}
                          />
                        </label>
                        {sig.signatureDataUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                'signatories',
                                config.signatories.map((s) =>
                                  s.id === sig.id ? { ...s, signatureDataUrl: '' } : s
                                )
                              )
                            }
                            className="text-[11.5px] font-semibold text-rose-600 hover:underline cursor-pointer"
                          >
                            ছবি মুছুন
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT STICKY PREVIEW */}
        <div className="xl:sticky xl:top-4 space-y-3">
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-[12px] font-extrabold text-slate-700 dark:text-slate-200">
                ডিজাইন ({MADRASA_ACCOUNT_DESIGNS.length}টি)
              </div>
              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => handleZoomStep(-1)}
                  aria-label="জুম কমান"
                  className="p-1 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11.5px] font-mono-num font-bold min-w-[38px] text-center text-slate-700 dark:text-slate-100">
                  {Math.round(effectiveScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => handleZoomStep(1)}
                  aria-label="জুম বাড়ান"
                  className="p-1 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {MADRASA_ACCOUNT_DESIGNS.map((d) => {
                const active = config.design === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => updateField('design', d.id as MadrasaAccountDesignId)}
                    className={`px-3 py-1.5 rounded-xl text-[12px] font-bold inline-flex items-center gap-1.5 border cursor-pointer transition-all ${
                      active
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: d.accentHex }}
                    />
                    {d.name}
                  </button>
                );
              })}
            </div>

            <DocumentFontControls
              fontFamily={config.fontFamily}
              fontSizeScale={config.fontSizeScale}
              onChangeFontFamily={(fontId) => updateField('fontFamily', fontId)}
              onChangeFontSizeScale={(scale) => updateField('fontSizeScale', scale)}
              tone="auto"
              testIdPrefix="madrasa-account-font"
              compact
            />
          </div>

          <ScaledA4Preview
            zoom={zoomValue}
            onEffectiveScaleChange={setEffectiveScale}
            widthMm={pageDim.widthMm}
            heightMm={pageDim.heightMm}
          >
            <MadrasaAccountSheet data={config} />
          </ScaledA4Preview>
        </div>
      </div>
    </div>
  );
};
