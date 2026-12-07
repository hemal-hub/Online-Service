import React from 'react';
import { FeeReceiptData, FeeReceiptDesignId } from '../types';
import { amountToWords, formatDisplayDate, formatTaka } from '../utils/documentLogic';
import { computeFeeReceiptTotals } from '../utils/institutionalLogic';

interface FeeReceiptDocumentSheetProps {
  data: FeeReceiptData;
  isPrintMode?: boolean;
}

interface ReceiptPalette {
  headerBg: string;
  headerText: string;
  accent: string;
  tint: string;
  border: string;
  useWave?: boolean;
  useSerif?: boolean;
  doubleFrame?: boolean;
}

const RECEIPT_PALETTES: Record<FeeReceiptDesignId, ReceiptPalette> = {
  'dual-sky-wave': {
    headerBg: '#0EA5E9',
    headerText: '#FFFFFF',
    accent: '#0369A1',
    tint: '#F0F9FF',
    border: '#7DD3FC',
    useWave: true,
  },
  'bank-booklet': {
    headerBg: '#0B162C',
    headerText: '#FFFFFF',
    accent: '#1E3A8A',
    tint: '#EFF6FF',
    border: '#1E3A8A',
  },
  'emerald-madrasah': {
    headerBg: '#064E3B',
    headerText: '#FFFFFF',
    accent: '#065F46',
    tint: '#ECFDF5',
    border: '#10B981',
    doubleFrame: true,
    useSerif: true,
  },
  'burgundy-prestige': {
    headerBg: '#881337',
    headerText: '#FFFFFF',
    accent: '#881337',
    tint: '#FFF1F2',
    border: '#FDA4AF',
    useSerif: true,
  },
  'slate-minimal': {
    headerBg: '#0F172A',
    headerText: '#FFFFFF',
    accent: '#0F172A',
    tint: '#F8FAFC',
    border: '#64748B',
  },
};

export const FeeReceiptDocumentSheet: React.FC<FeeReceiptDocumentSheetProps> = ({
  data,
  isPrintMode = false,
}) => {
  const palette = RECEIPT_PALETTES[data.design] || RECEIPT_PALETTES['dual-sky-wave'];
  const totals = computeFeeReceiptTotals(data.items, data.discount, data.paidAmount);
  const formattedDate = data.date ? formatDisplayDate(data.date) : '';

  const renderCopy = (copyTitle: string) => (
    <div
      className={`flex-1 flex flex-col justify-between bg-white rounded-xs overflow-hidden ${
        palette.doubleFrame ? 'border-4 border-double' : 'border-2'
      }`}
      style={{ borderColor: palette.accent }}
    >
      {/* Header */}
      <header
        className="relative px-5 py-3 flex items-center justify-between gap-4 overflow-hidden"
        style={{
          background: palette.useWave
            ? 'linear-gradient(125deg, #0284C7 0%, #38BDF8 65%, #7DD3FC 100%)'
            : palette.headerBg,
          color: palette.headerText,
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          {data.logoDataUrl && (
            <div className="w-11 h-11 rounded-md bg-white/95 shrink-0 overflow-hidden p-0.5 flex items-center justify-center">
              <img
                src={data.logoDataUrl}
                alt={data.institutionName}
                className="w-full h-full object-contain"
              />
            </div>
          )}
          <div className="min-w-0">
            <h2
              className={`text-[18px] font-extrabold leading-tight truncate ${
                palette.useSerif ? 'font-cv-serif' : ''
              }`}
            >
              {data.institutionName || 'শিক্ষা প্রতিষ্ঠানের নাম'}
            </h2>
            <p className="text-[10.5px] opacity-90 truncate">
              {data.institutionAddress}
              {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="inline-block px-2.5 py-0.5 rounded-xs bg-white/95 text-slate-900 text-[9.5px] font-extrabold tracking-wide">
            {copyTitle}
          </div>
          <div className="text-[11px] font-bold mt-1">বেতন ও ফি রশিদ</div>
        </div>
      </header>

      {/* Receipt Info Bar */}
      <div
        className="px-5 py-2 grid grid-cols-12 gap-2 text-[10.5px]"
        style={{
          backgroundColor: palette.tint,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <div className="col-span-4">
          রশিদ নং: <strong className="font-mono-num">{data.receiptNo || '—'}</strong>
        </div>
        <div className="col-span-4 text-center">
          মাস/সেশন: <strong>{data.academicMonth || '—'}</strong>
        </div>
        <div className="col-span-4 text-right">
          তারিখ: <strong className="font-mono-num">{formattedDate || '—'}</strong>
        </div>
      </div>

      {/* Student Particulars */}
      <div className="px-5 py-2 grid grid-cols-12 gap-x-4 gap-y-1 text-[11px] border-b border-slate-200">
        <div className="col-span-6 truncate">
          শিক্ষার্থীর নাম: <strong className="text-slate-900">{data.studentName || '—'}</strong>
        </div>
        <div className="col-span-3 truncate">
          শ্রেণি: <strong className="text-slate-900">{data.className || '—'}</strong>
        </div>
        <div className="col-span-3 text-right truncate">
          রোল নং: <strong className="font-mono-num">{data.rollNo || '—'}</strong>
        </div>
        <div className="col-span-6 truncate">
          পিতার নাম: <strong className="text-slate-800">{data.fatherName || '—'}</strong>
        </div>
        <div className="col-span-3 truncate">
          মোবাইল: <strong className="font-mono-num">{data.studentMobile || '—'}</strong>
        </div>
        <div className="col-span-3 text-right truncate">
          মাধ্যম: <strong>{data.paymentMethod || 'নগদ'}</strong>
        </div>
      </div>

      {/* Fee Breakdown Table */}
      <div className="px-5 py-2 flex-1 flex flex-col justify-between">
        <table className="w-full text-[11px] border-collapse">
          <thead>
            <tr style={{ backgroundColor: palette.tint, color: palette.accent }}>
              <th
                className="py-1 px-2 text-left font-bold w-10"
                style={{ border: `1px solid ${palette.border}` }}
              >
                ক্রম
              </th>
              <th
                className="py-1 px-2 text-left font-bold"
                style={{ border: `1px solid ${palette.border}` }}
              >
                ফিসের বিবরণ (Fee Particulars)
              </th>
              <th
                className="py-1 px-2 text-right font-bold w-28"
                style={{ border: `1px solid ${palette.border}` }}
              >
                টাকা (BDT)
              </th>
            </tr>
          </thead>
          <tbody>
            {data.items.slice(0, 5).map((item, idx) => (
              <tr key={item.id}>
                <td
                  className="py-1 px-2 font-mono-num text-center text-slate-600"
                  style={{ border: `1px solid ${palette.border}` }}
                >
                  {idx + 1}
                </td>
                <td
                  className="py-1 px-2 font-medium text-slate-900"
                  style={{ border: `1px solid ${palette.border}` }}
                >
                  {item.label}
                </td>
                <td
                  className="py-1 px-2 text-right font-mono-num font-semibold text-slate-900"
                  style={{ border: `1px solid ${palette.border}` }}
                >
                  {formatTaka(item.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals & Payment Summary */}
        <div className="mt-2 pt-1.5 flex items-end justify-between gap-4 border-t border-slate-200">
          <div className="space-y-1 text-[10px] flex-1 min-w-0">
            <div className="text-slate-700 truncate">
              কথায়: <strong className="text-slate-900">{amountToWords(totals.paidAmount)} মাত্র</strong>
            </div>
            {data.note && <div className="text-slate-500 truncate">মন্তব্য: {data.note}</div>}
          </div>

          <div className="flex items-center gap-3 text-[10.5px] shrink-0">
            {totals.discount > 0 && (
              <div className="text-slate-600">
                ছাড়: <strong className="font-mono-num">{formatTaka(totals.discount)}</strong>
              </div>
            )}
            <div className="text-slate-700">
              সর্বমোট: <strong className="font-mono-num">{formatTaka(totals.grandTotal)}</strong>
            </div>
            <div
              className="px-2.5 py-0.5 rounded-xs font-bold font-mono-num whitespace-nowrap"
              style={{ backgroundColor: palette.tint, color: palette.accent, border: `1px solid ${palette.border}` }}
            >
              পরিশোধ: {formatTaka(totals.paidAmount)}
            </div>
            {totals.dueAmount > 0 && (
              <div className="text-rose-700 font-bold font-mono-num whitespace-nowrap">
                বকেয়া: {formatTaka(totals.dueAmount)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Signatures */}
      <footer className="px-5 py-2.5 flex items-end justify-between gap-8 text-[10px] bg-slate-50/70 border-t border-slate-200">
        <div className="text-center w-40">
          <div className="h-4 border-b border-dotted border-slate-500" />
          <div className="font-semibold text-slate-700 mt-0.5">শিক্ষার্থী / অভিভাবকের স্বাক্ষর</div>
        </div>

        <div className="text-[9.5px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-600 text-emerald-700">
          {totals.dueAmount === 0 ? 'PAID IN FULL' : 'PARTIAL PAID'}
        </div>

        <div className="text-center w-40">
          <div className="h-4 border-b border-dotted border-slate-500" />
          <div className="font-semibold text-slate-700 mt-0.5">
            {data.receiverName || 'আদায়কারীর স্বাক্ষর ও সিল'}
          </div>
        </div>
      </footer>
    </div>
  );

  return (
    <div
      data-testid="fee-receipt-document-sheet"
      className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none flex flex-col justify-between ${
        isPrintMode ? '' : 'shadow-xl border border-slate-300'
      }`}
      style={{ padding: '8mm' }}
    >
      {renderCopy('অফিস কপি · OFFICE COPY')}

      <div className="my-2.5 flex items-center gap-2 text-[9px] text-slate-400">
        <div className="flex-1 border-t-2 border-dashed border-slate-400" />
        <span className="font-mono-num tracking-widest uppercase">✂ কেটে আলাদা করুন / CUT HERE</span>
        <div className="flex-1 border-t-2 border-dashed border-slate-400" />
      </div>

      {renderCopy('শিক্ষার্থী কপি · STUDENT COPY')}
    </div>
  );
};
