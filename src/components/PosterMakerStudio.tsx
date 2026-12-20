import React, { useRef, useState } from 'react';
import {
  Download,
  FileDown,
  ImagePlus,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { PDFDocument } from 'pdf-lib';
import {
  createDefaultPosterConfig,
  PosterColorKey,
  PosterConfig,
  PosterLogoShape,
  PosterSubjectIcon,
} from '../utils/posterMakerLogic';
import { PosterDocumentSheet } from './PosterDocumentSheet';

interface PosterMakerStudioProps {
  config: PosterConfig;
  onChangeConfig: (cfg: PosterConfig) => void;
  onPrint: () => void;
  onResetDefault?: () => void;
}

type EditorTab = 'header' | 'subjects' | 'teachers' | 'footer';

const COLOR_OPTIONS: Array<{ value: PosterColorKey; label: string }> = [
  { value: 'pink', label: 'গোলাপি (Pink)' },
  { value: 'orange', label: 'কমলা (Orange)' },
  { value: 'blue', label: 'নীল (Blue)' },
  { value: 'yellow', label: 'হলুদ (Yellow)' },
  { value: 'purple', label: 'বেগুনি (Purple)' },
  { value: 'green', label: 'সবুজ (Green)' },
];

const ICON_OPTIONS: Array<{ value: PosterSubjectIcon; label: string }> = [
  { value: 'math', label: 'গণিত (+−×÷)' },
  { value: 'book', label: 'বই / ভাষা' },
  { value: 'science', label: 'বিজ্ঞান (Flask)' },
  { value: 'grid', label: 'অন্যান্য (Book Grid)' },
];

const SHAPE_OPTIONS: Array<{ value: PosterLogoShape; label: string }> = [
  { value: 'free', label: 'মুক্ত (Free)' },
  { value: 'circle', label: 'গোল (Circle)' },
  { value: 'rounded', label: 'রাউন্ডেড (Rounded)' },
];

const INPUT_CLASS =
  'w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition';
const LABEL_CLASS = 'block text-xs font-semibold text-slate-700 mb-1';

export const PosterMakerStudio: React.FC<PosterMakerStudioProps> = ({
  config,
  onChangeConfig,
  onPrint,
  onResetDefault,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('header');
  const [exportingPng, setExportingPng] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [statusError, setStatusError] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<string>('');

  const exportRef = useRef<HTMLDivElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const update = <K extends keyof PosterConfig>(key: K, value: PosterConfig[K]) => {
    onChangeConfig({ ...config, [key]: value });
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
        onChangeConfig({
          ...config,
          logoDataUrl: reader.result,
        });
        setStatusMsg('লোগো সফলভাবে পোস্টারে যুক্ত হয়েছে।');
      }
    };
    reader.onerror = () => {
      setStatusError('লোগো ফাইলটি পড়া যায়নি।');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleReset = () => {
    setStatusError('');
    setStatusMsg('');
    if (onResetDefault) {
      onResetDefault();
    } else {
      onChangeConfig(createDefaultPosterConfig());
    }
  };

  const getSafeFileBase = () => {
    const raw = `${config.brandLine1 || 'Poster'}_${config.brandLine2 || ''}`.trim();
    return raw.replace(/[^a-zA-Z0-9\u0980-\u09FF_-]+/g, '_').replace(/^_+|_+$/g, '') || 'Poster';
  };

  const capturePosterPngDataUrl = async (pixelRatio = 2.5): Promise<string> => {
    if (!exportRef.current) {
      throw new Error('পোস্টার ক্যানভাস প্রস্তুত হয়নি।');
    }
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    return toPng(exportRef.current, {
      pixelRatio,
      cacheBust: true,
      backgroundColor: '#ffffff',
      width: 794,
      height: 1123,
    });
  };

  const handleDownloadPng = async () => {
    setStatusError('');
    setStatusMsg('');
    setExportingPng(true);
    try {
      const dataUrl = await capturePosterPngDataUrl(2.5);
      const link = document.createElement('a');
      link.download = `${getSafeFileBase()}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setStatusMsg('HD PNG পোস্টার ডাউনলোড হয়েছে।');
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
      const dataUrl = await capturePosterPngDataUrl(2.2);
      const res = await fetch(dataUrl);
      const pngBytes = await res.arrayBuffer();
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([595.28, 841.89]); // A4 pt
      const img = await pdfDoc.embedPng(pngBytes);
      page.drawImage(img, {
        x: 0,
        y: 0,
        width: 595.28,
        height: 841.89,
      });
      const pdfBytes = await pdfDoc.save();
      const safeBytes = new Uint8Array(pdfBytes.byteLength);
      safeBytes.set(pdfBytes);
      const blob = new Blob([safeBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `${getSafeFileBase()}_A4.pdf`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setStatusMsg('A4 PDF পোস্টার ডাউনলোড হয়েছে।');
    } catch (err) {
      console.error(err);
      setStatusError('PDF তৈরি করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setExportingPdf(false);
    }
  };

  /* Subject Helpers */
  const updateSubject = (
    idx: number,
    patch: Partial<PosterConfig['subjects'][number]>
  ) => {
    const next = config.subjects.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    update('subjects', next);
  };
  const addSubject = () => {
    update('subjects', [
      ...config.subjects,
      {
        id: `sub-${Date.now()}`,
        name: 'নতুন বিষয়',
        description: 'পাঠদান ও পরীক্ষাভিত্তিক প্রস্তুতি',
        iconType: 'book',
        colorKey: 'blue',
      },
    ]);
  };
  const removeSubject = (idx: number) => {
    if (config.subjects.length <= 1) return;
    update(
      'subjects',
      config.subjects.filter((_, i) => i !== idx)
    );
  };

  /* Facility Helpers */
  const updateFacility = (idx: number, value: string) => {
    update(
      'facilities',
      config.facilities.map((line, i) => (i === idx ? value : line))
    );
  };
  const addFacility = () => {
    update('facilities', [...config.facilities, 'নতুন বিশেষ সুবিধা']);
  };
  const removeFacility = (idx: number) => {
    if (config.facilities.length <= 1) return;
    update(
      'facilities',
      config.facilities.filter((_, i) => i !== idx)
    );
  };

  /* Batch Helpers */
  const updateBatch = (idx: number, value: string) => {
    update(
      'batches',
      config.batches.map((line, i) => (i === idx ? value : line))
    );
  };
  const addBatch = () => {
    update('batches', [...config.batches, 'নতুন স্পেশাল ব্যাচ']);
  };
  const removeBatch = (idx: number) => {
    if (config.batches.length <= 1) return;
    update(
      'batches',
      config.batches.filter((_, i) => i !== idx)
    );
  };

  /* Teacher Helpers */
  const updateTeacher = (
    idx: number,
    patch: Partial<PosterConfig['teachers'][number]>
  ) => {
    update(
      'teachers',
      config.teachers.map((t, i) => (i === idx ? { ...t, ...patch } : t))
    );
  };
  const addTeacher = () => {
    const palette: PosterColorKey[] = ['pink', 'orange', 'blue', 'yellow', 'purple', 'green'];
    update('teachers', [
      ...config.teachers,
      {
        id: `t-${Date.now()}`,
        name: 'শিক্ষকের নাম',
        degree: 'Honours / Masters, Department',
        institution: 'University Name',
        colorKey: palette[config.teachers.length % palette.length],
      },
    ]);
  };
  const removeTeacher = (idx: number) => {
    if (config.teachers.length <= 1) return;
    update(
      'teachers',
      config.teachers.filter((_, i) => i !== idx)
    );
  };

  /* Book Spines */
  const updateBookSpine = (idx: 0 | 1 | 2 | 3, value: string) => {
    const next: [string, string, string, string] = [...config.bookSpines] as [
      string,
      string,
      string,
      string,
    ];
    next[idx] = value;
    update('bookSpines', next);
  };

  const tabs: Array<{ id: EditorTab; label: string }> = [
    { id: 'header', label: 'হেডার ও লোগো' },
    { id: 'subjects', label: 'বিষয় ও সুবিধা' },
    { id: 'teachers', label: 'ব্যাচ ও শিক্ষক' },
    { id: 'footer', label: 'ঠিকানা ও ফুটার' },
  ];

  return (
    <div className="max-w-[1520px] mx-auto px-4 sm:px-6 py-5 space-y-4">
      {/* Top Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:px-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#0B162C]">
            পোস্টার মেকিং স্টুডিও
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            একই ডিজাইন ও স্ট্রাকচারে সকল লেখা পরিবর্তন করুন, নিজের লোগো যুক্ত করুন এবং A4 প্রিন্ট বা PNG/PDF ডাউনলোড করুন।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            রিসেট ডিফল্ট
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={exportingPng || exportingPdf}
            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 transition"
          >
            {exportingPng ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            HD PNG
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={exportingPng || exportingPdf}
            className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 transition"
          >
            {exportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileDown className="w-3.5 h-3.5" />
            )}
            A4 PDF
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="px-4 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Printer className="w-3.5 h-3.5" />
            প্রিন্ট (A4)
          </button>
        </div>
      </div>

      {statusError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-2">
          <span>{statusError}</span>
          <button type="button" onClick={() => setStatusError('')} aria-label="বন্ধ করুন">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {statusMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-2">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg('')} aria-label="বন্ধ করুন">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Editor Panel */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-slate-200 bg-slate-50">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-2 py-3 text-xs font-bold border-b-2 transition whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#1E3A8A] border-[#1E3A8A]'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:bg-slate-100/70'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-4 space-y-4 max-h-[calc(100vh-220px)] overflow-y-auto">
            {activeTab === 'header' && (
              <>
                {/* Logo Box */}
                <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#1E3A8A]">
                      প্রতিষ্ঠানের লোগো
                    </span>
                    {config.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => update('logoDataUrl', '')}
                        className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        লোগো মুছুন
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-16 h-16 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
                      {config.logoDataUrl ? (
                        <img
                          src={config.logoDataUrl}
                          alt="Uploaded logo"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <ImagePlus className="w-6 h-6 text-slate-400" />
                      )}
                    </div>
                    <div className="flex-1 space-y-1.5">
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleLogoFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="w-full px-3 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        {config.logoDataUrl ? 'লোগো পরিবর্তন করুন' : 'লোগো আপলোড করুন'}
                      </button>
                      <p className="text-[11px] text-slate-500">
                        PNG (Transparent হলে ভালো), JPG, WebP বা SVG
                      </p>
                    </div>
                  </div>

                  {config.logoDataUrl ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className={LABEL_CLASS}>
                          লোগোর সাইজ: {config.logoSizePx}px
                        </label>
                        <input
                          type="range"
                          min={56}
                          max={200}
                          value={config.logoSizePx}
                          onChange={(e) => update('logoSizePx', Number(e.target.value))}
                          className="w-full accent-[#1E3A8A]"
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>লোগোর শেপ</label>
                        <select
                          value={config.logoShape}
                          onChange={(e) =>
                            update('logoShape', e.target.value as PosterLogoShape)
                          }
                          className={INPUT_CLASS}
                        >
                          {SHAPE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ) : (
                    <label className="flex items-center gap-2 text-xs text-slate-700 font-medium cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={config.showDefaultEmblem}
                        onChange={(e) => update('showDefaultEmblem', e.target.checked)}
                        className="rounded border-slate-300 accent-[#1E3A8A]"
                      />
                      লোগো না থাকলে ডিফল্ট প্রজাপতি আইকন দেখান
                    </label>
                  )}
                </div>

                {/* Brand & Slogans */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={LABEL_CLASS}>মূল নাম (লাইন ১)</label>
                    <input
                      type="text"
                      value={config.brandLine1}
                      onChange={(e) => update('brandLine1', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>মূল নাম (লাইন ২)</label>
                    <input
                      type="text"
                      value={config.brandLine2}
                      onChange={(e) => update('brandLine2', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>হাইলাইট ব্যানার (হলুদ ব্রাশ)</label>
                  <input
                    type="text"
                    value={config.highlightBanner}
                    onChange={(e) => update('highlightBanner', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={LABEL_CLASS}>বাম পাশের স্লোগান</label>
                    <textarea
                      rows={4}
                      value={config.leftSlogan}
                      onChange={(e) => update('leftSlogan', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>ডান পাশের স্লোগান</label>
                    <textarea
                      rows={4}
                      value={config.rightSlogan}
                      onChange={(e) => update('rightSlogan', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <label className={LABEL_CLASS}>ট্যাগলাইন রিবন (গোলাপি বক্স)</label>
                  <input
                    type="text"
                    placeholder="লাইন ১"
                    value={config.taglineLine1}
                    onChange={(e) => update('taglineLine1', e.target.value)}
                    className={INPUT_CLASS}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="হাইলাইট নাম"
                      value={config.taglineBrand}
                      onChange={(e) => update('taglineBrand', e.target.value)}
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      placeholder="শেষ অংশ"
                      value={config.taglineLine2}
                      onChange={(e) => update('taglineLine2', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <label className={LABEL_CLASS}>বইয়ের স্তূপের লেখা (৪টি বই)</label>
                  <div className="grid grid-cols-2 gap-2">
                    {([0, 1, 2, 3] as const).map((idx) => (
                      <input
                        key={idx}
                        type="text"
                        value={config.bookSpines[idx]}
                        onChange={(e) => updateBookSpine(idx, e.target.value)}
                        className={INPUT_CLASS}
                        placeholder={`বই ${idx + 1}`}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}

            {activeTab === 'subjects' && (
              <>
                {/* Subjects */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-extrabold text-[#1E3A8A]">
                      বিশেষ গুরুত্বের বিষয়সমূহ
                    </label>
                    <button
                      type="button"
                      onClick={addSubject}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-800 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      বিষয় যোগ
                    </button>
                  </div>
                  <input
                    type="text"
                    value={config.subjectsHeading}
                    onChange={(e) => update('subjectsHeading', e.target.value)}
                    className={INPUT_CLASS}
                    placeholder="সেকশন শিরোনাম"
                  />
                  {config.subjects.map((sub, idx) => (
                    <div
                      key={sub.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-500">
                          বিষয় #{idx + 1}
                        </span>
                        {config.subjects.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSubject(idx)}
                            className="text-rose-500 hover:text-rose-700"
                            aria-label="বিষয় মুছুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={sub.name}
                        onChange={(e) => updateSubject(idx, { name: e.target.value })}
                        className={INPUT_CLASS}
                        placeholder="বিষয়ের নাম"
                      />
                      <input
                        type="text"
                        value={sub.description}
                        onChange={(e) =>
                          updateSubject(idx, { description: e.target.value })
                        }
                        className={INPUT_CLASS}
                        placeholder="বর্ণনা"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={sub.iconType}
                          onChange={(e) =>
                            updateSubject(idx, {
                              iconType: e.target.value as PosterSubjectIcon,
                            })
                          }
                          className={INPUT_CLASS}
                        >
                          {ICON_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={sub.colorKey}
                          onChange={(e) =>
                            updateSubject(idx, {
                              colorKey: e.target.value as PosterColorKey,
                            })
                          }
                          className={INPUT_CLASS}
                        >
                          {COLOR_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Facilities */}
                <div className="space-y-2.5 pt-3 border-t border-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-extrabold text-pink-700">
                      বিশেষ সুবিধাসমূহ
                    </label>
                    <button
                      type="button"
                      onClick={addFacility}
                      className="text-xs font-semibold text-pink-700 hover:text-pink-800 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      সুবিধা যোগ
                    </button>
                  </div>
                  <input
                    type="text"
                    value={config.facilitiesHeading}
                    onChange={(e) => update('facilitiesHeading', e.target.value)}
                    className={INPUT_CLASS}
                  />
                  {config.facilities.map((line, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={line}
                        onChange={(e) => updateFacility(idx, e.target.value)}
                        className={INPUT_CLASS}
                      />
                      {config.facilities.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeFacility(idx)}
                          className="p-2 text-rose-500 hover:text-rose-700 shrink-0"
                          aria-label="সুবিধা মুছুন"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Initiative */}
                <div className="space-y-2 pt-3 border-t border-slate-200">
                  <label className="text-xs font-extrabold text-emerald-700">
                    বিশেষ উদ্যোগ বক্স
                  </label>
                  <input
                    type="text"
                    value={config.initiativeHeading}
                    onChange={(e) => update('initiativeHeading', e.target.value)}
                    className={INPUT_CLASS}
                  />
                  <textarea
                    rows={3}
                    value={config.initiativeBody}
                    onChange={(e) => update('initiativeBody', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </>
            )}

            {activeTab === 'teachers' && (
              <>
                {/* Batches */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-extrabold text-purple-700">
                      বিশেষ ব্যাচ
                    </label>
                    <button
                      type="button"
                      onClick={addBatch}
                      className="text-xs font-semibold text-purple-700 hover:text-purple-800 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      ব্যাচ যোগ
                    </button>
                  </div>
                  <input
                    type="text"
                    value={config.batchesHeading}
                    onChange={(e) => update('batchesHeading', e.target.value)}
                    className={INPUT_CLASS}
                  />
                  {config.batches.map((b, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={b}
                        onChange={(e) => updateBatch(idx, e.target.value)}
                        className={INPUT_CLASS}
                      />
                      {config.batches.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeBatch(idx)}
                          className="p-2 text-rose-500 hover:text-rose-700 shrink-0"
                          aria-label="ব্যাচ মুছুন"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Teachers */}
                <div className="space-y-2.5 pt-3 border-t border-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-extrabold text-[#1E3A8A]">
                      দক্ষ ও যোগ্য শিক্ষকমণ্ডলী
                    </label>
                    <button
                      type="button"
                      onClick={addTeacher}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-800 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      শিক্ষক যোগ
                    </button>
                  </div>
                  <input
                    type="text"
                    value={config.teachersHeading}
                    onChange={(e) => update('teachersHeading', e.target.value)}
                    className={INPUT_CLASS}
                  />
                  {config.teachers.map((t, idx) => (
                    <div
                      key={t.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-500">
                          শিক্ষক #{idx + 1}
                        </span>
                        {config.teachers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeTeacher(idx)}
                            className="text-rose-500 hover:text-rose-700"
                            aria-label="শিক্ষক মুছুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={t.name}
                        onChange={(e) => updateTeacher(idx, { name: e.target.value })}
                        className={INPUT_CLASS}
                        placeholder="শিক্ষকের নাম"
                      />
                      <input
                        type="text"
                        value={t.degree}
                        onChange={(e) => updateTeacher(idx, { degree: e.target.value })}
                        className={INPUT_CLASS}
                        placeholder="ডিগ্রি / বিভাগ"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={t.institution}
                          onChange={(e) =>
                            updateTeacher(idx, { institution: e.target.value })
                          }
                          className={INPUT_CLASS}
                          placeholder="বিশ্ববিদ্যালয় / পরিচয়"
                        />
                        <select
                          value={t.colorKey}
                          onChange={(e) =>
                            updateTeacher(idx, {
                              colorKey: e.target.value as PosterColorKey,
                            })
                          }
                          className={INPUT_CLASS}
                        >
                          {COLOR_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Class Start */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200">
                  <div>
                    <label className={LABEL_CLASS}>ক্লাস শুরুর শিরোনাম</label>
                    <input
                      type="text"
                      value={config.classStartLabel}
                      onChange={(e) => update('classStartLabel', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>ক্লাস শুরুর তারিখ</label>
                    <input
                      type="text"
                      value={config.classStartDate}
                      onChange={(e) => update('classStartDate', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </>
            )}

            {activeTab === 'footer' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className={LABEL_CLASS}>ঠিকানা শিরোনাম</label>
                    <input
                      type="text"
                      value={config.addressLabel}
                      onChange={(e) => update('addressLabel', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>ঠিকানা</label>
                    <input
                      type="text"
                      value={config.addressText}
                      onChange={(e) => update('addressText', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className={LABEL_CLASS}>যোগাযোগ শিরোনাম</label>
                    <input
                      type="text"
                      value={config.contactLabel}
                      onChange={(e) => update('contactLabel', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>মোবাইল নম্বর</label>
                    <input
                      type="text"
                      value={config.contactPhone}
                      onChange={(e) => update('contactPhone', e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>ফুটার ডান পাশের স্লোগান</label>
                  <textarea
                    rows={4}
                    value={config.footerRightSlogan}
                    onChange={(e) => update('footerRightSlogan', e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-2.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showMemorialRibbon}
                      onChange={(e) => update('showMemorialRibbon', e.target.checked)}
                      className="rounded border-slate-300 accent-red-600"
                    />
                    নিচের লাল স্মরণে ব্যানার দেখান
                  </label>
                  {config.showMemorialRibbon && (
                    <div>
                      <label className={LABEL_CLASS}>স্মরণে ব্যানারের লেখা</label>
                      <input
                        type="text"
                        value={config.memorialText}
                        onChange={(e) => update('memorialText', e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Live Preview */}
        <div className="xl:col-span-7 bg-slate-100 border border-slate-200 rounded-2xl p-3 sm:p-5 flex flex-col items-center justify-center">
          <PosterDocumentSheet config={config} fluidPreview />
        </div>
      </div>

      {/* Off-screen unscaled full-res poster canvas for crisp PNG / A4 PDF export */}
      <div
        className="fixed -left-[9999px] top-0 pointer-events-none select-none"
        aria-hidden="true"
      >
        <PosterDocumentSheet config={config} sheetRef={exportRef} />
      </div>
    </div>
  );
};
