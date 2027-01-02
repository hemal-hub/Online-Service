import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpenCheck,
  Building2,
  Check,
  Columns3,
  Copy,
  Download,
  FilePlus2,
  FileText,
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
  ExamRoutineData,
  ExamRoutineDesignId,
  ExamRoutineExtraColumn,
  ExamRoutineRow,
} from '../types';
import {
  createDefaultExamRoutine,
  EXAM_ROUTINE_DESIGNS,
  validateExamRoutine,
} from '../utils/institutionalLogic';
import { DocumentFontControls } from './DocumentFontControls';
import { ExamRoutineDocumentSheet } from './ExamRoutineDocumentSheet';
import { MadrasaAccountEditor } from './MadrasaAccountEditor';
import { MadrasaAccountConfig } from '../utils/madrasaAccountLogic';
import { MadrasaWeeklyListEditor } from './MadrasaWeeklyListEditor';
import { ScaledA4Preview } from './ScaledA4Preview';
import {
  MADRASA_PAGE_DIMENSIONS,
  MadrasaPageSize,
  MadrasaWeeklyListConfig,
  resolvePageSize,
} from '../utils/madrasaWeeklyLogic';

export type MadrasaWorkSection = 'weekly' | 'routine' | 'accounts';

interface MadrasaWorkStudioProps {
  activeSection: MadrasaWorkSection;
  onSelectSection: (section: MadrasaWorkSection) => void;
  weeklyList: MadrasaWeeklyListConfig;
  savedWeeklyLists: MadrasaWeeklyListConfig[];
  onChangeWeeklyList: (next: MadrasaWeeklyListConfig) => void;
  onSaveWeeklyList: (item: MadrasaWeeklyListConfig) => void;
  onLoadWeeklyList: (item: MadrasaWeeklyListConfig) => void;
  onDeleteWeeklyList: (id: string) => void;
  onPrintWeeklyList: () => void;
  onDownloadWeeklyList: () => void;
  examRoutine: ExamRoutineData;
  savedExamRoutines: ExamRoutineData[];
  onChangeExamRoutine: (next: ExamRoutineData) => void;
  onSaveExamRoutine: (er: ExamRoutineData) => void;
  onLoadExamRoutine: (er: ExamRoutineData) => void;
  onDeleteExamRoutine: (id: string) => void;
  onPrintExamRoutine: () => void;
  onDownloadExamRoutine: () => void;
  madrasaAccount: MadrasaAccountConfig;
  savedMadrasaAccounts: MadrasaAccountConfig[];
  onChangeMadrasaAccount: (next: MadrasaAccountConfig) => void;
  onSaveMadrasaAccount: (item: MadrasaAccountConfig) => void;
  onLoadMadrasaAccount: (item: MadrasaAccountConfig) => void;
  onDeleteMadrasaAccount: (id: string) => void;
  onPrintMadrasaAccount: () => void;
  onDownloadMadrasaAccount: () => void;
}

type EditorTab = 'header' | 'columns' | 'rows' | 'instructions' | 'signatures';

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const ZOOM_STEPS = [0.45, 0.55, 0.65, 0.78, 0.9, 1.0];

function createMadrasaTermSample(): ExamRoutineData {
  return {
    id: `er-${Date.now()}`,
    design: 'madrasah-emerald',
    arabicHeader: 'بسم الله الرحمن الرحيم',
    institutionNameBn: 'জামিয়া ইসলামিয়া দারুল উলূম মাদ্রাসা',
    addressBn: 'কেন্দ্রীয় সড়ক, সদর উপজেলা, বাংলাদেশ।',
    institutionNameEn: 'JAMIA ISLAMIA DARUL ULOOM MADRASAH',
    addressEn: 'Central Road, Sadar Upazila, Bangladesh.',
    websiteOrPhone: 'মোবাইল: ০১৭০০-০০০০০০',
    logoDataUrl: '',
    showWatermark: true,
    examTitle: '১ম সাময়িক পরীক্ষা (১ম - ৫ম শ্রেণি) ১৪৪৮ হিজরী',
    routineBadgeText: 'পরীক্ষার রুটিন',
    showAfternoonColumn: true,
    colDateLabel: 'তারিখ',
    colDayLabel: 'বার',
    colMorningLabel: 'সকাল (লিখিত)',
    colAfternoonLabel: 'বিকাল (মৌখিক)',
    extraColumns: [
      {
        id: 'col-time-sample',
        label: 'সময়',
      },
    ],
    rows: [
      {
        id: `m-row-1-${Date.now()}`,
        dateText: '১০/০৫/২০২৬ইং',
        dayName: 'রবিবার',
        morningSubject: 'আরবী ও কুরআন শিক্ষা',
        morningTag: '(লিখিত)',
        afternoonSubject: 'কুরআন মাজীদ তিলাওয়াত ও তাজবীদ',
        afternoonTag: '(মৌখিক)',
        extraValues: { 'col-time-sample': '৯:০০ - ১১:৩০' },
      },
      {
        id: `m-row-2-${Date.now()}`,
        dateText: '১১/০৫/২০২৬ইং',
        dayName: 'সোমবার',
        morningSubject: 'বাংলা',
        morningTag: '(লিখিত)',
        afternoonSubject: 'হাদীস শরীফ ও দোয়া',
        afternoonTag: '(মৌখিক)',
        extraValues: { 'col-time-sample': '৯:০০ - ১১:৩০' },
      },
      {
        id: `m-row-3-${Date.now()}`,
        dateText: '১২/০৫/২০২৬ইং',
        dayName: 'মঙ্গলবার',
        morningSubject: 'গণিত',
        morningTag: '(লিখিত)',
        afternoonSubject: 'মাসায়িল ও কালিমা',
        afternoonTag: '(মৌখিক)',
        extraValues: { 'col-time-sample': '৯:০০ - ১১:৩০' },
      },
      {
        id: `m-row-4-${Date.now()}`,
        dateText: '১৩/০৫/২০২৬ইং',
        dayName: 'বুধবার',
        morningSubject: 'ইংরেজি',
        morningTag: '(লিখিত)',
        afternoonSubject: 'আদইয়ায়ে মাসনূনাহ',
        afternoonTag: '(মৌখিক)',
        extraValues: { 'col-time-sample': '৯:০০ - ১১:৩০' },
      },
    ],
    instructionsHeading: 'পরীক্ষার্থীদের জন্য বিশেষ নির্দেশাবলী:',
    instructions: [
      'লিখিত পরীক্ষা সকাল ৯:০০ ঘটিকায় এবং মৌখিক পরীক্ষা বেলা ২:০০ ঘটিকায় শুরু হবে ইনশাআল্লাহ।',
      'পরীক্ষা শুরুর ২০ মিনিট পূর্বে নিজ নিজ আসনে উপস্থিত হতে হবে।',
      'প্রতিদিন প্রবেশপত্র ও প্রয়োজনীয় উপকরণ সঙ্গে আনতে হবে।',
      'অনিবার্য কারণে কোনো পরীক্ষা স্থগিত হলে পরবর্তী নোটিশে তারিখ জানানো হবে।',
    ],
    footerNote: 'বিঃ দ্রঃ পরীক্ষার সময়সূচি পরিবর্তনের অধিকার কর্তৃপক্ষ সংরক্ষণ করে।',
    controllerTitle: 'পরীক্ষা নিয়ন্ত্রক-',
    controllerName: 'মাওলানা আব্দুল্লাহ',
    signatureDataUrl: '',
    secondaryControllerTitle: 'মুহতামিম / প্রধান শিক্ষক-',
    secondaryControllerName: 'মুফতী মুহাম্মদ ইউসুফ',
    secondarySignatureDataUrl: '',
  };
}

function createBlankMadrasaRoutine(): ExamRoutineData {
  return {
    id: `er-${Date.now()}`,
    design: 'noorani-board',
    arabicHeader: 'بسم الله الرحمن الرحيم',
    institutionNameBn: 'মাদ্রাসার নাম লিখুন',
    addressBn: 'মাদ্রাসার সম্পূর্ণ ঠিকানা লিখুন',
    institutionNameEn: '',
    addressEn: '',
    websiteOrPhone: '',
    logoDataUrl: '',
    showWatermark: false,
    examTitle: 'পরীক্ষার নাম ও সন লিখুন',
    routineBadgeText: 'পরীক্ষার রুটিন',
    showAfternoonColumn: true,
    colDateLabel: 'তারিখ',
    colDayLabel: 'বার',
    colMorningLabel: 'সকাল (লিখিত)',
    colAfternoonLabel: 'বিকাল (মৌখিক)',
    extraColumns: [],
    rows: [
      {
        id: `blank-row-1-${Date.now()}`,
        dateText: '০১/০১/২০২৭ইং',
        dayName: 'রবিবার',
        morningSubject: 'বিষয়ের নাম লিখুন',
        morningTag: '',
        afternoonSubject: '',
        afternoonTag: '',
        extraValues: {},
      },
    ],
    instructionsHeading: 'পরীক্ষার্থীদের জন্য বিশেষ নির্দেশিকা:',
    instructions: ['পরীক্ষা শুরুর ২০ মিনিট পূর্বে নিজ আসন গ্রহণ করতে হবে।'],
    footerNote: '',
    controllerTitle: 'পরীক্ষা নিয়ন্ত্রক-',
    controllerName: '',
    signatureDataUrl: '',
    secondaryControllerTitle: '',
    secondaryControllerName: '',
    secondarySignatureDataUrl: '',
  };
}

export const MadrasaWorkStudio: React.FC<MadrasaWorkStudioProps> = ({
  activeSection,
  onSelectSection,
  weeklyList,
  savedWeeklyLists,
  onChangeWeeklyList,
  onSaveWeeklyList,
  onLoadWeeklyList,
  onDeleteWeeklyList,
  onPrintWeeklyList,
  onDownloadWeeklyList,
  examRoutine,
  savedExamRoutines,
  onChangeExamRoutine,
  onSaveExamRoutine,
  onLoadExamRoutine,
  onDeleteExamRoutine,
  onPrintExamRoutine,
  onDownloadExamRoutine,
  madrasaAccount,
  savedMadrasaAccounts,
  onChangeMadrasaAccount,
  onSaveMadrasaAccount,
  onLoadMadrasaAccount,
  onDeleteMadrasaAccount,
  onPrintMadrasaAccount,
  onDownloadMadrasaAccount,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('rows');
  const [zoomValue, setZoomValue] = useState<number | null>(null);
  const [effectiveScale, setEffectiveScale] = useState<number>(0.65);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [newColLabel, setNewColLabel] = useState('');
  const [newInstruction, setNewInstruction] = useState('');
  const [showSavedList, setShowSavedList] = useState(false);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const mainSigInputRef = useRef<HTMLInputElement | null>(null);
  const secondarySigInputRef = useRef<HTMLInputElement | null>(null);

  const extraColumns = examRoutine.extraColumns || [];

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
    }, 3200);
  };

  const updateField = <K extends keyof ExamRoutineData>(key: K, value: ExamRoutineData[K]) => {
    onChangeExamRoutine({ ...examRoutine, [key]: value });
  };

  const handleUploadImage = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoDataUrl' | 'signatureDataUrl' | 'secondarySignatureDataUrl',
    successLabel: string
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
        showToast('success', `${successLabel} সফলভাবে যুক্ত হয়েছে।`);
      }
    };
    reader.onerror = () => {
      showToast('error', 'ছবিটি পড়তে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    const err = validateExamRoutine(examRoutine);
    if (err) {
      showToast('error', err);
      return;
    }
    const payload: ExamRoutineData = {
      ...examRoutine,
      id: examRoutine.id || `er-${Date.now()}`,
      savedAt: new Date().toISOString(),
    };
    onChangeExamRoutine(payload);
    onSaveExamRoutine(payload);
    showToast('success', 'রুটিনটি সংরক্ষিত তালিকায় যুক্ত হয়েছে।');
  };

  const handlePrint = () => {
    const err = validateExamRoutine(examRoutine);
    if (err) {
      showToast('error', err);
      return;
    }
    onPrintExamRoutine();
  };

  const handleDownload = () => {
    const err = validateExamRoutine(examRoutine);
    if (err) {
      showToast('error', err);
      return;
    }
    onDownloadExamRoutine();
  };

  const applyPreset = (preset: 'noorani' | 'term' | 'blank') => {
    const next =
      preset === 'noorani'
        ? createDefaultExamRoutine()
        : preset === 'term'
          ? createMadrasaTermSample()
          : createBlankMadrasaRoutine();
    onChangeExamRoutine(next);
    showToast(
      'success',
      preset === 'noorani'
        ? 'নূরানী বোর্ড ১৪৪৮ ফরম্যাট লোড হয়েছে।'
        : preset === 'term'
          ? 'মাদ্রাসা সাময়িক পরীক্ষার নমুনা লোড হয়েছে।'
          : 'নতুন ফাঁকা রুটিন তৈরি হয়েছে।'
    );
  };

  // Extra Columns Handlers
  const handleAddExtraColumn = () => {
    const label = newColLabel.trim();
    if (!label) {
      showToast('error', 'নতুন কলামের শিরোনাম লিখুন।');
      return;
    }
    const col: ExamRoutineExtraColumn = {
      id: `col-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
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
    const nextRows = examRoutine.rows.map((row) => {
      if (!row.extraValues || !(colId in row.extraValues)) return row;
      const copy = { ...row.extraValues };
      delete copy[colId];
      return { ...row, extraValues: copy };
    });
    onChangeExamRoutine({
      ...examRoutine,
      extraColumns: nextCols,
      rows: nextRows,
    });
  };

  // Row Handlers
  const handleAddRow = () => {
    const nextExtraValues: Record<string, string> = {};
    extraColumns.forEach((col) => {
      nextExtraValues[col.id] = '';
    });
    const newRow: ExamRoutineRow = {
      id: `er-row-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      dateText: '',
      dayName: '',
      morningSubject: '',
      morningTag: '',
      afternoonSubject: '',
      afternoonTag: '',
      extraValues: nextExtraValues,
    };
    updateField('rows', [...examRoutine.rows, newRow]);
  };

  const handleUpdateRow = (index: number, patch: Partial<ExamRoutineRow>) => {
    const next = examRoutine.rows.map((row, idx) => (idx === index ? { ...row, ...patch } : row));
    updateField('rows', next);
  };

  const handleUpdateRowExtraValue = (index: number, colId: string, value: string) => {
    const next = examRoutine.rows.map((row, idx) => {
      if (idx !== index) return row;
      return {
        ...row,
        extraValues: {
          ...(row.extraValues || {}),
          [colId]: value,
        },
      };
    });
    updateField('rows', next);
  };

  const handleDuplicateRow = (index: number) => {
    const target = examRoutine.rows[index];
    if (!target) return;
    const copy: ExamRoutineRow = {
      ...target,
      id: `er-row-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      extraValues: target.extraValues ? { ...target.extraValues } : {},
    };
    const next = [...examRoutine.rows];
    next.splice(index + 1, 0, copy);
    updateField('rows', next);
  };

  const handleMoveRow = (index: number, dir: -1 | 1) => {
    const targetIndex = index + dir;
    if (targetIndex < 0 || targetIndex >= examRoutine.rows.length) return;
    const next = [...examRoutine.rows];
    const [item] = next.splice(index, 1);
    next.splice(targetIndex, 0, item);
    updateField('rows', next);
  };

  const handleDeleteRow = (index: number) => {
    if (examRoutine.rows.length <= 1) {
      showToast('error', 'রুটিনে অন্তত একটি সারি রাখতে হবে।');
      return;
    }
    updateField(
      'rows',
      examRoutine.rows.filter((_, idx) => idx !== index)
    );
  };

  // Instruction Handlers
  const handleAddInstruction = () => {
    const text = newInstruction.trim();
    if (!text) return;
    updateField('instructions', [...examRoutine.instructions, text]);
    setNewInstruction('');
  };

  const handleUpdateInstruction = (index: number, value: string) => {
    updateField(
      'instructions',
      examRoutine.instructions.map((item, idx) => (idx === index ? value : item))
    );
  };

  const handleMoveInstruction = (index: number, dir: -1 | 1) => {
    const targetIndex = index + dir;
    if (targetIndex < 0 || targetIndex >= examRoutine.instructions.length) return;
    const next = [...examRoutine.instructions];
    const [item] = next.splice(index, 1);
    next.splice(targetIndex, 0, item);
    updateField('instructions', next);
  };

  const handleDeleteInstruction = (index: number) => {
    updateField(
      'instructions',
      examRoutine.instructions.filter((_, idx) => idx !== index)
    );
  };

  const tabs: { id: EditorTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    [
      { id: 'header', label: 'হেডার ও লোগো', icon: Building2 },
      { id: 'columns', label: 'পরীক্ষা ও কলাম', icon: Columns3 },
      { id: 'rows', label: `রুটিন সারি (${examRoutine.rows.length})`, icon: FileText },
      {
        id: 'instructions',
        label: `নির্দেশিকা (${examRoutine.instructions.length})`,
        icon: ListChecks,
      },
      { id: 'signatures', label: 'স্বাক্ষর ও অনুমোদন', icon: PenTool },
    ];

  const inputClass =
    'w-full px-3 py-2 text-[13px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-colors';
  const labelClass =
    'block text-[11.5px] font-bold text-slate-600 dark:text-slate-300 mb-1 tracking-wide';

  return (
    <div className="panel-enter max-w-[1600px] mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
      {/* Shared Top Studio Header with Section Switcher */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 p-4 sm:p-5 text-white shadow-lg shadow-emerald-900/10">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -left-8 -bottom-14 h-40 w-40 rounded-full bg-amber-300/15 blur-2xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="h-12 w-12 shrink-0 rounded-2xl bg-white/15 border border-white/25 backdrop-blur flex items-center justify-center shadow-inner">
              <BookOpenCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight leading-snug">
                মাদ্রাসার কাজ —{' '}
                {activeSection === 'weekly'
                  ? 'সাপ্তাহিক পরিক্ষার তালিকা'
                  : activeSection === 'accounts'
                    ? 'আয়-ব্যয়ের হিসাব'
                    : 'পরীক্ষার রুটিন'}
              </h1>
              <p className="text-[12.5px] sm:text-[13px] text-emerald-50/90 mt-0.5 leading-relaxed">
                {activeSection === 'weekly'
                  ? 'আল-আকসা মডেল মাদরাসার ফরম্যাটে সাপ্তাহিক তালিকা — দিন, বিষয়, পড়া, অতিরিক্ত কলাম, অভিভাবকের করণীয়, লোগো ও স্বাক্ষর সবকিছু ইচ্ছেমতো পরিবর্তন করুন।'
                  : activeSection === 'accounts'
                    ? 'মাসওয়ারী ও বাৎসরিক আয়-ব্যয়ের পূর্ণাঙ্গ হিসাব — মাস, আয়/ব্যয়ের খাত, পূর্বের আয়/ঋণ জের, লোগো, জলছাপ, ফন্ট, পেইজ সাইজ ও সব লেবেল ইচ্ছেমতো পরিবর্তন করুন।'
                    : 'নূরানী বোর্ড ১৪৪৮ ফরম্যাটে রেডি রুটিন — হেডার, লোগো, কলাম, সারি, নির্দেশিকা, নোট ও দুইজন স্বাক্ষরকারী সবকিছু ইচ্ছেমতো পরিবর্তন বা যুক্ত করুন।'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 bg-white/15 p-1.5 rounded-2xl border border-white/25 backdrop-blur self-start lg:self-center shrink-0 max-w-full overflow-x-auto">
            <button
              type="button"
              onClick={() => onSelectSection('weekly')}
              className={`btn-anim whitespace-nowrap shrink-0 px-3 py-2 rounded-xl text-[12px] font-extrabold cursor-pointer transition-all ${
                activeSection === 'weekly'
                  ? 'bg-white text-emerald-800 shadow-md'
                  : 'text-white hover:bg-white/15'
              }`}
            >
              সাপ্তাহিক পরিক্ষার তালিকা
            </button>
            <button
              type="button"
              onClick={() => onSelectSection('routine')}
              className={`btn-anim whitespace-nowrap shrink-0 px-3 py-2 rounded-xl text-[12px] font-extrabold cursor-pointer transition-all ${
                activeSection === 'routine'
                  ? 'bg-white text-emerald-800 shadow-md'
                  : 'text-white hover:bg-white/15'
              }`}
            >
              পরীক্ষার রুটিন
            </button>
            <button
              type="button"
              data-testid="madrasa-tab-accounts"
              onClick={() => onSelectSection('accounts')}
              className={`btn-anim whitespace-nowrap shrink-0 px-3 py-2 rounded-xl text-[12px] font-extrabold cursor-pointer transition-all ${
                activeSection === 'accounts'
                  ? 'bg-white text-emerald-800 shadow-md'
                  : 'text-white hover:bg-white/15'
              }`}
            >
              আয়-ব্যয়ের হিসাব
            </button>
          </div>
        </div>
      </div>

      {activeSection === 'weekly' ? (
        <MadrasaWeeklyListEditor
          config={weeklyList}
          savedLists={savedWeeklyLists}
          onChangeConfig={onChangeWeeklyList}
          onSaveList={onSaveWeeklyList}
          onLoadList={onLoadWeeklyList}
          onDeleteList={onDeleteWeeklyList}
          onPrint={onPrintWeeklyList}
          onDownload={onDownloadWeeklyList}
        />
      ) : activeSection === 'accounts' ? (
        <MadrasaAccountEditor
          config={madrasaAccount}
          savedList={savedMadrasaAccounts}
          onChangeConfig={onChangeMadrasaAccount}
          onSave={onSaveMadrasaAccount}
          onLoad={onLoadMadrasaAccount}
          onDelete={onDeleteMadrasaAccount}
          onPrint={onPrintMadrasaAccount}
          onDownload={onDownloadMadrasaAccount}
        />
      ) : (
        <>
          {/* Exam Routine Quick Action & Preset Strip */}
          <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-3 sm:p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-extrabold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1 mr-1">
                <Sparkles className="w-3.5 h-3.5" />
                ফরম্যাট:
              </span>
              <button
                type="button"
                onClick={() => applyPreset('noorani')}
                className="btn-anim btn-anim-emerald px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                নূরানী বোর্ড ১৪৪৮
              </button>
              <button
                type="button"
                onClick={() => applyPreset('term')}
                className="btn-anim px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[12px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                মাদ্রাসা সাময়িক পরীক্ষা
              </button>
              <button
                type="button"
                onClick={() => applyPreset('blank')}
                className="btn-anim px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[12px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer inline-flex items-center gap-1.5"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                নতুন ফাঁকা রুটিন
              </button>
              {savedExamRoutines.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowSavedList((v) => !v)}
                  className="btn-anim px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-[12px] font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  সংরক্ষিত ({savedExamRoutines.length})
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
                  const active = resolvePageSize(examRoutine.pageSize) === sz;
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
                onClick={handleDownload}
                className="btn-anim btn-anim-soft px-3.5 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                প্রিন্ট ফাইল
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="btn-anim btn-anim-emerald px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-[12.5px] font-extrabold shadow-md shadow-emerald-600/20 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                প্রিন্ট ({MADRASA_PAGE_DIMENSIONS[resolvePageSize(examRoutine.pageSize)].shortLabel})
              </button>
            </div>
          </div>

      {/* Inline Feedback Toast */}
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

      {/* Optional Saved Routines Drawer */}
      {showSavedList && savedExamRoutines.length > 0 && (
        <div className="panel-enter rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[14px] font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              সংরক্ষিত পরীক্ষার রুটিনসমূহ
            </h2>
            <button
              type="button"
              onClick={() => setShowSavedList(false)}
              className="text-[12px] font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {savedExamRoutines.map((item) => (
              <div
                key={item.id}
                className="card-interactive rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3 flex flex-col gap-2"
              >
                <div>
                  <p className="text-[13px] font-bold text-slate-900 dark:text-white truncate">
                    {item.examTitle || 'শিরোনামহীন রুটিন'}
                  </p>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {item.institutionNameBn || item.institutionNameEn || 'মাদ্রাসা'} ·{' '}
                    {item.rows.length}টি সারি
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onLoadExamRoutine(item);
                      setShowSavedList(false);
                      showToast('success', 'সংরক্ষিত রুটিনটি লোড হয়েছে।');
                    }}
                    className="btn-anim btn-anim-emerald flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11.5px] font-bold cursor-pointer"
                  >
                    লোড করুন
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteExamRoutine(item.id);
                      showToast('success', 'সংরক্ষিত রুটিনটি মুছে ফেলা হয়েছে।');
                    }}
                    title="মুছে ফেলুন"
                    className="btn-anim p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Split Workspace: Left Editor + Right Sticky A4 Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)] gap-5 items-start">
        {/* LEFT EDITOR */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          {/* Section Tabs */}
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
            {/* TAB 1: HEADER & LOGO */}
            {activeTab === 'header' && (
              <div className="panel-enter space-y-4">
                <div>
                  <label className={labelClass}>আরবি হেডার (RTL — ঐচ্ছিক)</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={examRoutine.arabicHeader}
                    onChange={(e) => updateField('arabicHeader', e.target.value)}
                    placeholder="بسم الله الرحمن الرحيم"
                    className={`${inputClass} text-right font-semibold`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelClass}>প্রতিষ্ঠানের নাম (বাংলা)</label>
                    <input
                      type="text"
                      value={examRoutine.institutionNameBn}
                      onChange={(e) => updateField('institutionNameBn', e.target.value)}
                      placeholder="মাদ্রাসা বা বোর্ডের নাম"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>প্রতিষ্ঠানের নাম (ইংরেজি — ঐচ্ছিক)</label>
                    <input
                      type="text"
                      value={examRoutine.institutionNameEn}
                      onChange={(e) => updateField('institutionNameEn', e.target.value)}
                      placeholder="Institution Name in English"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelClass}>ঠিকানা (বাংলা)</label>
                    <textarea
                      rows={2}
                      value={examRoutine.addressBn}
                      onChange={(e) => updateField('addressBn', e.target.value)}
                      placeholder="সম্পূর্ণ ঠিকানা লিখুন"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>ঠিকানা (ইংরেজি — ঐচ্ছিক)</label>
                    <textarea
                      rows={2}
                      value={examRoutine.addressEn}
                      onChange={(e) => updateField('addressEn', e.target.value)}
                      placeholder="Address in English"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>ওয়েবসাইট / মোবাইল / ইমেইল (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={examRoutine.websiteOrPhone}
                    onChange={(e) => updateField('websiteOrPhone', e.target.value)}
                    placeholder="www.example.com বা মোবাইল নম্বর"
                    className={inputClass}
                  />
                </div>

                {/* Logo Upload & Watermark */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="h-14 w-14 rounded-xl border border-dashed border-emerald-400 dark:border-emerald-700 bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden shrink-0">
                      {examRoutine.logoDataUrl ? (
                        <img
                          src={examRoutine.logoDataUrl}
                          alt="Logo preview"
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <ImagePlus className="w-6 h-6 text-emerald-500/70" />
                      )}
                    </div>
                    <div>
                      <p className="text-[13px] font-bold text-slate-900 dark:text-white">
                        মাদ্রাসা / বোর্ডের লোগো
                      </p>
                      <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                        PNG/JPG লোগো আপলোড করলে হেডার ও জলছাপে দেখাবে।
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
                    {examRoutine.logoDataUrl && (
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
                    checked={examRoutine.showWatermark}
                    onChange={(e) => updateField('showWatermark', e.target.checked)}
                    className="h-4 w-4 rounded accent-emerald-600"
                  />
                  <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">
                    পৃষ্ঠার পেছনে হালকা জলছাপ (Watermark) দেখান
                  </span>
                </label>
              </div>
            )}

            {/* TAB 2: EXAM TITLE & COLUMNS */}
            {activeTab === 'columns' && (
              <div className="panel-enter space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelClass}>পরীক্ষার শিরোনাম</label>
                    <input
                      type="text"
                      value={examRoutine.examTitle}
                      onChange={(e) => updateField('examTitle', e.target.value)}
                      placeholder="কেন্দ্রীয় সনদ পরীক্ষা: (৩য় শ্রেণি) ১৪৪৮ হিজরী"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>রুটিন ব্যাজ শিরোনাম</label>
                    <input
                      type="text"
                      value={examRoutine.routineBadgeText}
                      onChange={(e) => updateField('routineBadgeText', e.target.value)}
                      placeholder="পরীক্ষার রুটিন"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h3 className="text-[13px] font-extrabold text-slate-900 dark:text-white">
                      মূল কলামের নামসমূহ
                    </h3>
                    <label className="inline-flex items-center gap-2 cursor-pointer text-[12px] font-bold text-emerald-700 dark:text-emerald-300">
                      <input
                        type="checkbox"
                        checked={examRoutine.showAfternoonColumn}
                        onChange={(e) => updateField('showAfternoonColumn', e.target.checked)}
                        className="h-4 w-4 rounded accent-emerald-600"
                      />
                      বিকাল / ২য় শিফট কলাম দেখান
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>কলাম ১ (তারিখ)</label>
                      <input
                        type="text"
                        value={examRoutine.colDateLabel}
                        onChange={(e) => updateField('colDateLabel', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>কলাম ২ (বার)</label>
                      <input
                        type="text"
                        value={examRoutine.colDayLabel}
                        onChange={(e) => updateField('colDayLabel', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>কলাম ৩ (সকাল / ১ম শিফট)</label>
                      <input
                        type="text"
                        value={examRoutine.colMorningLabel}
                        onChange={(e) => updateField('colMorningLabel', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>কলাম ৪ (বিকাল / ২য় শিফট)</label>
                      <input
                        type="text"
                        value={examRoutine.colAfternoonLabel}
                        disabled={!examRoutine.showAfternoonColumn}
                        onChange={(e) => updateField('colAfternoonLabel', e.target.value)}
                        className={`${inputClass} disabled:opacity-50`}
                      />
                    </div>
                  </div>
                </div>

                {/* Custom Extra Columns */}
                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-3">
                  <div>
                    <h3 className="text-[13px] font-extrabold text-emerald-900 dark:text-emerald-200">
                      অতিরিক্ত কলাম যোগ করুন (যেমন: সময়, কক্ষ নং, হিজরী তারিখ, মন্তব্য)
                    </h3>
                    <p className="text-[11.5px] text-slate-600 dark:text-slate-400 mt-0.5">
                      যেকোনো নতুন কলাম যোগ করলে রুটিন সারিতে ও প্রিন্ট শিটে স্বয়ংক্রিয়ভাবে চলে আসবে।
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
                      placeholder="কলামের নাম লিখুন (যেমন: সময় / হিজরী)"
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
                            title="কলাম মুছে ফেলুন"
                            className="btn-anim p-2 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 cursor-pointer shrink-0"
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

            {/* TAB 3: ROUTINE ROWS */}
            {activeTab === 'rows' && (
              <div className="panel-enter space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[14px] font-extrabold text-slate-900 dark:text-white">
                      পরীক্ষার তারিখ ও বিষয়সমূহ
                    </h3>
                    <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                      নতুন সারি যোগ, কপি, উপরে-নিচে সরানো বা যেকোনো লেখা পরিবর্তন করুন।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="btn-anim btn-anim-emerald inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12.5px] font-bold shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    নতুন সারি যোগ করুন
                  </button>
                </div>

                <div className="space-y-3">
                  {examRoutine.rows.map((row, idx) => (
                    <div
                      key={row.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-extrabold text-emerald-700 dark:text-emerald-300">
                          <span className="h-5 w-5 rounded-md bg-emerald-600 text-white flex items-center justify-center text-[11px]">
                            {idx + 1}
                          </span>
                          সারি #{idx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveRow(idx, -1)}
                            disabled={idx === 0}
                            title="উপরে নিন"
                            className="btn-anim p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveRow(idx, 1)}
                            disabled={idx === examRoutine.rows.length - 1}
                            title="নিচে নিন"
                            className="btn-anim p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateRow(idx)}
                            title="সারি কপি করুন"
                            className="btn-anim p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-teal-600 dark:text-teal-300 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(idx)}
                            title="সারি মুছে ফেলুন"
                            className="btn-anim p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className={labelClass}>{examRoutine.colDateLabel || 'তারিখ'}</label>
                          <input
                            type="text"
                            value={row.dateText}
                            onChange={(e) => handleUpdateRow(idx, { dateText: e.target.value })}
                            placeholder="৩১/০১/২০২৭ইং"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{examRoutine.colDayLabel || 'বার'}</label>
                          <input
                            type="text"
                            value={row.dayName}
                            onChange={(e) => handleUpdateRow(idx, { dayName: e.target.value })}
                            placeholder="রবিবার"
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="sm:col-span-2">
                          <label className={labelClass}>
                            {examRoutine.colMorningLabel || 'সকাল (লিখিত)'}
                          </label>
                          <input
                            type="text"
                            value={row.morningSubject}
                            onChange={(e) =>
                              handleUpdateRow(idx, { morningSubject: e.target.value })
                            }
                            placeholder="বিষয়ের নাম"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>সকাল ট্যাগ (ঐচ্ছিক)</label>
                          <input
                            type="text"
                            value={row.morningTag || ''}
                            onChange={(e) => handleUpdateRow(idx, { morningTag: e.target.value })}
                            placeholder="যেমন: (লিখিত)"
                            className={inputClass}
                          />
                        </div>
                      </div>

                      {examRoutine.showAfternoonColumn && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div className="sm:col-span-2">
                            <label className={labelClass}>
                              {examRoutine.colAfternoonLabel || 'বিকাল (মৌখিক)'}
                            </label>
                            <input
                              type="text"
                              value={row.afternoonSubject}
                              onChange={(e) =>
                                handleUpdateRow(idx, { afternoonSubject: e.target.value })
                              }
                              placeholder="বিষয়ের নাম (ফাঁকা রাখলে খালি থাকবে)"
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>বিকাল ট্যাগ (ঐচ্ছিক)</label>
                            <input
                              type="text"
                              value={row.afternoonTag || ''}
                              onChange={(e) =>
                                handleUpdateRow(idx, { afternoonTag: e.target.value })
                              }
                              placeholder="যেমন: (মৌখিক)"
                              className={inputClass}
                            />
                          </div>
                        </div>
                      )}

                      {extraColumns.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-slate-200/80 dark:border-slate-700/80">
                          {extraColumns.map((col) => (
                            <div key={col.id}>
                              <label className={labelClass}>{col.label}</label>
                              <input
                                type="text"
                                value={row.extraValues?.[col.id] || ''}
                                onChange={(e) =>
                                  handleUpdateRowExtraValue(idx, col.id, e.target.value)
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
                  onClick={handleAddRow}
                  className="btn-anim w-full py-2.5 rounded-xl border-2 border-dashed border-emerald-300 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-[13px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  আরও একটি সারি যোগ করুন
                </button>
              </div>
            )}

            {/* TAB 4: INSTRUCTIONS & FOOTER NOTE */}
            {activeTab === 'instructions' && (
              <div className="panel-enter space-y-4">
                <div>
                  <label className={labelClass}>নির্দেশিকার শিরোনাম</label>
                  <input
                    type="text"
                    value={examRoutine.instructionsHeading}
                    onChange={(e) => updateField('instructionsHeading', e.target.value)}
                    placeholder="পরীক্ষার্থীদের জন্য বিশেষ নির্দেশিকা:"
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
                    placeholder="নতুন নির্দেশিকা লিখে Enter চাপুন বা যোগ করুন"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={handleAddInstruction}
                    className="btn-anim btn-anim-emerald shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12.5px] font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    নির্দেশিকা যোগ
                  </button>
                </div>

                <div className="space-y-2.5">
                  {examRoutine.instructions.map((item, idx) => (
                    <div
                      key={`inst-${idx}`}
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
                          disabled={idx === examRoutine.instructions.length - 1}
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
                  <label className={labelClass}>নিচের অতিরিক্ত নোট / বিঃ দ্রঃ (ঐচ্ছিক)</label>
                  <textarea
                    rows={2}
                    value={examRoutine.footerNote || ''}
                    onChange={(e) => updateField('footerNote', e.target.value)}
                    placeholder="যেমন: বিঃ দ্রঃ পরীক্ষার সময়সূচি পরিবর্তনের অধিকার কর্তৃপক্ষ সংরক্ষণ করে।"
                    className={inputClass}
                  />
                </div>
              </div>
            )}

            {/* TAB 5: SIGNATURES */}
            {activeTab === 'signatures' && (
              <div className="panel-enter space-y-4">
                {/* Main Controller */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-3">
                  <h3 className="text-[13.5px] font-extrabold text-slate-900 dark:text-white">
                    ১ম স্বাক্ষরকারী (ডান পাশে — প্রধান পরীক্ষা নিয়ন্ত্রক)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>পদবি</label>
                      <input
                        type="text"
                        value={examRoutine.controllerTitle}
                        onChange={(e) => updateField('controllerTitle', e.target.value)}
                        placeholder="পরীক্ষা নিয়ন্ত্রক-"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>নাম</label>
                      <input
                        type="text"
                        value={examRoutine.controllerName}
                        onChange={(e) => updateField('controllerName', e.target.value)}
                        placeholder="মুফতী মুহাম্মদ আলী"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <div className="h-12 w-36 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                      {examRoutine.signatureDataUrl ? (
                        <img
                          src={examRoutine.signatureDataUrl}
                          alt="Main signature"
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <span className="text-[11px] text-slate-400">কোনো স্বাক্ষর নেই</span>
                      )}
                    </div>
                    <input
                      ref={mainSigInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadImage(e, 'signatureDataUrl', 'স্বাক্ষরের ছবি')}
                    />
                    <button
                      type="button"
                      onClick={() => mainSigInputRef.current?.click()}
                      className="btn-anim btn-anim-emerald px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-bold cursor-pointer"
                    >
                      স্বাক্ষর আপলোড
                    </button>
                    {examRoutine.signatureDataUrl && (
                      <button
                        type="button"
                        onClick={() => updateField('signatureDataUrl', '')}
                        className="btn-anim px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 text-[12px] font-bold cursor-pointer"
                      >
                        বাদ দিন
                      </button>
                    )}
                  </div>
                </div>

                {/* Optional 2nd Signatory */}
                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-3">
                  <div>
                    <h3 className="text-[13.5px] font-extrabold text-emerald-900 dark:text-emerald-200">
                      ২য় স্বাক্ষরকারী (বাম পাশে — ঐচ্ছিক, যেমন: মুহতামিম / প্রধান শিক্ষক)
                    </h3>
                    <p className="text-[11.5px] text-slate-600 dark:text-slate-400 mt-0.5">
                      ফাঁকা রাখলে নূরানী বোর্ডের মূল ফরম্যাটের মতো শুধু ডান পাশে একজনের স্বাক্ষর দেখাবে।
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>পদবি</label>
                      <input
                        type="text"
                        value={examRoutine.secondaryControllerTitle || ''}
                        onChange={(e) =>
                          updateField('secondaryControllerTitle', e.target.value)
                        }
                        placeholder="যেমন: মুহতামিম / প্রধান শিক্ষক-"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>নাম</label>
                      <input
                        type="text"
                        value={examRoutine.secondaryControllerName || ''}
                        onChange={(e) => updateField('secondaryControllerName', e.target.value)}
                        placeholder="স্বাক্ষরকারীর নাম"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <div className="h-12 w-36 rounded-xl border border-dashed border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                      {examRoutine.secondarySignatureDataUrl ? (
                        <img
                          src={examRoutine.secondarySignatureDataUrl}
                          alt="Secondary signature"
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <span className="text-[11px] text-slate-400">স্বাক্ষর (ঐচ্ছিক)</span>
                      )}
                    </div>
                    <input
                      ref={secondarySigInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadImage(e, 'secondarySignatureDataUrl', '২য় স্বাক্ষরের ছবি')
                      }
                    />
                    <button
                      type="button"
                      onClick={() => secondarySigInputRef.current?.click()}
                      className="btn-anim btn-anim-emerald px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-bold cursor-pointer"
                    >
                      ২য় স্বাক্ষর আপলোড
                    </button>
                    {examRoutine.secondarySignatureDataUrl && (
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
          {/* Design Picker & Zoom Bar */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[12px] font-extrabold text-slate-700 dark:text-slate-200">
                ডিজাইন টেমপ্লেট ({EXAM_ROUTINE_DESIGNS.length}টি)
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
              {EXAM_ROUTINE_DESIGNS.map((design) => {
                const selected = examRoutine.design === design.id;
                return (
                  <button
                    key={design.id}
                    type="button"
                    onClick={() => updateField('design', design.id as ExamRoutineDesignId)}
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
                    <span>{design.name.replace(/^ডিজাইন \d+ · /, '')}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Crisp A4 Paper Preview */}
          <div className="mb-2.5">
            <DocumentFontControls
              fontFamily={examRoutine.fontFamily}
              fontSizeScale={examRoutine.fontSizeScale}
              onChangeFontFamily={(fontId) => updateField('fontFamily', fontId)}
              onChangeFontSizeScale={(scale) => updateField('fontSizeScale', scale)}
              tone="auto"
              testIdPrefix="madrasa-routine-font"
              compact
            />
          </div>
          <ScaledA4Preview
            zoom={zoomValue}
            onEffectiveScaleChange={setEffectiveScale}
            widthMm={MADRASA_PAGE_DIMENSIONS[resolvePageSize(examRoutine.pageSize)].widthMm}
            heightMm={MADRASA_PAGE_DIMENSIONS[resolvePageSize(examRoutine.pageSize)].heightMm}
          >
            <ExamRoutineDocumentSheet data={examRoutine} />
          </ScaledA4Preview>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
