import React, { useState } from 'react';
import {
  AdmissionFormData,
  ExamRoutineData,
  FeeReceiptData,
  InstitutionalTab,
  InstVoucherData,
  OmrSheetConfig,
} from '../types';
import {
  ADMISSION_DESIGNS,
  computeFeeReceiptTotals,
  computeInstVoucherTotal,
  createDefaultAdmissionForm,
  createDefaultExamRoutine,
  createDefaultFeeReceipt,
  createDefaultInstVoucher,
  createSampleFilledFeeReceipt,
  createSchoolSampleExamRoutine,
  EXAM_ROUTINE_DESIGNS,
  FEE_RECEIPT_DESIGNS,
  INST_VOUCHER_DESIGNS,
  STANDARD_FEE_ITEM_LABELS,
  validateAdmissionForm,
  validateExamRoutine,
  validateFeeReceipt,
  validateInstVoucher,
} from '../utils/institutionalLogic';
import { compressAvatarFile, validateAvatarFile } from '../utils/avatarUtils';
import { formatTaka } from '../utils/documentLogic';
import { AdmissionDocumentSheet } from './AdmissionDocumentSheet';
import { DocumentFontControls } from './DocumentFontControls';
import { ExamRoutineDocumentSheet } from './ExamRoutineDocumentSheet';
import { FeeReceiptDocumentSheet } from './FeeReceiptDocumentSheet';
import { InstVoucherDocumentSheet } from './InstVoucherDocumentSheet';
import { OmrStudio } from './OmrStudio';
import {
  CalendarDays,
  Check,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FileText,
  ImagePlus,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';

interface InstitutionalWorkspaceProps {
  activeTab: InstitutionalTab;
  onSelectTab: (tab: InstitutionalTab) => void;
  admission: AdmissionFormData;
  onChangeAdmission: (updated: AdmissionFormData) => void;
  onSaveAdmission: (saved: AdmissionFormData) => void;
  onPrintAdmission: () => void;
  onDownloadAdmission: () => void;
  receipt: FeeReceiptData;
  onChangeReceipt: (updated: FeeReceiptData) => void;
  onSaveReceipt: (saved: FeeReceiptData) => void;
  onPrintReceipt: () => void;
  onDownloadReceipt: () => void;
  instVoucher: InstVoucherData;
  onChangeInstVoucher: (updated: InstVoucherData) => void;
  onSaveInstVoucher: (saved: InstVoucherData) => void;
  onPrintInstVoucher: () => void;
  onDownloadInstVoucher: () => void;
  omrConfig: OmrSheetConfig;
  onChangeOmrConfig: (updated: OmrSheetConfig) => void;
  onSaveOmr: (saved: OmrSheetConfig) => void;
  onPrintOmr: () => void;
  onDownloadOmr: () => void;
  examRoutine: ExamRoutineData;
  onChangeExamRoutine: (updated: ExamRoutineData) => void;
  onSaveExamRoutine: (saved: ExamRoutineData) => void;
  onPrintExamRoutine: () => void;
  onDownloadExamRoutine: () => void;
}

const SUB_TABS: Array<{ id: InstitutionalTab; label: string; icon: React.ReactNode }> = [
  { id: 'admission', label: 'ভর্তি ফরম (৫ ডিজাইন)', icon: <FileText className="w-3.5 h-3.5" /> },
  { id: 'receipt', label: 'বেতন রশিদ (৫ ডিজাইন)', icon: <Receipt className="w-3.5 h-3.5" /> },
  {
    id: 'inst-voucher',
    label: 'প্রতিষ্ঠানের ভাউচার (৫ ডিজাইন)',
    icon: <FileSpreadsheet className="w-3.5 h-3.5" />,
  },
  { id: 'omr', label: 'OMR Sheet (৫ ডিজাইন)', icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
  { id: 'exam-routine', label: 'পরীক্ষার রুটিন (৫ ডিজাইন)', icon: <CalendarDays className="w-3.5 h-3.5" /> },
];

export const InstitutionalWorkspace: React.FC<InstitutionalWorkspaceProps> = ({
  activeTab,
  onSelectTab,
  admission,
  onChangeAdmission,
  onSaveAdmission,
  onPrintAdmission,
  onDownloadAdmission,
  receipt,
  onChangeReceipt,
  onSaveReceipt,
  onPrintReceipt,
  onDownloadReceipt,
  instVoucher,
  onChangeInstVoucher,
  onSaveInstVoucher,
  onPrintInstVoucher,
  onDownloadInstVoucher,
  omrConfig,
  onChangeOmrConfig,
  onSaveOmr,
  onPrintOmr,
  onDownloadOmr,
  examRoutine,
  onChangeExamRoutine,
  onSaveExamRoutine,
  onPrintExamRoutine,
  onDownloadExamRoutine,
}) => {
  const [errorMsg, setErrorMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(''), 2500);
  };

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onSuccess: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const err = validateAvatarFile(file);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg('');
    try {
      const compressed = await compressAvatarFile(file);
      onSuccess(compressed);
    } catch (uploadErr) {
      setErrorMsg(uploadErr instanceof Error ? uploadErr.message : 'ছবি আপলোড করা যায়নি।');
    }
  };

  const receiptTotals = computeFeeReceiptTotals(
    receipt.items,
    receipt.discount,
    receipt.paidAmount
  );
  const instVoucherTotal = computeInstVoucherTotal(instVoucher.items);

  return (
    <div className="no-print flex flex-col min-h-[calc(100vh-64px)]">
      {/* Sub-Navigation Bar inside প্রাতিষ্ঠানিক কাজ */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {SUB_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setSavedNotice('');
                  onSelectTab(tab.id);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0B162C] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </div>
        <span className="text-[11px] font-medium text-slate-500 hidden lg:inline">
          স্কুল, কলেজ, কোচিং ও মাদ্রাসার জন্য প্রতিটি সেকশনে ৫টি প্রিন্ট-রেডি ডিজাইন
        </span>
      </div>

      {/* Sub-Module 4: OMR Sheet inside প্রাতিষ্ঠানিক কাজ */}
      {activeTab === 'omr' && (
        <OmrStudio
          config={omrConfig}
          onChangeConfig={onChangeOmrConfig}
          onSaveOmr={onSaveOmr}
          onPrint={onPrintOmr}
          onDownloadPrintFile={onDownloadOmr}
        />
      )}

      {/* Sub-Module 1: ভর্তি ফরম (Admission Form — 5 Designs) */}
      {activeTab === 'admission' && (
        <div className="flex flex-col xl:flex-row flex-1">
          <aside className="w-full xl:w-[440px] shrink-0 bg-white border-b xl:border-b-0 xl:border-r border-slate-200 xl:h-[calc(100vh-115px)] xl:overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <h1 className="text-lg font-bold text-slate-900">ভর্তি ফরম স্টুডিও</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  আপনার দেওয়া ডিজাইনসহ ৫টি A4 ভর্তি ফরম টেমপ্লেট
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  onChangeAdmission(createDefaultAdmissionForm());
                }}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                রিসেট
              </button>
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {errorMsg}
              </div>
            )}
            {savedNotice && (
              <div role="status" className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                {savedNotice}
              </div>
            )}

            {/* Institution Header & Photos */}
            <div className="space-y-3 pb-4 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">১. প্রতিষ্ঠান ও ছবি</h2>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={admission.blankMode}
                    onChange={(e) => onChangeAdmission({ ...admission, blankMode: e.target.checked })}
                    className="rounded border-slate-300 text-[#1E3A8A]"
                  />
                  খালি প্রিন্ট ফরম
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="adm-logo-up"
                    className="cursor-pointer flex-1 px-2.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center justify-center gap-1.5"
                  >
                    <ImagePlus className="w-3.5 h-3.5 text-[#1E3A8A]" />
                    {admission.logoDataUrl ? 'লোগো বদলান' : 'প্রতিষ্ঠান লোগো'}
                  </label>
                  <input
                    id="adm-logo-up"
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      handleUploadImage(e, (url) =>
                        onChangeAdmission({ ...admission, logoDataUrl: url })
                      )
                    }
                    className="sr-only"
                  />
                  {admission.logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => onChangeAdmission({ ...admission, logoDataUrl: '' })}
                      aria-label="লোগো মুছুন"
                      className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="adm-stu-up"
                    className="cursor-pointer flex-1 px-2.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center justify-center gap-1.5"
                  >
                    <ImagePlus className="w-3.5 h-3.5 text-[#1E3A8A]" />
                    {admission.studentPhotoDataUrl ? 'ছবি বদলান' : 'শিক্ষার্থীর ছবি'}
                  </label>
                  <input
                    id="adm-stu-up"
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      handleUploadImage(e, (url) =>
                        onChangeAdmission({ ...admission, studentPhotoDataUrl: url })
                      )
                    }
                    className="sr-only"
                  />
                  {admission.studentPhotoDataUrl && (
                    <button
                      type="button"
                      onClick={() => onChangeAdmission({ ...admission, studentPhotoDataUrl: '' })}
                      aria-label="শিক্ষার্থীর ছবি মুছুন"
                      className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  প্রতিষ্ঠানের নাম *
                </label>
                <input
                  type="text"
                  value={admission.institutionName}
                  onChange={(e) =>
                    onChangeAdmission({ ...admission, institutionName: e.target.value })
                  }
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">ঠিকানা</label>
                  <input
                    type="text"
                    value={admission.institutionAddress}
                    onChange={(e) =>
                      onChangeAdmission({ ...admission, institutionAddress: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label htmlFor="adm-inst-phone" className="block text-xs font-medium text-slate-600 mb-1">
                    প্রতিষ্ঠানের মোবাইল নম্বর
                  </label>
                  <input
                    id="adm-inst-phone"
                    type="text"
                    placeholder="017XX-XXXXXX"
                    value={admission.institutionPhone}
                    onChange={(e) =>
                      onChangeAdmission({ ...admission, institutionPhone: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">ফরম নম্বর</label>
                  <input
                    type="text"
                    value={admission.formSerialNo}
                    onChange={(e) =>
                      onChangeAdmission({ ...admission, formSerialNo: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
              </div>
            </div>

            {/* Student Details */}
            <div className="space-y-3 pb-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">২. শিক্ষার্থীর তথ্য (ঐচ্ছিক)</h2>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    নাম (বাংলায়)
                  </label>
                  <input
                    type="text"
                    value={admission.studentNameBn}
                    onChange={(e) =>
                      onChangeAdmission({ ...admission, studentNameBn: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Name (English)
                  </label>
                  <input
                    type="text"
                    value={admission.studentNameEn}
                    onChange={(e) =>
                      onChangeAdmission({ ...admission, studentNameEn: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">জন্ম তারিখ</label>
                  <input
                    type="date"
                    value={admission.dateOfBirth}
                    onChange={(e) =>
                      onChangeAdmission({ ...admission, dateOfBirth: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">ধর্ম</label>
                  <input
                    type="text"
                    value={admission.religion}
                    onChange={(e) => onChangeAdmission({ ...admission, religion: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">পিতার নাম</label>
                  <input
                    type="text"
                    value={admission.fatherName}
                    onChange={(e) =>
                      onChangeAdmission({ ...admission, fatherName: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">মাতার নাম</label>
                  <input
                    type="text"
                    value={admission.motherName}
                    onChange={(e) =>
                      onChangeAdmission({ ...admission, motherName: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">অভিভাবকের নাম</label>
                  <input
                    type="text"
                    value={admission.guardianName}
                    onChange={(e) =>
                      onChangeAdmission({ ...admission, guardianName: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">সম্পর্ক</label>
                  <input
                    type="text"
                    value={admission.guardianRelation}
                    onChange={(e) =>
                      onChangeAdmission({ ...admission, guardianRelation: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    মোবাইল নম্বর
                  </label>
                  <input
                    type="text"
                    value={admission.parentMobile}
                    onChange={(e) =>
                      onChangeAdmission({ ...admission, parentMobile: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    ভর্তিচ্ছু শ্রেণি
                  </label>
                  <input
                    type="text"
                    value={admission.desiredClass}
                    onChange={(e) =>
                      onChangeAdmission({ ...admission, desiredClass: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
              </div>
            </div>

            {/* Address */}
            <div className="space-y-2.5 pb-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">৩. বর্তমান ও স্থায়ী ঠিকানা</h2>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="বর্তমান গ্রাম/পাড়া"
                  value={admission.presentVillage}
                  onChange={(e) =>
                    onChangeAdmission({ ...admission, presentVillage: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="বর্তমান ডাকঘর"
                  value={admission.presentPostOffice}
                  onChange={(e) =>
                    onChangeAdmission({ ...admission, presentPostOffice: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="বর্তমান উপজেলা"
                  value={admission.presentUpazila}
                  onChange={(e) =>
                    onChangeAdmission({ ...admission, presentUpazila: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="বর্তমান জেলা"
                  value={admission.presentDistrict}
                  onChange={(e) =>
                    onChangeAdmission({ ...admission, presentDistrict: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <input
                  type="text"
                  placeholder="স্থায়ী গ্রাম/পাড়া"
                  value={admission.permanentVillage}
                  onChange={(e) =>
                    onChangeAdmission({ ...admission, permanentVillage: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="স্থায়ী ডাকঘর"
                  value={admission.permanentPostOffice}
                  onChange={(e) =>
                    onChangeAdmission({ ...admission, permanentPostOffice: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="স্থায়ী উপজেলা"
                  value={admission.permanentUpazila}
                  onChange={(e) =>
                    onChangeAdmission({ ...admission, permanentUpazila: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="স্থায়ী জেলা"
                  value={admission.permanentDistrict}
                  onChange={(e) =>
                    onChangeAdmission({ ...admission, permanentDistrict: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const err = validateAdmissionForm(admission);
                  if (err) {
                    setErrorMsg(err);
                    return;
                  }
                  const saved: AdmissionFormData = {
                    ...admission,
                    id: admission.id || `adm-${Date.now()}`,
                    savedAt: new Date().toISOString(),
                  };
                  onChangeAdmission(saved);
                  onSaveAdmission(saved);
                  flashNotice('ভর্তি ফরম সংরক্ষিত হয়েছে।');
                }}
                className="px-4 py-2 rounded-lg border border-slate-900 text-slate-900 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                সংরক্ষণ
              </button>
              <button
                type="button"
                onClick={onPrintAdmission}
                className="px-4 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                প্রিন্ট (A4)
              </button>
            </div>
          </aside>

          <section className="flex-1 bg-[#E8EDF3] flex flex-col xl:h-[calc(100vh-115px)] overflow-hidden">
            {/* 5-Design Toolbar */}
            <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {ADMISSION_DESIGNS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onChangeAdmission({ ...admission, design: d.id })}
                    title={d.subtitle}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                      admission.design === d.id
                        ? 'bg-[#1E3A8A] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {d.name.split('·')[0].trim()} · {d.name.split('·')[1]?.trim()}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onDownloadAdmission}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  প্রিন্ট ফাইল
                </button>
                <button
                  type="button"
                  onClick={onPrintAdmission}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  প্রিন্ট (A4)
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-3 lg:p-4 flex justify-center items-start">
              <div className="origin-top scale-[0.54] sm:scale-[0.55] 2xl:scale-[0.78]">
                <AdmissionDocumentSheet data={admission} />
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Sub-Module 2: বেতন রশিদ (Fee Receipt — 5 Designs) */}
      {activeTab === 'receipt' && (
        <div className="flex flex-col xl:flex-row flex-1">
          <aside className="w-full xl:w-[440px] shrink-0 bg-white border-b xl:border-b-0 xl:border-r border-slate-200 xl:h-[calc(100vh-115px)] xl:overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <h1 className="text-lg font-bold text-slate-900">বেতন রশিদ স্টুডিও</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  ৫টি ডিজাইনের ২-কপি (অফিস ও শিক্ষার্থী) বেতন রশিদ
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  onChangeReceipt(createDefaultFeeReceipt());
                }}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                নতুন
              </button>
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {errorMsg}
              </div>
            )}
            {savedNotice && (
              <div role="status" className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                {savedNotice}
              </div>
            )}

            <div className="space-y-3 pb-4 border-b border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">১. প্রতিষ্ঠান ও রশিদ তথ্য</h2>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    id="rec-blank-mode"
                    type="checkbox"
                    checked={Boolean(receipt.blankMode)}
                    onChange={(e) =>
                      onChangeReceipt({ ...receipt, blankMode: e.target.checked })
                    }
                    className="rounded border-slate-300 text-[#1E3A8A] focus:ring-[#1E3A8A]"
                  />
                  ব্ল্যাংক রশিদ (হাতে লেখা)
                </label>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
                  {receipt.logoDataUrl ? (
                    <img
                      src={receipt.logoDataUrl}
                      alt="লোগো"
                      className="w-full h-full object-contain p-0.5"
                    />
                  ) : (
                    <span className="text-[10px] font-bold text-slate-400">LOGO</span>
                  )}
                </div>
                <label
                  htmlFor="rec-logo-up"
                  className="cursor-pointer flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center justify-center gap-1.5"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-[#1E3A8A]" />
                  {receipt.logoDataUrl ? 'লোগো পরিবর্তন (বামপাশে + জলছাপ)' : 'প্রতিষ্ঠান লোগো আপলোড'}
                </label>
                <input
                  id="rec-logo-up"
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    handleUploadImage(e, (url) => onChangeReceipt({ ...receipt, logoDataUrl: url }))
                  }
                  className="sr-only"
                />
                {receipt.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => onChangeReceipt({ ...receipt, logoDataUrl: '' })}
                    aria-label="রশিদ লোগো মুছুন"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <input
                type="text"
                placeholder="প্রতিষ্ঠানের নাম *"
                value={receipt.institutionName}
                onChange={(e) => onChangeReceipt({ ...receipt, institutionName: e.target.value })}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">ঠিকানা</label>
                  <input
                    type="text"
                    placeholder="ঠিকানা"
                    value={receipt.institutionAddress}
                    onChange={(e) =>
                      onChangeReceipt({ ...receipt, institutionAddress: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="rec-inst-phone" className="block text-[11px] font-medium text-slate-600 mb-1">
                    প্রতিষ্ঠানের মোবাইল নম্বর
                  </label>
                  <input
                    id="rec-inst-phone"
                    type="text"
                    placeholder="যেমন: 017XX-XXXXXX"
                    value={receipt.institutionPhone}
                    onChange={(e) =>
                      onChangeReceipt({ ...receipt, institutionPhone: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">রশিদ নং</label>
                  <input
                    type="text"
                    placeholder="রশিদ নং"
                    value={receipt.receiptNo}
                    onChange={(e) => onChangeReceipt({ ...receipt, receiptNo: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">তারিখ</label>
                  <input
                    type="date"
                    value={receipt.date}
                    onChange={(e) => onChangeReceipt({ ...receipt, date: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">মাস/সেশন</label>
                  <input
                    type="text"
                    placeholder="মাস/সেশন"
                    value={receipt.academicMonth}
                    onChange={(e) => onChangeReceipt({ ...receipt, academicMonth: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">আদায়কারী / ক্যাশিয়ার</label>
                  <input
                    type="text"
                    placeholder="আদায়কারী / ক্যাশিয়ার"
                    value={receipt.receiverName}
                    onChange={(e) => onChangeReceipt({ ...receipt, receiverName: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pb-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">২. শিক্ষার্থীর তথ্য</h2>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="শিক্ষার্থীর নাম *"
                  value={receipt.studentName}
                  onChange={(e) => onChangeReceipt({ ...receipt, studentName: e.target.value })}
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="পিতার নাম"
                  value={receipt.fatherName}
                  onChange={(e) => onChangeReceipt({ ...receipt, fatherName: e.target.value })}
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="শ্রেণি / ব্যাচ"
                  value={receipt.className}
                  onChange={(e) => onChangeReceipt({ ...receipt, className: e.target.value })}
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="রোল নম্বর"
                  value={receipt.rollNo}
                  onChange={(e) => onChangeReceipt({ ...receipt, rollNo: e.target.value })}
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num"
                />
                <input
                  type="text"
                  aria-label="শিক্ষার্থীর মোবাইল নম্বর"
                  placeholder="শিক্ষার্থীর মোবাইল নম্বর"
                  value={receipt.studentMobile}
                  onChange={(e) => onChangeReceipt({ ...receipt, studentMobile: e.target.value })}
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num"
                />
                <input
                  type="text"
                  placeholder="পরিশোধের মাধ্যম (যেমন: নগদ)"
                  value={receipt.paymentMethod}
                  onChange={(e) => onChangeReceipt({ ...receipt, paymentMethod: e.target.value })}
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="space-y-2.5 pb-4 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">৩. বেতন ও ফি আইটেম</h2>
                <button
                  type="button"
                  onClick={() =>
                    onChangeReceipt({
                      ...receipt,
                      items: [
                        ...receipt.items,
                        {
                          id: `f-${Date.now()}`,
                          label: receipt.blankMode ? '' : 'অন্যান্য ফি',
                          amount: receipt.blankMode ? 0 : 100,
                        },
                      ],
                    })
                  }
                  className="text-xs font-semibold text-[#1E3A8A] flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  সারি যোগ
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChangeReceipt({
                      ...receipt,
                      blankMode: true,
                      receiptNo: '',
                      date: '',
                      academicMonth: '',
                      studentName: '',
                      fatherName: '',
                      className: '',
                      rollNo: '',
                      studentMobile: '',
                      paymentMethod: '',
                      discount: 0,
                      paidAmount: 0,
                      items: Array.from({ length: 5 }, (_, idx) => ({
                        id: `fb-${Date.now()}-${idx}`,
                        label: '',
                        amount: 0,
                      })),
                    })
                  }
                  className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-700"
                >
                  সম্পূর্ণ ব্ল্যাংক (৫ সারি)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeReceipt({
                      ...receipt,
                      blankMode: true,
                      items: STANDARD_FEE_ITEM_LABELS.map((lbl, idx) => ({
                        id: `fs-${Date.now()}-${idx}`,
                        label: lbl,
                        amount: 0,
                      })),
                    })
                  }
                  className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-700"
                >
                  ফি-এর নাম বসান (টাকা খালি)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const sample = createSampleFilledFeeReceipt();
                    onChangeReceipt({
                      ...sample,
                      design: receipt.design,
                      institutionName: receipt.institutionName || sample.institutionName,
                      institutionAddress: receipt.institutionAddress || sample.institutionAddress,
                      institutionPhone: receipt.institutionPhone || sample.institutionPhone,
                      logoDataUrl: receipt.logoDataUrl,
                    });
                  }}
                  className="px-2 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-medium text-[#1E3A8A]"
                >
                  নমুনা পূরণ দেখুন
                </button>
              </div>

              <div className="space-y-2">
                {receipt.items.map((item, idx) => (
                  <div key={item.id} className="flex items-center gap-2">
                    <span className="text-[11px] font-mono-num text-slate-400 w-4 text-center shrink-0">
                      {idx + 1}.
                    </span>
                    <input
                      type="text"
                      placeholder={receipt.blankMode ? 'খালি রাখুন অথবা খাতের নাম লিখুন' : 'ফি-এর বিবরণ'}
                      value={item.label}
                      onChange={(e) =>
                        onChangeReceipt({
                          ...receipt,
                          items: receipt.items.map((i) =>
                            i.id === item.id ? { ...i, label: e.target.value } : i
                          ),
                        })
                      }
                      className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                    {receipt.blankMode ? (
                      <span className="w-20 text-center py-1.5 px-2 rounded-lg bg-slate-50 border border-dashed border-slate-300 text-[11px] text-slate-500 shrink-0">
                        হাতে লেখা
                      </span>
                    ) : (
                      <input
                        type="number"
                        min={0}
                        value={item.amount}
                        onChange={(e) =>
                          onChangeReceipt({
                            ...receipt,
                            items: receipt.items.map((i) =>
                              i.id === item.id
                                ? { ...i, amount: Math.max(0, Number(e.target.value) || 0) }
                                : i
                            ),
                          })
                        }
                        className="w-24 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num text-right"
                      />
                    )}
                    {receipt.items.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeReceipt({
                            ...receipt,
                            items: receipt.items.filter((i) => i.id !== item.id),
                          })
                        }
                        aria-label="মুছুন"
                        className="p-1.5 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {receipt.blankMode ? (
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                  ব্ল্যাংক রশিদ মোড চালু আছে — প্রিন্টে পরিমাণ, সর্বমোট, জমা, বকেয়া ও কথায় সব জায়গা হাতে লেখার জন্য খালি থাকবে।
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">ছাড় (টাকা)</label>
                      <input
                        type="number"
                        min={0}
                        value={receipt.discount}
                        onChange={(e) =>
                          onChangeReceipt({
                            ...receipt,
                            discount: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">জমা / পরিশোধ (টাকা)</label>
                      <input
                        type="number"
                        min={0}
                        value={receipt.paidAmount}
                        onChange={(e) =>
                          onChangeReceipt({
                            ...receipt,
                            paidAmount: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num"
                      />
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-slate-700 flex justify-between pt-1">
                    <span>মোট: {formatTaka(receiptTotals.grandTotal)}</span>
                    <span>বকেয়া: {formatTaka(receiptTotals.dueAmount)}</span>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const err = validateFeeReceipt(receipt);
                  if (err) {
                    setErrorMsg(err);
                    return;
                  }
                  const saved: FeeReceiptData = {
                    ...receipt,
                    id: receipt.id || `rec-${Date.now()}`,
                    savedAt: new Date().toISOString(),
                  };
                  onChangeReceipt(saved);
                  onSaveReceipt(saved);
                  flashNotice('বেতন রশিদ সংরক্ষিত হয়েছে।');
                }}
                className="px-4 py-2 rounded-lg border border-slate-900 text-slate-900 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                সংরক্ষণ
              </button>
              <button
                type="button"
                onClick={onPrintReceipt}
                className="px-4 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                প্রিন্ট (A4)
              </button>
            </div>
          </aside>

          <section className="flex-1 bg-[#E8EDF3] flex flex-col xl:h-[calc(100vh-115px)] overflow-hidden">
            <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {FEE_RECEIPT_DESIGNS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onChangeReceipt({ ...receipt, design: d.id })}
                    title={d.subtitle}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                      receipt.design === d.id
                        ? 'bg-[#1E3A8A] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {d.name.split('·')[0].trim()} · {d.name.split('·')[1]?.trim()}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onDownloadReceipt}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  প্রিন্ট ফাইল
                </button>
                <button
                  type="button"
                  onClick={onPrintReceipt}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  প্রিন্ট (A4)
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-3 lg:p-4 flex justify-center items-start">
              <div className="origin-top scale-[0.54] sm:scale-[0.55] 2xl:scale-[0.78]">
                <FeeReceiptDocumentSheet data={receipt} />
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Sub-Module 3: প্রতিষ্ঠানের ভাউচার (Institutional Voucher — 5 Designs) */}
      {activeTab === 'inst-voucher' && (
        <div className="flex flex-col xl:flex-row flex-1">
          <aside className="w-full xl:w-[440px] shrink-0 bg-white border-b xl:border-b-0 xl:border-r border-slate-200 xl:h-[calc(100vh-115px)] xl:overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <h1 className="text-lg font-bold text-slate-900">প্রাতিষ্ঠানিক ভাউচার স্টুডিও</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  প্রতিষ্ঠানের ডেবিট/ক্রেডিট/অডিট ভাউচার (৫টি ডিজাইন)
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  onChangeInstVoucher(createDefaultInstVoucher());
                }}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                নতুন
              </button>
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {errorMsg}
              </div>
            )}
            {savedNotice && (
              <div role="status" className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                {savedNotice}
              </div>
            )}

            <div className="space-y-3 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'debit', label: 'ডেবিট / ব্যয় ভাউচার' },
                    { id: 'credit', label: 'ক্রেডিট / আয় ভাউচার' },
                  ] as const
                ).map((vt) => (
                  <button
                    key={vt.id}
                    type="button"
                    onClick={() => onChangeInstVoucher({ ...instVoucher, voucherType: vt.id })}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      instVoucher.voucherType === vt.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {vt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
                  {instVoucher.logoDataUrl ? (
                    <img
                      src={instVoucher.logoDataUrl}
                      alt="লোগো"
                      className="w-full h-full object-contain p-0.5"
                    />
                  ) : (
                    <span className="text-[10px] font-bold text-slate-400">LOGO</span>
                  )}
                </div>
                <label
                  htmlFor="iv-logo-up"
                  className="cursor-pointer flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center justify-center gap-1.5"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-[#1E3A8A]" />
                  {instVoucher.logoDataUrl ? 'লোগো পরিবর্তন (বামপাশে + জলছাপ)' : 'প্রতিষ্ঠান লোগো আপলোড'}
                </label>
                <input
                  id="iv-logo-up"
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    handleUploadImage(e, (url) =>
                      onChangeInstVoucher({ ...instVoucher, logoDataUrl: url })
                    )
                  }
                  className="sr-only"
                />
                {instVoucher.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => onChangeInstVoucher({ ...instVoucher, logoDataUrl: '' })}
                    aria-label="ভাউচার লোগো মুছুন"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <input
                type="text"
                placeholder="প্রতিষ্ঠানের নাম *"
                value={instVoucher.institutionName}
                onChange={(e) =>
                  onChangeInstVoucher({ ...instVoucher, institutionName: e.target.value })
                }
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="ঠিকানা"
                  value={instVoucher.institutionAddress}
                  onChange={(e) =>
                    onChangeInstVoucher({ ...instVoucher, institutionAddress: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  aria-label="ভাউচার প্রতিষ্ঠানের মোবাইল নম্বর"
                  placeholder="প্রতিষ্ঠানের মোবাইল (যেমন: 017XX-XXXXXX)"
                  value={instVoucher.institutionPhone}
                  onChange={(e) =>
                    onChangeInstVoucher({ ...instVoucher, institutionPhone: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num"
                />
                <input
                  type="text"
                  placeholder="ভাউচার নং"
                  value={instVoucher.voucherNo}
                  onChange={(e) =>
                    onChangeInstVoucher({ ...instVoucher, voucherNo: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num"
                />
                <input
                  type="date"
                  value={instVoucher.date}
                  onChange={(e) => onChangeInstVoucher({ ...instVoucher, date: e.target.value })}
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num"
                />
                <input
                  type="text"
                  placeholder="হিসাবের খাত"
                  value={instVoucher.departmentHead}
                  onChange={(e) =>
                    onChangeInstVoucher({ ...instVoucher, departmentHead: e.target.value })
                  }
                  className="col-span-2 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="space-y-2.5 pb-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">২. প্রাপক / ব্যক্তির তথ্য</h2>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="প্রাপকের নাম *"
                  value={instVoucher.payeeName}
                  onChange={(e) =>
                    onChangeInstVoucher({ ...instVoucher, payeeName: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="পদবি"
                  value={instVoucher.payeeDesignation}
                  onChange={(e) =>
                    onChangeInstVoucher({ ...instVoucher, payeeDesignation: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="পরিশোধের মাধ্যম"
                  value={instVoucher.paymentMethod}
                  onChange={(e) =>
                    onChangeInstVoucher({ ...instVoucher, paymentMethod: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="রেফ / চেক নং"
                  value={instVoucher.referenceNo}
                  onChange={(e) =>
                    onChangeInstVoucher({ ...instVoucher, referenceNo: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono-num"
                />
              </div>
            </div>

            <div className="space-y-2.5 pb-4 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">৩. বিবরণ ও টাকার হিসাব</h2>
                <button
                  type="button"
                  onClick={() =>
                    onChangeInstVoucher({
                      ...instVoucher,
                      items: [
                        ...instVoucher.items,
                        { id: `iv-${Date.now()}`, description: 'অফিস খরচ', qty: 1, rate: 500 },
                      ],
                    })
                  }
                  className="text-xs font-semibold text-[#1E3A8A] flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  খাত যোগ
                </button>
              </div>
              <div className="space-y-2">
                {instVoucher.items.map((item) => (
                  <div key={item.id} className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) =>
                        onChangeInstVoucher({
                          ...instVoucher,
                          items: instVoucher.items.map((i) =>
                            i.id === item.id ? { ...i, description: e.target.value } : i
                          ),
                        })
                      }
                      className="col-span-6 bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={item.qty}
                      onChange={(e) =>
                        onChangeInstVoucher({
                          ...instVoucher,
                          items: instVoucher.items.map((i) =>
                            i.id === item.id
                              ? { ...i, qty: Math.max(1, Number(e.target.value) || 1) }
                              : i
                          ),
                        })
                      }
                      className="col-span-2 bg-white border border-slate-300 rounded-lg px-1.5 py-1.5 text-xs font-mono-num text-center"
                    />
                    <input
                      type="number"
                      min={0}
                      value={item.rate}
                      onChange={(e) =>
                        onChangeInstVoucher({
                          ...instVoucher,
                          items: instVoucher.items.map((i) =>
                            i.id === item.id
                              ? { ...i, rate: Math.max(0, Number(e.target.value) || 0) }
                              : i
                          ),
                        })
                      }
                      className="col-span-3 bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-mono-num text-right"
                    />
                    <div className="col-span-1 text-right">
                      {instVoucher.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            onChangeInstVoucher({
                              ...instVoucher,
                              items: instVoucher.items.filter((i) => i.id !== item.id),
                            })
                          }
                          aria-label="মুছুন"
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-xs font-bold text-slate-900 text-right pt-1">
                সর্বমোট: {formatTaka(instVoucherTotal)}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const err = validateInstVoucher(instVoucher);
                  if (err) {
                    setErrorMsg(err);
                    return;
                  }
                  const saved: InstVoucherData = {
                    ...instVoucher,
                    id: instVoucher.id || `iv-${Date.now()}`,
                    savedAt: new Date().toISOString(),
                  };
                  onChangeInstVoucher(saved);
                  onSaveInstVoucher(saved);
                  flashNotice('প্রাতিষ্ঠানিক ভাউচার সংরক্ষিত হয়েছে।');
                }}
                className="px-4 py-2 rounded-lg border border-slate-900 text-slate-900 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                সংরক্ষণ
              </button>
              <button
                type="button"
                onClick={onPrintInstVoucher}
                className="px-4 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                প্রিন্ট (A4)
              </button>
            </div>
          </aside>

          <section className="flex-1 bg-[#E8EDF3] flex flex-col xl:h-[calc(100vh-115px)] overflow-hidden">
            <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {INST_VOUCHER_DESIGNS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onChangeInstVoucher({ ...instVoucher, design: d.id })}
                    title={d.subtitle}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                      instVoucher.design === d.id
                        ? 'bg-[#1E3A8A] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {d.name.split('·')[0].trim()} · {d.name.split('·')[1]?.trim()}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onDownloadInstVoucher}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  প্রিন্ট ফাইল
                </button>
                <button
                  type="button"
                  onClick={onPrintInstVoucher}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  প্রিন্ট (A4)
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-3 lg:p-4 flex justify-center items-start">
              <div className="origin-top scale-[0.54] sm:scale-[0.55] 2xl:scale-[0.78]">
                <InstVoucherDocumentSheet data={instVoucher} />
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Sub-Module 5: পরীক্ষার রুটিন (Exam Routine — 5 Designs) */}
      {activeTab === 'exam-routine' && (
        <div className="flex flex-col xl:flex-row flex-1">
          <aside className="w-full xl:w-[440px] shrink-0 bg-white border-b xl:border-b-0 xl:border-r border-slate-200 xl:h-[calc(100vh-115px)] xl:overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <h1 className="text-lg font-bold text-slate-900">পরীক্ষার রুটিন স্টুডিও</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  নূরানী বোর্ড, মাদ্রাসা ও স্কুল/কলেজের জন্য ৫টি প্রিন্ট-রেডি A4 রুটিন
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  onChangeExamRoutine(createDefaultExamRoutine());
                }}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                রিসেট
              </button>
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {errorMsg}
              </div>
            )}
            {savedNotice && (
              <div role="status" className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                {savedNotice}
              </div>
            )}

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  onChangeExamRoutine(createDefaultExamRoutine());
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800"
              >
                নূরানী বোর্ড (হুবহু PDF)
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  onChangeExamRoutine(createSchoolSampleExamRoutine());
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#1E3A8A]"
              >
                স্কুল / একাডেমি নমুনা
              </button>
            </div>

            {/* 1. Header, Logo & Watermark */}
            <div className="space-y-3 pb-4 border-b border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">১. বোর্ড / প্রতিষ্ঠান ও লোগো</h2>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={examRoutine.showWatermark}
                    onChange={(e) =>
                      onChangeExamRoutine({ ...examRoutine, showWatermark: e.target.checked })
                    }
                    className="rounded border-slate-300 text-[#1E3A8A]"
                  />
                  মাঝখানে জলছাপ
                </label>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
                  {examRoutine.logoDataUrl ? (
                    <img
                      src={examRoutine.logoDataUrl}
                      alt="লোগো"
                      className="w-full h-full object-contain p-0.5"
                    />
                  ) : (
                    <span className="text-[10px] font-bold text-slate-400">LOGO</span>
                  )}
                </div>
                <label
                  htmlFor="er-logo-up"
                  className="cursor-pointer flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center justify-center gap-1.5"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-[#1E3A8A]" />
                  {examRoutine.logoDataUrl ? 'লোগো পরিবর্তন করুন' : 'নিজস্ব লোগো আপলোড (ঐচ্ছিক)'}
                </label>
                <input
                  id="er-logo-up"
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    handleUploadImage(e, (url) =>
                      onChangeExamRoutine({ ...examRoutine, logoDataUrl: url })
                    )
                  }
                  className="sr-only"
                />
                {examRoutine.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => onChangeExamRoutine({ ...examRoutine, logoDataUrl: '' })}
                    aria-label="রুটিন লোগো মুছুন"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div>
                <label htmlFor="er-arabic-hdr" className="block text-[11px] font-medium text-slate-600 mb-1">
                  আরবী শিরোনাম (ঐচ্ছিক)
                </label>
                <input
                  id="er-arabic-hdr"
                  type="text"
                  dir="rtl"
                  value={examRoutine.arabicHeader}
                  onChange={(e) =>
                    onChangeExamRoutine({ ...examRoutine, arabicHeader: e.target.value })
                  }
                  placeholder="المجلس النوراني لتعليم القرآن..."
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm font-arabic-naskh"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <div>
                  <label htmlFor="er-inst-bn" className="block text-[11px] font-medium text-slate-600 mb-1">
                    প্রতিষ্ঠান / বোর্ডের নাম (বাংলায়) *
                  </label>
                  <input
                    id="er-inst-bn"
                    type="text"
                    value={examRoutine.institutionNameBn}
                    onChange={(e) =>
                      onChangeExamRoutine({ ...examRoutine, institutionNameBn: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="er-addr-bn" className="block text-[11px] font-medium text-slate-600 mb-1">
                    ঠিকানা (বাংলায়)
                  </label>
                  <input
                    id="er-addr-bn"
                    type="text"
                    value={examRoutine.addressBn}
                    onChange={(e) =>
                      onChangeExamRoutine({ ...examRoutine, addressBn: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="er-inst-en" className="block text-[11px] font-medium text-slate-600 mb-1">
                    Institution Name (English)
                  </label>
                  <input
                    id="er-inst-en"
                    type="text"
                    value={examRoutine.institutionNameEn}
                    onChange={(e) =>
                      onChangeExamRoutine({ ...examRoutine, institutionNameEn: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="er-addr-en" className="block text-[11px] font-medium text-slate-600 mb-1">
                    Head Office / Address (English)
                  </label>
                  <input
                    id="er-addr-en"
                    type="text"
                    value={examRoutine.addressEn}
                    onChange={(e) =>
                      onChangeExamRoutine({ ...examRoutine, addressEn: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="er-website" className="block text-[11px] font-medium text-slate-600 mb-1">
                    ওয়েবসাইট / মোবাইল লাইন
                  </label>
                  <input
                    id="er-website"
                    type="text"
                    value={examRoutine.websiteOrPhone}
                    onChange={(e) =>
                      onChangeExamRoutine({ ...examRoutine, websiteOrPhone: e.target.value })
                    }
                    placeholder="www.example.com অথবা মোবাইল: 017XX-XXXXXX"
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* 2. Exam Title & Columns */}
            <div className="space-y-3 pb-4 border-b border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">২. পরীক্ষা ও শিফট কলাম</h2>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={examRoutine.showAfternoonColumn}
                    onChange={(e) =>
                      onChangeExamRoutine({ ...examRoutine, showAfternoonColumn: e.target.checked })
                    }
                    className="rounded border-slate-300 text-[#1E3A8A]"
                  />
                  বিকাল / ২য় শিফট দেখান
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="col-span-2">
                  <label htmlFor="er-exam-title" className="block text-[11px] font-medium text-slate-600 mb-1">
                    পরীক্ষার শিরোনাম *
                  </label>
                  <input
                    id="er-exam-title"
                    type="text"
                    value={examRoutine.examTitle}
                    onChange={(e) =>
                      onChangeExamRoutine({ ...examRoutine, examTitle: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                  />
                </div>
                <div className="col-span-2">
                  <label htmlFor="er-badge-text" className="block text-[11px] font-medium text-slate-600 mb-1">
                    রুটিন ব্যাজ লেখা
                  </label>
                  <input
                    id="er-badge-text"
                    type="text"
                    value={examRoutine.routineBadgeText}
                    onChange={(e) =>
                      onChangeExamRoutine({ ...examRoutine, routineBadgeText: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">কলাম ১</label>
                  <input
                    type="text"
                    value={examRoutine.colDateLabel}
                    onChange={(e) =>
                      onChangeExamRoutine({ ...examRoutine, colDateLabel: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">কলাম ২</label>
                  <input
                    type="text"
                    value={examRoutine.colDayLabel}
                    onChange={(e) =>
                      onChangeExamRoutine({ ...examRoutine, colDayLabel: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">১ম শিফট হেডার</label>
                  <input
                    type="text"
                    value={examRoutine.colMorningLabel}
                    onChange={(e) =>
                      onChangeExamRoutine({ ...examRoutine, colMorningLabel: e.target.value })
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs"
                  />
                </div>
                {examRoutine.showAfternoonColumn && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">২য় শিফট হেডার</label>
                    <input
                      type="text"
                      value={examRoutine.colAfternoonLabel}
                      onChange={(e) =>
                        onChangeExamRoutine({ ...examRoutine, colAfternoonLabel: e.target.value })
                      }
                      className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* 3. Schedule Rows */}
            <div className="space-y-2.5 pb-4 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  ৩. তারিখ ও বিষয়ের তালিকা ({examRoutine.rows.length}টি)
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    onChangeExamRoutine({
                      ...examRoutine,
                      rows: [
                        ...examRoutine.rows,
                        {
                          id: `er-row-${Date.now()}`,
                          dateText: '০৫/০২/২০২৭ইং',
                          dayName: 'শনিবার',
                          morningSubject: 'নতুন বিষয়',
                          afternoonSubject: '*',
                          afternoonTag: '',
                        },
                      ],
                    })
                  }
                  className="text-xs font-semibold text-[#1E3A8A] flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  তারিখ সারি যোগ
                </button>
              </div>

              <div className="space-y-2">
                {examRoutine.rows.map((row, idx) => (
                  <div
                    key={row.id}
                    className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-500">সারি #{idx + 1}</span>
                      {examRoutine.rows.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            onChangeExamRoutine({
                              ...examRoutine,
                              rows: examRoutine.rows.filter((r) => r.id !== row.id),
                            })
                          }
                          aria-label={`সারি ${idx + 1} মুছুন`}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        placeholder="তারিখ"
                        value={row.dateText}
                        onChange={(e) =>
                          onChangeExamRoutine({
                            ...examRoutine,
                            rows: examRoutine.rows.map((r) =>
                              r.id === row.id ? { ...r, dateText: e.target.value } : r
                            ),
                          })
                        }
                        className="bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono-num"
                      />
                      <input
                        type="text"
                        placeholder="বার"
                        value={row.dayName}
                        onChange={(e) =>
                          onChangeExamRoutine({
                            ...examRoutine,
                            rows: examRoutine.rows.map((r) =>
                              r.id === row.id ? { ...r, dayName: e.target.value } : r
                            ),
                          })
                        }
                        className="bg-white border border-slate-300 rounded px-2 py-1 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="সকাল / ১ম শিফট বিষয়"
                        value={row.morningSubject}
                        onChange={(e) =>
                          onChangeExamRoutine({
                            ...examRoutine,
                            rows: examRoutine.rows.map((r) =>
                              r.id === row.id ? { ...r, morningSubject: e.target.value } : r
                            ),
                          })
                        }
                        className={`${
                          examRoutine.showAfternoonColumn ? 'col-span-2' : 'col-span-2'
                        } bg-white border border-slate-300 rounded px-2 py-1 text-xs`}
                      />
                      {examRoutine.showAfternoonColumn && (
                        <>
                          <input
                            type="text"
                            placeholder="বিকাল / ২য় শিফট বিষয়"
                            value={row.afternoonSubject}
                            onChange={(e) =>
                              onChangeExamRoutine({
                                ...examRoutine,
                                rows: examRoutine.rows.map((r) =>
                                  r.id === row.id ? { ...r, afternoonSubject: e.target.value } : r
                                ),
                              })
                            }
                            className="bg-white border border-slate-300 rounded px-2 py-1 text-xs"
                          />
                          <input
                            type="text"
                            placeholder="ট্যাগ (যেমন: (মৌখিক))"
                            value={row.afternoonTag}
                            onChange={(e) =>
                              onChangeExamRoutine({
                                ...examRoutine,
                                rows: examRoutine.rows.map((r) =>
                                  r.id === row.id ? { ...r, afternoonTag: e.target.value } : r
                                ),
                              })
                            }
                            className="bg-white border border-slate-300 rounded px-2 py-1 text-xs"
                          />
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 4. Special Instructions */}
            <div className="space-y-2.5 pb-4 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">৪. বিশেষ নির্দেশিকা</h2>
                <button
                  type="button"
                  onClick={() =>
                    onChangeExamRoutine({
                      ...examRoutine,
                      instructions: [...examRoutine.instructions, 'নতুন নির্দেশনা লিখুন।'],
                    })
                  }
                  className="text-xs font-semibold text-[#1E3A8A] flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  নির্দেশনা যোগ
                </button>
              </div>

              <input
                type="text"
                value={examRoutine.instructionsHeading}
                onChange={(e) =>
                  onChangeExamRoutine({ ...examRoutine, instructionsHeading: e.target.value })
                }
                placeholder="নির্দেশিকার শিরোনাম"
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
              />

              <div className="space-y-1.5">
                {examRoutine.instructions.map((rule, idx) => (
                  <div key={idx} className="flex items-start gap-1.5">
                    <span className="text-[11px] font-mono-num text-slate-400 pt-1.5 w-4 shrink-0">
                      {idx + 1}.
                    </span>
                    <textarea
                      rows={2}
                      value={rule}
                      onChange={(e) =>
                        onChangeExamRoutine({
                          ...examRoutine,
                          instructions: examRoutine.instructions.map((line, i) =>
                            i === idx ? e.target.value : line
                          ),
                        })
                      }
                      className="flex-1 bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs leading-snug"
                    />
                    {examRoutine.instructions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeExamRoutine({
                            ...examRoutine,
                            instructions: examRoutine.instructions.filter((_, i) => i !== idx),
                          })
                        }
                        aria-label={`নির্দেশনা ${idx + 1} মুছুন`}
                        className="p-1 text-slate-400 hover:text-rose-600 mt-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 5. Controller Signature */}
            <div className="space-y-2.5 pb-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">৫. পরীক্ষা নিয়ন্ত্রক ও স্বাক্ষর</h2>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="পদবি (যেমন: পরীক্ষা নিয়ন্ত্রক-)"
                  value={examRoutine.controllerTitle}
                  onChange={(e) =>
                    onChangeExamRoutine({ ...examRoutine, controllerTitle: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="নাম (যেমন: মুফতী মুহাম্মদ আলী)"
                  value={examRoutine.controllerName}
                  onChange={(e) =>
                    onChangeExamRoutine({ ...examRoutine, controllerName: e.target.value })
                  }
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="er-sig-up"
                  className="cursor-pointer flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center justify-center gap-1.5"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-[#1E3A8A]" />
                  {examRoutine.signatureDataUrl ? 'স্বাক্ষর ছবি বদলান' : 'নিজস্ব স্বাক্ষর ছবি আপলোড (ঐচ্ছিক)'}
                </label>
                <input
                  id="er-sig-up"
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    handleUploadImage(e, (url) =>
                      onChangeExamRoutine({ ...examRoutine, signatureDataUrl: url })
                    )
                  }
                  className="sr-only"
                />
                {examRoutine.signatureDataUrl && (
                  <button
                    type="button"
                    onClick={() => onChangeExamRoutine({ ...examRoutine, signatureDataUrl: '' })}
                    aria-label="স্বাক্ষর ছবি মুছুন"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const err = validateExamRoutine(examRoutine);
                  if (err) {
                    setErrorMsg(err);
                    return;
                  }
                  const saved: ExamRoutineData = {
                    ...examRoutine,
                    id: examRoutine.id || `er-${Date.now()}`,
                    savedAt: new Date().toISOString(),
                  };
                  onChangeExamRoutine(saved);
                  onSaveExamRoutine(saved);
                  flashNotice('পরীক্ষার রুটিন সংরক্ষিত হয়েছে।');
                }}
                className="px-4 py-2 rounded-lg border border-slate-900 text-slate-900 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                সংরক্ষণ
              </button>
              <button
                type="button"
                onClick={onPrintExamRoutine}
                className="px-4 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                প্রিন্ট (A4)
              </button>
            </div>
          </aside>

          <section className="flex-1 bg-[#E8EDF3] flex flex-col xl:h-[calc(100vh-115px)] overflow-hidden">
            {/* 5-Design Toolbar */}
            <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {EXAM_ROUTINE_DESIGNS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onChangeExamRoutine({ ...examRoutine, design: d.id })}
                    title={d.subtitle}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                      examRoutine.design === d.id
                        ? 'bg-[#1E3A8A] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {d.name.split('·')[0].trim()} · {d.name.split('·')[1]?.trim()}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onDownloadExamRoutine}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  প্রিন্ট ফাইল
                </button>
                <button
                  type="button"
                  onClick={onPrintExamRoutine}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  প্রিন্ট (A4)
                </button>
              </div>
            </div>

            <div className="bg-slate-50/90 border-b border-slate-200 px-4 py-2 shrink-0 flex flex-wrap items-center justify-between gap-2">
              <DocumentFontControls
                fontFamily={examRoutine.fontFamily}
                fontSizeScale={examRoutine.fontSizeScale}
                onChangeFontFamily={(fontId) =>
                  onChangeExamRoutine({ ...examRoutine, fontFamily: fontId })
                }
                onChangeFontSizeScale={(scale) =>
                  onChangeExamRoutine({ ...examRoutine, fontSizeScale: scale })
                }
                tone="light"
                testIdPrefix="inst-routine-font"
                compact
              />
            </div>

            <div className="flex-1 overflow-auto p-3 lg:p-4 flex justify-center items-start">
              <div className="origin-top scale-[0.54] sm:scale-[0.55] 2xl:scale-[0.78]">
                <ExamRoutineDocumentSheet data={examRoutine} />
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
