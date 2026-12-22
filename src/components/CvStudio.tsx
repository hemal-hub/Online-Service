import React, { useState } from 'react';
import {
  CvData,
  CvEducationEntry,
  CvEducationStyle,
  CvPageMode,
  CvVisualTheme,
} from '../types';
import {
  buildFormattedAddress,
  DEFAULT_CV_DATA,
  formatDisplayDate,
  getLocalIsoDate,
  validateCvData,
} from '../utils/documentLogic';
import {
  AddressParts,
  formatAddressParts,
  getDistrictList,
  getPostOfficesForUpazila,
  getUpazilasForDistrict,
  parseAddressParts,
} from '../utils/bdLocations';
import {
  clampSignatureScale,
  readAndNormalizeSignatureFile,
  SIGNATURE_MAX_SCALE,
  SIGNATURE_MIN_SCALE,
  validateSignatureFile,
} from '../utils/signatureUtils';
import {
  ALL_PRESET_COMPUTER_SKILLS,
  CV_COMPUTER_SKILL_CATEGORIES,
  insertBulletAtSelection,
} from '../utils/cvSkillsLogic';
import { CvDocumentSheet } from './CvDocumentSheet';
import { ImageCropModal } from './ImageCropModal';
import { LocationComboInput } from './LocationComboInput';
import {
  Check,
  CheckSquare,
  Crop,
  Download,
  ImagePlus,
  List,
  PenTool,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Square,
  Trash2,
  X,
} from 'lucide-react';

interface CvStudioProps {
  cv: CvData;
  pageMode: CvPageMode;
  onChangePageMode: (mode: CvPageMode) => void;
  onChangeCv: (updated: CvData) => void;
  onSaveCv: (cv: CvData) => void;
  onPrint: () => void;
  onDownloadPrintFile: () => void;
}

export const CvStudio: React.FC<CvStudioProps> = ({
  cv,
  pageMode,
  onChangePageMode,
  onChangeCv,
  onSaveCv,
  onPrint,
  onDownloadPrintFile,
}) => {
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [signatureError, setSignatureError] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [rawPhotoUrl, setRawPhotoUrl] = useState<string>('');
  const [rawSignatureUrl, setRawSignatureUrl] = useState<string>('');
  const [cropModal, setCropModal] = useState<{ open: boolean; mode: 'photo' | 'signature' }>({
    open: false,
    mode: 'photo',
  });
  const [customSkillInput, setCustomSkillInput] = useState<string>('');
  const [skillsExpanded, setSkillsExpanded] = useState<boolean>(true);
  const expTextareaRefs = React.useRef<Record<number, HTMLTextAreaElement | null>>({});

  const activeCv: CvData = { ...cv, pageMode };
  const currentSignatureScale = clampSignatureScale(activeCv.signatureScale);

  const setField = <K extends keyof CvData>(key: K, value: CvData[K]) => {
    onChangeCv({ ...activeCv, [key]: value });
    if (errorMsg) setErrorMsg('');
  };

  const handleSyncAddress = () => {
    const formatted = buildFormattedAddress(activeCv);
    if (!formatted) return;
    onChangeCv({
      ...activeCv,
      permanentAddress: formatted,
      presentAddress: formatted,
      homeDistrict: activeCv.mailingDistrict || activeCv.homeDistrict,
    });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawPhotoUrl(reader.result);
        onChangeCv({ ...activeCv, showPhoto: true, photoDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input value so re-selecting the same file after removal triggers onChange
    e.target.value = '';
    if (!file) return;

    const validationErr = validateSignatureFile(file);
    if (validationErr) {
      setSignatureError(validationErr);
      return;
    }

    setSignatureError('');
    try {
      const normalizedDataUrl = await readAndNormalizeSignatureFile(file);
      setRawSignatureUrl(normalizedDataUrl);
      onChangeCv({
        ...activeCv,
        signatureDataUrl: normalizedDataUrl,
        signatureScale: clampSignatureScale(activeCv.signatureScale),
      });
    } catch (err) {
      setSignatureError(
        err instanceof Error ? err.message : 'স্বাক্ষর আপলোড করতে সমস্যা হয়েছে।'
      );
    }
  };

  const handleRemoveSignature = () => {
    setSignatureError('');
    setRawSignatureUrl('');
    onChangeCv({ ...activeCv, signatureDataUrl: '', signatureScale: 1 });
  };

  const handleApplyCrop = (croppedDataUrl: string) => {
    if (cropModal.mode === 'photo') {
      onChangeCv({ ...activeCv, showPhoto: true, photoDataUrl: croppedDataUrl });
    } else {
      onChangeCv({
        ...activeCv,
        signatureDataUrl: croppedDataUrl,
        signatureScale: clampSignatureScale(activeCv.signatureScale),
      });
    }
    setCropModal((prev) => ({ ...prev, open: false }));
  };

  const allDistricts = getDistrictList();
  const mailingUpazilas = getUpazilasForDistrict(activeCv.mailingDistrict);
  const mailingPostOffices = getPostOfficesForUpazila(activeCv.mailingUpazila);

  const permanentParts = parseAddressParts(activeCv.permanentAddress);
  const permanentUpazilas = getUpazilasForDistrict(permanentParts.district);
  const permanentPostOffices = getPostOfficesForUpazila(permanentParts.upazila);

  const presentParts = parseAddressParts(activeCv.presentAddress);
  const presentUpazilas = getUpazilasForDistrict(presentParts.district);
  const presentPostOffices = getPostOfficesForUpazila(presentParts.upazila);

  const updateAddressField = (
    target: 'permanentAddress' | 'presentAddress',
    key: keyof AddressParts,
    val: string
  ) => {
    const current = parseAddressParts(activeCv[target]);
    const next: AddressParts = { ...current, [key]: val };
    setField(target, formatAddressParts(next));
  };

  const handleEducationChange = (
    index: number,
    field: keyof CvEducationEntry,
    value: string
  ) => {
    const updated = activeCv.educations.map((edu, idx) =>
      idx === index ? { ...edu, [field]: value } : edu
    );
    setField('educations', updated);
  };

  const handleAddEducation = () => {
    const nextEdu: CvEducationEntry = {
      id: `edu-${Date.now()}`,
      examTitle: 'Bachelor of Arts (B.A / Honours)',
      institution: '',
      subject: '',
      board: 'National University',
      result: '',
      passingYear: '',
    };
    setField('educations', [...activeCv.educations, nextEdu]);
  };

  const handleRemoveEducation = (index: number) => {
    setField(
      'educations',
      activeCv.educations.filter((_, idx) => idx !== index)
    );
  };

  const handleLanguageChange = (
    index: number,
    field: 'label' | 'proficiency',
    value: string
  ) => {
    const updated = activeCv.languages.map((lang, idx) =>
      idx === index ? { ...lang, [field]: value } : lang
    );
    setField('languages', updated);
  };

  const handleAddLanguage = () => {
    setField('languages', [
      ...activeCv.languages,
      { id: `lang-${Date.now()}`, label: 'Additional Language', proficiency: '' },
    ]);
  };

  const handleRemoveLanguage = (index: number) => {
    setField(
      'languages',
      activeCv.languages.filter((_, idx) => idx !== index)
    );
  };

  const handleStringListChange = (
    key: 'experiences' | 'computerSkills' | 'hobbies',
    index: number,
    value: string
  ) => {
    const updated = activeCv[key].map((item, idx) => (idx === index ? value : item));
    setField(key, updated);
  };

  const handleAddStringItem = (key: 'experiences' | 'computerSkills' | 'hobbies') => {
    setField(key, [...activeCv[key], '']);
  };

  const handleRemoveStringItem = (
    key: 'experiences' | 'computerSkills' | 'hobbies',
    index: number
  ) => {
    setField(
      key,
      activeCv[key].filter((_, idx) => idx !== index)
    );
  };

  const handleInsertExperienceBullet = (idx: number) => {
    const el = expTextareaRefs.current[idx];
    const currentText = activeCv.experiences[idx] || '';
    const start = el ? el.selectionStart : currentText.length;
    const end = el ? el.selectionEnd : currentText.length;
    const { nextText, nextCursor } = insertBulletAtSelection(currentText, start, end);
    handleStringListChange('experiences', idx, nextText);
    window.requestAnimationFrame(() => {
      const target = expTextareaRefs.current[idx];
      if (target) {
        target.focus();
        target.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  const handleTogglePresetSkill = (skill: string) => {
    const exists = activeCv.computerSkills.includes(skill);
    if (exists) {
      setField(
        'computerSkills',
        activeCv.computerSkills.filter((s) => s !== skill)
      );
    } else {
      setField('computerSkills', [...activeCv.computerSkills, skill]);
    }
  };

  const handleSelectAllPresetSkills = () => {
    const customOnly = activeCv.computerSkills.filter(
      (s) => !ALL_PRESET_COMPUTER_SKILLS.includes(s)
    );
    setField('computerSkills', [...ALL_PRESET_COMPUTER_SKILLS, ...customOnly]);
  };

  const handleClearAllSkills = () => {
    setField('computerSkills', []);
  };

  const handleAddCustomSkill = () => {
    const clean = customSkillInput.trim();
    if (!clean) return;
    if (!activeCv.computerSkills.includes(clean)) {
      setField('computerSkills', [...activeCv.computerSkills, clean]);
    }
    setCustomSkillInput('');
  };

  const handleResetDefault = () => {
    onChangeCv({
      ...DEFAULT_CV_DATA,
      id: `cv-${Date.now()}`,
      pageMode,
      theme: activeCv.theme,
    });
    setErrorMsg('');
  };

  const handleSave = (triggerPrint: boolean) => {
    const err = validateCvData(activeCv);
    if (err) {
      setErrorMsg(err);
      return;
    }
    const toSave: CvData = {
      ...activeCv,
      id: activeCv.id || `cv-${Date.now()}`,
      savedAt: new Date().toISOString(),
    };
    onSaveCv(toSave);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
    if (triggerPrint) {
      // Trigger print synchronously to preserve browser user-gesture activation
      onPrint();
    }
  };

  return (
    <div className="no-print flex flex-col xl:flex-row min-h-[calc(100vh-64px)]">
      {/* Left Form Editor */}
      <aside className="w-full xl:w-[460px] 2xl:w-[500px] shrink-0 bg-white border-r border-slate-200 xl:h-[calc(100vh-64px)] xl:overflow-y-auto">
        <div className="p-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                {pageMode === '1-page' ? 'এক পাতার ইউনিক সিভি' : 'দুই পাতার ইউনিক সিভি'}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                {pageMode === '1-page'
                  ? 'সব তথ্য নিখুঁতভাবে ১টি A4 পাতায় সাজানো থাকবে'
                  : 'বিস্তারিত বিবরণসহ ২টি A4 পাতায় সুবিন্যস্ত সিভি তৈরি হবে'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetDefault}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="ডিফল্ট টেমপ্লেট ফিরিয়ে আনুন"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              নমুনা রিসেট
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
              সিভি সংরক্ষিত তালিকায় সেভ করা হয়েছে।
            </div>
          )}

          {/* 1. Candidate Name, Photo & Signature */}
          <div className="space-y-3.5 pb-5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">১. প্রার্থীর নাম, ছবি ও স্বাক্ষর</h2>

            <div>
              <label htmlFor="cv-full-name" className="block text-xs font-medium text-slate-600 mb-1">
                পূর্ণ নাম (Full Name) *
              </label>
              <input
                id="cv-full-name"
                type="text"
                value={activeCv.fullName}
                onChange={(e) => setField('fullName', e.target.value)}
                placeholder="Md Johirul Islam"
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeCv.showPhoto}
                  onChange={(e) => setField('showPhoto', e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#1E3A8A]"
                />
                পাসপোর্ট ছবির বক্স দেখান
              </label>

              <div className="flex items-center gap-2">
                <label className="cursor-pointer px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1.5 transition-colors">
                  <ImagePlus className="w-3.5 h-3.5" />
                  ছবি আপলোড
                  <input
                    id="cv-photo-upload"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                {activeCv.photoDataUrl && (
                  <>
                    <button
                      type="button"
                      onClick={() => setCropModal({ open: true, mode: 'photo' })}
                      className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Crop className="w-3.5 h-3.5" />
                      ক্রপ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRawPhotoUrl('');
                        setField('photoDataUrl', '');
                      }}
                      aria-label="আপলোড করা ছবি মুছুন"
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Quick Signature Upload & Scale Control */}
            <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="block text-xs font-medium text-slate-700">
                    ডিজিটাল স্বাক্ষর (CV Footer Signature)
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    PNG / JPG / SVG — ফুটারে সঠিকভাবে স্কেল হয়ে বসবে
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <label
                    htmlFor="cv-signature-upload-top"
                    className="cursor-pointer px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <PenTool className="w-3.5 h-3.5 text-[#1E3A8A]" />
                    {activeCv.signatureDataUrl ? 'স্বাক্ষর পরিবর্তন' : 'স্বাক্ষর আপলোড'}
                  </label>
                  <input
                    id="cv-signature-upload-top"
                    type="file"
                    accept="image/*"
                    onChange={handleSignatureUpload}
                    className="sr-only"
                  />
                  {activeCv.signatureDataUrl && (
                    <>
                      <button
                        type="button"
                        onClick={() => setCropModal({ open: true, mode: 'signature' })}
                        className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap"
                      >
                        <Crop className="w-3.5 h-3.5" />
                        ক্রপ
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveSignature}
                        aria-label="স্বাক্ষর মুছুন"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {signatureError && (
                <div
                  role="alert"
                  className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-medium"
                >
                  {signatureError}
                </div>
              )}

              {activeCv.signatureDataUrl && (
                <div className="p-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-40 flex flex-col items-center">
                      <div className="h-9 w-full flex items-end justify-center pb-0.5 overflow-hidden">
                        <img
                          src={activeCv.signatureDataUrl}
                          alt="Uploaded signature preview"
                          referrerPolicy="no-referrer"
                          className="max-h-8 max-w-[144px] object-contain object-bottom mix-blend-multiply"
                        />
                      </div>
                      <div className="w-full border-t border-dotted border-slate-400 text-center text-[10px] text-slate-500 pt-0.5">
                        Signature Preview
                      </div>
                    </div>
                    <span className="text-[11px] text-emerald-700 font-medium whitespace-nowrap">
                      ফুটারে যুক্ত হয়েছে
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 pt-1 border-t border-slate-200/70">
                    <label
                      htmlFor="cv-signature-scale-top"
                      className="text-[11px] font-medium text-slate-600 whitespace-nowrap"
                    >
                      স্বাক্ষরের সাইজ
                    </label>
                    <input
                      id="cv-signature-scale-top"
                      type="range"
                      min={SIGNATURE_MIN_SCALE}
                      max={SIGNATURE_MAX_SCALE}
                      step={0.05}
                      value={currentSignatureScale}
                      onChange={(e) => setField('signatureScale', Number(e.target.value))}
                      aria-label="স্বাক্ষরের সাইজ"
                      className="flex-1 accent-[#1E3A8A] h-1.5 cursor-pointer"
                    />
                    <span className="text-[11px] font-mono-num font-semibold text-slate-700 w-9 text-right">
                      {Math.round(currentSignatureScale * 100)}%
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 2. Mailing Address */}
          <div className="space-y-3 pb-5 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">২. Mailing Address</h2>
              <button
                type="button"
                onClick={handleSyncAddress}
                className="text-xs font-medium text-[#1E3A8A] hover:underline"
              >
                স্থায়ী ও বর্তমান ঠিকানায় কপি করুন
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="cv-care-of" className="block text-xs font-medium text-slate-600 mb-1">
                  Care of
                </label>
                <input
                  id="cv-care-of"
                  type="text"
                  value={activeCv.mailingCareOf}
                  onChange={(e) => setField('mailingCareOf', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="cv-mobile" className="block text-xs font-medium text-slate-600 mb-1">
                  Mobile
                </label>
                <input
                  id="cv-mobile"
                  type="text"
                  value={activeCv.mailingMobile}
                  onChange={(e) => setField('mailingMobile', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <LocationComboInput
                id="cv-district"
                label="District (জেলা)"
                value={activeCv.mailingDistrict}
                options={allDistricts}
                placeholder="জেলা বাছাই বা টাইপ করুন"
                onChange={(val) => setField('mailingDistrict', val)}
              />
              <LocationComboInput
                id="cv-upazila"
                label="Upazila (উপজেলা)"
                value={activeCv.mailingUpazila}
                options={mailingUpazilas}
                placeholder="উপজেলা বাছাই বা টাইপ করুন"
                emptyHint="জেলা সিলেক্ট করুন অথবা সরাসরি টাইপ করুন"
                onChange={(val) => setField('mailingUpazila', val)}
              />
              <LocationComboInput
                id="cv-po"
                label="Post Office (ডাকঘর)"
                value={activeCv.mailingPostOffice}
                options={mailingPostOffices}
                placeholder="ডাকঘর বাছাই বা টাইপ করুন"
                onChange={(val) => setField('mailingPostOffice', val)}
              />
              <div>
                <label htmlFor="cv-village" className="block text-xs font-medium text-slate-600 mb-1">
                  Village (গ্রাম)
                </label>
                <input
                  id="cv-village"
                  type="text"
                  value={activeCv.mailingVillage}
                  onChange={(e) => setField('mailingVillage', e.target.value)}
                  placeholder="গ্রামের নাম লিখুন"
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="cv-email" className="block text-xs font-medium text-slate-600 mb-1">
                Email (ঐচ্ছিক)
              </label>
              <input
                id="cv-email"
                type="email"
                value={activeCv.mailingEmail}
                onChange={(e) => setField('mailingEmail', e.target.value)}
                placeholder="example@gmail.com"
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
          </div>

          {/* 3. Career Objective */}
          <div className="space-y-2 pb-5 border-b border-slate-200">
            <label htmlFor="cv-objective" className="block text-sm font-semibold text-slate-900">
              ৩. Career Objective
            </label>
            <textarea
              id="cv-objective"
              rows={3}
              value={activeCv.careerObjective}
              onChange={(e) => setField('careerObjective', e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs leading-relaxed focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          {/* 4. Personal Profile */}
          <div className="space-y-2.5 pb-5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">৪. Personal Profile</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="cv-father" className="block text-xs font-medium text-slate-600 mb-1">
                  Father&apos;s Name
                </label>
                <input
                  id="cv-father"
                  type="text"
                  value={activeCv.fatherName}
                  onChange={(e) => setField('fatherName', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="cv-mother" className="block text-xs font-medium text-slate-600 mb-1">
                  Mother&apos;s Name
                </label>
                <input
                  id="cv-mother"
                  type="text"
                  value={activeCv.motherName}
                  onChange={(e) => setField('motherName', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="cv-dob" className="block text-xs font-medium text-slate-600 mb-1">
                  Date of Birth
                </label>
                <input
                  id="cv-dob"
                  type="text"
                  value={activeCv.dateOfBirth}
                  onChange={(e) => setField('dateOfBirth', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <LocationComboInput
                id="cv-home-dist"
                label="Home District"
                value={activeCv.homeDistrict}
                options={allDistricts}
                placeholder="নিজ জেলা বাছাই বা টাইপ করুন"
                onChange={(val) => setField('homeDistrict', val)}
              />
              <div>
                <label htmlFor="cv-nationality" className="block text-xs font-medium text-slate-600 mb-1">
                  Nationality
                </label>
                <input
                  id="cv-nationality"
                  type="text"
                  value={activeCv.nationality}
                  onChange={(e) => setField('nationality', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="cv-religion" className="block text-xs font-medium text-slate-600 mb-1">
                  Religion
                </label>
                <input
                  id="cv-religion"
                  type="text"
                  value={activeCv.religion}
                  onChange={(e) => setField('religion', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="cv-marital" className="block text-xs font-medium text-slate-600 mb-1">
                  Marital Status
                </label>
                <input
                  id="cv-marital"
                  type="text"
                  value={activeCv.maritalStatus}
                  onChange={(e) => setField('maritalStatus', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="cv-nid" className="block text-xs font-medium text-slate-600 mb-1">
                  NID Number
                </label>
                <input
                  id="cv-nid"
                  type="text"
                  value={activeCv.nidNumber}
                  onChange={(e) => setField('nidNumber', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="cv-height" className="block text-xs font-medium text-slate-600 mb-1">
                  Height
                </label>
                <input
                  id="cv-height"
                  type="text"
                  value={activeCv.height}
                  onChange={(e) => setField('height', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="cv-weight" className="block text-xs font-medium text-slate-600 mb-1">
                  Weight
                </label>
                <input
                  id="cv-weight"
                  type="text"
                  value={activeCv.weight}
                  onChange={(e) => setField('weight', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>

            {/* Permanent Address — 4 Separate Inputs with Cascading District Options */}
            <div className="pt-2 space-y-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">Permanent Address (স্থায়ী ঠিকানা)</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <LocationComboInput
                  id="cv-perm-district"
                  label="District"
                  value={permanentParts.district}
                  options={allDistricts}
                  placeholder="জেলা বাছাই/টাইপ"
                  onChange={(val) => updateAddressField('permanentAddress', 'district', val)}
                />
                <LocationComboInput
                  id="cv-perm-upazila"
                  label="Upazila"
                  value={permanentParts.upazila}
                  options={permanentUpazilas}
                  placeholder="উপজেলা বাছাই/টাইপ"
                  onChange={(val) => updateAddressField('permanentAddress', 'upazila', val)}
                />
                <LocationComboInput
                  id="cv-perm-po"
                  label="Post Office"
                  value={permanentParts.postOffice}
                  options={permanentPostOffices}
                  placeholder="ডাকঘর বাছাই/টাইপ"
                  onChange={(val) => updateAddressField('permanentAddress', 'postOffice', val)}
                />
                <div>
                  <label htmlFor="cv-perm-village" className="block text-xs font-medium text-slate-600 mb-1">
                    Village
                  </label>
                  <input
                    id="cv-perm-village"
                    type="text"
                    value={permanentParts.village}
                    onChange={(e) => updateAddressField('permanentAddress', 'village', e.target.value)}
                    placeholder="গ্রামের নাম"
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
              </div>
            </div>

            {/* Present Address — 4 Separate Inputs with Cascading District Options */}
            <div className="pt-2 space-y-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">Present Address (বর্তমান ঠিকানা)</span>
                <button
                  type="button"
                  onClick={() => setField('presentAddress', activeCv.permanentAddress)}
                  className="text-[11px] font-medium text-[#1E3A8A] hover:underline"
                >
                  স্থায়ী ঠিকানার মতো
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <LocationComboInput
                  id="cv-pres-district"
                  label="District"
                  value={presentParts.district}
                  options={allDistricts}
                  placeholder="জেলা বাছাই/টাইপ"
                  onChange={(val) => updateAddressField('presentAddress', 'district', val)}
                />
                <LocationComboInput
                  id="cv-pres-upazila"
                  label="Upazila"
                  value={presentParts.upazila}
                  options={presentUpazilas}
                  placeholder="উপজেলা বাছাই/টাইপ"
                  onChange={(val) => updateAddressField('presentAddress', 'upazila', val)}
                />
                <LocationComboInput
                  id="cv-pres-po"
                  label="Post Office"
                  value={presentParts.postOffice}
                  options={presentPostOffices}
                  placeholder="ডাকঘর বাছাই/টাইপ"
                  onChange={(val) => updateAddressField('presentAddress', 'postOffice', val)}
                />
                <div>
                  <label htmlFor="cv-pres-village" className="block text-xs font-medium text-slate-600 mb-1">
                    Village
                  </label>
                  <input
                    id="cv-pres-village"
                    type="text"
                    value={presentParts.village}
                    onChange={(e) => updateAddressField('presentAddress', 'village', e.target.value)}
                    placeholder="গ্রামের নাম"
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="cv-blood" className="block text-xs font-medium text-slate-600 mb-1">
                Blood Group (ঐচ্ছিক)
              </label>
              <input
                id="cv-blood"
                type="text"
                value={activeCv.bloodGroup}
                onChange={(e) => setField('bloodGroup', e.target.value)}
                placeholder="যেমন: B+ (Positive)"
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
          </div>

          {/* 5. Educational Qualification */}
          <div className="space-y-3 pb-5 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">৫. Educational Qualification</h2>
              <button
                type="button"
                onClick={handleAddEducation}
                className="text-xs font-semibold text-[#1E3A8A] hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                ডিগ্রি যোগ করুন
              </button>
            </div>

            <div className="space-y-4">
              {activeCv.educations.map((edu, idx) => (
                <div key={edu.id} className="pb-4 border-b border-slate-100 last:border-b-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      aria-label={`ডিগ্রি ${idx + 1} এর শিরোনাম`}
                      value={edu.examTitle}
                      onChange={(e) => handleEducationChange(idx, 'examTitle', e.target.value)}
                      placeholder="Secondary School Certificate (S.S.C)"
                      className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:bg-white focus:border-[#1E3A8A]"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveEducation(idx)}
                      aria-label={`ডিগ্রি ${idx + 1} মুছুন`}
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      aria-label={`ডিগ্রি ${idx + 1} এর প্রতিষ্ঠান`}
                      value={edu.institution}
                      onChange={(e) => handleEducationChange(idx, 'institution', e.target.value)}
                      placeholder="Institution"
                      className="col-span-2 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                    />
                    <input
                      type="text"
                      aria-label={`ডিগ্রি ${idx + 1} এর বিষয়`}
                      value={edu.subject}
                      onChange={(e) => handleEducationChange(idx, 'subject', e.target.value)}
                      placeholder="Subject / Group"
                      className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                    />
                    <input
                      type="text"
                      aria-label={`ডিগ্রি ${idx + 1} এর বোর্ড`}
                      value={edu.board}
                      onChange={(e) => handleEducationChange(idx, 'board', e.target.value)}
                      placeholder="Board"
                      className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                    />
                    <input
                      type="text"
                      aria-label={`ডিগ্রি ${idx + 1} এর ফলাফল`}
                      value={edu.result}
                      onChange={(e) => handleEducationChange(idx, 'result', e.target.value)}
                      placeholder="Result (GPA)"
                      className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                    />
                    <input
                      type="text"
                      aria-label={`ডিগ্রি ${idx + 1} এর পাসের সন`}
                      value={edu.passingYear}
                      onChange={(e) => handleEducationChange(idx, 'passingYear', e.target.value)}
                      placeholder="Passing Year"
                      className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 6. Language Skill */}
          <div className="space-y-2.5 pb-5 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">৬. Language Skill</h2>
              <button
                type="button"
                onClick={handleAddLanguage}
                className="text-xs font-semibold text-[#1E3A8A] hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                যোগ করুন
              </button>
            </div>
            {activeCv.languages.map((lang, idx) => (
              <div key={lang.id} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  aria-label={`ভাষা ${idx + 1} এর ধরন`}
                  value={lang.label}
                  onChange={(e) => handleLanguageChange(idx, 'label', e.target.value)}
                  className="col-span-5 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
                <input
                  type="text"
                  aria-label={`ভাষা ${idx + 1} এর দক্ষতা`}
                  value={lang.proficiency}
                  onChange={(e) => handleLanguageChange(idx, 'proficiency', e.target.value)}
                  className="col-span-6 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveLanguage(idx)}
                  aria-label={`ভাষা ${idx + 1} মুছুন`}
                  className="col-span-1 p-1 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* 7. Experience (Detailed Multi-Line + Bullet Support) */}
          <div className="space-y-3 pb-5 border-b border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">৭. Job Experience</h2>
                <p className="text-[11px] text-slate-500">
                  Enter চাপলে নিচে নতুন লাইনে লেখা যাবে; যেকোনো জায়গায় বুলেট পয়েন্ট যোগ করতে পারবেন।
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleAddStringItem('experiences')}
                className="text-xs font-semibold text-[#1E3A8A] hover:underline flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                অভিজ্ঞতা যোগ
              </button>
            </div>
            {activeCv.experiences.length === 0 ? (
              <p className="text-xs text-slate-400">কোনো অভিজ্ঞতা যোগ করা নেই।</p>
            ) : (
              <div className="space-y-3">
                {activeCv.experiences.map((exp, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-600">
                        অভিজ্ঞতা #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleInsertExperienceBullet(idx)}
                          className="px-2 py-1 rounded border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] text-[10px] font-bold flex items-center gap-1 transition-colors"
                          title="কার্সরের অবস্থানে বুলেট পয়েন্ট (•) বসান"
                        >
                          <List className="w-3 h-3" />
                          + বুলেট পয়েন্ট
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveStringItem('experiences', idx)}
                          aria-label={`অভিজ্ঞতা ${idx + 1} মুছুন`}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <textarea
                      ref={(el) => {
                        expTextareaRefs.current[idx] = el;
                      }}
                      rows={Math.max(3, Math.min(8, exp.split('\n').length + 1))}
                      aria-label={`অভিজ্ঞতা ${idx + 1}`}
                      value={exp}
                      onChange={(e) => handleStringListChange('experiences', idx, e.target.value)}
                      placeholder={
                        'পদবি — প্রতিষ্ঠানের নাম (সাল - সাল)\n• প্রধান দায়িত্ব লিখুন...\n• আরেকটি দায়িত্ব লিখুন...'
                      }
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15 focus:border-[#1E3A8A] resize-y"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 8. Computer Skills (Selectable Multi-Option Catalog + Custom Add) */}
          <div className="space-y-3 pb-5 border-b border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  ৮. Computer Skills ({activeCv.computerSkills.length}টি নির্বাচিত)
                </h2>
                <p className="text-[11px] text-slate-500">
                  নিচের অপশনগুলো থেকে পছন্দমতো অথবা সবগুলো স্কিল সিলেক্ট করুন।
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSkillsExpanded((v) => !v)}
                className="text-[11px] font-semibold text-[#1E3A8A] hover:underline"
              >
                {skillsExpanded ? 'অপশন লুকান' : 'অপশন দেখান'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAllPresetSkills}
                className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] text-[11px] font-bold flex items-center gap-1 transition-colors"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                সব সিলেক্ট ({ALL_PRESET_COMPUTER_SKILLS.length})
              </button>
              {activeCv.computerSkills.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllSkills}
                  className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold flex items-center gap-1 transition-colors"
                >
                  <Square className="w-3.5 h-3.5" />
                  সব বাতিল
                </button>
              )}
            </div>

            {skillsExpanded && (
              <div className="space-y-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70 max-h-[300px] overflow-y-auto">
                {CV_COMPUTER_SKILL_CATEGORIES.map((group) => (
                  <div key={group.category} className="space-y-1.5">
                    <div className="text-[10.5px] font-bold text-slate-600 uppercase tracking-wide">
                      {group.category}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {group.skills.map((skill) => {
                        const selected = activeCv.computerSkills.includes(skill);
                        return (
                          <button
                            key={skill}
                            type="button"
                            onClick={() => handleTogglePresetSkill(skill)}
                            aria-pressed={selected}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 text-left transition-colors ${
                              selected
                                ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-xs'
                                : 'bg-white text-slate-700 border-slate-300 hover:border-[#1E3A8A]'
                            }`}
                          >
                            {selected ? (
                              <Check className="w-3 h-3 shrink-0" />
                            ) : (
                              <Plus className="w-3 h-3 shrink-0 opacity-60" />
                            )}
                            <span>{skill}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add Custom Skill */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={customSkillInput}
                onChange={(e) => setCustomSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomSkill();
                  }
                }}
                placeholder="অন্য কোনো কাস্টম স্কিল লিখুন..."
                className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
              />
              <button
                type="button"
                onClick={handleAddCustomSkill}
                className="px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                যোগ
              </button>
            </div>

            {/* Editable list of currently selected skills */}
            {activeCv.computerSkills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeCv.computerSkills.map((skill, idx) => (
                  <span
                    key={`${skill}-${idx}`}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-blue-50 border border-blue-200 text-[#1E3A8A] text-[10.5px] font-semibold"
                  >
                    <span className="truncate max-w-[260px]">{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveStringItem('computerSkills', idx)}
                      aria-label={`কম্পিউটার স্কিল ${skill} মুছুন`}
                      className="text-blue-500 hover:text-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 9. Hobbies and Interests */}
          <div className="space-y-2.5 pb-5 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">৯. Hobbies and Interests</h2>
              <button
                type="button"
                onClick={() => handleAddStringItem('hobbies')}
                className="text-xs font-semibold text-[#1E3A8A] hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                যোগ করুন
              </button>
            </div>
            {activeCv.hobbies.map((hobby, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  aria-label={`শখ ${idx + 1}`}
                  value={hobby}
                  onChange={(e) => handleStringListChange('hobbies', idx, e.target.value)}
                  className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveStringItem('hobbies', idx)}
                  aria-label={`শখ ${idx + 1} মুছুন`}
                  className="p-1 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* 10. Declaration & Date */}
          <div className="space-y-2.5 pb-5 border-b border-slate-200">
            <label htmlFor="cv-declaration" className="block text-sm font-semibold text-slate-900">
              ১০. Declaration of Authenticity
            </label>
            <textarea
              id="cv-declaration"
              rows={2}
              value={activeCv.declaration}
              onChange={(e) => setField('declaration', e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
            />
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="cv-date-text" className="block text-xs font-medium text-slate-600">
                  তারিখ (খালি রাখলে হাতে লেখার জায়গা থাকবে)
                </label>
                <button
                  type="button"
                  onClick={() => setField('dateText', formatDisplayDate(getLocalIsoDate()))}
                  className="text-xs font-medium text-[#1E3A8A] hover:underline"
                >
                  আজকের তারিখ বসান
                </button>
              </div>
              <input
                id="cv-date-text"
                type="text"
                value={activeCv.dateText}
                onChange={(e) => setField('dateText', e.target.value)}
                placeholder="যেমন: 03-12-2026 অথবা খালি রাখুন"
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            {/* Footer Signature Upload */}
            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700">
                  ডিজিটাল স্বাক্ষর (ফুটারে Signature এর উপরে দেখাবে)
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <label
                    htmlFor="cv-signature-upload"
                    className="cursor-pointer px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <PenTool className="w-3.5 h-3.5 text-[#1E3A8A]" />
                    {activeCv.signatureDataUrl ? 'স্বাক্ষর পরিবর্তন' : 'স্বাক্ষর আপলোড'}
                  </label>
                  <input
                    id="cv-signature-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleSignatureUpload}
                    className="sr-only"
                  />
                  {activeCv.signatureDataUrl && (
                    <>
                      <button
                        type="button"
                        onClick={() => setCropModal({ open: true, mode: 'signature' })}
                        className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap"
                      >
                        <Crop className="w-3.5 h-3.5" />
                        ক্রপ
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveSignature}
                        aria-label="আপলোড করা স্বাক্ষর মুছুন"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {signatureError && (
                <div
                  role="alert"
                  className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-medium"
                >
                  {signatureError}
                </div>
              )}

              {activeCv.signatureDataUrl && (
                <div className="p-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-40 flex flex-col items-center">
                      <div className="h-9 w-full flex items-end justify-center pb-0.5 overflow-hidden">
                        <img
                          src={activeCv.signatureDataUrl}
                          alt="Uploaded footer signature preview"
                          referrerPolicy="no-referrer"
                          className="max-h-8 max-w-[144px] object-contain object-bottom mix-blend-multiply"
                        />
                      </div>
                      <div className="w-full border-t border-dotted border-slate-400 text-center text-[10px] text-slate-500 pt-0.5">
                        Signature
                      </div>
                    </div>
                    <span className="text-[11px] text-emerald-700 font-medium">
                      স্বাক্ষর যুক্ত হয়েছে
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 pt-1 border-t border-slate-200/70">
                    <label
                      htmlFor="cv-signature-scale"
                      className="text-[11px] font-medium text-slate-600 whitespace-nowrap"
                    >
                      স্বাক্ষরের সাইজ
                    </label>
                    <input
                      id="cv-signature-scale"
                      type="range"
                      min={SIGNATURE_MIN_SCALE}
                      max={SIGNATURE_MAX_SCALE}
                      step={0.05}
                      value={currentSignatureScale}
                      onChange={(e) => setField('signatureScale', Number(e.target.value))}
                      aria-label="ফুটার স্বাক্ষরের সাইজ"
                      className="flex-1 accent-[#1E3A8A] h-1.5 cursor-pointer"
                    />
                    <span className="text-[11px] font-mono-num font-semibold text-slate-700 w-9 text-right">
                      {Math.round(currentSignatureScale * 100)}%
                    </span>
                  </div>
                </div>
              )}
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
              সিভি সংরক্ষণ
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

      {/* Right Live A4 CV Preview Canvas */}
      <section className="flex-1 bg-[#E8EDF3] flex flex-col xl:h-[calc(100vh-64px)] overflow-hidden">
        {/* Preview Toolbar */}
        <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-3">
            {/* 1-Page vs 2-Page Toggle */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: '1-page', label: '১ পাতার সিভি' },
                  { id: '2-page', label: '২ পাতার সিভি' },
                ] as Array<{ id: CvPageMode; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangePageMode(opt.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    pageMode === opt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Visual Style Selector — Keeps existing + 2 Graphic Designer Studio Templates */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'executive-royal', label: 'রয়্যাল নেভি' },
                  { id: 'designer-sidebar', label: 'ডিজাইনার সাইডবার' },
                  { id: 'editorial-luxe', label: 'এডিটোরিয়াল লাক্স' },
                  { id: 'emerald-prestige', label: 'এমেরাল্ড' },
                  { id: 'classic-formal', label: 'ক্লাসিক' },
                  { id: 'modern-minimal', label: 'মডার্ন' },
                ] as Array<{ id: CvVisualTheme; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setField('theme', t.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    activeCv.theme === t.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Education Format Toggle */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'colon-list', label: 'লিস্ট' },
                  { id: 'table', label: 'টেবিল' },
                ] as Array<{ id: CvEducationStyle; label: string }>
              ).map((eStyle) => (
                <button
                  key={eStyle.id}
                  type="button"
                  onClick={() => setField('educationStyle', eStyle.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    activeCv.educationStyle === eStyle.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {eStyle.label}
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
              প্রিন্ট ({pageMode === '1-page' ? '১ পাতা' : '২ পাতা'})
            </button>
          </div>
        </div>

        {/* Drafting Canvas */}
        <div className="flex-1 overflow-auto p-6 lg:p-8 flex justify-center items-start">
          <div className="origin-top scale-[0.72] sm:scale-[0.82] 2xl:scale-[0.92] transition-transform">
            <CvDocumentSheet cv={activeCv} />
          </div>
        </div>
      </section>

      <ImageCropModal
        open={cropModal.open}
        mode={cropModal.mode}
        sourceUrl={
          cropModal.mode === 'photo'
            ? rawPhotoUrl || activeCv.photoDataUrl
            : rawSignatureUrl || activeCv.signatureDataUrl
        }
        title={
          cropModal.mode === 'photo'
            ? 'সিভির ছবি ক্রপ করুন'
            : 'স্বাক্ষরের ছবি ক্রপ ও পরিষ্কার করুন'
        }
        onCancel={() => setCropModal((prev) => ({ ...prev, open: false }))}
        onApply={handleApplyCrop}
      />
    </div>
  );
};
