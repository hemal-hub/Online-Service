import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { PDFDocument } from 'pdf-lib';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Columns3,
  Copy,
  Download,
  Eraser,
  FileDown,
  ImagePlus,
  LayoutGrid,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  Rows3,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  addResultColumn,
  addResultRow,
  clearAllResultMarks,
  createDefaultResultSheetConfig,
  moveResultColumn,
  moveResultRow,
  normalizeColumnWidths,
  removeResultColumn,
  removeResultRow,
  ResultColumnAlign,
  ResultSheetColumn,
  ResultSheetConfig,
  ResultSheetLayoutMode,
  ResultSheetStudent,
} from '../utils/resultSheetLogic';
import {
  RESULT_LANDSCAPE_H,
  RESULT_LANDSCAPE_W,
  RESULT_PORTRAIT_H,
  RESULT_PORTRAIT_W,
  ResultSheetDocument,
} from './ResultSheetDocument';

interface ResultSheetStudioProps {
  config: ResultSheetConfig;
  onChangeConfig: (cfg: ResultSheetConfig) => void;
  onPrint: () => void;
  onResetDefault?: () => void;
}

type EditorTab = 'header' | 'columns' | 'rows' | 'students';

const INPUT_CLASS =
  'w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition';
const LABEL_CLASS = 'block text-[11px] font-semibold text-slate-700 mb-1';

export const ResultSheetStudio: React.FC<ResultSheetStudioProps> = ({
  config,
  onChangeConfig,
  onPrint,
  onResetDefault,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('header');
  const [activeStudentTarget, setActiveStudentTarget] = useState<1 | 2>(1);
  const [exportingPng, setExportingPng] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [statusError, setStatusError] = useState('');

  const exportRef = useRef<HTMLDivElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const isSingle = config.layoutMode === 'single-portrait';
  const baseW = isSingle ? RESULT_PORTRAIT_W : RESULT_LANDSCAPE_W;
  const baseH = isSingle ? RESULT_PORTRAIT_H : RESULT_LANDSCAPE_H;

  const update = <K extends keyof ResultSheetConfig>(key: K, value: ResultSheetConfig[K]) => {
    onChangeConfig({ ...config, [key]: value });
  };

  const updateStudent = <K extends keyof ResultSheetStudent>(
    which: 1 | 2,
    key: K,
    value: ResultSheetStudent[K]
  ) => {
    if (which === 1) {
      onChangeConfig({
        ...config,
        student1: { ...config.student1, [key]: value },
      });
    } else {
      onChangeConfig({
        ...config,
        student2: { ...config.student2, [key]: value },
      });
    }
  };

  const updateColumn = <K extends keyof ResultSheetColumn>(
    colId: string,
    key: K,
    value: ResultSheetColumn[K]
  ) => {
    const nextColumns = config.columns.map((c) => {
      if (key === 'isSubjectCol' && value === true) {
        return { ...c, isSubjectCol: c.id === colId };
      }
      return c.id === colId ? { ...c, [key]: value } : c;
    });
    onChangeConfig({ ...config, columns: nextColumns });
  };

  const updateCell = (rowId: string, colId: string, value: string, isSecondStudent = false) => {
    if (isSecondStudent) {
      onChangeConfig({
        ...config,
        student2Cells: {
          ...config.student2Cells,
          [rowId]: {
            ...(config.student2Cells[rowId] || {}),
            [colId]: value,
          },
        },
      });
      return;
    }
    const nextRows = config.rows.map((r) =>
      r.id === rowId ? { ...r, cells: { ...r.cells, [colId]: value } } : r
    );
    onChangeConfig({ ...config, rows: nextRows });
  };

  const toggleTotalRow = (rowId: string) => {
    const nextRows = config.rows.map((r) =>
      r.id === rowId ? { ...r, isTotalRow: !r.isTotalRow } : r
    );
    onChangeConfig({ ...config, rows: nextRows });
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setStatusError('');
    setStatusMsg('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp|svg\+xml)$/i.test(file.type)) {
      setStatusError('শুধু PNG, JPG, WebP অথবা SVG লোগো আপলোড করুন।');
      e.target.value = '';
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setStatusError('লোগো ফাইলের সাইজ ৪ MB এর কম হতে হবে।');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        update('logoDataUrl', reader.result);
        setStatusMsg('প্রতিষ্ঠানের লোগো সফলভাবে যুক্ত হয়েছে।');
      }
    };
    reader.onerror = () => setStatusError('লোগো ফাইলটি পড়া যায়নি।');
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleClearMarks = () => {
    setStatusError('');
    onChangeConfig(clearAllResultMarks(config));
    setStatusMsg('সব নম্বর ও শিক্ষার্থীর তথ্য ফাঁকা করা হয়েছে (বিষয়ের নাম অক্ষত আছে)।');
  };

  const handleReset = () => {
    setStatusError('');
    if (onResetDefault) {
      onResetDefault();
    } else {
      onChangeConfig(createDefaultResultSheetConfig());
    }
    setActiveStudentTarget(1);
    setStatusMsg('ডিফল্ট রেজাল্ট শিট টেমপ্লেট ফিরিয়ে আনা হয়েছে।');
  };

  const getSafeFileBase = () => {
    const raw = `${config.institutionName || 'ResultSheet'}_${config.examTitle || ''}`.trim();
    return (
      raw.replace(/[^a-zA-Z0-9\u0980-\u09FF_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) ||
      'ResultSheet'
    );
  };

  const captureSheetPngDataUrl = async (pixelRatio = 2.5): Promise<string> => {
    if (!exportRef.current) {
      throw new Error('রেজাল্ট শিট ক্যানভাস প্রস্তুত হয়নি।');
    }
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    return toPng(exportRef.current, {
      pixelRatio,
      cacheBust: true,
      backgroundColor: '#ffffff',
      width: baseW,
      height: baseH,
    });
  };

  const handleDownloadPng = async () => {
    setStatusError('');
    setStatusMsg('');
    setExportingPng(true);
    try {
      const dataUrl = await captureSheetPngDataUrl(2.5);
      const link = document.createElement('a');
      link.download = `${getSafeFileBase()}_${isSingle ? 'A4_Portrait' : 'A4_Landscape_2x'}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setStatusMsg('HD PNG রেজাল্ট শিট ডাউনলোড হয়েছে।');
    } catch (err) {
      console.error(err);
      setStatusError('PNG তৈরি করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setExportingPng(false);
    }
  };

  const handleDownloadPdf = async () => {
    setStatusError('');
    setStatusMsg('');
    setExportingPdf(true);
    try {
      const pngDataUrl = await captureSheetPngDataUrl(2.5);
      const pngResp = await fetch(pngDataUrl);
      const pngBytes = await pngResp.arrayBuffer();

      const pdfDoc = await PDFDocument.create();
      const pageW = isSingle ? 595.28 : 841.89; // A4 pt
      const pageH = isSingle ? 841.89 : 595.28;
      const page = pdfDoc.addPage([pageW, pageH]);
      const embedded = await pdfDoc.embedPng(pngBytes);
      page.drawImage(embedded, { x: 0, y: 0, width: pageW, height: pageH });

      const pdfBytes = await pdfDoc.save();
      const safeBytes = new Uint8Array(pdfBytes.byteLength);
      safeBytes.set(pdfBytes);
      const blob = new Blob([safeBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${getSafeFileBase()}_${isSingle ? 'A4_Portrait' : 'A4_Landscape_2x'}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setStatusMsg(
        isSingle
          ? 'A4 Portrait PDF ডাউনলোড হয়েছে।'
          : 'A4 Landscape (২ কপি পাশাপাশি) PDF ডাউনলোড হয়েছে।'
      );
    } catch (err) {
      console.error(err);
      setStatusError('PDF তৈরি করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setExportingPdf(false);
    }
  };

  const layoutOptions: Array<{
    id: ResultSheetLayoutMode;
    label: string;
    sub: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'dual-same',
      label: '২টি একই কপি',
      sub: 'A4 Landscape',
      icon: Copy,
    },
    {
      id: 'dual-different',
      label: '২ জন আলাদা',
      sub: 'A4 Landscape',
      icon: Users,
    },
    {
      id: 'single-portrait',
      label: '১টি ফুল পেজ',
      sub: 'A4 Portrait',
      icon: LayoutGrid,
    },
  ];

  const tabs: Array<{
    id: EditorTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'header', label: 'হেডার ও ডিজাইন', icon: SlidersHorizontal },
    { id: 'columns', label: `কলাম (${config.columns.length})`, icon: Columns3 },
    { id: 'rows', label: `রো ও নম্বর (${config.rows.length})`, icon: Rows3 },
    { id: 'students', label: 'শিক্ষার্থী ও স্বাক্ষর', icon: UserCheck },
  ];

  const editingStudent2 =
    config.layoutMode === 'dual-different' && activeStudentTarget === 2;

  return (
    <div className="max-w-[1520px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Top Action Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#0B162C]">
              রেজাল্ট শিট মেকার (A4 Landscape × ২ কপি)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              সকল লেখা, রঙ, কলাম ও রো যোগ/বাদ/পরিবর্তন করুন — এক পাতায় পাশাপাশি ২টি প্রিন্ট বা PDF/PNG ডাউনলোড করুন।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleClearMarks}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
              title="বিষয়ের নাম রেখে সব নম্বর ও শিক্ষার্থীর নাম ফাঁকা করুন"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>ফাঁকা টেমপ্লেট</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>রিসেট</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={exportingPng}
              className="px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60 transition"
            >
              {exportingPng ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>HD PNG</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60 transition"
            >
              {exportingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileDown className="w-3.5 h-3.5" />
              )}
              <span>A4 PDF</span>
            </button>

            <button
              type="button"
              onClick={onPrint}
              className="px-3.5 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>প্রিন্ট (A4)</span>
            </button>
          </div>
        </div>

        {/* Layout Mode Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100">
          {layoutOptions.map((opt) => {
            const Icon = opt.icon;
            const active = config.layoutMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  update('layoutMode', opt.id);
                  if (opt.id !== 'dual-different') setActiveStudentTarget(1);
                }}
                className={`px-3.5 py-2.5 rounded-lg border text-left flex items-center gap-3 transition ${
                  active
                    ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] shadow-xs'
                    : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <Icon className="w-4.5 h-4.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold leading-tight">{opt.label}</div>
                  <div className="text-[11px] opacity-75">{opt.sub}</div>
                </div>
              </button>
            );
          })}
        </div>

        {(statusMsg || statusError) && (
          <div
            className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between gap-2 ${
              statusError
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            }`}
          >
            <span>{statusError || statusMsg}</span>
            <button
              type="button"
              onClick={() => {
                setStatusError('');
                setStatusMsg('');
              }}
              aria-label="বার্তা বন্ধ করুন"
              className="p-0.5 hover:opacity-70"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Editor Panel */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          {/* Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-slate-200 bg-slate-50">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-2 py-2.5 text-[11px] font-bold flex flex-col sm:flex-row items-center justify-center gap-1 border-b-2 transition ${
                    isActive
                      ? 'border-[#1E3A8A] bg-white text-[#1E3A8A]'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-4 max-h-[calc(100vh-240px)] overflow-y-auto space-y-4">
            {/* TAB 1: Header & Design */}
            {activeTab === 'header' && (
              <>
                <div className="space-y-3">
                  <div className="text-xs font-extrabold text-[#1E3A8A] uppercase tracking-wider">
                    প্রতিষ্ঠান ও পরীক্ষার তথ্য
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>প্রতিষ্ঠানের নাম</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={config.institutionName}
                        onChange={(e) => update('institutionName', e.target.value)}
                        className={INPUT_CLASS}
                        placeholder="যেমন: দি রেইনবো একাডেমি"
                      />
                      <input
                        type="color"
                        value={config.institutionColor}
                        onChange={(e) => update('institutionColor', e.target.value)}
                        title="প্রতিষ্ঠানের নামের রঙ"
                        className="w-9 h-8 rounded border border-slate-300 cursor-pointer shrink-0 p-0.5 bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>পরীক্ষার শিরোনাম</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={config.examTitle}
                        onChange={(e) => update('examTitle', e.target.value)}
                        className={INPUT_CLASS}
                        placeholder="যেমন: চূড়ান্ত সেমিস্টার পরীক্ষার রেজাল্ট- ২০২৬ খ্রি."
                      />
                      <input
                        type="color"
                        value={config.examTitleColor}
                        onChange={(e) => update('examTitleColor', e.target.value)}
                        title="পরীক্ষার শিরোনামের রঙ"
                        className="w-9 h-8 rounded border border-slate-300 cursor-pointer shrink-0 p-0.5 bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={LABEL_CLASS}>শ্রেণি লেখা</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={config.classText}
                          onChange={(e) => update('classText', e.target.value)}
                          className={INPUT_CLASS}
                        />
                        <input
                          type="color"
                          value={config.classTextColor}
                          onChange={(e) => update('classTextColor', e.target.value)}
                          title="শ্রেণি লেখার রঙ"
                          className="w-9 h-8 rounded border border-slate-300 cursor-pointer shrink-0 p-0.5 bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className={LABEL_CLASS}>শাখা লেবেল</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={config.branchLabel}
                          onChange={(e) => update('branchLabel', e.target.value)}
                          className={INPUT_CLASS}
                        />
                        <input
                          type="color"
                          value={config.branchTextColor}
                          onChange={(e) => update('branchTextColor', e.target.value)}
                          title="শাখা লেখার রঙ"
                          className="w-9 h-8 rounded border border-slate-300 cursor-pointer shrink-0 p-0.5 bg-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Colors & Table Styling */}
                <div className="pt-3 border-t border-slate-200 space-y-3">
                  <div className="text-xs font-extrabold text-[#1E3A8A] uppercase tracking-wider">
                    রঙ ও লেআউট সেটিংস
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <label className="text-[11px] font-semibold text-slate-700 flex flex-col gap-1">
                      <span>লেবেল ও বিষয়</span>
                      <input
                        type="color"
                        value={config.labelColor}
                        onChange={(e) => update('labelColor', e.target.value)}
                        className="w-full h-8 rounded border border-slate-300 cursor-pointer p-0.5 bg-white"
                      />
                    </label>
                    <label className="text-[11px] font-semibold text-slate-700 flex flex-col gap-1">
                      <span>স্বাক্ষর লেখা</span>
                      <input
                        type="color"
                        value={config.signatureColor}
                        onChange={(e) => update('signatureColor', e.target.value)}
                        className="w-full h-8 rounded border border-slate-300 cursor-pointer p-0.5 bg-white"
                      />
                    </label>
                    <label className="text-[11px] font-semibold text-slate-700 flex flex-col gap-1">
                      <span>বর্ডার রঙ</span>
                      <input
                        type="color"
                        value={config.tableBorderColor}
                        onChange={(e) => update('tableBorderColor', e.target.value)}
                        className="w-full h-8 rounded border border-slate-300 cursor-pointer p-0.5 bg-white"
                      />
                    </label>
                    <label className="text-[11px] font-semibold text-slate-700 flex flex-col gap-1">
                      <span>হেডার ব্যাকগ্রাউন্ড</span>
                      <input
                        type="color"
                        value={config.headerBgColor}
                        onChange={(e) => update('headerBgColor', e.target.value)}
                        className="w-full h-8 rounded border border-slate-300 cursor-pointer p-0.5 bg-white"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-semibold text-slate-700">ফন্ট সাইজ</span>
                        <span className="text-[11px] font-mono-num text-slate-500">
                          {Math.round(config.fontSizeScale * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.75}
                        max={1.25}
                        step={0.05}
                        value={config.fontSizeScale}
                        onChange={(e) => update('fontSizeScale', Number(e.target.value))}
                        className="w-full accent-[#1E3A8A]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-semibold text-slate-700">রো-এর উচ্চতা</span>
                        <span className="text-[11px] font-mono-num text-slate-500">
                          {config.rowHeightPx}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={18}
                        max={48}
                        step={1}
                        value={config.rowHeightPx}
                        onChange={(e) => update('rowHeightPx', Number(e.target.value))}
                        className="w-full accent-[#1E3A8A]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-1">
                    {!isSingle && (
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.showCutGuide}
                          onChange={(e) => update('showCutGuide', e.target.checked)}
                          className="rounded border-slate-300 text-[#1E3A8A] focus:ring-[#1E3A8A]"
                        />
                        <span>মাঝখানে কাটিং লাইন (Dashed)</span>
                      </label>
                    )}

                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showOuterBorder}
                        onChange={(e) => update('showOuterBorder', e.target.checked)}
                        className="rounded border-slate-300 text-[#1E3A8A] focus:ring-[#1E3A8A]"
                      />
                      <span>চারপাশে বর্ডার দেখান</span>
                    </label>
                  </div>
                </div>

                {/* Optional Logo */}
                <div className="pt-3 border-t border-slate-200 space-y-2.5">
                  <div className="text-xs font-extrabold text-[#1E3A8A] uppercase tracking-wider">
                    প্রতিষ্ঠানের লোগো (ঐচ্ছিক)
                  </div>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="px-3 py-2 rounded-lg border border-dashed border-blue-400 bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] text-xs font-semibold flex items-center gap-1.5"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>{config.logoDataUrl ? 'লোগো পরিবর্তন করুন' : 'লোগো আপলোড করুন'}</span>
                    </button>
                    {config.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => update('logoDataUrl', '')}
                        className="px-2.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>বাদ দিন</span>
                      </button>
                    )}
                  </div>
                  {config.logoDataUrl && (
                    <div className="flex items-center gap-3 pt-1">
                      <img
                        src={config.logoDataUrl}
                        alt="Logo preview"
                        className="w-10 h-10 object-contain rounded border border-slate-200 bg-white p-0.5"
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 mb-1">
                          <span>লোগোর আকার</span>
                          <span className="font-mono-num">{config.logoSizePx}px</span>
                        </div>
                        <input
                          type="range"
                          min={24}
                          max={90}
                          value={config.logoSizePx}
                          onChange={(e) => update('logoSizePx', Number(e.target.value))}
                          className="w-full accent-[#1E3A8A]"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* TAB 2: Dynamic Columns */}
            {activeTab === 'columns' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-[#1E3A8A]">কলাম ব্যবস্থাপনা</div>
                    <p className="text-[11px] text-slate-500">
                      নতুন কলাম যোগ, নাম পরিবর্তন, চওড়া (%) ও অবস্থান সাজান।
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          columns: normalizeColumnWidths(config.columns),
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold"
                    >
                      সমান %
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeConfig(addResultColumn(config, 'নতুন কলাম'))}
                      className="px-3 py-1.5 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-xs font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>নতুন কলাম</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {config.columns.map((col, idx) => (
                    <div
                      key={col.id}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-slate-500 font-mono-num w-5">
                          #{idx + 1}
                        </span>
                        <input
                          type="text"
                          value={col.label}
                          onChange={(e) => updateColumn(col.id, 'label', e.target.value)}
                          className={INPUT_CLASS}
                          placeholder="কলামের শিরোনাম"
                        />
                        <button
                          type="button"
                          onClick={() => onChangeConfig(moveResultColumn(config, col.id, -1))}
                          disabled={idx === 0}
                          title="বামে সরান"
                          className="p-1.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeConfig(moveResultColumn(config, col.id, 1))}
                          disabled={idx === config.columns.length - 1}
                          title="ডানে সরান"
                          className="p-1.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeConfig(removeResultColumn(config, col.id))}
                          disabled={config.columns.length <= 1}
                          title="কলাম মুছুন"
                          className="p-1.5 rounded border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-35"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pl-7">
                        <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                          <span>চওড়া (%)</span>
                          <input
                            type="number"
                            min={6}
                            max={65}
                            step={1}
                            value={Math.round(col.widthPercent)}
                            onChange={(e) =>
                              updateColumn(
                                col.id,
                                'widthPercent',
                                Math.max(6, Math.min(65, Number(e.target.value) || 10))
                              )
                            }
                            className="w-16 px-2 py-1 rounded border border-slate-300 bg-white text-slate-900 text-xs font-mono-num"
                          />
                        </label>

                        <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                          <span>এলাইন</span>
                          <select
                            value={col.align}
                            onChange={(e) =>
                              updateColumn(col.id, 'align', e.target.value as ResultColumnAlign)
                            }
                            className="px-2 py-1 rounded border border-slate-300 bg-white text-slate-900 text-xs"
                          >
                            <option value="center">মাঝে</option>
                            <option value="left">বামে</option>
                            <option value="right">ডানে</option>
                          </select>
                        </label>

                        <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
                          <input
                            type="radio"
                            name="subject-col-selector"
                            checked={Boolean(col.isSubjectCol)}
                            onChange={() => updateColumn(col.id, 'isSubjectCol', true)}
                            className="text-[#1E3A8A]"
                          />
                          <span>বিষয় কলাম</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: Dynamic Rows & Marks */}
            {activeTab === 'rows' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-[#1E3A8A]">রো (বিষয়) ও নম্বর</div>
                    <p className="text-[11px] text-slate-500">
                      নতুন বিষয় বা মোট রো যোগ করুন। দুই লাইনের জন্য Enter দিন।
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onChangeConfig(addResultRow(config, 'নতুন বিষয়', false))}
                      className="px-2.5 py-1.5 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-xs font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>নতুন রো</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeConfig(addResultRow(config, 'মোট নম্বর', true))}
                      className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] text-[11px] font-semibold"
                    >
                      + মোট রো
                    </button>
                  </div>
                </div>

                {config.layoutMode === 'dual-different' && (
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-100 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setActiveStudentTarget(1)}
                      className={`py-1.5 rounded-md text-xs font-bold transition ${
                        activeStudentTarget === 1
                          ? 'bg-white text-[#1E3A8A] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      শিক্ষার্থী ১ ({config.student1.name || 'বাম কপি'})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveStudentTarget(2)}
                      className={`py-1.5 rounded-md text-xs font-bold transition ${
                        activeStudentTarget === 2
                          ? 'bg-white text-[#1E3A8A] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      শিক্ষার্থী ২ ({config.student2.name || 'ডান কপি'})
                    </button>
                  </div>
                )}

                <div className="space-y-2.5">
                  {config.rows.map((row, rIdx) => (
                    <div
                      key={row.id}
                      className={`p-2.5 rounded-lg border space-y-2 ${
                        row.isTotalRow
                          ? 'border-blue-200 bg-blue-50/50'
                          : 'border-slate-200 bg-slate-50/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-slate-500 font-mono-num">
                            রো {rIdx + 1}
                          </span>
                          <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(row.isTotalRow)}
                              onChange={() => toggleTotalRow(row.id)}
                              className="rounded border-slate-300 text-[#1E3A8A]"
                            />
                            <span>মোট রো</span>
                          </label>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onChangeConfig(moveResultRow(config, row.id, -1))}
                            disabled={rIdx === 0}
                            title="উপরে সরান"
                            className="p-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeConfig(moveResultRow(config, row.id, 1))}
                            disabled={rIdx === config.rows.length - 1}
                            title="নিচে সরান"
                            className="p-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeConfig(removeResultRow(config, row.id))}
                            disabled={config.rows.length <= 1}
                            title="রো মুছুন"
                            className="p-1 rounded border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-35"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {config.columns.map((col) => {
                          const isSubject = Boolean(col.isSubjectCol);
                          const val =
                            editingStudent2 && !isSubject
                              ? config.student2Cells[row.id]?.[col.id] ?? ''
                              : row.cells[col.id] ?? '';
                          return (
                            <div
                              key={col.id}
                              className={isSubject ? 'col-span-2 sm:col-span-1' : ''}
                            >
                              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5 truncate">
                                {col.label}
                              </label>
                              {isSubject ? (
                                <textarea
                                  rows={val.includes('\n') ? 2 : 1}
                                  value={val}
                                  onChange={(e) =>
                                    updateCell(row.id, col.id, e.target.value, false)
                                  }
                                  className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 resize-y leading-tight"
                                />
                              ) : (
                                <input
                                  type="text"
                                  value={val}
                                  onChange={(e) =>
                                    updateCell(row.id, col.id, e.target.value, editingStudent2)
                                  }
                                  placeholder="—"
                                  className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-slate-900 text-xs text-center focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: Students & Signatures */}
            {activeTab === 'students' && (
              <div className="space-y-4">
                <div className="space-y-2.5">
                  <div className="text-xs font-extrabold text-[#1E3A8A] uppercase tracking-wider">
                    শিক্ষার্থী {config.layoutMode === 'dual-different' ? '১ (বাম কপি)' : 'তথ্য (ফাঁকা রাখলে কলমে লেখা যাবে)'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className={LABEL_CLASS}>নাম</label>
                      <input
                        type="text"
                        value={config.student1.name}
                        onChange={(e) => updateStudent(1, 'name', e.target.value)}
                        className={INPUT_CLASS}
                        placeholder="ফাঁকা রাখা যাবে"
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>রোল</label>
                      <input
                        type="text"
                        value={config.student1.roll}
                        onChange={(e) => updateStudent(1, 'roll', e.target.value)}
                        className={INPUT_CLASS}
                        placeholder="ফাঁকা রাখা যাবে"
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>শাখা (মান)</label>
                      <input
                        type="text"
                        value={config.student1.branch}
                        onChange={(e) => updateStudent(1, 'branch', e.target.value)}
                        className={INPUT_CLASS}
                        placeholder="যেমন: ক / পদ্মা"
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>মেধাস্থান</label>
                      <input
                        type="text"
                        value={config.student1.merit}
                        onChange={(e) => updateStudent(1, 'merit', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={LABEL_CLASS}>মন্তব্য</label>
                      <input
                        type="text"
                        value={config.student1.comment}
                        onChange={(e) => updateStudent(1, 'comment', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>

                {config.layoutMode === 'dual-different' && (
                  <div className="pt-3 border-t border-slate-200 space-y-2.5">
                    <div className="text-xs font-extrabold text-[#1E3A8A] uppercase tracking-wider">
                      শিক্ষার্থী ২ (ডান কপি)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className={LABEL_CLASS}>নাম</label>
                        <input
                          type="text"
                          value={config.student2.name}
                          onChange={(e) => updateStudent(2, 'name', e.target.value)}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>রোল</label>
                        <input
                          type="text"
                          value={config.student2.roll}
                          onChange={(e) => updateStudent(2, 'roll', e.target.value)}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>শাখা (মান)</label>
                        <input
                          type="text"
                          value={config.student2.branch}
                          onChange={(e) => updateStudent(2, 'branch', e.target.value)}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>মেধাস্থান</label>
                        <input
                          type="text"
                          value={config.student2.merit}
                          onChange={(e) => updateStudent(2, 'merit', e.target.value)}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={LABEL_CLASS}>মন্তব্য</label>
                        <input
                          type="text"
                          value={config.student2.comment}
                          onChange={(e) => updateStudent(2, 'comment', e.target.value)}
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 space-y-2.5">
                  <div className="text-xs font-extrabold text-[#1E3A8A] uppercase tracking-wider">
                    সকল লেবেল ও স্বাক্ষর (পরিবর্তনযোগ্য)
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className={LABEL_CLASS}>নাম লেবেল</label>
                      <input
                        type="text"
                        value={config.nameLabel}
                        onChange={(e) => update('nameLabel', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>রোল লেবেল</label>
                      <input
                        type="text"
                        value={config.rollLabel}
                        onChange={(e) => update('rollLabel', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>মন্তব্য লেবেল</label>
                      <input
                        type="text"
                        value={config.commentLabel}
                        onChange={(e) => update('commentLabel', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>মেধাস্থান লেবেল</label>
                      <input
                        type="text"
                        value={config.meritLabel}
                        onChange={(e) => update('meritLabel', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>বাম স্বাক্ষর</label>
                      <input
                        type="text"
                        value={config.leftSignatureLabel}
                        onChange={(e) => update('leftSignatureLabel', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>ডান স্বাক্ষর</label>
                      <input
                        type="text"
                        value={config.rightSignatureLabel}
                        onChange={(e) => update('rightSignatureLabel', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Live Preview */}
        <div className="xl:col-span-7 space-y-3 xl:sticky xl:top-20">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="text-xs font-bold text-slate-700">
              {isSingle
                ? 'লাইভ A4 প্রিভিউ (210 × 297 মিমি Portrait)'
                : 'লাইভ A4 প্রিভিউ (297 × 210 মিমি Landscape — ২ কপি)'}
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              {config.columns.length} কলাম × {config.rows.length} রো · সব পরিবর্তন স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়
            </div>
          </div>

          <div className="bg-slate-200/70 border border-slate-300 rounded-xl p-3 sm:p-4">
            <ResultSheetDocument config={config} fluidPreview />
          </div>
        </div>
      </div>

      {/* Off-screen unscaled canvas for crisp HD PNG & PDF export */}
      <div className="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden="true">
        <ResultSheetDocument config={config} sheetRef={exportRef} />
      </div>
    </div>
  );
};
