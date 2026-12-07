import React from 'react';
import { InstVoucherData, InstVoucherDesignId } from '../types';
import { amountToWords, formatDisplayDate, formatTaka } from '../utils/documentLogic';
import { computeInstVoucherTotal } from '../utils/institutionalLogic';

interface InstVoucherDocumentSheetProps {
  data: InstVoucherData;
  isPrintMode?: boolean;
}

interface VoucherPalette {
  headerBg: string;
  headerText: string;
  accent: string;
  tint: string;
  border: string;
  dualCopy?: boolean;
  doubleFrame?: boolean;
  useSerif?: boolean;
}

const VOUCHER_PALETTES: Record<InstVoucherDesignId, VoucherPalette> = {
  'debit-navy': {
    headerBg: '#0B162C',
    headerText: '#FFFFFF',
    accent: '#1E3A8A',
    tint: '#EFF6FF',
    border: '#1E3A8A',
  },
  'credit-emerald': {
    headerBg: '#064E3B',
    headerText: '#FFFFFF',
    accent: '#065F46',
    tint: '#ECFDF5',
    border: '#10B981',
  },
  'dual-office-copy': {
    headerBg: '#0284C7',
    headerText: '#FFFFFF',
    accent: '#0369A1',
    tint: '#F0F9FF',
    border: '#7DD3FC',
    dualCopy: true,
  },
  'audit-ledger': {
    headerBg: '#881337',
    headerText: '#FFFFFF',
    accent: '#881337',
    tint: '#FFF1F2',
    border: '#FB7185',
    doubleFrame: true,
    useSerif: true,
  },
  'laser-monochrome': {
    headerBg: '#0F172A',
    headerText: '#FFFFFF',
    accent: '#0F172A',
    tint: '#F8FAFC',
    border: '#475569',
  },
};

export const InstVoucherDocumentSheet: React.FC<InstVoucherDocumentSheetProps> = ({
  data,
  isPrintMode = false,
}) => {
  const palette = VOUCHER_PALETTES[data.design] || VOUCHER_PALETTES['debit-navy'];
  const totalAmount = computeInstVoucherTotal(data.items);
  const formattedDate = data.date ? formatDisplayDate(data.date) : '';
  const typeTitle =
    data.voucherType === 'credit'
      ? 'ক্রেডিট / আয় ভাউচার (CREDIT VOUCHER)'
      : 'ডেবিট / ব্যয় ভাউচার (DEBIT VOUCHER)';

  const renderSingleVoucher = (copyBadge?: string, compact = false) => (
    <div
      className={`flex-1 flex flex-col justify-between bg-white rounded-xs overflow-hidden ${
        palette.doubleFrame ? 'border-4 border-double' : 'border-2'
      }`}
      style={{ borderColor: palette.accent }}
    >
      {/* Header */}
      <header
        className={`${compact ? 'px-5 py-3' : 'px-6 py-4'} flex items-center justify-between gap-4`}
        style={{ backgroundColor: palette.headerBg, color: palette.headerText }}
      >
        <div className="flex items-center gap-3 min-w-0">
          {data.logoDataUrl && (
            <div className="w-12 h-12 rounded-md bg-white/95 shrink-0 overflow-hidden p-0.5 flex items-center justify-center">
              <img
                src={data.logoDataUrl}
                alt={data.institutionName}
                className="w-full h-full object-contain"
              />
            </div>
          )}
          <div className="min-w-0">
            <h2
              className={`${compact ? 'text-[18px]' : 'text-[22px]'} font-extrabold leading-tight truncate ${
                palette.useSerif ? 'font-cv-serif' : ''
              }`}
            >
              {data.institutionName || 'প্রতিষ্ঠানের নাম'}
            </h2>
            <p className="text-[11px] opacity-90 truncate">
              {data.institutionAddress}
              {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          {copyBadge && (
            <div className="inline-block px-2.5 py-0.5 rounded-xs bg-white text-slate-900 text-[9px] font-extrabold mb-1">
              {copyBadge}
            </div>
          )}
          <div className="text-[11px] font-bold tracking-wide uppercase">{typeTitle}</div>
        </div>
      </header>

      {/* Voucher Meta Grid */}
      <div
        className={`${compact ? 'px-5 py-2 text-[10.5px]' : 'px-6 py-3 text-xs'} grid grid-cols-12 gap-2.5`}
        style={{ backgroundColor: palette.tint, borderBottom: `1px solid ${palette.border}` }}
      >
        <div className="col-span-4">
          ভাউচার নং: <strong className="font-mono-num">{data.voucherNo || '—'}</strong>
        </div>
        <div className="col-span-4 text-center">
          হিসাবের খাত: <strong>{data.departmentHead || '—'}</strong>
        </div>
        <div className="col-span-4 text-right">
          তারিখ: <strong className="font-mono-num">{formattedDate || '—'}</strong>
        </div>

        <div className="col-span-6">
          প্রাপক / ব্যক্তি: <strong>{data.payeeName || '—'}</strong>{' '}
          {data.payeeDesignation ? `(${data.payeeDesignation})` : ''}
        </div>
        <div className="col-span-3">
          মাধ্যম: <strong>{data.paymentMethod || 'নগদ'}</strong>
        </div>
        <div className="col-span-3 text-right">
          রেফ/চেক: <strong className="font-mono-num">{data.referenceNo || '—'}</strong>
        </div>
      </div>

      {/* Line Items Table */}
      <div className={`${compact ? 'px-5 py-2' : 'px-6 py-4'} flex-1 flex flex-col justify-between`}>
        <table className={`w-full border-collapse ${compact ? 'text-[10.5px]' : 'text-xs'}`}>
          <thead>
            <tr style={{ backgroundColor: palette.tint, color: palette.accent }}>
              <th
                className="py-1.5 px-2 text-center font-bold w-10"
                style={{ border: `1px solid ${palette.border}` }}
              >
                নং
              </th>
              <th
                className="py-1.5 px-2.5 text-left font-bold"
                style={{ border: `1px solid ${palette.border}` }}
              >
                খরচ / প্রাপ্তির বিস্তারিত বিবরণ (Description)
              </th>
              <th
                className="py-1.5 px-2 text-center font-bold w-16"
                style={{ border: `1px solid ${palette.border}` }}
              >
                পরিমাণ
              </th>
              <th
                className="py-1.5 px-2 text-right font-bold w-24"
                style={{ border: `1px solid ${palette.border}` }}
              >
                দর (৳)
              </th>
              <th
                className="py-1.5 px-2.5 text-right font-bold w-28"
                style={{ border: `1px solid ${palette.border}` }}
              >
                মোট টাকা (৳)
              </th>
            </tr>
          </thead>
          <tbody>
            {data.items.slice(0, compact ? 4 : 10).map((item, idx) => {
              const lineTotal =
                Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.rate) || 0);
              return (
                <tr key={item.id}>
                  <td
                    className="py-1.5 px-2 text-center font-mono-num text-slate-600"
                    style={{ border: `1px solid ${palette.border}` }}
                  >
                    {idx + 1}
                  </td>
                  <td
                    className="py-1.5 px-2.5 font-medium text-slate-900"
                    style={{ border: `1px solid ${palette.border}` }}
                  >
                    {item.description}
                  </td>
                  <td
                    className="py-1.5 px-2 text-center font-mono-num"
                    style={{ border: `1px solid ${palette.border}` }}
                  >
                    {item.qty}
                  </td>
                  <td
                    className="py-1.5 px-2 text-right font-mono-num"
                    style={{ border: `1px solid ${palette.border}` }}
                  >
                    {formatTaka(item.rate)}
                  </td>
                  <td
                    className="py-1.5 px-2.5 text-right font-mono-num font-bold text-slate-900"
                    style={{ border: `1px solid ${palette.border}` }}
                  >
                    {formatTaka(lineTotal)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr style={{ backgroundColor: palette.tint }}>
              <td
                colSpan={4}
                className="py-2 px-2.5 text-right font-extrabold"
                style={{ border: `1px solid ${palette.border}`, color: palette.accent }}
              >
                সর্বমোট টাকা (Grand Total):
              </td>
              <td
                className="py-2 px-2.5 text-right font-mono-num font-extrabold text-sm whitespace-nowrap"
                style={{ border: `1px solid ${palette.border}`, color: palette.accent }}
              >
                {formatTaka(totalAmount)}
              </td>
            </tr>
          </tfoot>
        </table>

        {/* In Words + Note */}
        <div
          className={`${compact ? 'mt-2 text-[10px]' : 'mt-4 text-xs'} p-2.5 rounded-xs space-y-1`}
          style={{ backgroundColor: palette.tint, border: `1px solid ${palette.border}` }}
        >
          <div>
            কথায় (In Words):{' '}
            <strong className="text-slate-900">{amountToWords(totalAmount)} মাত্র</strong>
          </div>
          {data.note && (
            <div className="text-slate-600">
              মন্তব্য / অনুমোদন নোট: <span className="text-slate-800">{data.note}</span>
            </div>
          )}
        </div>
      </div>

      {/* 3-Signature Approval Triad + Receiver */}
      <footer
        className={`${compact ? 'px-5 py-3' : 'px-6 py-5'} grid grid-cols-4 gap-4 text-center ${
          compact ? 'text-[9.5px]' : 'text-[10.5px]'
        } bg-slate-50/70 border-t border-slate-200`}
      >
        <div>
          <div className="h-6 border-b border-dotted border-slate-500" />
          <div className="font-semibold text-slate-800 mt-1">
            {data.preparedByLabel || 'প্রস্তুতকারী'}
          </div>
        </div>
        <div>
          <div className="h-6 border-b border-dotted border-slate-500" />
          <div className="font-semibold text-slate-800 mt-1">
            {data.accountantLabel || 'হিসাবরক্ষক'}
          </div>
        </div>
        <div>
          <div className="h-6 border-b border-dotted border-slate-500" />
          <div className="font-semibold text-slate-800 mt-1">প্রাপকের স্বাক্ষর</div>
        </div>
        <div>
          <div className="h-6 border-b border-dotted border-slate-500" />
          <div className="font-semibold text-slate-800 mt-1">
            {data.approvedByLabel || 'অধ্যক্ষ / পরিচালক'}
          </div>
        </div>
      </footer>
    </div>
  );

  return (
    <div
      data-testid="inst-voucher-document-sheet"
      className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none flex flex-col justify-between ${
        isPrintMode ? '' : 'shadow-xl border border-slate-300'
      }`}
      style={{ padding: '8mm' }}
    >
      {palette.dualCopy ? (
        <>
          {renderSingleVoucher('অফিস কপি · OFFICE COPY', true)}
          <div className="my-2.5 flex items-center gap-2 text-[9px] text-slate-400">
            <div className="flex-1 border-t-2 border-dashed border-slate-400" />
            <span className="font-mono-num tracking-widest uppercase">✂ কেটে আলাদা করুন / CUT HERE</span>
            <div className="flex-1 border-t-2 border-dashed border-slate-400" />
          </div>
          {renderSingleVoucher('প্রাপক কপি · PAYEE COPY', true)}
        </>
      ) : (
        renderSingleVoucher()
      )}
    </div>
  );
};
