import React, { useState } from 'react';
import {
  OmrColorTheme,
  OmrLanguageMode,
  OmrOptionCount,
  OmrPageMode,
  OmrSheetConfig,
} from '../types';
import {
  createDefaultOmrConfig,
  OMR_QUESTION_PRESETS,
  validateOmrConfig,
} from '../utils/omrLogic';
import { compressAvatarFile, validateAvatarFile } from '../utils/avatarUtils';
import { OmrDocumentSheet } from './OmrDocumentSheet';
import {
  Check,
  Download,
  ImagePlus,
  Printer,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';

interface OmrStudioProps {
  config: OmrSheetConfig;
  onChangeConfig: (updated: OmrSheetConfig) => void;
  onSaveOmr: (config: OmrSheetConfig) => void;
  onPrint: () => void;
  onDownloadPrintFile: () => void;
}

const COLOR_OPTIONS: Array<{ id: OmrColorTheme; label: string }> = [
  { id: 'scanner-pink', label: '১. স্ক্যানার পিংক' },
  { id: 'classic-black', label: '২. ব্ল্যাক লেজার' },
  { id: 'royal-navy', label: '৩. রয়্যাল নেভি' },
  { id: 'emerald-green', label: '৪. এমেরাল্ড' },
  { id: 'crimson-gold', label: '৫. ক্রিমসন গোল্ড' },
];

export const OmrStudio: React.FC<OmrStudioProps> = ({
  config,
  onChangeConfig,
  onSaveOmr,
  onPrint,
  onDownloadPrintFile,
}) => {
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [logoError, setLogoError] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const setField = <K extends keyof OmrSheetConfig>(key: K, value: OmrSheetConfig[K]) => {
    onChangeConfig({ ...config, [key]: value });
    if (errorMsg) setErrorMsg('');
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const err = validateAvatarFile(file);
    if (err) {
      setLogoError(err);
      return;
    }
    setLogoError('');
    try {
      const compressed = await compressAvatarFile(file);
      onChangeConfig({ ...config, showLogo: true, logoDataUrl: compressed });
    } catch (uploadErr) {
      setLogoError(uploadErr instanceof Error ? uploadErr.message : 'লোগো আপলোড করা যায়নি।');
    }
  };

  const handleSave = (triggerPrint: boolean) => {
    const err = validateOmrConfig(config);
    if (err) {
      setErrorMsg(err);
      return;
    }
    const saved: OmrSheetConfig = {
      ...config,
      id: config.id || `omr-${Date.now()}`,
      savedAt: new Date().toISOString(),
    };
    onChangeConfig(saved);
    onSaveOmr(saved);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
    if (triggerPrint) {
      onPrint();
    }
  };

  const handleReset = () => {
    setErrorMsg('');
    setLogoError('');
    onChangeConfig(createDefaultOmrConfig());
  };

  return (
    <div className="no-print flex flex-col xl:flex-row min-h-[calc(100vh-64px)]">
      {/* Left Editor Sidebar */}
      <aside className="w-full xl:w-[440px] shrink-0 bg-white border-b xl:border-b-0 xl:border-r border-slate-200 xl:h-[calc(100vh-64px)] xl:overflow-y-auto">
        <div className="p-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                OMR Sheet স্টুডিও (২ পাতা)
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                পাতা ১: নৈর্ব্যক্তিক (MCQ) ও পাতা ২: সৃজনশীল/লিখিত বোর্ড স্টাইল OMR
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center gap-1 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              রিসেট
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium"
            >
              {errorMsg}
            </div>
          )}

          {savedNotice && (
            <div
              role="status"
              className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0" />
              OMR Sheet সংরক্ষিত তালিকায় যুক্ত হয়েছে।
            </div>
          )}

          {/* 1. School / Institution Details */}
          <div className="space-y-3 pb-5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              ১. স্কুল / প্রতিষ্ঠানের তথ্য
            </h2>

            {/* Logo Uploader */}
            <div className="flex items-center gap-3 pb-1">
              <div className="w-12 h-12 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
                {config.logoDataUrl ? (
                  <img
                    src={config.logoDataUrl}
                    alt="স্কুল লোগো প্রিভিউ"
                    className="w-full h-full object-contain p-0.5"
                  />
                ) : (
                  <span className="text-[11px] font-bold text-slate-400">LOGO</span>
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="omr-logo-upload"
                    className="cursor-pointer px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5"
                  >
                    <ImagePlus className="w-3.5 h-3.5 text-[#1E3A8A]" />
                    {config.logoDataUrl ? 'লোগো পরিবর্তন' : 'লোগো আপলোড'}
                  </label>
                  <input
                    id="omr-logo-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="sr-only"
                  />
                  {config.logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setField('logoDataUrl', '')}
                      aria-label="লোগো মুছুন"
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 ml-auto cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showLogo}
                      onChange={(e) => setField('showLogo', e.target.checked)}
                      className="rounded border-slate-300 text-[#1E3A8A]"
                    />
                    লোগো দেখান
                  </label>
                </div>
                {logoError && <p className="text-[11px] text-rose-600">{logoError}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="omr-inst-name" className="block text-xs font-medium text-slate-600 mb-1">
                স্কুল / প্রতিষ্ঠানের নাম *
              </label>
              <input
                id="omr-inst-name"
                type="text"
                value={config.institutionName}
                onChange={(e) => setField('institutionName', e.target.value)}
                placeholder="যেমন: আটপাড়া আদর্শ উচ্চ বিদ্যালয়"
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label htmlFor="omr-inst-sub" className="block text-xs font-medium text-slate-600 mb-1">
                  ঠিকানা / বোর্ড
                </label>
                <input
                  id="omr-inst-sub"
                  type="text"
                  value={config.institutionSubtitle}
                  onChange={(e) => setField('institutionSubtitle', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="omr-eiin" className="block text-xs font-medium text-slate-600 mb-1">
                  EIIN / কোড
                </label>
                <input
                  id="omr-eiin"
                  type="text"
                  value={config.eiinOrCode}
                  onChange={(e) => setField('eiinOrCode', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>
          </div>

          {/* 2. Exam Information */}
          <div className="space-y-3 pb-5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">২. পরীক্ষার তথ্য</h2>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label htmlFor="omr-exam-title" className="block text-xs font-medium text-slate-600 mb-1">
                  পরীক্ষার নাম *
                </label>
                <input
                  id="omr-exam-title"
                  type="text"
                  value={config.examTitle}
                  onChange={(e) => setField('examTitle', e.target.value)}
                  placeholder="যেমন: এস.এস.সি / এইচ.এস.সি পরীক্ষা"
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="omr-exam-year" className="block text-xs font-medium text-slate-600 mb-1">
                  সাল (৪ ঘর)
                </label>
                <input
                  id="omr-exam-year"
                  type="text"
                  maxLength={4}
                  value={config.examYear ?? '2026'}
                  onChange={(e) => setField('examYear', e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="omr-p1-sub" className="block text-xs font-medium text-slate-600 mb-1">
                  পাতা ১ উপ-শিরোনাম
                </label>
                <input
                  id="omr-p1-sub"
                  type="text"
                  value={config.page1Subtitle ?? 'নৈর্ব্যক্তিক অভীক্ষার উত্তরপত্র'}
                  onChange={(e) => setField('page1Subtitle', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="omr-litho" className="block text-xs font-medium text-slate-600 mb-1">
                  Litho Code (পাতা ২)
                </label>
                <input
                  id="omr-litho"
                  type="text"
                  value={config.lithoCode ?? '1400000032'}
                  onChange={(e) => setField('lithoCode', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="omr-class" className="block text-xs font-medium text-slate-600 mb-1">
                  শ্রেণি / ব্যাচ
                </label>
                <input
                  id="omr-class"
                  type="text"
                  value={config.className}
                  onChange={(e) => setField('className', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="omr-subject" className="block text-xs font-medium text-slate-600 mb-1">
                  বিষয়
                </label>
                <input
                  id="omr-subject"
                  type="text"
                  value={config.subjectName}
                  onChange={(e) => setField('subjectName', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="omr-date" className="block text-xs font-medium text-slate-600 mb-1">
                  তারিখ
                </label>
                <input
                  id="omr-date"
                  type="date"
                  value={config.examDate}
                  onChange={(e) => setField('examDate', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="omr-duration" className="block text-xs font-medium text-slate-600 mb-1">
                  সময়
                </label>
                <input
                  id="omr-duration"
                  type="text"
                  value={config.durationText}
                  onChange={(e) => setField('durationText', e.target.value)}
                  placeholder="৩০ মিনিট"
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="omr-marks" className="block text-xs font-medium text-slate-600 mb-1">
                  পূর্ণমান
                </label>
                <input
                  id="omr-marks"
                  type="text"
                  value={config.fullMarks}
                  onChange={(e) => setField('fullMarks', e.target.value)}
                  placeholder="৩০"
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>
          </div>

          {/* 3. OMR Grid & Bubble Structure */}
          <div className="space-y-3 pb-5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">৩. প্রশ্ন ও বৃত্ত সেটআপ</h2>

            <div>
              <label htmlFor="omr-qcount" className="block text-xs font-medium text-slate-600 mb-1">
                মোট প্রশ্ন সংখ্যা (১০ থেকে ১০০টি)
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {OMR_QUESTION_PRESETS.map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => setField('questionCount', qty)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono-num font-semibold border transition-colors ${
                      config.questionCount === qty
                        ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {qty}
                  </button>
                ))}
              </div>
              <input
                id="omr-qcount"
                type="number"
                min={10}
                max={100}
                value={config.questionCount}
                onChange={(e) =>
                  setField(
                    'questionCount',
                    Math.min(100, Math.max(10, parseInt(e.target.value, 10) || 10))
                  )
                }
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <span className="block text-xs font-medium text-slate-600 mb-1">অপশন সংখ্যা</span>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {([4, 5] as OmrOptionCount[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setField('optionCount', opt)}
                      className={`flex-1 py-1 text-xs font-semibold rounded-md transition-colors ${
                        config.optionCount === opt
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {opt}টি ({config.language === 'bn' ? (opt === 4 ? 'ক-ঘ' : 'ক-ঙ') : opt === 4 ? 'A-D' : 'A-E'})
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="omr-roll-digits" className="block text-xs font-medium text-slate-600 mb-1">
                  রোল নং ঘর ({config.rollDigits} ডিজিট)
                </label>
                <select
                  id="omr-roll-digits"
                  value={config.rollDigits}
                  onChange={(e) => setField('rollDigits', Number(e.target.value))}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                >
                  {[4, 5, 6, 7, 8, 10].map((d) => (
                    <option key={d} value={d}>
                      {d} ডিজিট রোল
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.includeRegNo}
                  onChange={(e) => setField('includeRegNo', e.target.checked)}
                  className="rounded border-slate-300 text-[#1E3A8A]"
                />
                রেজিঃ / আইডি নম্বর বক্স
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.includeSubjectCode}
                  onChange={(e) => setField('includeSubjectCode', e.target.checked)}
                  className="rounded border-slate-300 text-[#1E3A8A]"
                />
                বিষয় কোড বক্স (৩ ঘর)
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.includeSetCode}
                  onChange={(e) => setField('includeSetCode', e.target.checked)}
                  className="rounded border-slate-300 text-[#1E3A8A]"
                />
                প্রশ্ন সেট কোড বৃত্ত
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showTimingMarks}
                  onChange={(e) => setField('showTimingMarks', e.target.checked)}
                  className="rounded border-slate-300 text-[#1E3A8A]"
                />
                স্ক্যানার টাইমিং মার্ক
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.includeExtraSheetsBox !== false}
                  onChange={(e) => setField('includeExtraSheetsBox', e.target.checked)}
                  className="rounded border-slate-300 text-[#1E3A8A]"
                />
                অতিরিক্ত উত্তরপত্র (পাতা ২)
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showPage2MarksGrid !== false}
                  onChange={(e) => setField('showPage2MarksGrid', e.target.checked)}
                  className="rounded border-slate-300 text-[#1E3A8A]"
                />
                নম্বর প্রদান সারণি (পাতা ২)
              </label>
            </div>

            <div>
              <label htmlFor="omr-p2-exams" className="block text-xs font-medium text-slate-600 mb-1">
                পাতা ২ পরীক্ষা অপশন (কমা দিয়ে লিখুন)
              </label>
              <input
                id="omr-p2-exams"
                type="text"
                value={(config.page2ExamTypes || ['জেএসসি', 'এসএসসি', 'এইচএসসি']).join(', ')}
                onChange={(e) =>
                  setField(
                    'page2ExamTypes',
                    e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                  )
                }
                placeholder="জেএসসি, এসএসসি, এইচএসসি"
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
          </div>

          {/* 4. Instructions & Footer */}
          <div className="space-y-3 pb-4 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">৪. সতর্কবার্তা ও নির্দেশনাবলি</h2>
            </div>

            <div>
              <label htmlFor="omr-warning-banner" className="block text-xs font-medium text-slate-600 mb-1">
                উপরের রঙিন সতর্কবার্তা
              </label>
              <input
                id="omr-warning-banner"
                type="text"
                value={
                  config.warningBannerText ??
                  'উত্তরপত্রে নির্ধারিত স্থান ব্যতীত কোনো অবাঞ্ছিত দাগ দেয়া বা কোনো কিছু লেখা যাবে না'
                }
                onChange={(e) => setField('warningBannerText', e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label htmlFor="omr-instruction-line" className="block text-xs font-medium text-slate-600 mb-1">
                বৃত্ত ভরাট নির্দেশনা
              </label>
              <input
                id="omr-instruction-line"
                type="text"
                value={config.instructionsText}
                onChange={(e) => setField('instructionsText', e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="omr-sign-left" className="block text-xs font-medium text-slate-600 mb-1">
                  বাম স্বাক্ষর শিরোনাম
                </label>
                <input
                  id="omr-sign-left"
                  type="text"
                  value={config.footerLeftLabel}
                  onChange={(e) => setField('footerLeftLabel', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="omr-sign-right" className="block text-xs font-medium text-slate-600 mb-1">
                  মাঝের স্বাক্ষর শিরোনাম
                </label>
                <input
                  id="omr-sign-right"
                  type="text"
                  value={config.footerRightLabel}
                  onChange={(e) => setField('footerRightLabel', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>
          </div>

          {/* Save & Print Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="px-4 py-2.5 rounded-lg border border-slate-900 text-slate-900 hover:bg-slate-100 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              OMR সংরক্ষণ
            </button>
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="px-4 py-2.5 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              সেভ ও প্রিন্ট (A4)
            </button>
          </div>
        </div>
      </aside>

      {/* Right Live A4 OMR Sheet Preview */}
      <section className="flex-1 bg-[#E8EDF3] flex flex-col xl:h-[calc(100vh-64px)] overflow-hidden">
        {/* Preview Toolbar */}
        <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Page Mode Switcher (2 Pages / Page 1 / Page 2) */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'both', label: 'উভয় পাতা (২ পাতা)' },
                  { id: 'page1', label: 'পাতা ১ (MCQ)' },
                  { id: 'page2', label: 'পাতা ২ (লিখিত)' },
                ] as Array<{ id: OmrPageMode; label: string }>
              ).map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setField('pageMode', pm.id)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    (config.pageMode || 'both') === pm.id
                      ? 'bg-[#1E3A8A] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {pm.label}
                </button>
              ))}
            </div>

            {/* Language Switcher */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'bn', label: 'বাংলা (ক-ঘ)' },
                  { id: 'en', label: 'English (A-D)' },
                ] as Array<{ id: OmrLanguageMode; label: string }>
              ).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setField('language', lang.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    config.language === lang.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            {/* Print Ink Palette */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setField('colorTheme', c.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    config.colorTheme === c.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onDownloadPrintFile}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="প্রিন্ট-রেডি A4 ফাইল ডাউনলোড করুন"
            >
              <Download className="w-3.5 h-3.5" />
              প্রিন্ট ফাইল
            </button>
            <button
              type="button"
              onClick={onPrint}
              className="px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              প্রিন্ট (A4)
            </button>
          </div>
        </div>

        {/* Live Scaled A4 Sheet */}
        <div className="flex-1 overflow-auto p-4 lg:p-6 flex justify-center items-start">
          <div className="origin-top scale-[0.64] sm:scale-[0.67] 2xl:scale-[0.86] transition-transform">
            <OmrDocumentSheet config={config} />
          </div>
        </div>
      </section>
    </div>
  );
};
