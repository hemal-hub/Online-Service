import React from 'react';
import { PremiumVoucher, ShopProfile } from '../types';
import {
  amountToWords,
  formatDisplayDate,
  formatTaka,
  getLocalIsoDate,
} from '../utils/documentLogic';
import { Scissors } from 'lucide-react';

interface PremiumVoucherSheetProps {
  voucher: PremiumVoucher;
  shop: ShopProfile;
  isPrintMode?: boolean;
}

const THEME_STYLES = {
  executive: {
    headerBg: 'bg-[#0F2442] text-white',
    headerAccentRule: 'bg-[#C89B3C]',
    headerMuted: 'text-slate-300',
    accentBorder: 'border-[#1E3A8A]',
    accentText: 'text-[#0F2442]',
    tableHead: 'bg-[#F1F5F9] text-[#0F172A]',
    totalBg: 'bg-[#0F2442] text-white',
    copyTag: 'border border-[#C89B3C]/70 text-[#F3D78B]',
  },
  classic: {
    headerBg: 'bg-white text-[#0F172A] border-b-2 border-[#0F172A]',
    headerAccentRule: 'bg-slate-900',
    headerMuted: 'text-slate-600',
    accentBorder: 'border-[#0F172A]',
    accentText: 'text-[#0F172A]',
    tableHead: 'bg-[#F8FAFC] text-[#0F172A]',
    totalBg: 'bg-[#1E293B] text-white',
    copyTag: 'border border-[#0F172A] text-[#0F172A]',
  },
  minimal: {
    headerBg: 'bg-[#F8FAFC] text-[#0F172A] border-b border-slate-300',
    headerAccentRule: 'bg-slate-400',
    headerMuted: 'text-slate-500',
    accentBorder: 'border-slate-800',
    accentText: 'text-slate-900',
    tableHead: 'bg-white text-slate-700',
    totalBg: 'bg-slate-900 text-white',
    copyTag: 'border border-slate-400 text-slate-700',
  },
};

export const PremiumVoucherSheet: React.FC<PremiumVoucherSheetProps> = ({
  voucher,
  shop,
  isPrintMode = false,
}) => {
  const styles = THEME_STYLES[voucher.theme] || THEME_STYLES.executive;
  const isDual = voucher.layoutMode === 'dual';
  const validItems = voucher.items.filter((item) => item.name.trim().length > 0);
  const displayItems =
    validItems.length > 0
      ? validItems
      : [{ id: 'empty', name: 'পণ্য বা সেবার বিবরণ', qty: 1, unitPrice: 0, total: 0 }];

  // Always guarantee an automatic date even if date field is cleared
  const resolvedDate = formatDisplayDate(voucher.date || getLocalIsoDate());
  const paidAmount =
    typeof voucher.paidAmount === 'number' && Number.isFinite(voucher.paidAmount)
      ? Math.min(voucher.grandTotal, Math.max(0, voucher.paidAmount))
      : voucher.grandTotal;
  const dueAmount =
    typeof voucher.dueAmount === 'number' && Number.isFinite(voucher.dueAmount)
      ? Math.max(0, voucher.dueAmount)
      : Math.max(0, Math.round((voucher.grandTotal - paidAmount) * 100) / 100);

  const statusText =
    dueAmount <= 0
      ? `পরিশোধিত (${voucher.paymentMethod})`
      : paidAmount > 0
      ? `আংশিক পরিশোধিত (${voucher.paymentMethod})`
      : `বকেয়া (${voucher.paymentMethod})`;

  const statusColorClass =
    dueAmount <= 0
      ? 'text-emerald-700'
      : paidAmount > 0
      ? 'text-amber-700'
      : 'text-rose-700';

  const renderSingleCopy = (copyLabel: string, landscapeHalf: boolean) => {
    const minRows = landscapeHalf ? 5 : 8;
    const fillerCount = Math.max(0, minRows - displayItems.length);

    return (
      <div
        className={`bg-white border border-slate-300 flex flex-col justify-between overflow-hidden ${
          landscapeHalf ? 'w-[136mm] h-[196mm]' : 'w-full min-h-[279mm]'
        }`}
      >
        <div>
          {/* Top Brand Header */}
          <div className={`${styles.headerBg} ${landscapeHalf ? 'px-4 py-3.5' : 'px-8 py-6'}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2
                  className={`${
                    landscapeHalf ? 'text-[16px]' : 'text-[24px]'
                  } font-bold tracking-tight leading-tight`}
                >
                  {shop.name}
                </h2>
                {shop.englishName && (
                  <p
                    className={`${
                      landscapeHalf ? 'text-[8.5px]' : 'text-[11px]'
                    } tracking-[0.12em] font-medium opacity-80 mt-0.5`}
                  >
                    {shop.englishName}
                  </p>
                )}
              </div>

              <span
                className={`${styles.copyTag} ${
                  landscapeHalf ? 'text-[8.5px] px-2 py-0.5' : 'text-xs px-3 py-1'
                } font-semibold tracking-wide shrink-0 whitespace-nowrap`}
              >
                {copyLabel}
              </span>
            </div>

            <p
              className={`${styles.headerMuted} ${
                landscapeHalf ? 'text-[9.5px] mt-1.5' : 'text-xs mt-2'
              } leading-snug`}
            >
              {shop.tagline}
            </p>
            <div
              className={`flex items-center justify-between gap-2 ${styles.headerMuted} ${
                landscapeHalf ? 'text-[9.5px] mt-1' : 'text-xs mt-1'
              }`}
            >
              <span className="truncate">
                {shop.address} · {shop.phone}
              </span>
              <span className="font-bold shrink-0 opacity-95">ক্যাশ মেমো</span>
            </div>
          </div>

          {voucher.theme === 'executive' && (
            <div className={`h-[2px] w-full ${styles.headerAccentRule}`} />
          )}

          {/* Customer & Invoice Info Strip */}
          <div
            className={`${
              landscapeHalf ? 'px-4 py-2.5 text-[10px]' : 'px-8 py-4 text-xs'
            } grid grid-cols-12 gap-2 border-b border-slate-200 bg-[#F8FAFC]`}
          >
            <div className="col-span-7 space-y-0.5">
              <div className="truncate">
                <span className="text-slate-500">গ্রাহক: </span>
                <span className="font-bold text-slate-900">
                  {voucher.customerName.trim() || 'সম্মানিত গ্রাহক'}
                </span>
              </div>
              <div className="text-slate-600 truncate">
                <span>মোবাইল: </span>
                <span className="font-mono-num font-medium text-slate-800">
                  {voucher.customerPhone.trim() || '—'}
                </span>
              </div>
              {voucher.customerAddress.trim() && (
                <div className="text-slate-600 truncate">
                  <span>ঠিকানা: </span>
                  <span>{voucher.customerAddress.trim()}</span>
                </div>
              )}
            </div>

            <div className="col-span-5 text-right space-y-0.5">
              <div>
                <span className="text-slate-500">নং: </span>
                <span className={`font-mono-num font-bold ${styles.accentText}`}>
                  {voucher.voucherNo}
                </span>
              </div>
              <div className="text-slate-700">
                <span className="text-slate-500">তারিখ: </span>
                <span
                  data-testid={landscapeHalf ? undefined : 'voucher-date-display'}
                  className="font-mono-num font-semibold text-slate-900"
                >
                  {resolvedDate}
                </span>
              </div>
              <div className="text-slate-600 truncate">
                <span>মাধ্যম: </span>
                <span className="font-medium text-slate-800">{voucher.paymentMethod}</span>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className={landscapeHalf ? 'px-4 pt-3' : 'px-8 pt-5'}>
            <table className={`w-full border-collapse ${landscapeHalf ? 'text-[10px]' : 'text-xs'}`}>
              <thead>
                <tr className={`${styles.tableHead} border-y border-slate-300 font-semibold`}>
                  <th className={`${landscapeHalf ? 'py-1.5 px-1.5 w-7' : 'py-2.5 px-3 w-10'} text-center`}>
                    নং
                  </th>
                  <th className={`${landscapeHalf ? 'py-1.5 px-1.5' : 'py-2.5 px-3'} text-left`}>
                    পণ্য / সেবার বিবরণ
                  </th>
                  <th className={`${landscapeHalf ? 'py-1.5 px-1.5 w-11' : 'py-2.5 px-3 w-16'} text-center`}>
                    পরিমাণ
                  </th>
                  <th className={`${landscapeHalf ? 'py-1.5 px-1.5 w-16' : 'py-2.5 px-3 w-24'} text-right`}>
                    দর
                  </th>
                  <th className={`${landscapeHalf ? 'py-1.5 px-1.5 w-20' : 'py-2.5 px-3 w-28'} text-right`}>
                    মোট টাকা
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {displayItems.map((item, idx) => (
                  <tr key={item.id || idx}>
                    <td
                      className={`${
                        landscapeHalf ? 'py-1.5 px-1.5' : 'py-2.5 px-3'
                      } text-center font-mono-num text-slate-500`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td
                      className={`${
                        landscapeHalf ? 'py-1.5 px-1.5' : 'py-2.5 px-3'
                      } font-medium text-slate-900`}
                    >
                      {item.name}
                    </td>
                    <td
                      className={`${
                        landscapeHalf ? 'py-1.5 px-1.5' : 'py-2.5 px-3'
                      } text-center font-mono-num text-slate-700`}
                    >
                      {item.qty}
                    </td>
                    <td
                      className={`${
                        landscapeHalf ? 'py-1.5 px-1.5' : 'py-2.5 px-3'
                      } text-right font-mono-num text-slate-700`}
                    >
                      {item.unitPrice.toFixed(2)}
                    </td>
                    <td
                      className={`${
                        landscapeHalf ? 'py-1.5 px-1.5' : 'py-2.5 px-3'
                      } text-right font-mono-num font-semibold text-slate-900`}
                    >
                      {item.total.toFixed(2)}
                    </td>
                  </tr>
                ))}
                {Array.from({ length: fillerCount }).map((_, idx) => (
                  <tr key={`filler-${idx}`}>
                    <td
                      className={`${
                        landscapeHalf ? 'py-1.5 px-1.5' : 'py-2.5 px-3'
                      } text-center text-slate-300`}
                    >
                      &nbsp;
                    </td>
                    <td className={landscapeHalf ? 'py-1.5 px-1.5' : 'py-2.5 px-3'}>&nbsp;</td>
                    <td className={landscapeHalf ? 'py-1.5 px-1.5' : 'py-2.5 px-3'}>&nbsp;</td>
                    <td className={landscapeHalf ? 'py-1.5 px-1.5' : 'py-2.5 px-3'}>&nbsp;</td>
                    <td className={landscapeHalf ? 'py-1.5 px-1.5' : 'py-2.5 px-3'}>&nbsp;</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom Totals (সর্বমোট, পরিশোধ, বকেয়া) & Signatures */}
        <div className={landscapeHalf ? 'px-4 pb-3 pt-1.5' : 'px-8 pb-7 pt-4'}>
          <div className="border-t border-slate-200 pt-2 space-y-2">
            <div className="flex items-start justify-between gap-3">
              {/* Left: In Words & Payment Status */}
              <div className="flex-1 min-w-0 space-y-1">
                <div className={`${landscapeHalf ? 'text-[9.5px]' : 'text-xs'} text-slate-700 leading-snug`}>
                  <span className="font-semibold text-slate-900">কথায়: </span>
                  <span>{amountToWords(voucher.grandTotal)}</span>
                </div>
                {voucher.note.trim() && (
                  <div className={`${landscapeHalf ? 'text-[9px]' : 'text-xs'} text-slate-600`}>
                    <span className="font-semibold text-slate-800">নোট: </span>
                    {voucher.note.trim()}
                  </div>
                )}
                <div className={`${landscapeHalf ? 'text-[9.5px]' : 'text-xs'} font-semibold ${statusColorClass}`}>
                  স্ট্যাটাস: {statusText}
                </div>
              </div>

              {/* Right: Financial Summary — সর্বমোট, পরিশোধ, বকেয়া */}
              <div className={`${landscapeHalf ? 'w-44 text-[9.5px]' : 'w-64 text-xs'} shrink-0 space-y-0.5`}>
                {voucher.discount > 0 && (
                  <>
                    <div className="flex justify-between text-slate-600 px-1.5">
                      <span>উপ-মোট</span>
                      <span className="font-mono-num font-medium text-slate-900">
                        {formatTaka(voucher.subtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600 px-1.5">
                      <span>ছাড়</span>
                      <span className="font-mono-num font-medium text-emerald-700">
                        - {formatTaka(voucher.discount)}
                      </span>
                    </div>
                  </>
                )}
                <div
                  className={`${styles.totalBg} flex justify-between items-center px-2 ${
                    landscapeHalf ? 'py-1 text-[10.5px]' : 'py-2 text-sm'
                  } font-bold`}
                >
                  <span>সর্বমোট</span>
                  <span className="font-mono-num">{formatTaka(voucher.grandTotal)}</span>
                </div>
                <div
                  className={`flex justify-between items-center px-2 ${
                    landscapeHalf ? 'py-0.5 text-[10px]' : 'py-1.5 text-xs'
                  } border-x border-b border-slate-200 bg-white`}
                >
                  <span className="font-semibold text-emerald-800">পরিশোধ</span>
                  <span className="font-mono-num font-bold text-emerald-800">
                    {formatTaka(paidAmount)}
                  </span>
                </div>
                <div
                  className={`flex justify-between items-center px-2 ${
                    landscapeHalf ? 'py-0.5 text-[10px]' : 'py-1.5 text-xs'
                  } border-x border-b border-slate-200 ${
                    dueAmount > 0 ? 'bg-rose-50 text-rose-700' : 'bg-[#F8FAFC] text-slate-700'
                  } font-bold`}
                >
                  <span>বকেয়া</span>
                  <span className="font-mono-num">{formatTaka(dueAmount)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Signatures & Shop Footer */}
          <div
            className={`${
              landscapeHalf ? 'mt-3.5 pt-2 text-[9px]' : 'mt-10 pt-3 text-[11px]'
            } border-t border-slate-200 space-y-2`}
          >
            <div className="flex items-end justify-between pt-2.5">
              <div className="text-center">
                <div className={`${landscapeHalf ? 'w-24' : 'w-28'} border-t border-slate-400 mb-1`} />
                <span className="text-slate-600">গ্রাহকের স্বাক্ষর</span>
              </div>
              <div className="text-center">
                <div className={`${landscapeHalf ? 'w-28' : 'w-32'} border-t border-slate-900 mb-1`} />
                <span className="font-semibold text-slate-900">কর্তৃপক্ষের স্বাক্ষর</span>
              </div>
            </div>
            <p className="text-slate-500 text-center leading-snug">{shop.footerNote}</p>
          </div>
        </div>
      </div>
    );
  };

  /* ---------- A4 Landscape 2-Up Side-by-Side (297mm x 210mm) ---------- */
  if (isDual) {
    return (
      <div
        data-testid={isPrintMode ? 'print-voucher-sheet' : 'preview-voucher-sheet'}
        data-orientation="landscape"
        className={`a4-sheet-landscape print-page bg-white ${
          isPrintMode ? '' : 'shadow-[0_12px_40px_rgba(15,23,42,0.14)] border border-slate-200'
        } p-[7mm] flex flex-row items-stretch justify-between`}
      >
        {/* Left Half: Customer Copy */}
        {renderSingleCopy('গ্রাহক কপি (Customer)', true)}

        {/* Center Vertical Scissor Cut Line */}
        <div className="w-[11mm] flex flex-col items-center justify-center relative select-none shrink-0">
          <div className="h-full border-l border-dashed border-slate-400" />
          <div className="absolute bg-white py-2 px-0.5 flex flex-col items-center gap-1.5 text-[8.5px] text-slate-500">
            <Scissors className="w-3 h-3 rotate-90" aria-hidden="true" />
            <span className="[writing-mode:vertical-rl] rotate-180 tracking-wide whitespace-nowrap">
              এখান থেকে কাটুন (গ্রাহক ও অফিস কপি)
            </span>
          </div>
        </div>

        {/* Right Half: Office Copy */}
        {renderSingleCopy('অফিস কপি (Office)', true)}
      </div>
    );
  }

  /* ---------- A4 Portrait Single Full-Page Copy (210mm x 297mm) ---------- */
  return (
    <div
      data-testid={isPrintMode ? 'print-voucher-sheet' : 'preview-voucher-sheet'}
      data-orientation="portrait"
      className={`a4-sheet-exact print-page bg-white ${
        isPrintMode ? '' : 'shadow-[0_12px_40px_rgba(15,23,42,0.14)] border border-slate-200'
      } p-[9mm] flex flex-col justify-between`}
    >
      {renderSingleCopy('অফিশিয়াল ক্যাশ মেমো (Original)', false)}
    </div>
  );
};
