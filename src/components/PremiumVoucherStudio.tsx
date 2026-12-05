import React, { useState } from 'react';
import {
  PaymentMethod,
  PremiumVoucher,
  ServicePreset,
  ShopProfile,
  VoucherItem,
  VoucherLayoutMode,
  VoucherTheme,
} from '../types';
import {
  formatTaka,
  generateVoucherNumber,
  getLocalIsoDate,
  recalculateVoucherPayment,
  validatePremiumVoucher,
} from '../utils/documentLogic';
import { PremiumVoucherSheet } from './PremiumVoucherSheet';
import { ProductCatalogModal } from './ProductCatalogModal';
import {
  Check,
  Download,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Settings2,
  Tag,
  Trash2,
} from 'lucide-react';

interface PremiumVoucherStudioProps {
  voucher: PremiumVoucher;
  shop: ShopProfile;
  presets: ServicePreset[];
  onChangeVoucher: (updated: PremiumVoucher) => void;
  onChangeShop: (updated: ShopProfile) => void;
  onChangePresets: (updated: ServicePreset[]) => void;
  onSaveVoucher: (voucher: PremiumVoucher) => void;
  onPrint: () => void;
  onDownloadPrintFile: () => void;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  'নগদ (Cash)',
  'বিকাশ (bKash)',
  'নগদ (Nagad)',
  'রকেট (Rocket)',
  'ব্যাংক (Bank)',
];

export const PremiumVoucherStudio: React.FC<PremiumVoucherStudioProps> = ({
  voucher,
  shop,
  presets,
  onChangeVoucher,
  onChangeShop,
  onChangePresets,
  onSaveVoucher,
  onPrint,
  onDownloadPrintFile,
}) => {
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [showShopEditor, setShowShopEditor] = useState<boolean>(false);
  const [showCatalogModal, setShowCatalogModal] = useState<boolean>(false);

  const updateItemsAndTotals = (
    nextItems: VoucherItem[],
    nextDiscount = voucher.discount,
    explicitPaidAmount?: number
  ) => {
    const calc = recalculateVoucherPayment(
      voucher.grandTotal,
      voucher.paidAmount,
      nextItems,
      nextDiscount,
      explicitPaidAmount
    );
    onChangeVoucher({
      ...voucher,
      items: nextItems,
      subtotal: calc.subtotal,
      discount: calc.discount,
      grandTotal: calc.grandTotal,
      paidAmount: calc.paidAmount,
      dueAmount: calc.dueAmount,
    });
    if (errorMsg) setErrorMsg('');
  };

  const handleField = <K extends keyof PremiumVoucher>(key: K, value: PremiumVoucher[K]) => {
    onChangeVoucher({ ...voucher, [key]: value });
    if (errorMsg) setErrorMsg('');
  };

  const handleItemChange = (index: number, field: keyof VoucherItem, raw: string) => {
    const updated = voucher.items.map((item, idx) => {
      if (idx !== index) return item;
      if (field === 'name') {
        const matched = presets.find((p) => p.name === raw);
        if (matched) {
          return {
            ...item,
            name: raw,
            unitPrice: matched.defaultPrice,
            total: Math.round(item.qty * matched.defaultPrice * 100) / 100,
          };
        }
        return { ...item, name: raw };
      }
      const num = parseFloat(raw) || 0;
      const qty = field === 'qty' ? Math.max(0, num) : item.qty;
      const unitPrice = field === 'unitPrice' ? Math.max(0, num) : item.unitPrice;
      return {
        ...item,
        qty,
        unitPrice,
        total: Math.round(qty * unitPrice * 100) / 100,
      };
    });
    updateItemsAndTotals(updated);
  };

  const handleQuickPreset = (preset: ServicePreset) => {
    const emptyIdx = voucher.items.findIndex((i) => !i.name.trim() && i.unitPrice === 0);
    if (emptyIdx !== -1) {
      const updated = voucher.items.map((item, idx) =>
        idx === emptyIdx
          ? {
              ...item,
              name: preset.name,
              qty: 1,
              unitPrice: preset.defaultPrice,
              total: preset.defaultPrice,
            }
          : item
      );
      updateItemsAndTotals(updated);
      return;
    }
    const nextItem: VoucherItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: preset.name,
      qty: 1,
      unitPrice: preset.defaultPrice,
      total: preset.defaultPrice,
    };
    updateItemsAndTotals([...voucher.items, nextItem]);
  };

  const handleAddRow = () => {
    const nextItem: VoucherItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: '',
      qty: 1,
      unitPrice: 0,
      total: 0,
    };
    updateItemsAndTotals([...voucher.items, nextItem]);
  };

  const handleRemoveRow = (index: number) => {
    if (voucher.items.length <= 1) {
      updateItemsAndTotals([{ id: 'item-1', name: '', qty: 1, unitPrice: 0, total: 0 }]);
      return;
    }
    updateItemsAndTotals(voucher.items.filter((_, idx) => idx !== index));
  };

  const handleReset = () => {
    onChangeVoucher({
      id: `pv-${Date.now()}`,
      voucherNo: generateVoucherNumber(),
      date: getLocalIsoDate(),
      customerName: '',
      customerPhone: '',
      customerAddress: '',
      paymentMethod: 'নগদ (Cash)',
      items: [{ id: 'item-1', name: '', qty: 1, unitPrice: 0, total: 0 }],
      subtotal: 0,
      discount: 0,
      grandTotal: 0,
      paidAmount: 0,
      dueAmount: 0,
      note: '',
      layoutMode: voucher.layoutMode,
      theme: voucher.theme,
      createdAt: new Date().toISOString(),
    });
    setErrorMsg('');
  };

  const handleSave = (triggerPrint: boolean) => {
    const validationErr = validatePremiumVoucher(voucher.customerName, voucher.items);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }
    const toSave: PremiumVoucher = {
      ...voucher,
      id: voucher.id || `pv-${Date.now()}`,
      date: voucher.date || getLocalIsoDate(),
      createdAt: new Date().toISOString(),
    };
    onSaveVoucher(toSave);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
    if (triggerPrint) {
      // Trigger print synchronously inside click gesture
      onPrint();
    }
  };

  return (
    <div className="no-print flex flex-col xl:flex-row min-h-[calc(100vh-64px)]">
      {/* Left Editor Panel */}
      <aside className="w-full xl:w-[460px] 2xl:w-[500px] shrink-0 bg-white border-r border-slate-200 xl:h-[calc(100vh-64px)] xl:overflow-y-auto">
        <div className="p-6 space-y-6">
          {/* Section Title */}
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                প্রিমিয়াম ভাউচার স্টুডিও
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                তথ্য লিখুন — ডানপাশে তাৎক্ষণিক A4 প্রিন্ট প্রিভিউ আপডেট হবে
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowShopEditor((prev) => !prev)}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Settings2 className="w-3.5 h-3.5" />
              দোকানের তথ্য
            </button>
          </div>

          {/* Collapsible Shop Profile Editor */}
          {showShopEditor && (
            <div className="pb-5 border-b border-slate-200 space-y-3 bg-[#F8FAFC] p-4 rounded-lg border">
              <h2 className="text-xs font-bold text-slate-800">ভাউচারের দোকানের হেডার সম্পাদনা</h2>
              <div className="space-y-2.5">
                <div>
                  <label htmlFor="shop-name" className="block text-xs font-medium text-slate-600 mb-1">
                    দোকানের নাম (বাংলা)
                  </label>
                  <input
                    id="shop-name"
                    type="text"
                    value={shop.name}
                    onChange={(e) => onChangeShop({ ...shop, name: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label htmlFor="shop-en-name" className="block text-xs font-medium text-slate-600 mb-1">
                    ইংরেজি নাম
                  </label>
                  <input
                    id="shop-en-name"
                    type="text"
                    value={shop.englishName}
                    onChange={(e) => onChangeShop({ ...shop, englishName: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="shop-phone" className="block text-xs font-medium text-slate-600 mb-1">
                      মোবাইল নম্বর
                    </label>
                    <input
                      id="shop-phone"
                      type="text"
                      value={shop.phone}
                      onChange={(e) => onChangeShop({ ...shop, phone: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono-num focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label htmlFor="shop-address" className="block text-xs font-medium text-slate-600 mb-1">
                      ঠিকানা
                    </label>
                    <input
                      id="shop-address"
                      type="text"
                      value={shop.address}
                      onChange={(e) => onChangeShop({ ...shop, address: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="shop-tagline" className="block text-xs font-medium text-slate-600 mb-1">
                    সেবাসমূহের বিবরণ
                  </label>
                  <input
                    id="shop-tagline"
                    type="text"
                    value={shop.tagline}
                    onChange={(e) => onChangeShop({ ...shop, tagline: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Validation Notice */}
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
              ভাউচারটি সংরক্ষিত তালিকায় সেভ করা হয়েছে।
            </div>
          )}

          {/* Customer Info */}
          <div className="space-y-3.5 pb-5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">১. গ্রাহক ও ভাউচার তথ্য</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="v-customer-name" className="block text-xs font-medium text-slate-600 mb-1">
                  গ্রাহকের নাম *
                </label>
                <input
                  id="v-customer-name"
                  type="text"
                  value={voucher.customerName}
                  onChange={(e) => handleField('customerName', e.target.value)}
                  placeholder="যেমন: মো: জহিরুল ইসলাম"
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                />
              </div>

              <div>
                <label htmlFor="v-customer-phone" className="block text-xs font-medium text-slate-600 mb-1">
                  মোবাইল নম্বর
                </label>
                <input
                  id="v-customer-phone"
                  type="text"
                  value={voucher.customerPhone}
                  onChange={(e) => handleField('customerPhone', e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="v-customer-address" className="block text-xs font-medium text-slate-600 mb-1">
                ঠিকানা (ঐচ্ছিক)
              </label>
              <input
                id="v-customer-address"
                type="text"
                value={voucher.customerAddress}
                onChange={(e) => handleField('customerAddress', e.target.value)}
                placeholder="গ্রাম / বাজার / উপজেলা"
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="v-no" className="block text-xs font-medium text-slate-600 mb-1">
                  ভাউচার নং
                </label>
                <input
                  id="v-no"
                  type="text"
                  value={voucher.voucherNo}
                  onChange={(e) => handleField('voucherNo', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-mono-num font-semibold focus:outline-none focus:bg-white focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="v-date" className="block text-xs font-medium text-slate-600">
                    তারিখ (অটো)
                  </label>
                  <button
                    type="button"
                    onClick={() => handleField('date', getLocalIsoDate())}
                    className="text-[11px] font-medium text-[#1E3A8A] hover:underline"
                    title="আজকের তারিখ সেট করুন"
                  >
                    আজ
                  </button>
                </div>
                <input
                  id="v-date"
                  type="date"
                  value={voucher.date}
                  onChange={(e) => handleField('date', e.target.value || getLocalIsoDate())}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2 py-2 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="v-pay-method" className="block text-xs font-medium text-slate-600 mb-1">
                  পেমেন্ট মাধ্যম
                </label>
                <select
                  id="v-pay-method"
                  value={voucher.paymentMethod}
                  onChange={(e) => handleField('paymentMethod', e.target.value as PaymentMethod)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2 py-2 text-xs focus:outline-none focus:border-[#1E3A8A]"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Saved Product & Rate Presets */}
          <div className="space-y-2.5 pb-5 border-b border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">২. সেট করা পণ্য ও দর</h2>
                <span className="text-[11px] text-slate-500">ক্লিক করলে ভাউচারে অটোমেটিক যোগ হবে</span>
              </div>
              <button
                type="button"
                onClick={() => setShowCatalogModal(true)}
                className="text-xs font-semibold text-[#1E3A8A] hover:bg-blue-50 px-2.5 py-1.5 border border-[#1E3A8A]/30 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Tag className="w-3.5 h-3.5" />
                পণ্য ও দর সেট করুন
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 max-h-[188px] overflow-y-auto pr-0.5">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleQuickPreset(preset)}
                  className="text-left px-3 py-2 border border-slate-200 rounded-lg hover:border-[#1E3A8A] hover:bg-slate-50 transition-colors flex items-center justify-between gap-2 text-xs"
                >
                  <span className="truncate text-slate-700 font-medium">{preset.name}</span>
                  <span className="font-mono-num font-semibold text-[#1E3A8A] shrink-0">
                    ৳{preset.defaultPrice}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Items Editor */}
          <div className="space-y-3 pb-5 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">৩. পণ্য ও সেবার তালিকা</h2>
              <button
                type="button"
                onClick={handleAddRow}
                className="text-xs font-semibold text-[#1E3A8A] hover:underline flex items-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                নতুন লাইন যোগ করুন
              </button>
            </div>

            <div className="space-y-2">
              {voucher.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 gap-2 items-center pb-2 border-b border-slate-100 last:border-b-0"
                >
                  <div className="col-span-6">
                    <input
                      type="text"
                      aria-label={`আইটেম ${idx + 1} এর বিবরণ`}
                      list="voucher-service-presets"
                      value={item.name}
                      onChange={(e) => handleItemChange(idx, 'name', e.target.value)}
                      placeholder="সেবা বা পণ্যের নাম"
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      min="1"
                      aria-label={`আইটেম ${idx + 1} এর পরিমাণ`}
                      value={item.qty}
                      onChange={(e) => handleItemChange(idx, 'qty', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-center font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div className="col-span-3">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      aria-label={`আইটেম ${idx + 1} এর দর`}
                      value={item.unitPrice}
                      onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-right font-mono-num focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(idx)}
                      aria-label={`আইটেম ${idx + 1} মুছুন`}
                      className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <datalist id="voucher-service-presets">
              {presets.map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>
          </div>

          {/* Discount, Total (সর্বমোট), Paid (পরিশোধ), Due (বকেয়া) & Notes */}
          <div className="space-y-3.5 pb-5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">৪. হিসাব (সর্বমোট, পরিশোধ ও বকেয়া)</h2>

            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>উপ-মোট (Subtotal)</span>
              <span className="font-mono-num font-semibold text-sm text-slate-900">
                {formatTaka(voucher.subtotal)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <label htmlFor="v-discount" className="text-xs font-medium text-slate-700">
                বিশেষ ছাড় / ডিসকাউন্ট (৳)
              </label>
              <input
                id="v-discount"
                type="number"
                min="0"
                step="any"
                value={voucher.discount}
                onChange={(e) => updateItemsAndTotals(voucher.items, parseFloat(e.target.value) || 0)}
                className="w-32 bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-right text-sm font-mono-num font-semibold focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <span className="text-sm font-bold text-slate-900">সর্বমোট (Total)</span>
              <span
                data-testid="voucher-grand-total"
                className="text-lg font-bold font-mono-num text-[#1E3A8A]"
              >
                {formatTaka(voucher.grandTotal)}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <label htmlFor="v-paid-amount" className="block text-xs font-semibold text-emerald-800">
                    পরিশোধ (Paid ৳)
                  </label>
                  <div className="flex items-center gap-2 mt-0.5">
                    <button
                      type="button"
                      onClick={() => updateItemsAndTotals(voucher.items, voucher.discount, voucher.grandTotal)}
                      className="text-[11px] font-medium text-emerald-700 hover:underline"
                    >
                      সম্পূর্ণ পরিশোধ
                    </button>
                    <span className="text-slate-300">·</span>
                    <button
                      type="button"
                      onClick={() => updateItemsAndTotals(voucher.items, voucher.discount, 0)}
                      className="text-[11px] font-medium text-rose-700 hover:underline"
                    >
                      সম্পূর্ণ বাকি (০)
                    </button>
                  </div>
                </div>
                <input
                  id="v-paid-amount"
                  type="number"
                  min="0"
                  max={voucher.grandTotal}
                  step="any"
                  value={voucher.paidAmount}
                  onChange={(e) =>
                    updateItemsAndTotals(
                      voucher.items,
                      voucher.discount,
                      parseFloat(e.target.value) || 0
                    )
                  }
                  className="w-32 bg-emerald-50/40 border border-emerald-300 rounded-lg px-3 py-1.5 text-right text-sm font-mono-num font-bold text-emerald-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>
            </div>

            <div
              className={`flex items-center justify-between px-3 py-2.5 rounded-lg border ${
                voucher.dueAmount > 0
                  ? 'bg-rose-50/70 border-rose-200'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <span
                className={`text-sm font-bold ${
                  voucher.dueAmount > 0 ? 'text-rose-800' : 'text-slate-700'
                }`}
              >
                বকেয়া (Due)
              </span>
              <span
                data-testid="voucher-due-amount"
                className={`text-lg font-bold font-mono-num ${
                  voucher.dueAmount > 0 ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                {formatTaka(voucher.dueAmount)}
              </span>
            </div>

            <div>
              <label htmlFor="v-note" className="block text-xs font-medium text-slate-600 mb-1">
                বিশেষ নোট / মন্তব্য (ঐচ্ছিক)
              </label>
              <input
                id="v-note"
                type="text"
                value={voucher.note}
                onChange={(e) => handleField('note', e.target.value)}
                placeholder="যেমন: লেজার প্রিন্ট ও ডেলিভারি সম্পন্ন"
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
          </div>

          {/* Editor Actions */}
          <div className="flex items-center justify-between gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleReset}
              className="px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              রিসেট
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSave(false)}
                className="px-4 py-2.5 rounded-lg border border-slate-900 text-slate-900 hover:bg-slate-100 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                সংরক্ষণ করুন
              </button>
              <button
                type="button"
                onClick={() => handleSave(true)}
                className="px-4 py-2.5 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                সেভ ও প্রিন্ট
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Live A4 Preview Canvas */}
      <section className="flex-1 bg-[#E8EDF3] flex flex-col xl:h-[calc(100vh-64px)] overflow-hidden">
        {/* Preview Studio Toolbar */}
        <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex flex-wrap items-center gap-4">
            {/* Dual Landscape vs Single Portrait Mode */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'dual', label: 'A4 ল্যান্ডস্কেপ (২টি)' },
                  { id: 'single', label: 'A4 ১ কপি প্রিমিয়াম' },
                ] as Array<{ id: VoucherLayoutMode; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleField('layoutMode', opt.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    voucher.layoutMode === opt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Theme Selector */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'executive', label: 'এক্সিকিউটিভ' },
                  { id: 'classic', label: 'ক্লাসিক' },
                  { id: 'minimal', label: 'মিনিমাল' },
                ] as Array<{ id: VoucherTheme; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleField('theme', t.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    voucher.theme === t.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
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
              প্রিন্ট ({voucher.layoutMode === 'dual' ? 'A4 ল্যান্ডস্কেপ' : 'A4'})
            </button>
          </div>
        </div>

        {/* Scrollable Drafting Surface */}
        <div className="flex-1 overflow-auto p-6 lg:p-8 flex justify-center items-start">
          <div
            className={`origin-top transition-transform ${
              voucher.layoutMode === 'dual'
                ? 'scale-[0.58] md:scale-[0.68] xl:scale-[0.70] 2xl:scale-[0.82]'
                : 'scale-[0.72] sm:scale-[0.82] 2xl:scale-[0.92]'
            }`}
          >
            <PremiumVoucherSheet voucher={voucher} shop={shop} />
          </div>
        </div>
      </section>

      {showCatalogModal && (
        <ProductCatalogModal
          presets={presets}
          onChangePresets={onChangePresets}
          onClose={() => setShowCatalogModal(false)}
        />
      )}
    </div>
  );
};
