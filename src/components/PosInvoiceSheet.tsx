import React from 'react';
import { PosInvoice, ShopProfile } from '../types';
import { amountToWords, formatDisplayDate, formatTaka } from '../utils/documentLogic';

interface PosInvoiceSheetProps {
  invoice: PosInvoice;
  shop: ShopProfile;
  isPrintMode?: boolean;
  fluidPreview?: boolean;
}

export const PosInvoiceSheet: React.FC<PosInvoiceSheetProps> = ({
  invoice,
  shop,
  isPrintMode = false,
  fluidPreview = false,
}) => {
  const activeItems = invoice.items.filter((i) => i.name.trim().length > 0);

  return (
    <div
      className={`${
        fluidPreview
          ? 'w-full max-w-[794px] bg-white text-slate-900 mx-auto rounded-lg shadow-md border border-slate-200 p-5 sm:p-8'
          : `a4-sheet bg-white text-slate-900 mx-auto ${
              isPrintMode ? 'print-page' : 'shadow-lg border border-slate-200'
            }`
      }`}
      style={fluidPreview ? undefined : { padding: '14mm 15mm' }}
    >
      {/* Top Header */}
      <div className="flex items-start justify-between gap-6 border-b-2 border-[#0B162C] pb-5">
        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold text-[#0B162C] tracking-tight">
            {shop.name || 'Hemal Online Service'}
          </h2>
          {shop.tagline && <p className="text-xs font-semibold text-[#1E3A8A]">{shop.tagline}</p>}
          <p className="text-xs text-slate-600">{shop.address}</p>
          <p className="text-xs text-slate-600 font-mono-num">
            মোবাইল: {shop.phone}
            {shop.email ? ` · ইমেইল: ${shop.email}` : ''}
          </p>
        </div>

        <div className="text-right space-y-1 shrink-0">
          <div className="inline-block px-3 py-1 rounded bg-[#0B162C] text-[#E8C87A] text-xs font-extrabold tracking-widest uppercase">
            SALES INVOICE
          </div>
          <div className="text-sm font-bold font-mono-num text-[#1E3A8A] pt-1">
            #{invoice.invoiceNo}
          </div>
          <div className="text-xs text-slate-600 font-mono-num">
            তারিখ: {formatDisplayDate(invoice.date)}
          </div>
          <div className="text-xs font-semibold text-slate-700">
            পেমেন্ট: {invoice.paymentMethod}
          </div>
        </div>
      </div>

      {/* Customer & Payment Status */}
      <div className="grid grid-cols-2 gap-6 py-4 my-4 bg-slate-50 border border-slate-200 rounded-lg px-4 text-xs">
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            গ্রাহকের বিবরণ (Bill To)
          </div>
          <div className="text-sm font-bold text-slate-900">{invoice.customerName || '—'}</div>
          <div className="font-mono-num text-slate-700">মোবাইল: {invoice.customerPhone || '—'}</div>
          <div className="text-slate-600">ঠিকানা: {invoice.customerAddress || '—'}</div>
        </div>
        <div className="text-right space-y-1 flex flex-col justify-center">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            পেমেন্ট অবস্থা
          </div>
          <div
            className={`text-base font-extrabold ${
              invoice.dueAmount > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {invoice.paymentStatus === 'paid'
              ? 'সম্পূর্ণ পরিশোধিত (PAID)'
              : invoice.paymentStatus === 'partial'
              ? 'আংশিক পরিশোধিত (PARTIAL)'
              : 'বকেয়া (DUE)'}
          </div>
          {invoice.dueAmount > 0 && (
            <div className="text-xs font-bold font-mono-num text-rose-700">
              বকেয়া: {formatTaka(invoice.dueAmount)}
            </div>
          )}
        </div>
      </div>

      {/* Line Items Table */}
      <table className="w-full border-collapse text-xs mt-2">
        <thead>
          <tr className="bg-[#1E3A8A] text-white">
            <th className="py-2.5 px-3 text-left font-bold w-12">নং</th>
            <th className="py-2.5 px-3 text-left font-bold">পণ্য / সেবার বিবরণ</th>
            <th className="py-2.5 px-3 text-right font-bold w-20">পরিমাণ</th>
            <th className="py-2.5 px-3 text-right font-bold w-28">দর</th>
            <th className="py-2.5 px-3 text-right font-bold w-32">মোট</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 border border-slate-200">
          {activeItems.length === 0 ? (
            <tr>
              <td colSpan={5} className="py-6 text-center text-slate-400">
                কোনো পণ্য বা সেবা যুক্ত করা হয়নি
              </td>
            </tr>
          ) : (
            activeItems.map((item, idx) => (
              <tr key={item.id} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                <td className="py-2.5 px-3 font-mono-num text-slate-500">
                  {String(idx + 1).padStart(2, '0')}
                </td>
                <td className="py-2.5 px-3 font-semibold text-slate-900">{item.name}</td>
                <td className="py-2.5 px-3 text-right font-mono-num">{item.qty}</td>
                <td className="py-2.5 px-3 text-right font-mono-num">
                  {formatTaka(item.unitPrice)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono-num font-bold">
                  {formatTaka(item.total)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* Summary & Amount in Words */}
      <div className="grid grid-cols-12 gap-6 mt-6 items-start">
        <div className="col-span-7 space-y-3 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="font-bold text-slate-700 mb-1">কথায় (In Words):</div>
            <div className="font-semibold text-slate-900">
              {amountToWords(invoice.grandTotal)}
            </div>
          </div>
          {invoice.note && (
            <div className="p-3 rounded-lg border border-slate-200 text-slate-600">
              <span className="font-bold text-slate-800">বিশেষ নোট: </span>
              {invoice.note}
            </div>
          )}
        </div>

        <div className="col-span-5 border border-slate-200 rounded-lg bg-slate-50 p-4 space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-600">উপ-মোট (Subtotal):</span>
            <span className="font-mono-num font-semibold">{formatTaka(invoice.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">ছাড় (Discount):</span>
            <span className="font-mono-num font-semibold text-rose-700">
              -{formatTaka(invoice.discount)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">ভ্যাট / ট্যাক্স ({invoice.taxPercent}%):</span>
            <span className="font-mono-num font-semibold">{formatTaka(invoice.taxAmount)}</span>
          </div>
          <div className="border-t border-slate-300 pt-2 flex justify-between text-sm font-extrabold text-[#1E3A8A]">
            <span>সর্বমোট বিল:</span>
            <span className="font-mono-num">{formatTaka(invoice.grandTotal)}</span>
          </div>
          <div className="flex justify-between font-semibold text-emerald-700">
            <span>পরিশোধিত:</span>
            <span className="font-mono-num">{formatTaka(invoice.paidAmount)}</span>
          </div>
          <div className="flex justify-between font-bold text-rose-700">
            <span>বকেয়া:</span>
            <span className="font-mono-num">{formatTaka(invoice.dueAmount)}</span>
          </div>
        </div>
      </div>

      {/* Signature & Footer */}
      <div className="mt-14 pt-4 border-t border-slate-200 flex items-end justify-between text-xs text-slate-600">
        <div>{shop.footerNote || 'ধন্যবাদ! আবার আসবেন।'}</div>
        <div className="text-center">
          <div className="w-40 border-t border-slate-400 pt-1 font-semibold text-slate-800">
            বিক্রেতা / অনুমোদিত স্বাক্ষর
          </div>
        </div>
      </div>
    </div>
  );
};
