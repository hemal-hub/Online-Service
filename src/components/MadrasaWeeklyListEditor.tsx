import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  CalendarDays,
  Check,
  Columns3,
  Copy,
  Download,
  FilePlus2,
  FolderOpen,
  ImagePlus,
  ListChecks,
  PenTool,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  createBlankMadrasaWeeklyList,
  createDefaultMadrasaWeeklyList,
  DEFAULT_WEEKLY_SUBJECTS,
  MADRASA_PAGE_DIMENSIONS,
  MADRASA_WEEKLY_DESIGNS,
  MadrasaPageSize,
  MadrasaWeeklyListConfig,
  resolvePageSize,
  WeeklyDayBlock,
  WeeklyExamDesignId,
  WeeklyExtraColumn,
  WeeklySubjectRow,
} from '../utils/madrasaWeeklyLogic';
import { DocumentFontControls } from './DocumentFontControls';
import { MadrasaWeeklyListSheet } from './MadrasaWeeklyListSheet';
import { ScaledA4Preview } from './ScaledA4Preview';

interface MadrasaWeeklyListEditorProps {
  config: MadrasaWeeklyListConfig;
  savedLists: MadrasaWeeklyListConfig[];
  onChangeConfig: (next: MadrasaWeeklyListConfig) => void;
  onSaveList: (item: MadrasaWeeklyListConfig) => void;
  onLoadList: (item: MadrasaWeeklyListConfig) => void;
  onDeleteList: (id: string) => void;
  onPrint: () => void;
  onDownload: () => void;
}

type EditorTab = 'header' | 'columns' | 'days' | 'instructions' | 'signatures';

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const ZOOM_STEPS = [0.45, 0.55, 0.65, 0.78, 0.9, 1.0];

export const MadrasaWeeklyListEditor: React.FC<MadrasaWeeklyListEditorProps> = ({
  config,
  savedLists,
  onChangeConfig,
  onSaveList,
  onLoadList,
  onDeleteList,
  onPrint,
  onDownload,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('days');
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [zoomValue, setZoomValue] = useState<number | null>(null);
  const [effectiveScale, setEffectiveScale] = useState<number>(0.65);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [newColLabel, setNewColLabel] = useState('');
  const [newDayName, setNewDayName] = useState('');
  const [newInstruction, setNewInstruction] = useState('');
  const [showSavedList, setShowSavedList] = useState(false);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const teacherSigRef = useRef<HTMLInputElement | null>(null);
  const secondarySigRef = useRef<HTMLInputElement | null>(null);

  const extraColumns = config.extraColumns || [];
  const safeDayIdx = Math.min(selectedDayIdx, Math.max(0, config.days.length - 1));
  const activeDay = config.days[safeDayIdx];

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

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3000);
  };

  const updateField = <K extends keyof MadrasaWeeklyListConfig>(
    key: K,
    value: MadrasaWeeklyListConfig[K]
  ) => {
    onChangeConfig({ ...config, [key]: value });
  };

  const handleUploadImage = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoDataUrl' | 'teacherSignatureDataUrl' | 'secondarySignatureDataUrl',
    label: string
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'অনুগ্রহ করে সঠিক ইমেজ ফাইল (PNG/JPG/WebP) নির্বাচন করুন।');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      showToast('error', 'ছবির আকার ৪ MB-এর কম হতে হবে।');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField(field, reader.result);
        showToast('success', `${label} যুক্ত হয়েছে।`);
      }
    };
    reader.onerror = () => showToast('error', 'ছবিটি পড়তে সমস্যা হয়েছে।');
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!config.institutionName.trim()) {
      showToast('error', 'অনুগ্রহ করে মাদরাসার নাম লিখুন।');
      return;
    }
    if (config.days.length === 0) {
      showToast('error', 'কমপক্ষে একটি দিন যুক্ত করুন।');
      return;
    }
    const payload: MadrasaWeeklyListConfig = {
      ...config,
      id: config.id || `wl-${Date.now()}`,
      savedAt: new Date().toISOString(),
    };
    onChangeConfig(payload);
    onSaveList(payload);
    showToast('success', 'সাপ্তাহিক পরিক্ষার তালিকা সংরক্ষিত হয়েছে।');
  };

  const applyPreset = (preset: 'default' | 'blank') => {
    const next =
      preset === 'default' ? createDefaultMadrasaWeeklyList() : createBlankMadrasaWeeklyList();
    onChangeConfig(next);
    setSelectedDayIdx(0);
    showToast(
      'success',
      preset === 'default'
        ? 'আল-আকসা মডেল মাদরাসার মূল ফরম্যাট লোড হয়েছে।'
        : 'নতুন ফাঁকা সাপ্তাহিক তালিকা তৈরি হয়েছে।'
    );
  };

  // Extra Columns
  const handleAddExtraColumn = () => {
    const label = newColLabel.trim();
    if (!label) {
      showToast('error', 'নতুন কলামের নাম লিখুন।');
      return;
    }
    const col: WeeklyExtraColumn = {
      id: `wcol-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label,
    };
    updateField('extraColumns', [...extraColumns, col]);
    setNewColLabel('');
    showToast('success', `“${label}” কলামটি যুক্ত হয়েছে।`);
  };

  const handleRenameExtraColumn = (colId: string, label: string) => {
    updateField(
      'extraColumns',
      extraColumns.map((c) => (c.id === colId ? { ...c, label } : c))
    );
  };

  const handleDeleteExtraColumn = (colId: string) => {
    const nextCols = extraColumns.filter((c) => c.id !== colId);
    const nextDays = config.days.map((day) => ({
      ...day,
      rows: day.rows.map((row) => {
        if (!row.extraValues || !(colId in row.extraValues)) return row;
        const copy = { ...row.extraValues };
        delete copy[colId];
        return { ...row, extraValues: copy };
      }),
    }));
    onChangeConfig({ ...config, extraColumns: nextCols, days: nextDays });
  };

  // Day Handlers
  const handleAddDay = () => {
    const name = newDayName.trim() || `দিন ${config.days.length + 1}`;
    const ts = Date.now();
    const subjectNames =
      activeDay && activeDay.rows.length > 0
        ? activeDay.rows.map((r) => r.subject)
        : DEFAULT_WEEKLY_SUBJECTS;
    const newDay: WeeklyDayBlock = {
      id: `day-${ts}-${Math.floor(Math.random() * 1000)}`,
      dayName: name,
      rows: subjectNames.map((subject, idx) => ({
        id: `drow-${ts}-${idx}`,
        subject,
        task: '',
        extraValues: {},
      })),
    };
    const nextDays = [...config.days, newDay];
    updateField('days', nextDays);
    setSelectedDayIdx(nextDays.length - 1);
    setNewDayName('');
    showToast('success', `“${name}” যুক্ত হয়েছে।`);
  };

  const handleRenameDay = (dayIdx: number, dayName: string) => {
    updateField(
      'days',
      config.days.map((d, i) => (i === dayIdx ? { ...d, dayName } : d))
    );
  };

  const handleMoveDay = (dayIdx: number, dir: -1 | 1) => {
    const target = dayIdx + dir;
    if (target < 0 || target >= config.days.length) return;
    const next = [...config.days];
    const [moved] = next.splice(dayIdx, 1);
    next.splice(target, 0, moved);
    updateField('days', next);
    setSelectedDayIdx(target);
  };

  const handleDuplicateDay = (dayIdx: number) => {
    const src = config.days[dayIdx];
    if (!src) return;
    const ts = Date.now();
    const copy: WeeklyDayBlock = {
      id: `day-copy-${ts}`,
      dayName: `${src.dayName} (কপি)`,
      rows: src.rows.map((r, i) => ({
        ...r,
        id: `drow-copy-${ts}-${i}`,
        extraValues: r.extraValues ? { ...r.extraValues } : {},
      })),
    };
    const next = [...config.days];
    next.splice(dayIdx + 1, 0, copy);
    updateField('days', next);
    setSelectedDayIdx(dayIdx + 1);
  };

  const handleDeleteDay = (dayIdx: number) => {
    if (config.days.length <= 1) {
      showToast('error', 'তালিকায় অন্তত একটি দিন থাকতে হবে।');
      return;
    }
    const next = config.days.filter((_, i) => i !== dayIdx);
    updateField('days', next);
    setSelectedDayIdx(Math.max(0, Math.min(dayIdx, next.length - 1)));
  };

  // Subject Row Handlers inside active day
  const handleAddSubjectRow = (dayIdx: number) => {
    const newRow: WeeklySubjectRow = {
      id: `srow-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      subject: 'নতুন বিষয়',
      task: '',
      extraValues: {},
    };
    updateField(
      'days',
      config.days.map((d, i) => (i === dayIdx ? { ...d, rows: [...d.rows, newRow] } : d))
    );
  };

  const handleUpdateSubjectRow = (
    dayIdx: number,
    rowIdx: number,
    patch: Partial<WeeklySubjectRow>
  ) => {
    updateField(
      'days',
      config.days.map((d, i) => {
        if (i !== dayIdx) return d;
        return {
          ...d,
          rows: d.rows.map((r, j) => (j === rowIdx ? { ...r, ...patch } : r)),
        };
      })
    );
  };

  const handleUpdateRowExtra = (dayIdx: number, rowIdx: number, colId: string, value: string) => {
    updateField(
      'days',
      config.days.map((d, i) => {
        if (i !== dayIdx) return d;
        return {
          ...d,
          rows: d.rows.map((r, j) => {
            if (j !== rowIdx) return r;
            return {
              ...r,
              extraValues: {
                ...(r.extraValues || {}),
                [colId]: value,
              },
            };
          }),
        };
      })
    );
  };

  const handleMoveSubjectRow = (dayIdx: number, rowIdx: number, dir: -1 | 1) => {
    updateField(
      'days',
      config.days.map((d, i) => {
        if (i !== dayIdx) return d;
        const target = rowIdx + dir;
        if (target < 0 || target >= d.rows.length) return d;
        const rows = [...d.rows];
        const [moved] = rows.splice(rowIdx, 1);
        rows.splice(target, 0, moved);
        return { ...d, rows };
      })
    );
  };

  const handleDeleteSubjectRow = (dayIdx: number, rowIdx: number) => {
    const day = config.days[dayIdx];
    if (!day || day.rows.length <= 1) {
      showToast('error', 'প্রতিটি দিনে অন্তত একটি বিষয় থাকতে হবে।');
      return;
    }
    updateField(
      'days',
      config.days.map((d, i) =>
        i === dayIdx ? { ...d, rows: d.rows.filter((_, j) => j !== rowIdx) } : d
      )
    );
  };

  const handleApplySubjectToAllDays = (subjectName: string, rowIdx: number) => {
    const trimmed = subjectName.trim();
    if (!trimmed) return;
    updateField(
      'days',
      config.days.map((d) => ({
        ...d,
        rows: d.rows.map((r, j) => (j === rowIdx ? { ...r, subject: trimmed } : r)),
      }))
    );
    showToast('success', `“${trimmed}” সব দিনের ${rowIdx + 1} নং সারিতে আপডেট হয়েছে।`);
  };

  // Instructions
  const handleAddInstruction = () => {
    const text = newInstruction.trim();
    if (!text) return;
    updateField('instructions', [...config.instructions, text]);
    setNewInstruction('');
  };

  const handleUpdateInstruction = (idx: number, value: string) => {
    updateField(
      'instructions',
      config.instructions.map((item, i) => (i === idx ? value : item))
    );
  };

  const handleMoveInstruction = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= config.instructions.length) return;
    const next = [...config.instructions];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    updateField('instructions', next);
  };

  const handleDeleteInstruction = (idx: number) => {
    updateField(
      'instructions',
      config.instructions.filter((_, i) => i !== idx)
    );
  };

  const tabs: { id: EditorTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    [
      { id: 'days', label: `দিন ও পড়া (${config.days.length})`, icon: CalendarDays },
      { id: 'header', label: 'হেডার ও লোগো', icon: Building2 },
      { id: 'columns', label: 'কলাম ও পেইজ', icon: Columns3 },
      {
        id: 'instructions',
        label: `অভিভাবকের করণীয় (${config.instructions.length})`,
        icon: ListChecks,
      },
      { id: 'signatures', label: 'স্বাক্ষর ও শিক্ষক', icon: PenTool },
    ];

  const inputClass =
    'w-full px-3 py-2 text-[13px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-colors';
  const labelClass =
    'block text-[11.5px] font-bold text-slate-600 dark:text-slate-300 mb-1 tracking-wide';

  return (
    <div className="space-y-4">
      {/* Quick Action & Preset Strip */}
      <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-3 sm:p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] font-extrabold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1 mr-1">
            <Sparkles className="w-3.5 h-3.5" />
            ফরম্যাট:
          </span>
          <button
            type="button"
            onClick={() => applyPreset('default')}
            className="btn-anim btn-anim-emerald px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            মূল ফরম্যাট (আল-আকসা)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('blank')}
            className="btn-anim px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            নতুন ফাঁকা তালিকা
          </button>
          {savedLists.length > 0 && (
            <button
              type="button"
              onClick={() => setShowSavedList((v) => !v)}
              className="btn-anim px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              সংরক্ষিত ({savedLists.length})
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
              const active = resolvePageSize(config.pageSize) === sz;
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
            onClick={handleSave}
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
            প্রিন্ট ({MADRASA_PAGE_DIMENSIONS[resolvePageSize(config.pageSize)].shortLabel})
          </button>
        </div>
      </div>

      {/* Inline Feedback */}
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

      {/* Saved Lists Drawer */}
      {showSavedList && savedLists.length > 0 && (
        <div className="panel-enter rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[14px] font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              সংরক্ষিত সাপ্তাহিক পরিক্ষার তালিকা
            </h3>
            <button
              type="button"
              onClick={() => setShowSavedList(false)}
              className="text-[12px] font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {savedLists.map((item) => (
              <div
                key={item.id}
                className="card-interactive rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3 flex flex-col gap-2"
              >
                <div>
                  <p className="text-[13px] font-bold text-slate-900 dark:text-white truncate">
                    {item.sheetNoLabel || item.listTitle} · {item.classLabel}
                  </p>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {item.institutionName} · {item.dateRangeText}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onLoadList(item);
                      setShowSavedList(false);
                      setSelectedDayIdx(0);
                      showToast('success', 'সংরক্ষিত তালিকা লোড হয়েছে।');
                    }}
                    className="btn-anim btn-anim-emerald flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11.5px] font-bold cursor-pointer"
                  >
                    লোড করুন
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteList(item.id);
                      showToast('success', 'তালিকাটি মুছে ফেলা হয়েছে।');
                    }}
                    className="btn-anim p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Split Workspace: Left Editor + Right Sticky A4 Preview */}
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
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm shadow-emerald-600/20'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 dark:hover:text-emerald-300 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            {/* TAB 1: DAYS & SUBJECT TASKS */}
            {activeTab === 'days' && (
              <div className="panel-enter space-y-4">
                {/* Day Pill Selector */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {config.days.map((day, idx) => {
                      const active = idx === safeDayIdx;
                      return (
                        <button
                          key={day.id}
                          type="button"
                          onClick={() => setSelectedDayIdx(idx)}
                          className={`btn-anim px-3 py-1.5 rounded-xl text-[12.5px] font-bold border cursor-pointer transition-all ${
                            active
                              ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                          }`}
                        >
                          {day.dayName || `দিন ${idx + 1}`}
                        </button>
                      );
                    })}
                  </div>

                  {/* Add New Day */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={newDayName}
                      onChange={(e) => setNewDayName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddDay();
                        }
                      }}
                      placeholder="নতুন দিন যোগ করুন (যেমন: শুক্রবার)"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={handleAddDay}
                      className="btn-anim btn-anim-emerald shrink-0 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      দিন যোগ করুন
                    </button>
                  </div>
                </div>

                {/* Active Day Editor */}
                {activeDay && (
                  <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-700">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span className="text-[11.5px] font-extrabold text-emerald-700 dark:text-emerald-300 shrink-0">
                          বার/দিন:
                        </span>
                        <input
                          type="text"
                          value={activeDay.dayName}
                          onChange={(e) => handleRenameDay(safeDayIdx, e.target.value)}
                          className={`${inputClass} max-w-[180px] font-bold`}
                        />
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveDay(safeDayIdx, -1)}
                          disabled={safeDayIdx === 0}
                          title="দিন উপরে নিন"
                          className="btn-anim p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveDay(safeDayIdx, 1)}
                          disabled={safeDayIdx === config.days.length - 1}
                          title="দিন নিচে নিন"
                          className="btn-anim p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateDay(safeDayIdx)}
                          title="এই দিনটি কপি করুন"
                          className="btn-anim p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-teal-600 dark:text-teal-300 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDay(safeDayIdx)}
                          title="দিনটি মুছে ফেলুন"
                          className="btn-anim p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Subject Rows */}
                    <div className="space-y-2.5">
                      {activeDay.rows.map((row, rowIdx) => (
                        <div
                          key={row.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                              বিষয় #{rowIdx + 1}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleApplySubjectToAllDays(row.subject, rowIdx)}
                                title="এই বিষয়ের নাম সব দিনে প্রয়োগ করুন"
                                className="btn-anim px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10.5px] font-bold cursor-pointer"
                              >
                                সব দিনে দিন
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveSubjectRow(safeDayIdx, rowIdx, -1)}
                                disabled={rowIdx === 0}
                                className="btn-anim p-1 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveSubjectRow(safeDayIdx, rowIdx, 1)}
                                disabled={rowIdx === activeDay.rows.length - 1}
                                className="btn-anim p-1 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSubjectRow(safeDayIdx, rowIdx)}
                                className="btn-anim p-1 rounded-md bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div>
                              <label className={labelClass}>{config.colSubjectLabel || 'বিষয়'}</label>
                              <input
                                type="text"
                                value={row.subject}
                                onChange={(e) =>
                                  handleUpdateSubjectRow(safeDayIdx, rowIdx, {
                                    subject: e.target.value,
                                  })
                                }
                                placeholder="আরবী / বাংলা"
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className={labelClass}>
                                {config.colTaskLabel || 'পড়া / বাড়ির কাজ'}
                              </label>
                              <input
                                type="text"
                                dir="auto"
                                value={row.task}
                                onChange={(e) =>
                                  handleUpdateSubjectRow(safeDayIdx, rowIdx, {
                                    task: e.target.value,
                                  })
                                }
                                placeholder="পড়া / বাড়ির কাজ লিখুন (ফাঁকা রাখলে খালি থাকবে)"
                                className={inputClass}
                              />
                            </div>
                          </div>

                          {extraColumns.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                              {extraColumns.map((col) => (
                                <div key={col.id}>
                                  <label className={labelClass}>{col.label}</label>
                                  <input
                                    type="text"
                                    dir="auto"
                                    value={row.extraValues?.[col.id] || ''}
                                    onChange={(e) =>
                                      handleUpdateRowExtra(
                                        safeDayIdx,
                                        rowIdx,
                                        col.id,
                                        e.target.value
                                      )
                                    }
                                    placeholder={`${col.label} লিখুন`}
                                    className={inputClass}
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddSubjectRow(safeDayIdx)}
                      className="btn-anim w-full py-2 rounded-xl border-2 border-dashed border-emerald-300 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      “{activeDay.dayName}”-এ নতুন বিষয় যোগ করুন
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: HEADER & LOGO */}
            {activeTab === 'header' && (
              <div className="panel-enter space-y-4">
                <div>
                  <label className={labelClass}>মাদরাসার নাম</label>
                  <input
                    type="text"
                    value={config.institutionName}
                    onChange={(e) => updateField('institutionName', e.target.value)}
                    placeholder="আল-আকসা মডেল মাদরাসা"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>ঠিকানা</label>
                  <input
                    type="text"
                    value={config.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    placeholder="পদমশ্রী সিমেরহাটি, মদন, নেত্রকোনা ।"
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelClass}>শ্রেণি ও শিক্ষাবর্ষ</label>
                    <input
                      type="text"
                      value={config.classLabel}
                      onChange={(e) => updateField('classLabel', e.target.value)}
                      placeholder="শ্রেণি : প্লে/২০২৬ইং"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>তালিকার শিরোনাম</label>
                    <input
                      type="text"
                      value={config.listTitle}
                      onChange={(e) => updateField('listTitle', e.target.value)}
                      placeholder="সাপ্তাহিক পরিক্ষার তালিকা"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelClass}>শিট নম্বর</label>
                    <input
                      type="text"
                      value={config.sheetNoLabel}
                      onChange={(e) => updateField('sheetNoLabel', e.target.value)}
                      placeholder="শিট নং :- ০৯"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>তারিখ / সপ্তাহের সময়কাল</label>
                    <input
                      type="text"
                      value={config.dateRangeText}
                      onChange={(e) => updateField('dateRangeText', e.target.value)}
                      placeholder="তারিখ: ২০/০৬/২৬ ইং হইতে ২৫/০৬/২৬ ইং পর্যন্ত ।"
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Logo Upload */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="h-14 w-14 rounded-xl border border-dashed border-emerald-400 dark:border-emerald-700 bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden shrink-0">
                      {config.logoDataUrl ? (
                        <img
                          src={config.logoDataUrl}
                          alt="Logo"
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <ImagePlus className="w-6 h-6 text-emerald-500/70" />
                      )}
                    </div>
                    <div>
                      <p className="text-[13px] font-bold text-slate-900 dark:text-white">
                        মাদরাসার লোগো (ঐচ্ছিক)
                      </p>
                      <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                        আপলোড করলে হেডারের বাম পাশে সুন্দরভাবে দেখাবে।
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadImage(e, 'logoDataUrl', 'লোগো')}
                    />
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="btn-anim btn-anim-emerald px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-bold cursor-pointer"
                    >
                      লোগো যুক্ত করুন
                    </button>
                    {config.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => updateField('logoDataUrl', '')}
                        className="btn-anim px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 text-[12px] font-bold cursor-pointer"
                      >
                        বাদ দিন
                      </button>
                    )}
                  </div>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer select-none rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 bg-white dark:bg-slate-900/50">
                  <input
                    type="checkbox"
                    checked={Boolean(config.showWatermark)}
                    onChange={(e) => updateField('showWatermark', e.target.checked)}
                    className="h-4 w-4 rounded accent-emerald-600"
                  />
                  <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
                    পৃষ্ঠার পেছনে হালকা জলছাপ (Watermark) দেখান
                  </span>
                </label>
              </div>
            )}

            {/* TAB 3: COLUMNS & DOTTED LINES */}
            {activeTab === 'columns' && (
              <div className="panel-enter space-y-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
                  <h3 className="text-[13px] font-extrabold text-slate-900 dark:text-white">
                    মূল কলামের শিরোনামসমূহ
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={labelClass}>কলাম ১</label>
                      <input
                        type="text"
                        value={config.colDayLabel}
                        onChange={(e) => updateField('colDayLabel', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>কলাম ২</label>
                      <input
                        type="text"
                        value={config.colSubjectLabel}
                        onChange={(e) => updateField('colSubjectLabel', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>কলাম ৩</label>
                      <input
                        type="text"
                        value={config.colTaskLabel}
                        onChange={(e) => updateField('colTaskLabel', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[13px] font-extrabold text-slate-800 dark:text-slate-100">
                      পেইজ সাইজ নির্বাচন করুন
                    </span>
                    <span className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">
                      ফাঁকা ঘরে কোনো ডট বা ড্যাশ থাকবে না (সম্পূর্ণ ব্ল্যাংক থাকবে)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(['a4', 'legal'] as MadrasaPageSize[]).map((sz) => {
                      const active = resolvePageSize(config.pageSize) === sz;
                      const dim = MADRASA_PAGE_DIMENSIONS[sz];
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => updateField('pageSize', sz)}
                          className={`btn-anim px-3.5 py-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                            active
                              ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 shadow-sm'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 hover:border-emerald-400'
                          }`}
                        >
                          <div className="text-[13px] font-extrabold">{dim.shortLabel}</div>
                          <div className="text-[11px] opacity-80">{dim.label}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-3">
                  <div>
                    <h3 className="text-[13px] font-extrabold text-emerald-900 dark:text-emerald-200">
                      অতিরিক্ত কলাম যোগ করুন (যেমন: তারিখ, নম্বর, মন্তব্য, স্বাক্ষর)
                    </h3>
                    <p className="text-[11.5px] text-slate-600 dark:text-slate-400 mt-0.5">
                      যেকোনো নতুন কলাম যোগ করলে “দিন ও পড়া” ট্যাবে ও প্রিন্ট শিটে চলে আসবে।
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={newColLabel}
                      onChange={(e) => setNewColLabel(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddExtraColumn();
                        }
                      }}
                      placeholder="কলামের নাম লিখুন (যেমন: মন্তব্য / নম্বর)"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={handleAddExtraColumn}
                      className="btn-anim btn-anim-emerald shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12.5px] font-bold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      কলাম যোগ করুন
                    </button>
                  </div>
                  {extraColumns.length > 0 && (
                    <div className="space-y-2 pt-1">
                      {extraColumns.map((col, idx) => (
                        <div
                          key={col.id}
                          className="flex items-center gap-2 bg-white dark:bg-slate-900 p-2 rounded-xl border border-emerald-200/70 dark:border-emerald-800/60"
                        >
                          <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 px-2 shrink-0">
                            অতিরিক্ত {idx + 1}
                          </span>
                          <input
                            type="text"
                            value={col.label}
                            onChange={(e) => handleRenameExtraColumn(col.id, e.target.value)}
                            className={inputClass}
                          />
                          <button
                            type="button"
                            onClick={() => handleDeleteExtraColumn(col.id)}
                            className="btn-anim p-2 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: GUARDIAN INSTRUCTIONS */}
            {activeTab === 'instructions' && (
              <div className="panel-enter space-y-4">
                <div>
                  <label className={labelClass}>নির্দেশিকার শিরোনাম</label>
                  <input
                    type="text"
                    value={config.instructionsHeading}
                    onChange={(e) => updateField('instructionsHeading', e.target.value)}
                    placeholder="অভিভাবকদের করণীয় :"
                    className={inputClass}
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newInstruction}
                    onChange={(e) => setNewInstruction(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddInstruction();
                      }
                    }}
                    placeholder="নতুন নির্দেশনা লিখে যোগ করুন"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={handleAddInstruction}
                    className="btn-anim btn-anim-emerald shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12.5px] font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    যোগ করুন
                  </button>
                </div>

                <div className="space-y-2.5">
                  {config.instructions.map((item, idx) => (
                    <div
                      key={`wi-${idx}`}
                      className="flex items-start gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-2.5"
                    >
                      <span className="h-6 w-6 rounded-lg bg-emerald-600/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[11.5px] font-extrabold flex items-center justify-center shrink-0 mt-1">
                        {idx + 1}
                      </span>
                      <textarea
                        rows={2}
                        value={item}
                        onChange={(e) => handleUpdateInstruction(idx, e.target.value)}
                        className={inputClass}
                      />
                      <div className="flex flex-col gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveInstruction(idx, -1)}
                          disabled={idx === 0}
                          className="btn-anim p-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveInstruction(idx, 1)}
                          disabled={idx === config.instructions.length - 1}
                          className="btn-anim p-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteInstruction(idx)}
                          className="btn-anim p-1 rounded-md bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                  <label className={labelClass}>নিচের অতিরিক্ত নোট (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={config.footerNote || ''}
                    onChange={(e) => updateField('footerNote', e.target.value)}
                    placeholder="যেমন: বিঃ দ্রঃ জরুরি প্রয়োজনে শ্রেণি শিক্ষকের সাথে যোগাযোগ করুন।"
                    className={inputClass}
                  />
                </div>
              </div>
            )}

            {/* TAB 5: SIGNATURES */}
            {activeTab === 'signatures' && (
              <div className="panel-enter space-y-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
                  <h3 className="text-[13.5px] font-extrabold text-slate-900 dark:text-white">
                    শ্রেণি শিক্ষক (ডান পাশে)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>পদবি</label>
                      <input
                        type="text"
                        value={config.teacherTitle}
                        onChange={(e) => updateField('teacherTitle', e.target.value)}
                        placeholder="শ্রেণি শিক্ষক"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>নাম ও মোবাইল নম্বর</label>
                      <input
                        type="text"
                        value={config.teacherNameAndPhone}
                        onChange={(e) => updateField('teacherNameAndPhone', e.target.value)}
                        placeholder="মুফতি রিয়াজুল ইসলাম - ০১৩৪১-৯৭৪০৮৪"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <div className="h-12 w-36 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                      {config.teacherSignatureDataUrl ? (
                        <img
                          src={config.teacherSignatureDataUrl}
                          alt="Teacher signature"
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <span className="text-[11px] text-slate-400">স্বাক্ষর (ঐচ্ছিক)</span>
                      )}
                    </div>
                    <input
                      ref={teacherSigRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadImage(e, 'teacherSignatureDataUrl', 'শিক্ষকের স্বাক্ষর')
                      }
                    />
                    <button
                      type="button"
                      onClick={() => teacherSigRef.current?.click()}
                      className="btn-anim btn-anim-emerald px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-bold cursor-pointer"
                    >
                      স্বাক্ষর আপলোড
                    </button>
                    {config.teacherSignatureDataUrl && (
                      <button
                        type="button"
                        onClick={() => updateField('teacherSignatureDataUrl', '')}
                        className="btn-anim px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 text-[12px] font-bold cursor-pointer"
                      >
                        বাদ দিন
                      </button>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-3">
                  <div>
                    <h3 className="text-[13.5px] font-extrabold text-emerald-900 dark:text-emerald-200">
                      ২য় স্বাক্ষরকারী (ঐচ্ছিক — যেমন: মুহতামিম / অভিভাবক)
                    </h3>
                    <p className="text-[11.5px] text-slate-600 dark:text-slate-400 mt-0.5">
                      ফাঁকা রাখলে মূল ফরম্যাটের মতো শুধু শ্রেণি শিক্ষকের তথ্য দেখাবে।
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>পদবি</label>
                      <input
                        type="text"
                        value={config.secondarySignTitle || ''}
                        onChange={(e) => updateField('secondarySignTitle', e.target.value)}
                        placeholder="মুহতামিম / প্রধান শিক্ষক"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>নাম</label>
                      <input
                        type="text"
                        value={config.secondarySignName || ''}
                        onChange={(e) => updateField('secondarySignName', e.target.value)}
                        placeholder="নাম (ঐচ্ছিক)"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <div className="h-12 w-36 rounded-xl border border-dashed border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                      {config.secondarySignatureDataUrl ? (
                        <img
                          src={config.secondarySignatureDataUrl}
                          alt="Secondary signature"
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <span className="text-[11px] text-slate-400">স্বাক্ষর (ঐচ্ছিক)</span>
                      )}
                    </div>
                    <input
                      ref={secondarySigRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadImage(e, 'secondarySignatureDataUrl', '২য় স্বাক্ষরের ছবি')
                      }
                    />
                    <button
                      type="button"
                      onClick={() => secondarySigRef.current?.click()}
                      className="btn-anim btn-anim-emerald px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-bold cursor-pointer"
                    >
                      স্বাক্ষর আপলোড
                    </button>
                    {config.secondarySignatureDataUrl && (
                      <button
                        type="button"
                        onClick={() => updateField('secondarySignatureDataUrl', '')}
                        className="btn-anim px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 text-[12px] font-bold cursor-pointer"
                      >
                        বাদ দিন
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT STICKY A4 LIVE PREVIEW */}
        <div className="xl:sticky xl:top-[76px] space-y-3">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[12px] font-extrabold text-slate-700 dark:text-slate-200">
                ডিজাইন ({MADRASA_WEEKLY_DESIGNS.length}টি)
              </span>
              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1">
                <button
                  type="button"
                  onClick={() => handleZoomStep(-1)}
                  title="ছোট করুন"
                  className="btn-anim p-1 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-1.5 text-[11.5px] font-bold text-slate-700 dark:text-slate-200 tabular-nums min-w-[40px] text-center">
                  {Math.round(effectiveScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => handleZoomStep(1)}
                  title="বড় করুন"
                  className="btn-anim p-1 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomValue(null)}
                  title="পুরো পাতা স্ক্রিনে ফিট করুন"
                  className={`btn-anim px-2 py-0.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                    zoomValue === null
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                  }`}
                >
                  ফিট
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {MADRASA_WEEKLY_DESIGNS.map((design) => {
                const selected = config.design === design.id;
                return (
                  <button
                    key={design.id}
                    type="button"
                    onClick={() => updateField('design', design.id as WeeklyExamDesignId)}
                    title={design.subtitle}
                    className={`btn-anim px-2.5 py-1.5 rounded-xl text-[11.5px] font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:border-emerald-300 dark:hover:border-emerald-700'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: design.accentHex }}
                    />
                    <span>{design.name}</span>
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
              testIdPrefix="weekly-font"
              compact
            />
          </div>

          <ScaledA4Preview
            zoom={zoomValue}
            onEffectiveScaleChange={setEffectiveScale}
            widthMm={MADRASA_PAGE_DIMENSIONS[resolvePageSize(config.pageSize)].widthMm}
            heightMm={MADRASA_PAGE_DIMENSIONS[resolvePageSize(config.pageSize)].heightMm}
          >
            <MadrasaWeeklyListSheet data={config} />
          </ScaledA4Preview>
        </div>
      </div>
    </div>
  );
};
