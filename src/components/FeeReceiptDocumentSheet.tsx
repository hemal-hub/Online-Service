import React from 'react';
import { FeeReceiptData, FeeReceiptDesignId } from '../types';
import { amountToWords, formatDisplayDate, formatTaka } from '../utils/documentLogic';
import { computeFeeReceiptTotals } from '../utils/institutionalLogic';

interface FeeReceiptDocumentSheetProps {
  data: FeeReceiptData;
  isPrintMode?: boolean;
}

const DefaultCrest: React.FC<{ color?: string; className?: string }> = ({
  color = '#0284C7',
  className = 'w-10 h-10',
}) => (
  <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
    <circle cx="40" cy="40" r="35" fill="none" stroke={color} strokeWidth="3.5" />
    <circle cx="40" cy="40" r="27" fill="none" stroke={color} strokeWidth="1.5" strokeDasharray="4 3" />
    <path d="M26 44 L40 24 L54 44 L40 58 Z" fill={color} opacity="0.88" />
  </svg>
);

const ReceiptWatermark: React.FC<{ logoDataUrl?: string; color: string }> = ({
  logoDataUrl,
  color,
}) => (
  <div
    aria-hidden="true"
    className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.07]"
  >
    {logoDataUrl ? (
      <img src={logoDataUrl} alt="" className="w-[180px] h-[180px] object-contain" />
    ) : (
      <DefaultCrest color={color} className="w-[180px] h-[180px]" />
    )}
  </div>
);

const DottedBlank: React.FC<{ widthClass?: string }> = ({ widthClass = 'w-24' }) => (
  <span
    aria-hidden="true"
    className={`inline-block border-b border-dotted border-slate-500 h-3 align-bottom ${widthClass}`}
  />
);

export const FeeReceiptDocumentSheet: React.FC<FeeReceiptDocumentSheetProps> = ({
  data,
  isPrintMode = false,
}) => {
  const design: FeeReceiptDesignId = data.design || 'dual-sky-wave';
  const isBlank = Boolean(data.blankMode);
  const totals = computeFeeReceiptTotals(data.items, data.discount, data.paidAmount);
  const formattedDate = data.date ? formatDisplayDate(data.date) : '';

  const tableRows = isBlank
    ? Array.from({ length: 5 }, (_, idx) => data.items[idx] || null)
    : data.items.slice(0, 5);

  const renderVal = (val: string, blankWidth = 'w-24') => {
    const trimmed = val.trim();
    if (trimmed) return <strong>{trimmed}</strong>;
    return isBlank ? <DottedBlank widthClass={blankWidth} /> : <strong>—</strong>;
  };

  const renderCopy = (copyTitle: string, shortTag: string) => {
    /* ----------------------------------------------------------------------- */
    /* DESIGN 1: CURVED SKY WAVE (Soft Sky Waves + Rounded Paid Pill)          */
    /* ----------------------------------------------------------------------- */
    if (design === 'dual-sky-wave') {
      return (
        <div className="flex-1 min-h-0 flex flex-col justify-between bg-white border-2 border-[#0284C7] rounded-md overflow-hidden relative">
          <ReceiptWatermark logoDataUrl={data.logoDataUrl} color="#0284C7" />

          <header className="relative px-5 py-2.5 flex items-center justify-between gap-4 overflow-hidden">
            <svg viewBox="0 0 700 90" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
              <defs>
                <linearGradient id="rec-wave" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#0284C7" />
                  <stop offset="65%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#7DD3FC" />
                </linearGradient>
              </defs>
              <path d="M0,0 L700,0 L700,68 C510,94 250,62 0,84 Z" fill="url(#rec-wave)" />
            </svg>

            <div className="relative z-10 flex items-center gap-3 min-w-0 text-white">
              <div className="w-11 h-11 rounded-full bg-white p-1 shrink-0 flex items-center justify-center overflow-hidden shadow-xs">
                {data.logoDataUrl ? (
                  <img src={data.logoDataUrl} alt={data.institutionName} className="w-full h-full object-contain" />
                ) : (
                  <DefaultCrest color="#0284C7" className="w-9 h-9" />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="text-[18px] font-extrabold leading-tight truncate">
                  {data.institutionName || 'শিক্ষা প্রতিষ্ঠানের নাম'}
                </h2>
                <p className="text-[10.5px] opacity-95 truncate">
                  {data.institutionAddress}
                  {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
                </p>
              </div>
            </div>

            <div className="relative z-10 text-right shrink-0">
              <span className="inline-block px-3 py-0.5 rounded-full bg-white text-[#0369A1] text-[9.5px] font-extrabold shadow-xs">
                {copyTitle}
              </span>
              <div className="text-[11px] font-bold text-slate-900 mt-1">বেতন ও ফি রশিদ</div>
            </div>
          </header>

          <div className="relative z-10 px-5 py-1 grid grid-cols-12 gap-2 text-[10.5px] bg-[#F0F9FF] border-y border-[#BAE6FD]">
            <div className="col-span-4 flex items-center gap-1">রশিদ নং: <span className="font-mono-num">{renderVal(data.receiptNo, 'w-24')}</span></div>
            <div className="col-span-4 flex items-center justify-center gap-1">মাস/সেশন: {renderVal(data.academicMonth, 'w-24')}</div>
            <div className="col-span-4 flex items-center justify-end gap-1">তারিখ: <span className="font-mono-num">{renderVal(formattedDate, 'w-24')}</span></div>
          </div>

          <div className="relative z-10 px-5 py-1.5 grid grid-cols-12 gap-x-3 gap-y-1 text-[10.5px] border-b border-slate-200">
            <div className="col-span-6 flex items-center gap-1 min-w-0">শিক্ষার্থীর নাম: <span className="flex-1 truncate text-slate-900">{renderVal(data.studentName, 'w-full')}</span></div>
            <div className="col-span-3 flex items-center gap-1 min-w-0">শ্রেণি: <span className="flex-1 truncate">{renderVal(data.className, 'w-full')}</span></div>
            <div className="col-span-3 flex items-center justify-end gap-1 min-w-0">রোল: <span className="font-mono-num">{renderVal(data.rollNo, 'w-12')}</span></div>
            <div className="col-span-6 flex items-center gap-1 min-w-0">পিতার নাম: <span className="flex-1 truncate">{renderVal(data.fatherName, 'w-full')}</span></div>
            <div className="col-span-3 flex items-center gap-1 min-w-0">মোবাইল: <span className="flex-1 font-mono-num truncate">{renderVal(data.studentMobile, 'w-full')}</span></div>
            <div className="col-span-3 flex items-center justify-end gap-1 min-w-0">মাধ্যম: {renderVal(data.paymentMethod, 'w-14')}</div>
          </div>

          <div className="relative z-10 px-5 py-1.5 flex-1 flex flex-col justify-between">
            <table className="w-full text-[10.5px] border-collapse">
              <thead>
                <tr className="bg-[#E0F2FE] text-[#0369A1]">
                  <th className="py-1 px-2 text-center font-bold border border-[#7DD3FC] w-10">ক্রম</th>
                  <th className="py-1 px-2 text-left font-bold border border-[#7DD3FC]">ফিসের বিবরণ (Fee Particulars)</th>
                  <th className="py-1 px-2 text-right font-bold border border-[#7DD3FC] w-28">টাকা (BDT)</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((item, idx) => (
                  <tr key={item ? item.id : `blank-${idx}`}>
                    <td className="py-[5px] px-2 font-mono-num text-center border border-[#BAE6FD]">{idx + 1}</td>
                    <td className="py-[5px] px-2 font-medium border border-[#BAE6FD]">
                      {item && item.label.trim() ? item.label : '\u00A0'}
                    </td>
                    <td className="py-[5px] px-2 text-right font-mono-num font-semibold border border-[#BAE6FD]">
                      {isBlank ? '\u00A0' : item ? formatTaka(item.amount) : '\u00A0'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-1 pt-1 flex items-end justify-between gap-4 border-t border-slate-200">
              {isBlank ? (
                <>
                  <div className="text-[10px] flex-1 min-w-0 flex items-end gap-1.5">
                    <span className="shrink-0">কথায়:</span>
                    <span className="flex-1 border-b border-dotted border-slate-500 h-3" />
                  </div>
                  <div className="flex items-center gap-3 text-[10px] shrink-0">
                    <span className="flex items-end gap-1">সর্বমোট: <DottedBlank widthClass="w-16" /></span>
                    <span className="flex items-end gap-1 px-2 py-0.5 rounded-xs font-bold bg-[#F0F9FF] text-[#0369A1] border border-[#7DD3FC]">
                      জমা: <DottedBlank widthClass="w-16" />
                    </span>
                    <span className="flex items-end gap-1 font-bold text-slate-700">বকেয়া: <DottedBlank widthClass="w-14" /></span>
                  </div>
                </>
              ) : (
                <>
                  <div className="text-[10px] flex-1 min-w-0">
                    <div className="truncate">কথায়: <strong>{amountToWords(totals.paidAmount)} মাত্র</strong></div>
                    {data.note && <div className="text-slate-500 truncate">মন্তব্য: {data.note}</div>}
                  </div>
                  <div className="flex items-center gap-2.5 text-[10.5px] shrink-0">
                    {totals.discount > 0 && <span>ছাড়: <strong className="font-mono-num">{formatTaka(totals.discount)}</strong></span>}
                    <span>সর্বমোট: <strong className="font-mono-num">{formatTaka(totals.grandTotal)}</strong></span>
                    <span className="px-2.5 py-0.5 rounded-xs font-bold font-mono-num whitespace-nowrap bg-[#E0F2FE] text-[#0369A1] border border-[#7DD3FC]">
                      পরিশোধ: {formatTaka(totals.paidAmount)}
                    </span>
                    {totals.dueAmount > 0 && (
                      <span className="text-rose-700 font-bold font-mono-num whitespace-nowrap">
                        বকেয়া: {formatTaka(totals.dueAmount)}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          <footer className="relative z-10 px-5 py-1.5 flex items-end justify-between gap-6 text-[10px] bg-slate-50 border-t border-slate-200">
            <div className="text-center w-40"><div className="h-3.5 border-b border-dotted border-slate-500" /><div className="font-semibold mt-0.5">শিক্ষার্থী / অভিভাবক</div></div>
            {isBlank ? (
              <div className="text-[8.5px] font-semibold px-3 py-0.5 rounded-full border border-dashed border-slate-400 text-slate-500">
                প্রতিষ্ঠানের সিল
              </div>
            ) : (
              <div className="text-[9.5px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-600 text-emerald-700">
                {totals.dueAmount === 0 ? 'PAID IN FULL' : 'PARTIAL PAID'}
              </div>
            )}
            <div className="text-center w-40"><div className="h-3.5 border-b border-dotted border-slate-500" /><div className="font-semibold mt-0.5">{data.receiverName || 'আদায়কারী'}</div></div>
          </footer>
        </div>
      );
    }

    /* ----------------------------------------------------------------------- */
    /* DESIGN 2: BANK CHALAN BOOKLET (Left Spine + Right Teller Summary Box)   */
    /* ----------------------------------------------------------------------- */
    if (design === 'bank-booklet') {
      return (
        <div className="flex-1 min-h-0 flex bg-white border-2 border-[#0B162C] rounded-xs overflow-hidden relative">
          {/* Left Vertical Navy Stub */}
          <div className="w-10 shrink-0 bg-[#0B162C] text-white flex flex-col items-center justify-between py-3">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
            <div
              className="text-[10px] font-extrabold tracking-[0.22em] text-[#F59E0B] uppercase whitespace-nowrap"
              style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
            >
              {shortTag} · FEE CHALAN
            </div>
            <span className="text-[8px] font-mono-num text-slate-300">A4</span>
          </div>

          <div className="flex-1 flex flex-col justify-between relative">
            <ReceiptWatermark logoDataUrl={data.logoDataUrl} color="#1E3A8A" />

            <header className="relative z-10 px-4 py-2 bg-[#EFF6FF] border-b-2 border-[#1E3A8A] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-md bg-white border border-[#1E3A8A] p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
                  {data.logoDataUrl ? (
                    <img src={data.logoDataUrl} alt={data.institutionName} className="w-full h-full object-contain" />
                  ) : (
                    <DefaultCrest color="#1E3A8A" className="w-9 h-9" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-[17px] font-extrabold text-[#0B162C] truncate">
                    {data.institutionName || 'শিক্ষা প্রতিষ্ঠানের নাম'}
                  </h2>
                  <p className="text-[10px] text-slate-600 truncate">
                    {data.institutionAddress}
                    {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0 text-[10px]">
                <div className="px-2.5 py-0.5 bg-[#1E3A8A] text-white font-bold rounded-xs">{copyTitle}</div>
                <div className="font-mono-num font-bold text-[#0B162C] mt-1 flex items-center justify-end gap-1">
                  <span>No:</span>
                  {renderVal(data.receiptNo, 'w-16')}
                  <span>·</span>
                  {renderVal(formattedDate, 'w-16')}
                </div>
              </div>
            </header>

            <div className="relative z-10 px-4 py-1.5 grid grid-cols-12 gap-2 text-[10.5px] border-b border-slate-200 bg-white/80">
              <div className="col-span-5 flex items-center gap-1 min-w-0">শিক্ষার্থী: <span className="flex-1 truncate">{renderVal(data.studentName, 'w-full')}</span></div>
              <div className="col-span-3 flex items-center gap-1 min-w-0">পিতা: <span className="flex-1 truncate">{renderVal(data.fatherName, 'w-full')}</span></div>
              <div className="col-span-2 flex items-center gap-1">শ্রেণি: {renderVal(data.className, 'w-10')}</div>
              <div className="col-span-2 flex items-center justify-end gap-1">রোল: <span className="font-mono-num">{renderVal(data.rollNo, 'w-8')}</span></div>
            </div>

            {/* Split Particulars Table + Right Teller Summary Panel */}
            <div className="relative z-10 px-4 py-1.5 flex-1 grid grid-cols-12 gap-3 items-stretch">
              <div className="col-span-8">
                <table className="w-full text-[10.5px] border-collapse">
                  <thead>
                    <tr className="bg-[#0B162C] text-white">
                      <th className="py-1 px-2 text-center w-8 border border-[#0B162C]">#</th>
                      <th className="py-1 px-2 text-left border border-[#0B162C]">ফিসের খাত</th>
                      <th className="py-1 px-2 text-right w-24 border border-[#0B162C]">পরিমাণ (৳)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tableRows.map((item, idx) => (
                      <tr key={item ? item.id : `blank-${idx}`}>
                        <td className="py-[5px] px-2 text-center font-mono-num border border-slate-300">{idx + 1}</td>
                        <td className="py-[5px] px-2 border border-slate-300">
                          {item && item.label.trim() ? item.label : '\u00A0'}
                        </td>
                        <td className="py-[5px] px-2 text-right font-mono-num font-semibold border border-slate-300">
                          {isBlank ? '\u00A0' : item ? formatTaka(item.amount) : '\u00A0'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="col-span-4 rounded-xs border border-[#1E3A8A] bg-[#EFF6FF]/75 p-2 flex flex-col justify-between text-[10px]">
                <div className="font-extrabold text-[#1E3A8A] border-b border-[#1E3A8A]/30 pb-1 text-center uppercase">
                  TELLER SUMMARY
                </div>
                {isBlank ? (
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-end"><span>মোট ফি:</span><DottedBlank widthClass="w-16" /></div>
                    <div className="flex justify-between items-end text-slate-600"><span>ছাড়:</span><DottedBlank widthClass="w-16" /></div>
                    <div className="flex justify-between items-end border-t border-slate-300 pt-1"><span>নীট বিল:</span><DottedBlank widthClass="w-16" /></div>
                    <div className="flex justify-between items-end text-emerald-800 font-bold"><span>পরিশোধ:</span><DottedBlank widthClass="w-16" /></div>
                    <div className="flex justify-between items-end text-rose-700 font-bold"><span>বকেয়া:</span><DottedBlank widthClass="w-16" /></div>
                  </div>
                ) : (
                  <div className="space-y-1 font-mono-num">
                    <div className="flex justify-between"><span>মোট ফি:</span><strong>{formatTaka(totals.subtotal)}</strong></div>
                    <div className="flex justify-between text-slate-600"><span>ছাড়:</span><strong>{formatTaka(totals.discount)}</strong></div>
                    <div className="flex justify-between border-t border-slate-300 pt-1"><span>নীট বিল:</span><strong>{formatTaka(totals.grandTotal)}</strong></div>
                    <div className="flex justify-between text-emerald-800 font-bold"><span>পরিশোধ:</span><strong>{formatTaka(totals.paidAmount)}</strong></div>
                    {totals.dueAmount > 0 && (
                      <div className="flex justify-between text-rose-700 font-bold"><span>বকেয়া:</span><strong>{formatTaka(totals.dueAmount)}</strong></div>
                    )}
                  </div>
                )}
                <div className="text-[8.5px] text-center font-bold bg-[#1E3A8A] text-white py-0.5 rounded-xs truncate px-1">
                  {data.paymentMethod || 'নগদ / বিকাশ / ব্যাংক'}
                </div>
              </div>
            </div>

            <footer className="relative z-10 px-4 py-1.5 flex items-end justify-between gap-4 text-[9.5px] bg-slate-50 border-t border-slate-200">
              {isBlank ? (
                <div className="flex-1 flex items-end gap-1 min-w-0">
                  <span className="shrink-0">কথায়:</span>
                  <span className="flex-1 border-b border-dotted border-slate-500 h-3" />
                </div>
              ) : (
                <div className="truncate max-w-[45%]">কথায়: <strong>{amountToWords(totals.paidAmount)} মাত্র</strong></div>
              )}
              <div className="flex items-end gap-6 shrink-0">
                <div className="text-center w-28"><div className="border-b border-dotted border-slate-500 h-3.5" /><span className="font-semibold">জমাদানকারী</span></div>
                <div className="text-center w-32"><div className="border-b border-dotted border-slate-500 h-3.5" /><span className="font-semibold">{data.receiverName || 'ক্যাশিয়ার / সিল'}</span></div>
              </div>
            </footer>
          </div>
        </div>
      );
    }

    /* ----------------------------------------------------------------------- */
    /* DESIGN 3: EMERALD MADRASAH (Ornate Double Frame + Circular Stamp Seal)  */
    /* ----------------------------------------------------------------------- */
    if (design === 'emerald-madrasah') {
      return (
        <div className="flex-1 min-h-0 flex flex-col justify-between bg-white border-4 border-double border-[#065F46] p-3 relative overflow-hidden">
          <ReceiptWatermark logoDataUrl={data.logoDataUrl} color="#065F46" />

          {/* Corner Brackets SVG */}
          <svg viewBox="0 0 32 32" className="w-5 h-5 absolute top-1 left-1 text-[#065F46]" aria-hidden="true">
            <path d="M2 30 V4 H30" fill="none" stroke="currentColor" strokeWidth="2.5" />
          </svg>
          <svg viewBox="0 0 32 32" className="w-5 h-5 absolute top-1 right-1 text-[#065F46]" style={{ transform: 'scaleX(-1)' }} aria-hidden="true">
            <path d="M2 30 V4 H30" fill="none" stroke="currentColor" strokeWidth="2.5" />
          </svg>

          <header className="relative z-10 flex items-center justify-between gap-3 pb-1.5 border-b-2 border-[#065F46]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full border-2 border-[#065F46] bg-[#ECFDF5] p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
                {data.logoDataUrl ? (
                  <img src={data.logoDataUrl} alt={data.institutionName} className="w-full h-full object-contain" />
                ) : (
                  <DefaultCrest color="#065F46" className="w-9 h-9" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-[9px] font-bold text-[#059669]">বিসমিল্লাহির রাহমানির রাহিম · বেতন ও ফি আদায় রশিদ</div>
                <h2 className="font-cv-serif text-[18px] font-extrabold text-[#064E3B] truncate">
                  {data.institutionName || 'শিক্ষা প্রতিষ্ঠানের নাম'}
                </h2>
                <p className="text-[10px] text-slate-600 truncate">
                  {data.institutionAddress}
                  {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="px-2.5 py-0.5 rounded-xs bg-[#064E3B] text-white text-[9.5px] font-bold">{copyTitle}</span>
              <div className="text-[10px] font-mono-num font-bold text-[#064E3B] mt-1 flex items-center justify-end gap-1">
                <span>নং:</span>{renderVal(data.receiptNo, 'w-16')}<span>· তাং:</span>{renderVal(formattedDate, 'w-16')}
              </div>
            </div>
          </header>

          <div className="relative z-10 py-1.5 grid grid-cols-12 gap-2 text-[10.5px] bg-[#ECFDF5]/60 px-2.5 border-b border-[#10B981]/40">
            <div className="col-span-4 flex items-center gap-1">শিক্ষার্থী: <span className="flex-1 truncate">{renderVal(data.studentName, 'w-full')}</span></div>
            <div className="col-span-3 flex items-center gap-1">পিতা: <span className="flex-1 truncate">{renderVal(data.fatherName, 'w-full')}</span></div>
            <div className="col-span-2 flex items-center gap-1">শ্রেণি: {renderVal(data.className, 'w-10')}</div>
            <div className="col-span-1 flex items-center gap-1">রোল: <span className="font-mono-num">{renderVal(data.rollNo, 'w-6')}</span></div>
            <div className="col-span-2 flex items-center justify-end gap-1">মাস: {renderVal(data.academicMonth, 'w-14')}</div>
          </div>

          <div className="relative z-10 py-1 flex-1 flex flex-col justify-between">
            <table className="w-full text-[10.5px] border-collapse">
              <thead>
                <tr className="bg-[#064E3B] text-white">
                  <th className="py-1 px-2 text-center w-10 border border-[#064E3B]">ক্রম</th>
                  <th className="py-1 px-2 text-left border border-[#064E3B]">ফি / আদায়ের বিবরণ</th>
                  <th className="py-1 px-2 text-right w-28 border border-[#064E3B]">টাকা</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((item, idx) => (
                  <tr key={item ? item.id : `blank-${idx}`}>
                    <td className="py-[5px] px-2 text-center font-mono-num border border-[#10B981]/50">{idx + 1}</td>
                    <td className="py-[5px] px-2 border border-[#10B981]/50">
                      {item && item.label.trim() ? item.label : '\u00A0'}
                    </td>
                    <td className="py-[5px] px-2 text-right font-mono-num font-bold border border-[#10B981]/50">
                      {isBlank ? '\u00A0' : item ? formatTaka(item.amount) : '\u00A0'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex items-end justify-between gap-4 text-[10.5px] pt-1 border-t border-[#10B981]/40">
              {isBlank ? (
                <>
                  <span className="flex-1 flex items-end gap-1 min-w-0">
                    <span className="shrink-0">কথায়:</span>
                    <span className="flex-1 border-b border-dotted border-slate-500 h-3" />
                  </span>
                  <span className="font-bold text-[#064E3B] flex items-end gap-2 shrink-0 text-[10px]">
                    <span className="flex items-end gap-1">সর্বমোট: <DottedBlank widthClass="w-14" /></span>
                    <span className="flex items-end gap-1">জমা: <DottedBlank widthClass="w-14" /></span>
                    <span className="flex items-end gap-1">বকেয়া: <DottedBlank widthClass="w-12" /></span>
                  </span>
                </>
              ) : (
                <>
                  <span>কথায়: <strong>{amountToWords(totals.paidAmount)} মাত্র</strong></span>
                  <span className="font-mono-num font-extrabold text-[#064E3B]">
                    সর্বমোট: {formatTaka(totals.grandTotal)} · জমা: {formatTaka(totals.paidAmount)}
                    {totals.dueAmount > 0 ? ` · বকেয়া: ${formatTaka(totals.dueAmount)}` : ''}
                  </span>
                </>
              )}
            </div>
          </div>

          <footer className="relative z-10 flex items-center justify-between pt-1 border-t border-dashed border-[#065F46] text-[9.5px]">
            <div className="text-center w-36"><div className="h-3.5 border-b border-dotted border-slate-500" /><div className="font-semibold">শিক্ষার্থী / অভিভাবক</div></div>
            <div className="w-14 h-8 rounded-full border border-dashed border-[#065F46] flex items-center justify-center text-[8px] font-bold text-[#065F46]">সিলমোহর</div>
            <div className="text-center w-36"><div className="h-3.5 border-b border-dotted border-slate-500" /><div className="font-semibold">{data.receiverName || 'মুহতামিম / আদায়কারী'}</div></div>
          </footer>
        </div>
      );
    }

    /* ----------------------------------------------------------------------- */
    /* DESIGN 4: BURGUNDY PRESTIGE (Diagonal Ribbon Header + Card Callout)     */
    /* ----------------------------------------------------------------------- */
    if (design === 'burgundy-prestige') {
      return (
        <div className="flex-1 min-h-0 flex flex-col justify-between bg-white border-2 border-[#881337] rounded-sm overflow-hidden relative">
          <ReceiptWatermark logoDataUrl={data.logoDataUrl} color="#881337" />

          <header className="relative px-5 py-2.5 bg-[#881337] text-white flex items-center justify-between gap-3 overflow-hidden">
            <svg viewBox="0 0 600 90" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
              <polygon points="440,0 600,0 600,90 380,90" fill="#4C0519" opacity="0.65" />
            </svg>
            <div className="relative z-10 flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-md bg-white p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
                {data.logoDataUrl ? (
                  <img src={data.logoDataUrl} alt={data.institutionName} className="w-full h-full object-contain" />
                ) : (
                  <DefaultCrest color="#881337" className="w-9 h-9" />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="font-cv-serif text-[18px] font-extrabold truncate">{data.institutionName || 'কলেজ / প্রতিষ্ঠানের নাম'}</h2>
                <p className="text-[10px] text-rose-100 truncate">
                  {data.institutionAddress}
                  {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
                </p>
              </div>
            </div>
            <div className="relative z-10 text-right shrink-0">
              <span className="px-2.5 py-0.5 rounded-xs bg-amber-300 text-[#4C0519] text-[9.5px] font-extrabold">{copyTitle}</span>
              <div className="text-[10px] font-mono-num font-bold mt-1">
                #{data.receiptNo.trim() || '............'} · {formattedDate || '....../....../......'}
              </div>
            </div>
          </header>

          {/* Meta Pill Strip */}
          <div className="relative z-10 px-5 py-1 grid grid-cols-12 gap-2 bg-[#FFF1F2] border-b border-rose-200 text-[10.5px]">
            <span className="col-span-5 flex items-center gap-1 min-w-0">শিক্ষার্থী: <span className="flex-1 truncate">{renderVal(data.studentName, 'w-full')}</span></span>
            <span className="col-span-3 flex items-center gap-1 min-w-0">শ্রেণি: <span className="flex-1 truncate">{renderVal(data.className, 'w-full')}</span></span>
            <span className="col-span-2 flex items-center gap-1">রোল: <span className="font-mono-num">{renderVal(data.rollNo, 'w-10')}</span></span>
            <span className="col-span-2 flex items-center justify-end gap-1">মাস: {renderVal(data.academicMonth, 'w-14')}</span>
          </div>

          <div className="relative z-10 px-5 py-1.5 flex-1 flex flex-col justify-between">
            <table className="w-full text-[10.5px] border-collapse">
              <thead>
                <tr className="border-b-2 border-[#881337] text-[#881337]">
                  <th className="py-1 text-left w-8">নং</th>
                  <th className="py-1 text-left">বিবরণ (Particulars)</th>
                  <th className="py-1 text-right w-28">টাকা (৳)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-100">
                {tableRows.map((item, idx) => (
                  <tr key={item ? item.id : `blank-${idx}`}>
                    <td className="py-[5px] font-mono-num text-slate-500">{idx + 1}</td>
                    <td className="py-[5px] font-medium text-slate-900">
                      {item && item.label.trim() ? item.label : '\u00A0'}
                    </td>
                    <td className="py-[5px] text-right font-mono-num font-bold text-slate-900">
                      {isBlank ? '\u00A0' : item ? formatTaka(item.amount) : '\u00A0'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex items-end justify-between gap-4 pt-1 border-t-2 border-[#881337]/30 text-[10.5px]">
              {isBlank ? (
                <>
                  <div className="flex-1 flex items-end gap-1 min-w-0">
                    <span className="shrink-0">কথায়:</span>
                    <span className="flex-1 border-b border-dotted border-slate-500 h-3" />
                  </div>
                  <div className="px-2.5 py-1 rounded-xs border border-[#881337] bg-white text-[#881337] font-bold flex items-end gap-2.5 text-[10px] shrink-0">
                    <span className="flex items-end gap-1">সর্বমোট: <DottedBlank widthClass="w-14" /></span>
                    <span className="flex items-end gap-1">জমা: <DottedBlank widthClass="w-14" /></span>
                    <span className="flex items-end gap-1">বকেয়া: <DottedBlank widthClass="w-12" /></span>
                  </div>
                </>
              ) : (
                <>
                  <div className="truncate">কথায়: <strong>{amountToWords(totals.paidAmount)} মাত্র</strong></div>
                  <div className="px-3 py-1 rounded-xs bg-[#881337] text-white font-mono-num font-extrabold whitespace-nowrap">
                    মোট পরিশোধ: {formatTaka(totals.paidAmount)}
                    {totals.dueAmount > 0 ? ` (বকেয়া ${formatTaka(totals.dueAmount)})` : ''}
                  </div>
                </>
              )}
            </div>
          </div>

          <footer className="relative z-10 px-5 py-1.5 flex items-end justify-between text-[9.5px] bg-rose-50/50 border-t border-rose-200">
            <div className="w-40 text-center"><div className="h-3.5 border-b border-dotted border-slate-500" /><span>শিক্ষার্থীর স্বাক্ষর</span></div>
            <div className="font-bold text-[#881337]">{data.paymentMethod || 'নগদ / ব্যাংক / মোবাইল ব্যাংকিং'}</div>
            <div className="w-40 text-center"><div className="h-3.5 border-b border-dotted border-slate-500" /><span>{data.receiverName || 'হিসাবরক্ষক'}</span></div>
          </footer>
        </div>
      );
    }

    /* ----------------------------------------------------------------------- */
    /* DESIGN 5: SLATE MINIMAL (High-Contrast Monochrome Laser + Barcode)      */
    /* ----------------------------------------------------------------------- */
    return (
      <div className="flex-1 min-h-0 flex flex-col justify-between bg-white border-y-4 border-x border-[#0F172A] px-5 py-2.5 relative overflow-hidden">
        <ReceiptWatermark logoDataUrl={data.logoDataUrl} color="#0F172A" />

        <header className="relative z-10 flex items-center justify-between gap-3 pb-1.5 border-b-2 border-[#0F172A]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xs border-2 border-[#0F172A] p-0.5 shrink-0 flex items-center justify-center overflow-hidden bg-white">
              {data.logoDataUrl ? (
                <img src={data.logoDataUrl} alt={data.institutionName} className="w-full h-full object-contain" />
              ) : (
                <DefaultCrest color="#0F172A" className="w-9 h-9" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-[18px] font-black tracking-tight text-[#0F172A] truncate">
                {data.institutionName || 'প্রতিষ্ঠানের নাম'}
              </h2>
              <p className="text-[10px] text-slate-600 truncate">
                {data.institutionAddress}
                {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-end gap-[1.5px] h-7" aria-hidden="true">
              {[2,1,3,1,2,3,1,2,1,3,2,1,2].map((w, i) => (
                <span key={i} className="bg-slate-900 h-full inline-block" style={{ width: `${w}px` }} />
              ))}
            </div>
            <div className="text-right">
              <div className="px-2 py-0.5 bg-[#0F172A] text-white text-[9px] font-bold uppercase">{copyTitle}</div>
              <div className="text-[10px] font-mono-num font-bold mt-0.5">
                {data.receiptNo.trim() || 'নং: ............'}
              </div>
            </div>
          </div>
        </header>

        <div className="relative z-10 py-1.5 grid grid-cols-12 gap-2 text-[10.5px] border-b border-slate-300">
          <span className="col-span-4 flex items-center gap-1 min-w-0">নাম: <span className="flex-1 truncate">{renderVal(data.studentName, 'w-full')}</span></span>
          <span className="col-span-3 flex items-center gap-1 min-w-0">পিতা: <span className="flex-1 truncate">{renderVal(data.fatherName, 'w-full')}</span></span>
          <span className="col-span-2 flex items-center gap-1">শ্রেণি: {renderVal(data.className, 'w-10')}</span>
          <span className="col-span-1 flex items-center gap-1">রোল: <span className="font-mono-num">{renderVal(data.rollNo, 'w-6')}</span></span>
          <span className="col-span-2 flex items-center justify-end gap-1">তাং: <span className="font-mono-num">{renderVal(formattedDate, 'w-14')}</span></span>
        </div>

        <div className="relative z-10 py-1 flex-1 flex flex-col justify-between">
          <table className="w-full text-[10.5px] border-collapse">
            <thead>
              <tr className="bg-slate-100 text-[#0F172A] border-y border-[#0F172A]">
                <th className="py-1 px-2 text-left w-10">নং</th>
                <th className="py-1 px-2 text-left">বিবরণ</th>
                <th className="py-1 px-2 text-right w-28">টাকা (৳)</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((item, idx) => (
                <tr key={item ? item.id : `blank-${idx}`} className="border-b border-slate-200">
                  <td className="py-[5px] px-2 font-mono-num">{idx + 1}</td>
                  <td className="py-[5px] px-2">
                    {item && item.label.trim() ? item.label : '\u00A0'}
                  </td>
                  <td className="py-[5px] px-2 text-right font-mono-num font-bold">
                    {isBlank ? '\u00A0' : item ? formatTaka(item.amount) : '\u00A0'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex items-end justify-between gap-4 text-[10.5px] pt-1 border-t border-[#0F172A]">
            {isBlank ? (
              <>
                <span className="flex-1 flex items-end gap-1 min-w-0">
                  <span className="shrink-0">কথায়:</span>
                  <span className="flex-1 border-b border-dotted border-slate-500 h-3" />
                </span>
                <span className="font-black flex items-end gap-2.5 text-[10px] shrink-0">
                  <span className="flex items-end gap-1">মোট: <DottedBlank widthClass="w-14" /></span>
                  <span className="flex items-end gap-1">জমা: <DottedBlank widthClass="w-14" /></span>
                  <span className="flex items-end gap-1">বকেয়া: <DottedBlank widthClass="w-12" /></span>
                </span>
              </>
            ) : (
              <>
                <span className="truncate">কথায়: <strong>{amountToWords(totals.paidAmount)} মাত্র</strong></span>
                <span className="font-mono-num font-black">
                  মোট: {formatTaka(totals.grandTotal)} | জমা: {formatTaka(totals.paidAmount)}
                  {totals.dueAmount > 0 ? ` | বকেয়া: ${formatTaka(totals.dueAmount)}` : ''}
                </span>
              </>
            )}
          </div>
        </div>

        <footer className="relative z-10 flex items-end justify-between pt-1.5 text-[9.5px]">
          <div className="w-36 text-center"><div className="h-3.5 border-b border-slate-500" /><span>শিক্ষার্থীর স্বাক্ষর</span></div>
          <span className="font-mono-num font-bold uppercase text-slate-600">
            {data.academicMonth || 'মাস: ............'} · {data.paymentMethod || 'নগদ / ব্যাংক'}
          </span>
          <div className="w-36 text-center"><div className="h-3.5 border-b border-slate-500" /><span>{data.receiverName || 'আদায়কারী'}</span></div>
        </footer>
      </div>
    );
  };

  return (
    <div
      data-testid="fee-receipt-document-sheet"
      data-design={design}
      data-blank={isBlank ? 'true' : 'false'}
      className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none flex flex-col justify-between ${
        isPrintMode ? '' : 'shadow-xl border border-slate-300'
      }`}
      style={{ padding: '8mm' }}
    >
      {renderCopy('অফিস কপি · OFFICE COPY', 'OFFICE COPY')}

      <div className="my-2 flex items-center gap-2 text-[9px] text-slate-400 shrink-0">
        <div className="flex-1 border-t-2 border-dashed border-slate-400" />
        <span className="font-mono-num tracking-widest uppercase">✂ কেটে আলাদা করুন / CUT HERE</span>
        <div className="flex-1 border-t-2 border-dashed border-slate-400" />
      </div>

      {renderCopy('শিক্ষার্থী কপি · STUDENT COPY', 'STUDENT COPY')}
    </div>
  );
};
