import React from 'react';
import { InstVoucherData, InstVoucherDesignId } from '../types';
import { amountToWords, formatDisplayDate, formatTaka } from '../utils/documentLogic';
import { computeInstVoucherTotal } from '../utils/institutionalLogic';

interface InstVoucherDocumentSheetProps {
  data: InstVoucherData;
  isPrintMode?: boolean;
}

const VoucherCrest: React.FC<{ color?: string; className?: string }> = ({
  color = '#1E3A8A',
  className = 'w-11 h-11',
}) => (
  <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
    <rect x="8" y="8" width="64" height="64" rx="14" fill="none" stroke={color} strokeWidth="3.5" />
    <circle cx="40" cy="40" r="20" fill={color} opacity="0.14" stroke={color} strokeWidth="2" />
    <path d="M30 40 L38 48 L52 32" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const VoucherWatermark: React.FC<{ logoDataUrl?: string; color: string; size?: string }> = ({
  logoDataUrl,
  color,
  size = 'w-[280px] h-[280px]',
}) => (
  <div
    aria-hidden="true"
    className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.07]"
  >
    {logoDataUrl ? (
      <img src={logoDataUrl} alt="" className={`${size} object-contain`} />
    ) : (
      <VoucherCrest color={color} className={size} />
    )}
  </div>
);

export const InstVoucherDocumentSheet: React.FC<InstVoucherDocumentSheetProps> = ({
  data,
  isPrintMode = false,
}) => {
  const design: InstVoucherDesignId = data.design || 'debit-navy';
  const totalAmount = computeInstVoucherTotal(data.items);
  const formattedDate = data.date ? formatDisplayDate(data.date) : '';
  const isCredit = data.voucherType === 'credit';
  const typeTitle = isCredit
    ? 'ক্রেডিট / আয় ভাউচার (CREDIT VOUCHER)'
    : 'ডেবিট / ব্যয় ভাউচার (DEBIT VOUCHER)';

  /* ========================================================================= */
  /* DESIGN 1: DEBIT NAVY (Angled Geometric Header + Fixed 8-Row Ledger)       */
  /* ========================================================================= */
  if (design === 'debit-navy') {
    const paddedRows = [
      ...data.items.slice(0, 8),
      ...Array.from({ length: Math.max(0, 7 - data.items.slice(0, 8).length) }).map(() => null),
    ];

    return (
      <div
        data-testid="inst-voucher-document-sheet"
        data-design="debit-navy"
        className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none flex flex-col justify-between ${
          isPrintMode ? '' : 'shadow-xl border border-slate-300'
        }`}
        style={{ padding: '10mm' }}
      >
        <div className="w-full h-full border-2 border-[#1E3A8A] flex flex-col justify-between relative overflow-hidden">
          <VoucherWatermark logoDataUrl={data.logoDataUrl} color="#1E3A8A" />

          {/* Angled Geometric SVG Navy Header */}
          <header className="relative z-10 px-6 py-5 bg-[#0B162C] text-white flex items-center justify-between gap-4 overflow-hidden">
            <svg viewBox="0 0 700 120" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
              <polygon points="0,0 470,0 400,120 0,120" fill="#1E3A8A" />
              <polygon points="470,0 490,0 420,120 400,120" fill="#F59E0B" />
            </svg>
            <div className="relative z-10 flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-lg bg-white p-1 shrink-0 flex items-center justify-center overflow-hidden shadow-sm">
                {data.logoDataUrl ? (
                  <img src={data.logoDataUrl} alt={data.institutionName} className="w-full h-full object-contain" />
                ) : (
                  <VoucherCrest color="#1E3A8A" className="w-11 h-11" />
                )}
              </div>
              <div className="min-w-0">
                <h1 className="text-[22px] font-extrabold leading-tight truncate">{data.institutionName}</h1>
                <p className="text-[11px] text-blue-100 truncate">
                  {data.institutionAddress}
                  {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
                </p>
              </div>
            </div>
            <div className="relative z-10 text-right shrink-0">
              <div className="inline-block px-3 py-1 rounded-xs bg-[#F59E0B] text-[#0B162C] text-[10px] font-extrabold uppercase">
                {isCredit ? 'CREDIT' : 'DEBIT'} VOUCHER
              </div>
              <div className="text-[11px] font-mono-num font-bold mt-1 text-slate-200">{data.voucherNo}</div>
            </div>
          </header>

          {/* Two Info Cards */}
          <div className="relative z-10 px-6 py-4 grid grid-cols-2 gap-4 text-xs bg-[#EFF6FF]/60 border-b border-[#1E3A8A]/25">
            <div className="bg-white p-3 rounded-xs border border-[#1E3A8A]/25 space-y-1">
              <div className="text-[9.5px] font-bold text-[#1E3A8A] uppercase">প্রাপক / খাতের বিবরণ</div>
              <div>নাম: <strong>{data.payeeName}</strong> {data.payeeDesignation ? `(${data.payeeDesignation})` : ''}</div>
              <div>হিসাবের খাত: <strong>{data.departmentHead}</strong></div>
            </div>
            <div className="bg-white p-3 rounded-xs border border-[#1E3A8A]/25 space-y-1">
              <div className="text-[9.5px] font-bold text-[#1E3A8A] uppercase">ভাউচার ও পরিশোধ তথ্য</div>
              <div>ভাউচার নং: <strong className="font-mono-num">{data.voucherNo}</strong> · তারিখ: <strong className="font-mono-num">{formattedDate}</strong></div>
              <div>মাধ্যম: <strong>{data.paymentMethod}</strong> · রেফ/চেক: <strong className="font-mono-num">{data.referenceNo}</strong></div>
            </div>
          </div>

          {/* Ruled Full-Page Table */}
          <div className="relative z-10 px-6 py-4 flex-1 flex flex-col justify-between">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[#0B162C] text-white">
                  <th className="py-2 px-2 text-center w-12 border border-[#0B162C]">ক্রম</th>
                  <th className="py-2 px-3 text-left border border-[#0B162C]">খরচ / প্রাপ্তির বিস্তারিত বিবরণ</th>
                  <th className="py-2 px-2 text-center w-20 border border-[#0B162C]">পরিমাণ</th>
                  <th className="py-2 px-2 text-right w-24 border border-[#0B162C]">দর</th>
                  <th className="py-2 px-3 text-right w-32 border border-[#0B162C]">মোট টাকা</th>
                </tr>
              </thead>
              <tbody>
                {paddedRows.map((item, idx) => {
                  const lineTotal = item ? Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.rate) || 0) : 0;
                  return (
                    <tr key={item ? item.id : `empty-${idx}`} className={idx % 2 === 1 ? 'bg-slate-50/70' : ''}>
                      <td className="py-2.5 px-2 text-center font-mono-num border border-[#1E3A8A]/30">{item ? idx + 1 : '\u00A0'}</td>
                      <td className="py-2.5 px-3 font-medium border border-[#1E3A8A]/30">{item ? item.description : '\u00A0'}</td>
                      <td className="py-2.5 px-2 text-center font-mono-num border border-[#1E3A8A]/30">{item ? item.qty : ''}</td>
                      <td className="py-2.5 px-2 text-right font-mono-num border border-[#1E3A8A]/30">{item ? formatTaka(item.rate) : ''}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-bold border border-[#1E3A8A]/30">{item ? formatTaka(lineTotal) : ''}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-[#EFF6FF]">
                  <td colSpan={4} className="py-2.5 px-3 text-right font-extrabold text-[#1E3A8A] border border-[#1E3A8A]/40">
                    সর্বমোট টাকা (Grand Total):
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num font-extrabold text-sm text-[#0B162C] border border-[#1E3A8A]/40 whitespace-nowrap">
                    {formatTaka(totalAmount)}
                  </td>
                </tr>
              </tfoot>
            </table>

            <div className="mt-4 p-3 rounded-xs bg-[#EFF6FF] border-l-4 border-[#1E3A8A] text-xs space-y-1">
              <div>কথায় (In Words): <strong className="text-slate-900">{amountToWords(totalAmount)} মাত্র</strong></div>
              {data.note && <div className="text-slate-600">অনুমোদন নোট: {data.note}</div>}
            </div>
          </div>

          <footer className="relative z-10 px-6 py-5 grid grid-cols-4 gap-5 text-center text-[10.5px] bg-slate-50 border-t border-slate-200">
            <div><div className="h-6 border-b border-dotted border-slate-500" /><div className="font-bold mt-1">{data.preparedByLabel || 'প্রস্তুতকারী'}</div></div>
            <div><div className="h-6 border-b border-dotted border-slate-500" /><div className="font-bold mt-1">{data.accountantLabel || 'হিসাবরক্ষক'}</div></div>
            <div><div className="h-6 border-b border-dotted border-slate-500" /><div className="font-bold mt-1">প্রাপকের স্বাক্ষর</div></div>
            <div><div className="h-6 border-b border-dotted border-slate-500" /><div className="font-bold mt-1">{data.approvedByLabel || 'অধ্যক্ষ / পরিচালক'}</div></div>
          </footer>
        </div>
      </div>
    );
  }

  /* ========================================================================= */
  /* DESIGN 2: CREDIT EMERALD (Left Vertical Spine + Circular Treasury Seal)   */
  /* ========================================================================= */
  if (design === 'credit-emerald') {
    return (
      <div
        data-testid="inst-voucher-document-sheet"
        data-design="credit-emerald"
        className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none flex ${
          isPrintMode ? '' : 'shadow-xl border border-slate-300'
        }`}
      >
        {/* Left Vertical Spine */}
        <div className="w-[52px] shrink-0 bg-[#064E3B] text-white flex flex-col items-center justify-between py-6">
          <div className="w-8 h-8 rounded-full bg-white p-0.5 flex items-center justify-center overflow-hidden">
            <VoucherCrest color="#064E3B" className="w-7 h-7" />
          </div>
          <div
            className="text-[11px] font-extrabold tracking-[0.26em] text-emerald-200 uppercase whitespace-nowrap"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            TREASURY · {isCredit ? 'CREDIT' : 'DEBIT'} VOUCHER · {data.voucherNo}
          </div>
          <div className="text-[9px] font-mono-num text-emerald-200">৳</div>
        </div>

        <div className="flex-1 p-7 flex flex-col justify-between relative">
          <VoucherWatermark logoDataUrl={data.logoDataUrl} color="#065F46" />

          <header className="relative z-10 flex items-center justify-between gap-4 pb-4 border-b-2 border-[#065F46]">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-full border-2 border-[#065F46] bg-[#ECFDF5] p-1 shrink-0 flex items-center justify-center overflow-hidden">
                {data.logoDataUrl ? (
                  <img src={data.logoDataUrl} alt={data.institutionName} className="w-full h-full object-contain" />
                ) : (
                  <VoucherCrest color="#065F46" className="w-10 h-10" />
                )}
              </div>
              <div className="min-w-0">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#065F46] text-white text-[9.5px] font-bold">
                  {typeTitle}
                </span>
                <h1 className="font-cv-serif text-[22px] font-extrabold text-[#064E3B] truncate mt-1">
                  {data.institutionName}
                </h1>
                <p className="text-[11px] text-slate-600 truncate">
                  {data.institutionAddress}
                  {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
                </p>
              </div>
            </div>
            <div className="w-20 h-20 rounded-full border-2 border-dashed border-[#065F46] bg-[#ECFDF5]/60 flex flex-col items-center justify-center text-center shrink-0">
              <span className="text-[8px] font-bold text-[#064E3B] uppercase">VOUCHER</span>
              <span className="text-[10px] font-mono-num font-extrabold text-[#064E3B]">{data.voucherNo}</span>
              <span className="text-[8px] font-mono-num text-slate-600">{formattedDate}</span>
            </div>
          </header>

          {/* Formal Treasury Declaration */}
          <div className="relative z-10 p-3.5 rounded-md bg-[#ECFDF5] border border-[#10B981] text-xs leading-relaxed">
            জনাব <strong>{data.payeeName}</strong> {data.payeeDesignation ? `(${data.payeeDesignation})` : ''} —{' '}
            হিসাবের খাত: <strong>{data.departmentHead}</strong> — পরিশোধ মাধ্যম: <strong>{data.paymentMethod}</strong>{' '}
            (রেফ: <strong className="font-mono-num">{data.referenceNo}</strong>) বাবদ নিম্নলিখিত বিবরণ অনুযায়ী হিসাবভুক্ত করা হলো।
          </div>

          {/* Clean Bordered Ledger */}
          <div className="relative z-10 flex-1 py-4 flex flex-col justify-between">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[#064E3B] text-white">
                  <th className="py-2 px-2 text-center w-12 border border-[#064E3B]">নং</th>
                  <th className="py-2 px-3 text-left border border-[#064E3B]">বিবরণ</th>
                  <th className="py-2 px-2 text-center w-20 border border-[#064E3B]">পরিমাণ</th>
                  <th className="py-2 px-2 text-right w-24 border border-[#064E3B]">দর</th>
                  <th className="py-2 px-3 text-right w-32 border border-[#064E3B]">মোট টাকা</th>
                </tr>
              </thead>
              <tbody>
                {data.items.slice(0, 10).map((item, idx) => {
                  const lineTotal = Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.rate) || 0);
                  return (
                    <tr key={item.id}>
                      <td className="py-2.5 px-2 text-center font-mono-num border border-[#10B981]/50">{idx + 1}</td>
                      <td className="py-2.5 px-3 font-medium border border-[#10B981]/50">{item.description}</td>
                      <td className="py-2.5 px-2 text-center font-mono-num border border-[#10B981]/50">{item.qty}</td>
                      <td className="py-2.5 px-2 text-right font-mono-num border border-[#10B981]/50">{formatTaka(item.rate)}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-bold border border-[#10B981]/50">{formatTaka(lineTotal)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-[#ECFDF5]">
                  <td colSpan={4} className="py-2.5 px-3 text-right font-extrabold text-[#064E3B] border border-[#065F46]">
                    সর্বমোট টাকা:
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num font-extrabold text-sm text-[#064E3B] border border-[#065F46] whitespace-nowrap">
                    {formatTaka(totalAmount)}
                  </td>
                </tr>
              </tfoot>
            </table>

            <div className="p-3 border border-dashed border-[#065F46] text-xs space-y-1">
              <div>কথায়: <strong>{amountToWords(totalAmount)} মাত্র</strong></div>
              {data.note && <div className="text-slate-600">মন্তব্য: {data.note}</div>}
            </div>
          </div>

          <footer className="relative z-10 pt-4 border-t-2 border-[#065F46] grid grid-cols-4 gap-5 text-center text-[10.5px]">
            <div><div className="h-6 border-b border-dotted border-[#065F46]" /><div className="font-bold text-[#064E3B] mt-1">{data.preparedByLabel}</div></div>
            <div><div className="h-6 border-b border-dotted border-[#065F46]" /><div className="font-bold text-[#064E3B] mt-1">{data.accountantLabel}</div></div>
            <div><div className="h-6 border-b border-dotted border-[#065F46]" /><div className="font-bold text-[#064E3B] mt-1">প্রাপকের স্বাক্ষর</div></div>
            <div><div className="h-6 border-b border-dotted border-[#065F46]" /><div className="font-bold text-[#064E3B] mt-1">{data.approvedByLabel}</div></div>
          </footer>
        </div>
      </div>
    );
  }

  /* ========================================================================= */
  /* DESIGN 3: DUAL OFFICE & PAYEE COPY (2-Up Sky Wave A4 Split)              */
  /* ========================================================================= */
  if (design === 'dual-office-copy') {
    const renderHalf = (copyBadge: string) => (
      <div className="flex-1 min-h-0 flex flex-col justify-between bg-white border-2 border-[#0284C7] rounded-md overflow-hidden relative">
        <VoucherWatermark logoDataUrl={data.logoDataUrl} color="#0284C7" size="w-[180px] h-[180px]" />

        <header className="relative z-10 px-5 py-2.5 flex items-center justify-between gap-4 overflow-hidden">
          <svg viewBox="0 0 700 85" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
            <path d="M0,0 L700,0 L700,64 C520,88 260,60 0,80 Z" fill="#0284C7" />
          </svg>
          <div className="relative z-10 flex items-center gap-3 min-w-0 text-white">
            <div className="w-11 h-11 rounded-full bg-white p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
              {data.logoDataUrl ? (
                <img src={data.logoDataUrl} alt={data.institutionName} className="w-full h-full object-contain" />
              ) : (
                <VoucherCrest color="#0284C7" className="w-9 h-9" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-[17px] font-extrabold leading-tight truncate">{data.institutionName}</h2>
              <p className="text-[10px] text-sky-100 truncate">
                {data.institutionAddress}
                {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
              </p>
            </div>
          </div>
          <div className="relative z-10 text-right shrink-0">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white text-[#0369A1] text-[9px] font-extrabold">{copyBadge}</span>
            <div className="text-[10px] font-bold text-slate-900 mt-0.5">{isCredit ? 'CREDIT VOUCHER' : 'DEBIT VOUCHER'}</div>
          </div>
        </header>

        <div className="relative z-10 px-5 py-1.5 grid grid-cols-12 gap-2 text-[10px] bg-[#F0F9FF] border-y border-[#BAE6FD]">
          <div className="col-span-4">ভাউচার: <strong className="font-mono-num">{data.voucherNo}</strong></div>
          <div className="col-span-4 text-center">খাত: <strong>{data.departmentHead}</strong></div>
          <div className="col-span-4 text-right">তারিখ: <strong className="font-mono-num">{formattedDate}</strong></div>
          <div className="col-span-6 truncate">প্রাপক: <strong>{data.payeeName}</strong></div>
          <div className="col-span-3">মাধ্যম: <strong>{data.paymentMethod}</strong></div>
          <div className="col-span-3 text-right">রেফ: <strong className="font-mono-num">{data.referenceNo}</strong></div>
        </div>

        <div className="relative z-10 px-5 py-1.5 flex-1 flex flex-col justify-between">
          <table className="w-full border-collapse text-[10.5px]">
            <thead>
              <tr className="bg-[#E0F2FE] text-[#0369A1]">
                <th className="py-1 px-2 text-center w-8 border border-[#7DD3FC]">নং</th>
                <th className="py-1 px-2 text-left border border-[#7DD3FC]">বিবরণ</th>
                <th className="py-1 px-2 text-center w-14 border border-[#7DD3FC]">পরিমাণ</th>
                <th className="py-1 px-2 text-right w-20 border border-[#7DD3FC]">দর</th>
                <th className="py-1 px-2 text-right w-24 border border-[#7DD3FC]">মোট</th>
              </tr>
            </thead>
            <tbody>
              {data.items.slice(0, 4).map((item, idx) => {
                const lineTotal = Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.rate) || 0);
                return (
                  <tr key={item.id}>
                    <td className="py-1 px-2 text-center font-mono-num border border-[#BAE6FD]">{idx + 1}</td>
                    <td className="py-1 px-2 border border-[#BAE6FD]">{item.description}</td>
                    <td className="py-1 px-2 text-center font-mono-num border border-[#BAE6FD]">{item.qty}</td>
                    <td className="py-1 px-2 text-right font-mono-num border border-[#BAE6FD]">{formatTaka(item.rate)}</td>
                    <td className="py-1 px-2 text-right font-mono-num font-bold border border-[#BAE6FD]">{formatTaka(lineTotal)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-[#F0F9FF]">
                <td colSpan={4} className="py-1 px-2 text-right font-extrabold text-[#0369A1] border border-[#7DD3FC]">সর্বমোট:</td>
                <td className="py-1 px-2 text-right font-mono-num font-extrabold text-[#0369A1] border border-[#7DD3FC] whitespace-nowrap">{formatTaka(totalAmount)}</td>
              </tr>
            </tfoot>
          </table>

          <div className="text-[10px] truncate pt-1">
            কথায়: <strong>{amountToWords(totalAmount)} মাত্র</strong> {data.note ? `· (${data.note})` : ''}
          </div>
        </div>

        <footer className="relative z-10 px-5 py-2 grid grid-cols-4 gap-4 text-center text-[9.5px] bg-slate-50 border-t border-slate-200">
          <div><div className="h-4 border-b border-dotted border-slate-500" /><div className="font-semibold mt-0.5">{data.preparedByLabel}</div></div>
          <div><div className="h-4 border-b border-dotted border-slate-500" /><div className="font-semibold mt-0.5">{data.accountantLabel}</div></div>
          <div><div className="h-4 border-b border-dotted border-slate-500" /><div className="font-semibold mt-0.5">প্রাপক</div></div>
          <div><div className="h-4 border-b border-dotted border-slate-500" /><div className="font-semibold mt-0.5">{data.approvedByLabel}</div></div>
        </footer>
      </div>
    );

    return (
      <div
        data-testid="inst-voucher-document-sheet"
        data-design="dual-office-copy"
        className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none flex flex-col justify-between ${
          isPrintMode ? '' : 'shadow-xl border border-slate-300'
        }`}
        style={{ padding: '8mm' }}
      >
        {renderHalf('অফিস কপি · OFFICE COPY')}
        <div className="my-2.5 flex items-center gap-2 text-[9px] text-slate-400 shrink-0">
          <div className="flex-1 border-t-2 border-dashed border-slate-400" />
          <span className="font-mono-num tracking-widest uppercase">✂ কেটে আলাদা করুন / CUT HERE</span>
          <div className="flex-1 border-t-2 border-dashed border-slate-400" />
        </div>
        {renderHalf('প্রাপক কপি · PAYEE COPY')}
      </div>
    );
  }

  /* ========================================================================= */
  /* DESIGN 4: AUDIT LEDGER (Burgundy Double Frame + Audit Register Box)       */
  /* ========================================================================= */
  if (design === 'audit-ledger') {
    return (
      <div
        data-testid="inst-voucher-document-sheet"
        data-design="audit-ledger"
        className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none ${
          isPrintMode ? '' : 'shadow-xl border border-slate-300'
        }`}
        style={{ padding: '9mm' }}
      >
        <div className="w-full h-full border-4 border-double border-[#881337] p-5 flex flex-col justify-between relative">
          <VoucherWatermark logoDataUrl={data.logoDataUrl} color="#881337" />

          <header className="relative z-10 flex items-center justify-between gap-4 pb-3 border-b-2 border-[#881337]">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-md border-2 border-[#881337] p-1 bg-white shrink-0 flex items-center justify-center overflow-hidden">
                {data.logoDataUrl ? (
                  <img src={data.logoDataUrl} alt={data.institutionName} className="w-full h-full object-contain" />
                ) : (
                  <VoucherCrest color="#881337" className="w-11 h-11" />
                )}
              </div>
              <div className="min-w-0">
                <h1 className="font-cv-serif text-[22px] font-extrabold text-[#881337] truncate">{data.institutionName}</h1>
                <p className="text-[11px] text-slate-600 truncate">
                  {data.institutionAddress}
                  {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
                </p>
              </div>
            </div>
            <div className="border-2 border-[#881337] px-3 py-1.5 text-right shrink-0 bg-[#FFF1F2]">
              <div className="text-[9.5px] font-extrabold text-[#881337] uppercase">AUDIT &amp; REGISTER</div>
              <div className="text-xs font-mono-num font-bold text-slate-900">{data.voucherNo}</div>
            </div>
          </header>

          {/* Audit Register Grid */}
          <div className="relative z-10 grid grid-cols-4 border border-[#881337]/40 text-[10.5px] bg-[#FFF1F2]/50">
            <div className="p-2 border-r border-[#881337]/40"><span className="text-[9px] text-[#881337] block font-bold">ভাউচারের ধরন</span><strong>{isCredit ? 'ক্রেডিট / আয়' : 'ডেবিট / ব্যয়'}</strong></div>
            <div className="p-2 border-r border-[#881337]/40"><span className="text-[9px] text-[#881337] block font-bold">হিসাবের খাত</span><strong>{data.departmentHead}</strong></div>
            <div className="p-2 border-r border-[#881337]/40"><span className="text-[9px] text-[#881337] block font-bold">চেক / রেফারেন্স</span><strong className="font-mono-num">{data.referenceNo}</strong></div>
            <div className="p-2"><span className="text-[9px] text-[#881337] block font-bold">তারিখ</span><strong className="font-mono-num">{formattedDate}</strong></div>
          </div>

          <div className="relative z-10 text-xs pt-2">
            প্রাপক / জমাদানকারী: <strong>{data.payeeName}</strong> {data.payeeDesignation ? `(${data.payeeDesignation})` : ''} · মাধ্যম: <strong>{data.paymentMethod}</strong>
          </div>

          <div className="relative z-10 flex-1 py-3 flex flex-col justify-between">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[#881337] text-white">
                  <th className="py-2 px-2 text-center w-12 border border-[#881337]">ক্রম</th>
                  <th className="py-2 px-2 text-left border border-[#881337]">বিবরণ</th>
                  <th className="py-2 px-2 text-center w-20 border border-[#881337]">খতিয়ান নং</th>
                  <th className="py-2 px-2 text-center w-16 border border-[#881337]">পরিমাণ</th>
                  <th className="py-2 px-2 text-right w-24 border border-[#881337]">দর</th>
                  <th className="py-2 px-3 text-right w-28 border border-[#881337]">মোট টাকা</th>
                </tr>
              </thead>
              <tbody>
                {data.items.slice(0, 9).map((item, idx) => {
                  const lineTotal = Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.rate) || 0);
                  return (
                    <tr key={item.id}>
                      <td className="py-2 px-2 text-center font-mono-num border border-rose-300">{idx + 1}</td>
                      <td className="py-2 px-2 font-medium border border-rose-300">{item.description}</td>
                      <td className="py-2 px-2 text-center font-mono-num text-slate-400 border border-rose-300">—</td>
                      <td className="py-2 px-2 text-center font-mono-num border border-rose-300">{item.qty}</td>
                      <td className="py-2 px-2 text-right font-mono-num border border-rose-300">{formatTaka(item.rate)}</td>
                      <td className="py-2 px-3 text-right font-mono-num font-bold border border-rose-300">{formatTaka(lineTotal)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-[#FFF1F2]">
                  <td colSpan={5} className="py-2 px-3 text-right font-extrabold text-[#881337] border border-rose-300">সর্বমোট অনুমোদিত টাকা:</td>
                  <td className="py-2 px-3 text-right font-mono-num font-extrabold text-sm text-[#881337] border border-rose-300 whitespace-nowrap">{formatTaka(totalAmount)}</td>
                </tr>
              </tfoot>
            </table>

            {/* Audit Pass Box */}
            <div className="p-3 rounded-xs border-2 border-[#881337]/40 bg-[#FFF1F2]/70 text-xs flex items-center justify-between gap-4">
              <div>
                <div>কথায়: <strong>{amountToWords(totalAmount)} মাত্র</strong></div>
                {data.note && <div className="text-slate-600 mt-0.5">মন্তব্য: {data.note}</div>}
              </div>
              <div className="border border-[#881337] px-3 py-1 text-center shrink-0 bg-white">
                <div className="text-[8.5px] font-bold text-[#881337] uppercase">PASSED FOR PAYMENT</div>
                <div className="text-xs font-mono-num font-extrabold">{formatTaka(totalAmount)}</div>
              </div>
            </div>
          </div>

          <footer className="relative z-10 pt-4 border-t border-rose-300 grid grid-cols-4 gap-5 text-center text-[10.5px]">
            <div><div className="h-6 border-b border-dotted border-slate-600" /><div className="font-bold mt-1">{data.preparedByLabel}</div></div>
            <div><div className="h-6 border-b border-dotted border-slate-600" /><div className="font-bold mt-1">{data.accountantLabel}</div></div>
            <div><div className="h-6 border-b border-dotted border-slate-600" /><div className="font-bold mt-1">প্রাপকের স্বাক্ষর</div></div>
            <div><div className="h-6 border-b border-dotted border-slate-600" /><div className="font-bold mt-1">{data.approvedByLabel}</div></div>
          </footer>
        </div>
      </div>
    );
  }

  /* ========================================================================= */
  /* DESIGN 5: LASER MONOCHROME (Clean Minimal Print + Barcode)                */
  /* ========================================================================= */
  return (
    <div
      data-testid="inst-voucher-document-sheet"
      data-design="laser-monochrome"
      className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none ${
        isPrintMode ? '' : 'shadow-xl border border-slate-300'
      }`}
      style={{ padding: '12mm' }}
    >
      <div className="w-full h-full border-y-4 border-x border-[#0F172A] px-6 py-5 flex flex-col justify-between relative">
        <VoucherWatermark logoDataUrl={data.logoDataUrl} color="#0F172A" />

        <header className="relative z-10 flex items-center justify-between gap-4 pb-4 border-b-2 border-[#0F172A]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 border-2 border-[#0F172A] p-1 bg-white shrink-0 flex items-center justify-center overflow-hidden">
              {data.logoDataUrl ? (
                <img src={data.logoDataUrl} alt={data.institutionName} className="w-full h-full object-contain" />
              ) : (
                <VoucherCrest color="#0F172A" className="w-10 h-10" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-[22px] font-black tracking-tight text-[#0F172A] truncate">{data.institutionName}</h1>
              <p className="text-[11px] text-slate-600 truncate">
                {data.institutionAddress}
                {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-end gap-[1.5px] h-9" aria-hidden="true">
              {[2,1,3,1,2,4,1,2,3,1,2,1,3,2].map((w, i) => (
                <span key={i} className="bg-slate-900 h-full inline-block" style={{ width: `${w}px` }} />
              ))}
            </div>
            <div className="bg-[#0F172A] text-white px-3 py-1.5 text-right">
              <div className="text-[9.5px] font-bold uppercase tracking-widest">{isCredit ? 'CREDIT' : 'DEBIT'} VOUCHER</div>
              <div className="text-xs font-mono-num font-bold">{data.voucherNo}</div>
            </div>
          </div>
        </header>

        <div className="relative z-10 py-3 grid grid-cols-3 gap-3 text-xs border-b border-slate-300">
          <div>প্রাপক: <strong>{data.payeeName}</strong></div>
          <div>খাত: <strong>{data.departmentHead}</strong></div>
          <div className="text-right">তারিখ: <strong className="font-mono-num">{formattedDate}</strong> · <strong>{data.paymentMethod}</strong></div>
        </div>

        <div className="relative z-10 flex-1 py-4 flex flex-col justify-between">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-y-2 border-[#0F172A] text-[#0F172A]">
                <th className="py-2 px-2 text-center w-12">নং</th>
                <th className="py-2 px-3 text-left">খরচ / প্রাপ্তির বিবরণ</th>
                <th className="py-2 px-2 text-center w-20">পরিমাণ</th>
                <th className="py-2 px-2 text-right w-24">দর</th>
                <th className="py-2 px-3 text-right w-32">মোট টাকা</th>
              </tr>
            </thead>
            <tbody>
              {data.items.slice(0, 10).map((item, idx) => {
                const lineTotal = Math.max(0, Number(item.qty) || 0) * Math.max(0, Number(item.rate) || 0);
                return (
                  <tr key={item.id} className="border-b border-slate-200">
                    <td className="py-2.5 px-2 text-center font-mono-num">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-medium">{item.description}</td>
                    <td className="py-2.5 px-2 text-center font-mono-num">{item.qty}</td>
                    <td className="py-2.5 px-2 text-right font-mono-num">{formatTaka(item.rate)}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-bold">{formatTaka(lineTotal)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-y-2 border-[#0F172A] bg-slate-50">
                <td colSpan={4} className="py-2.5 px-3 text-right font-black">সর্বমোট (Grand Total):</td>
                <td className="py-2.5 px-3 text-right font-mono-num font-black text-sm whitespace-nowrap">{formatTaka(totalAmount)}</td>
              </tr>
            </tfoot>
          </table>

          <div className="p-3 border border-[#0F172A] text-xs space-y-1">
            <div>কথায়: <strong>{amountToWords(totalAmount)} মাত্র</strong></div>
            {data.note && <div className="text-slate-600">মন্তব্য: {data.note}</div>}
          </div>
        </div>

        <footer className="relative z-10 pt-4 border-t border-[#0F172A] grid grid-cols-4 gap-5 text-center text-[10.5px]">
          <div><div className="h-6 border-b border-slate-600" /><div className="font-bold mt-1">{data.preparedByLabel}</div></div>
          <div><div className="h-6 border-b border-slate-600" /><div className="font-bold mt-1">{data.accountantLabel}</div></div>
          <div><div className="h-6 border-b border-slate-600" /><div className="font-bold mt-1">প্রাপকের স্বাক্ষর</div></div>
          <div><div className="h-6 border-b border-slate-600" /><div className="font-bold mt-1">{data.approvedByLabel}</div></div>
        </footer>
      </div>
    </div>
  );
};
