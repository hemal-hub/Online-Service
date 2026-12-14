import React, { useMemo, useState } from 'react';
import {
  AdmissionFormData,
  CvData,
  ExamRoutineData,
  FeeReceiptData,
  InstVoucherData,
  OmrSheetConfig,
  PremiumVoucher,
} from '../types';
import { formatDisplayDate, formatTaka } from '../utils/documentLogic';
import { computeFeeReceiptTotals, computeInstVoucherTotal } from '../utils/institutionalLogic';
import {
  CalendarDays,
  CheckSquare,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Printer,
  Receipt,
  Search,
  Trash2,
} from 'lucide-react';

interface SavedArchiveProps {
  vouchers: PremiumVoucher[];
  cvs: CvData[];
  admissions: AdmissionFormData[];
  receipts: FeeReceiptData[];
  instVouchers: InstVoucherData[];
  omrSheets: OmrSheetConfig[];
  examRoutines: ExamRoutineData[];
  onLoadVoucher: (voucher: PremiumVoucher, triggerPrint?: boolean) => void;
  onDeleteVoucher: (id: string) => void;
  onLoadCv: (cv: CvData, triggerPrint?: boolean) => void;
  onDeleteCv: (id: string) => void;
  onLoadAdmission: (adm: AdmissionFormData, triggerPrint?: boolean) => void;
  onDeleteAdmission: (id: string) => void;
  onLoadReceipt: (rec: FeeReceiptData, triggerPrint?: boolean) => void;
  onDeleteReceipt: (id: string) => void;
  onLoadInstVoucher: (iv: InstVoucherData, triggerPrint?: boolean) => void;
  onDeleteInstVoucher: (id: string) => void;
  onLoadOmr: (omr: OmrSheetConfig, triggerPrint?: boolean) => void;
  onDeleteOmr: (id: string) => void;
  onLoadExamRoutine: (er: ExamRoutineData, triggerPrint?: boolean) => void;
  onDeleteExamRoutine: (id: string) => void;
}

export const SavedArchive: React.FC<SavedArchiveProps> = ({
  vouchers,
  cvs,
  admissions,
  receipts,
  instVouchers,
  omrSheets,
  examRoutines,
  onLoadVoucher,
  onDeleteVoucher,
  onLoadCv,
  onDeleteCv,
  onLoadAdmission,
  onDeleteAdmission,
  onLoadReceipt,
  onDeleteReceipt,
  onLoadInstVoucher,
  onDeleteInstVoucher,
  onLoadOmr,
  onDeleteOmr,
  onLoadExamRoutine,
  onDeleteExamRoutine,
}) => {
  const [section, setSection] = useState<
    'vouchers' | 'cvs' | 'admissions' | 'receipts' | 'inst-vouchers' | 'omrs' | 'exam-routines'
  >('vouchers');
  const [query, setQuery] = useState<string>('');

  const filteredVouchers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return vouchers;
    return vouchers.filter(
      (v) =>
        v.customerName.toLowerCase().includes(q) ||
        v.voucherNo.toLowerCase().includes(q) ||
        v.customerPhone.includes(q)
    );
  }, [vouchers, query]);

  const filteredCvs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cvs;
    return cvs.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.mailingMobile.includes(q) ||
        c.homeDistrict.toLowerCase().includes(q)
    );
  }, [cvs, query]);

  const filteredAdmissions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return admissions;
    return admissions.filter(
      (a) =>
        a.institutionName.toLowerCase().includes(q) ||
        a.studentNameBn.toLowerCase().includes(q) ||
        a.studentNameEn.toLowerCase().includes(q) ||
        a.formSerialNo.toLowerCase().includes(q) ||
        a.parentMobile.includes(q)
    );
  }, [admissions, query]);

  const filteredReceipts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return receipts;
    return receipts.filter(
      (r) =>
        r.institutionName.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.receiptNo.toLowerCase().includes(q) ||
        r.studentMobile.includes(q)
    );
  }, [receipts, query]);

  const filteredInstVouchers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return instVouchers;
    return instVouchers.filter(
      (iv) =>
        iv.institutionName.toLowerCase().includes(q) ||
        iv.payeeName.toLowerCase().includes(q) ||
        iv.voucherNo.toLowerCase().includes(q) ||
        iv.departmentHead.toLowerCase().includes(q)
    );
  }, [instVouchers, query]);

  const filteredOmrs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return omrSheets;
    return omrSheets.filter(
      (o) =>
        o.institutionName.toLowerCase().includes(q) ||
        o.examTitle.toLowerCase().includes(q) ||
        o.subjectName.toLowerCase().includes(q) ||
        o.className.toLowerCase().includes(q)
    );
  }, [omrSheets, query]);

  const filteredExamRoutines = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return examRoutines;
    return examRoutines.filter(
      (er) =>
        er.institutionNameBn.toLowerCase().includes(q) ||
        er.institutionNameEn.toLowerCase().includes(q) ||
        er.examTitle.toLowerCase().includes(q) ||
        er.controllerName.toLowerCase().includes(q)
    );
  }, [examRoutines, query]);

  return (
    <div className="no-print max-w-6xl mx-auto px-6 py-8 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            সংরক্ষিত ডকুমেন্ট আর্কাইভ
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            ভাউচার {vouchers.length} · সিভি {cvs.length} · ভর্তি ফরম {admissions.length} · বেতন রশিদ{' '}
            {receipts.length} · প্রতিষ্ঠান ভাউচার {instVouchers.length} · OMR {omrSheets.length} · রুটিন{' '}
            {examRoutines.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Segmented Filter */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setSection('vouchers')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                section === 'vouchers'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ভাউচার ({vouchers.length})
            </button>
            <button
              type="button"
              onClick={() => setSection('cvs')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                section === 'cvs'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              সিভি ({cvs.length})
            </button>
            <button
              type="button"
              onClick={() => setSection('admissions')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                section === 'admissions'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ভর্তি ফরম ({admissions.length})
            </button>
            <button
              type="button"
              onClick={() => setSection('receipts')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                section === 'receipts'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              বেতন রশিদ ({receipts.length})
            </button>
            <button
              type="button"
              onClick={() => setSection('inst-vouchers')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                section === 'inst-vouchers'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              প্রতিষ্ঠান ভাউচার ({instVouchers.length})
            </button>
            <button
              type="button"
              onClick={() => setSection('omrs')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                section === 'omrs'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              OMR শীট ({omrSheets.length})
            </button>
            <button
              type="button"
              onClick={() => setSection('exam-routines')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                section === 'exam-routines'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              পরীক্ষার রুটিন ({examRoutines.length})
            </button>
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
            <input
              type="text"
              aria-label="তালিকায় খুঁজুন"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="নাম, মোবাইল বা নং দিয়ে খুঁজুন..."
              className="w-full bg-white border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
        </div>
      </div>

      {/* Vouchers Table */}
      {section === 'vouchers' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredVouchers.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Receipt className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-600">কোনো সংরক্ষিত ভাউচার পাওয়া যায়নি।</p>
              <p className="text-xs text-slate-400">
                প্রিমিয়াম ভাউচার ট্যাব থেকে নতুন ভাউচার সংরক্ষণ করলে এখানে দেখাবে।
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">ভাউচার নং ও তারিখ</th>
                    <th className="py-3 px-4">গ্রাহকের তথ্য</th>
                    <th className="py-3 px-4">সেবা / বিবরণ</th>
                    <th className="py-3 px-4 text-right">সর্বমোট / পরিশোধ / বকেয়া</th>
                    <th className="py-3 px-4 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredVouchers.map((v) => {
                    const paid = typeof v.paidAmount === 'number' ? v.paidAmount : v.grandTotal;
                    const due = typeof v.dueAmount === 'number' ? v.dueAmount : Math.max(0, v.grandTotal - paid);
                    return (
                    <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono-num font-semibold text-xs text-[#1E3A8A]">
                          {v.voucherNo}
                        </div>
                        <div className="text-xs text-slate-500 font-mono-num mt-0.5">
                          {formatDisplayDate(v.date)} · {v.layoutMode === 'dual' ? 'A4 ল্যান্ডস্কেপ (২টি)' : 'A4 ১ কপি'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 text-sm">{v.customerName}</div>
                        <div className="text-xs text-slate-500 font-mono-num">
                          {v.customerPhone || '—'} · {v.paymentMethod}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                        {v.items
                          .filter((i) => i.name.trim())
                          .map((i) => `${i.name} (${i.qty})`)
                          .join(', ')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num whitespace-nowrap">
                        <div className="font-bold text-slate-900">{formatTaka(v.grandTotal)}</div>
                        <div className="text-[11px] mt-0.5 space-x-2">
                          <span className="text-emerald-700 font-medium">
                            পরিশোধ: {formatTaka(paid)}
                          </span>
                          <span className={due > 0 ? 'text-rose-700 font-bold' : 'text-slate-500'}>
                            বকেয়া: {formatTaka(due)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLoadVoucher(v, false)}
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 inline-flex items-center gap-1"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            সম্পাদনা
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadVoucher(v, true)}
                            className="px-2.5 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            প্রিন্ট
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteVoucher(v.id)}
                            aria-label={`${v.voucherNo} মুছে ফেলুন`}
                            className="p-1.5 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* CVs Table */}
      {section === 'cvs' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredCvs.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <FileText className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-600">কোনো সংরক্ষিত সিভি পাওয়া যায়নি।</p>
              <p className="text-xs text-slate-400">
                এক পাতা বা দুই পাতার সিভি তৈরি করে সংরক্ষণ করলে এখানে দেখাবে।
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">প্রার্থীর নাম</th>
                    <th className="py-3 px-4">পিতা ও ঠিকানা</th>
                    <th className="py-3 px-4">ফরমেট</th>
                    <th className="py-3 px-4">মোবাইল ও এনআইডি</th>
                    <th className="py-3 px-4 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredCvs.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{c.fullName}</div>
                        <div className="text-xs text-slate-500">
                          {c.educations.length} টি শিক্ষাগত যোগ্যতা
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <div>পিতা: {c.fatherName || '—'}</div>
                        <div className="text-slate-500">
                          {c.mailingUpazila ? `${c.mailingUpazila}, ` : ''}
                          {c.homeDistrict || c.mailingDistrict}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                        {c.pageMode === '1-page' ? '১ পাতার সিভি' : '২ পাতার সিভি'} ·{' '}
                        {c.theme === 'executive-royal'
                          ? 'রয়্যাল নেভি'
                          : c.theme === 'designer-sidebar'
                          ? 'ডিজাইনার সাইডবার'
                          : c.theme === 'editorial-luxe'
                          ? 'এডিটোরিয়াল লাক্স'
                          : c.theme === 'emerald-prestige'
                          ? 'এমেরাল্ড'
                          : c.theme === 'classic-formal'
                          ? 'ক্লাসিক'
                          : 'মডার্ন'}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono-num text-slate-600 whitespace-nowrap">
                        <div>{c.mailingMobile || '—'}</div>
                        <div className="text-slate-400">NID: {c.nidNumber || '—'}</div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLoadCv(c, false)}
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 inline-flex items-center gap-1"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            সম্পাদনা
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadCv(c, true)}
                            className="px-2.5 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            প্রিন্ট
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCv(c.id)}
                            aria-label={`${c.fullName} এর সিভি মুছুন`}
                            className="p-1.5 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* OMR Sheets Table */}
      {section === 'omrs' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredOmrs.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <CheckSquare className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-600">কোনো সংরক্ষিত OMR শীট পাওয়া যায়নি।</p>
              <p className="text-xs text-slate-400">
                OMR Sheet ট্যাব থেকে স্কুল বা প্রতিষ্ঠানের OMR তৈরি করে সংরক্ষণ করলে এখানে দেখাবে।
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">প্রতিষ্ঠানের নাম</th>
                    <th className="py-3 px-4">পরীক্ষা ও বিষয়</th>
                    <th className="py-3 px-4">প্রশ্ন ও ভাষা</th>
                    <th className="py-3 px-4 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredOmrs.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{o.institutionName}</div>
                        <div className="text-xs text-slate-500">
                          {o.className} {o.eiinOrCode ? `· ${o.eiinOrCode}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <div className="font-semibold text-slate-800">{o.examTitle}</div>
                        <div className="text-slate-500">
                          {o.subjectName} · {formatDisplayDate(o.examDate)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono-num text-slate-700 whitespace-nowrap">
                        {o.questionCount} প্রশ্ন ({o.optionCount} অপশন) ·{' '}
                        {o.language === 'bn' ? 'বাংলা' : 'English'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLoadOmr(o, false)}
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 inline-flex items-center gap-1"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            সম্পাদনা
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadOmr(o, true)}
                            className="px-2.5 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            প্রিন্ট
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteOmr(o.id)}
                            aria-label={`${o.institutionName} OMR শীট মুছুন`}
                            className="p-1.5 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {/* Admission Forms Table */}
      {section === 'admissions' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredAdmissions.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <FileText className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-600">কোনো সংরক্ষিত ভর্তি ফরম পাওয়া যায়নি।</p>
              <p className="text-xs text-slate-400">
                প্রাতিষ্ঠানিক কাজ → ভর্তি ফরম থেকে সংরক্ষণ করলে এখানে দেখাবে।
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">প্রতিষ্ঠান ও ফরম নং</th>
                    <th className="py-3 px-4">শিক্ষার্থীর নাম</th>
                    <th className="py-3 px-4">শ্রেণি ও মোবাইল</th>
                    <th className="py-3 px-4 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredAdmissions.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{a.institutionName}</div>
                        <div className="text-xs text-slate-500 font-mono-num">
                          {a.formSerialNo || '—'} · {formatDisplayDate(a.admissionDate)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        <div className="font-semibold text-slate-900">
                          {a.studentNameBn || a.studentNameEn || 'খালি ফরম'}
                        </div>
                        <div className="text-slate-500">পিতা: {a.fatherName || '—'}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <div>{a.desiredClass || '—'}</div>
                        <div className="font-mono-num text-slate-400">{a.parentMobile || '—'}</div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLoadAdmission(a, false)}
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 inline-flex items-center gap-1"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            সম্পাদনা
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadAdmission(a, true)}
                            className="px-2.5 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            প্রিন্ট
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAdmission(a.id)}
                            aria-label={`${a.institutionName} ভর্তি ফরম মুছুন`}
                            className="p-1.5 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Fee Receipts Table */}
      {section === 'receipts' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredReceipts.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Receipt className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-600">কোনো সংরক্ষিত বেতন রশিদ পাওয়া যায়নি।</p>
              <p className="text-xs text-slate-400">
                প্রাতিষ্ঠানিক কাজ → বেতন রশিদ থেকে সংরক্ষণ করলে এখানে দেখাবে।
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">রশিদ নং ও প্রতিষ্ঠান</th>
                    <th className="py-3 px-4">শিক্ষার্থী</th>
                    <th className="py-3 px-4 text-right">মোট / জমা / বকেয়া</th>
                    <th className="py-3 px-4 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredReceipts.map((r) => {
                    const t = computeFeeReceiptTotals(r.items, r.discount, r.paidAmount);
                    return (
                      <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-mono-num font-semibold text-xs text-[#1E3A8A]">
                            {r.receiptNo || (r.blankMode ? 'ব্ল্যাংক রশিদ' : '—')}
                          </div>
                          <div className="text-xs text-slate-600">{r.institutionName}</div>
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <div className="font-semibold text-slate-900">
                            {r.studentName || 'ব্ল্যাংক বেতন রশিদ'}
                          </div>
                          <div className="text-slate-500">
                            {r.className || '—'} · রোল: {r.rollNo || '—'} · {r.academicMonth || '—'}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num whitespace-nowrap">
                          {r.blankMode ? (
                            <span className="text-xs font-medium text-slate-500">হাতে লেখা (ব্ল্যাংক)</span>
                          ) : (
                            <>
                              <div className="font-bold text-slate-900">{formatTaka(t.grandTotal)}</div>
                              <div className="text-[11px] space-x-2">
                                <span className="text-emerald-700">জমা: {formatTaka(t.paidAmount)}</span>
                                <span className={t.dueAmount > 0 ? 'text-rose-700 font-bold' : 'text-slate-400'}>
                                  বকেয়া: {formatTaka(t.dueAmount)}
                                </span>
                              </div>
                            </>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onLoadReceipt(r, false)}
                              className="px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 inline-flex items-center gap-1"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              সম্পাদনা
                            </button>
                            <button
                              type="button"
                              onClick={() => onLoadReceipt(r, true)}
                              className="px-2.5 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              প্রিন্ট
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteReceipt(r.id)}
                              aria-label={`${r.receiptNo} মুছুন`}
                              className="p-1.5 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Institutional Vouchers Table */}
      {section === 'inst-vouchers' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredInstVouchers.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <FileSpreadsheet className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-600">
                কোনো সংরক্ষিত প্রাতিষ্ঠানিক ভাউচার পাওয়া যায়নি।
              </p>
              <p className="text-xs text-slate-400">
                প্রাতিষ্ঠানিক কাজ → প্রতিষ্ঠানের ভাউচার থেকে সংরক্ষণ করলে এখানে দেখাবে।
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">ভাউচার নং ও ধরন</th>
                    <th className="py-3 px-4">প্রতিষ্ঠান ও প্রাপক</th>
                    <th className="py-3 px-4 text-right">মোট টাকা</th>
                    <th className="py-3 px-4 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredInstVouchers.map((iv) => (
                    <tr key={iv.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-mono-num font-semibold text-xs text-[#1E3A8A]">
                          {iv.voucherNo} · {iv.voucherType === 'credit' ? 'ক্রেডিট' : 'ডেবিট'}
                        </div>
                        <div className="text-xs text-slate-500 font-mono-num">
                          {formatDisplayDate(iv.date)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div className="font-semibold text-slate-900">{iv.institutionName}</div>
                        <div className="text-slate-500">
                          প্রাপক: {iv.payeeName} · {iv.departmentHead}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-slate-900 whitespace-nowrap">
                        {formatTaka(computeInstVoucherTotal(iv.items))}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLoadInstVoucher(iv, false)}
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 inline-flex items-center gap-1"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            সম্পাদনা
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadInstVoucher(iv, true)}
                            className="px-2.5 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            প্রিন্ট
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteInstVoucher(iv.id)}
                            aria-label={`${iv.voucherNo} মুছুন`}
                            className="p-1.5 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Exam Routines Table */}
      {section === 'exam-routines' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredExamRoutines.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <CalendarDays className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-600">
                কোনো সংরক্ষিত পরীক্ষার রুটিন পাওয়া যায়নি।
              </p>
              <p className="text-xs text-slate-400">
                প্রাতিষ্ঠানিক কাজ → পরীক্ষার রুটিন থেকে সংরক্ষণ করলে এখানে দেখাবে।
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">প্রতিষ্ঠান / বোর্ড</th>
                    <th className="py-3 px-4">পরীক্ষার শিরোনাম</th>
                    <th className="py-3 px-4">সারি ও পরীক্ষা নিয়ন্ত্রক</th>
                    <th className="py-3 px-4 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredExamRoutines.map((er) => (
                    <tr key={er.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {er.institutionNameBn || er.institutionNameEn}
                        </div>
                        <div className="text-xs text-slate-500">{er.websiteOrPhone || er.addressBn}</div>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div className="font-semibold text-slate-800">{er.examTitle}</div>
                        <div className="text-slate-500">{er.routineBadgeText}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <div>{er.rows.length} দিন · {er.controllerName}</div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLoadExamRoutine(er, false)}
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 inline-flex items-center gap-1"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            সম্পাদনা
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadExamRoutine(er, true)}
                            className="px-2.5 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            প্রিন্ট
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteExamRoutine(er.id)}
                            aria-label={`${er.examTitle} মুছুন`}
                            className="p-1.5 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
