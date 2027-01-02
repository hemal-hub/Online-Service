import React, { useMemo, useState } from 'react';
import {
  CustomerRecord,
  PosInvoice,
  PremiumVoucher,
  PrintScanOrder,
} from '../types';
import {
  MergedCustomerSummary,
  mergeCustomersWithOrderHistory,
  validateCustomerInput,
} from '../utils/businessLogic';
import { formatDisplayDate, formatTaka } from '../utils/documentLogic';
import { compressCustomerPhotoFile } from '../utils/customerPhoto';
import { formatUserSafeErrorMessage } from '../utils/userErrorMessage';
import { CustomerAvatar } from './CustomerAvatar';
import {
  Camera,
  CheckCircle2,
  History,
  Phone,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';

interface CustomerManagerProps {
  ownerId: string;
  customers: CustomerRecord[];
  vouchers: PremiumVoucher[];
  invoices: PosInvoice[];
  printOrders: PrintScanOrder[];
  onSaveCustomer: (customer: CustomerRecord) => Promise<{ localOnlyPhoto?: boolean } | void> | void;
  onDeleteCustomer: (id: string) => Promise<void> | void;
  onCollectDuePayment?: (
    source: 'voucher' | 'invoice' | 'print-order',
    recordId: string,
    amountToAdd: number
  ) => Promise<void> | void;
}

export const CustomerManager: React.FC<CustomerManagerProps> = ({
  ownerId,
  customers,
  vouchers,
  invoices,
  printOrders,
  onSaveCustomer,
  onDeleteCustomer,
  onCollectDuePayment,
}) => {
  const [search, setSearch] = useState('');
  const [onlyWithDue, setOnlyWithDue] = useState(false);

  const [name, setName] = useState('');
  const [shopOrOrg, setShopOrOrg] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formErr, setFormErr] = useState('');
  const [formStatus, setFormStatus] = useState('');

  const [selectedCustomer, setSelectedCustomer] = useState<MergedCustomerSummary | null>(null);

  const mergedList = useMemo(
    () => mergeCustomersWithOrderHistory(customers, vouchers, invoices, printOrders),
    [customers, vouchers, invoices, printOrders]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mergedList.filter((c) => {
      if (onlyWithDue && c.totalDue <= 0) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.mobile.toLowerCase().includes(q) ||
        c.shopOrOrg.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
      );
    });
  }, [mergedList, search, onlyWithDue]);

  const totalOutstandingDue = useMemo(
    () => mergedList.reduce((sum, c) => sum + c.totalDue, 0),
    [mergedList]
  );

  const handleResetForm = () => {
    setEditingId(null);
    setName('');
    setShopOrOrg('');
    setMobile('');
    setEmail('');
    setAddress('');
    setNotes('');
    setPhotoDataUrl('');
    setFormErr('');
  };

  const handleEditCustomer = (c: MergedCustomerSummary) => {
    const saved = c.customerId ? customers.find((x) => x.id === c.customerId) : undefined;
    setEditingId(saved?.id || null);
    setName(c.name);
    setShopOrOrg(c.shopOrOrg);
    setMobile(c.mobile);
    setEmail(c.email);
    setAddress(c.address);
    setNotes(c.notes);
    setPhotoDataUrl(saved?.photoDataUrl || c.photoDataUrl || '');
    setFormErr('');
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormErr('');
    setPhotoBusy(true);
    try {
      const compressed = await compressCustomerPhotoFile(file);
      setPhotoDataUrl(compressed);
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'ছবি আপলোড করা যায়নি।');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateCustomerInput({ name, mobile });
    if (err) {
      setFormErr(err);
      return;
    }
    setFormErr('');
    const existing = editingId ? customers.find((c) => c.id === editingId) : undefined;
    const record: CustomerRecord = {
      id: existing?.id || `cust-${Date.now()}`,
      ownerId,
      name: name.trim(),
      shopOrOrg: shopOrOrg.trim(),
      mobile: mobile.trim(),
      email: email.trim(),
      address: address.trim(),
      notes: notes.trim(),
      photoDataUrl,
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      const res = await onSaveCustomer(record);
      handleResetForm();
      setFormStatus(
        res && res.localOnlyPhoto
          ? 'গ্রাহকের তথ্য ক্লাউডে ও ছবিটি এই ডিভাইসে সংরক্ষিত হয়েছে।'
          : 'গ্রাহকের তথ্য সংরক্ষিত হয়েছে।'
      );
      window.setTimeout(() => setFormStatus(''), 4000);
    } catch (err) {
      setFormErr(formatUserSafeErrorMessage(err, 'গ্রাহকের তথ্য সেভ করা যায়নি।'));
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* KPI Header */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            মোট নিবন্ধিত ও অর্ডার গ্রাহক
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-[#0B162C] dark:text-white mt-1">
            {mergedList.length} জন
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            মোট বকেয়া পাওনা (Total Due)
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-rose-600 dark:text-rose-400 mt-1">
            {formatTaka(totalOutstandingDue)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            বকেয়া থাকা গ্রাহক
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-amber-600 dark:text-amber-400 mt-1">
            {mergedList.filter((c) => c.totalDue > 0).length} জন
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Add / Update Customer Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3.5 text-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0B162C] dark:text-white flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
              {editingId ? 'গ্রাহকের তথ্য আপডেট' : 'নতুন গ্রাহক প্রোফাইল'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={handleResetForm}
                className="text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                বাতিল
              </button>
            )}
          </div>

          {formErr && (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-semibold break-words overflow-hidden leading-relaxed">
              {formErr}
            </div>
          )}
          {formStatus && (
            <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {formStatus}
            </div>
          )}

          {/* Optional Customer Photo Upload */}
          <div className="flex items-center gap-3 p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40">
            <CustomerAvatar name={name || 'গ'} photoDataUrl={photoDataUrl} size="lg" />
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="font-semibold text-slate-700 dark:text-slate-200">
                গ্রাহকের ছবি (ঐচ্ছিক)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1E3A8A]/10 dark:bg-blue-500/20 text-[#1E3A8A] dark:text-blue-300 font-bold cursor-pointer hover:bg-[#1E3A8A]/15">
                  <Camera className="w-3.5 h-3.5" />
                  <span>{photoBusy ? 'প্রসেস হচ্ছে...' : photoDataUrl ? 'ছবি বদলান' : 'ছবি যোগ করুন'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    data-testid="customer-photo-input"
                    onChange={handlePhotoChange}
                    disabled={photoBusy}
                    className="sr-only"
                  />
                </label>
                {photoDataUrl && (
                  <button
                    type="button"
                    data-testid="customer-photo-remove"
                    onClick={() => setPhotoDataUrl('')}
                    className="px-2 py-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold cursor-pointer"
                  >
                    ছবি মুছুন
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              গ্রাহকের নাম *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="উদাহরণ: মো: রফিকুল ইসলাম"
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              প্রতিষ্ঠান / দোকান (যদি থাকে)
            </label>
            <input
              type="text"
              value={shopOrOrg}
              onChange={(e) => setShopOrOrg(e.target.value)}
              placeholder="প্রতিষ্ঠানের নাম"
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              মোবাইল নম্বর *
            </label>
            <input
              type="text"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              ইমেইল
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@mail.com"
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              ঠিকানা
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="গ্রাম/বাজার, উপজেলা, জেলা"
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              নোট
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="গ্রাহক সম্পর্কে বিশেষ তথ্য..."
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            {editingId ? 'গ্রাহক আপডেট করুন' : 'গ্রাহক সেভ করুন'}
          </button>
        </form>

        {/* Right: Customer Directory & Due List */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">
              গ্রাহক তালিকা ও বকেয়া হিসাব ({filtered.length})
            </h3>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyWithDue}
                  onChange={(e) => setOnlyWithDue(e.target.checked)}
                  className="rounded border-slate-300 text-[#1E3A8A]"
                />
                শুধু বকেয়া দেখান
              </label>

              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="নাম বা মোবাইল খুঁজুন..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              কোনো গ্রাহক পাওয়া যায়নি।
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 px-4 font-semibold">গ্রাহক</th>
                    <th className="py-3 px-4 font-semibold">যোগাযোগ</th>
                    <th className="py-3 px-4 font-semibold text-right">অর্ডার</th>
                    <th className="py-3 px-4 font-semibold text-right">মোট লেনদেন</th>
                    <th className="py-3 px-4 font-semibold text-right">বকেয়া</th>
                    <th className="py-3 px-4 font-semibold text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map((c) => (
                    <tr key={c.key} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <CustomerAvatar name={c.name} photoDataUrl={c.photoDataUrl} size="sm" />
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 dark:text-white truncate">
                              {c.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {c.shopOrOrg || c.address || 'সাধারণ গ্রাহক'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono-num text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {c.mobile || '—'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold">
                        {c.totalOrders}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-slate-900 dark:text-white">
                        {formatTaka(c.totalSpend)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono-num font-bold ${
                          c.totalDue > 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {c.totalDue > 0 ? formatTaka(c.totalDue) : 'পরিশোধিত'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedCustomer(c)}
                            className="px-2.5 py-1 rounded bg-[#EFF6FF] dark:bg-blue-950/60 text-[#1E3A8A] dark:text-blue-300 font-semibold inline-flex items-center gap-1"
                          >
                            <History className="w-3 h-3" />
                            ইতিহাস
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditCustomer(c)}
                            className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold"
                          >
                            এডিট
                          </button>
                          {c.customerId && (
                            <button
                              type="button"
                              onClick={() => onDeleteCustomer(c.customerId!)}
                              aria-label="ডিলিট"
                              className="p-1 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Customer Order History & Due Collection Modal */}
      {selectedCustomer && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <CustomerAvatar
                  name={selectedCustomer.name}
                  photoDataUrl={selectedCustomer.photoDataUrl}
                  size="md"
                />
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-[#0B162C] dark:text-white truncate">
                    {selectedCustomer.name} — অর্ডার ও বকেয়া ইতিহাস
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                    {selectedCustomer.mobile || 'মোবাইল নেই'} · মোট অর্ডার:{' '}
                    {selectedCustomer.totalOrders} · বকেয়া: {formatTaka(selectedCustomer.totalDue)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-5 space-y-3">
              {selectedCustomer.orders.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">
                  এই গ্রাহকের এখনো কোনো ভাউচার বা ইনভয়েস অর্ডার নেই।
                </div>
              ) : (
                selectedCustomer.orders.map((ord) => (
                  <div
                    key={`${ord.source}-${ord.id}`}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-mono-num font-bold text-[#1E3A8A] dark:text-blue-400">
                        {ord.refNo} · {formatDisplayDate(ord.date)}
                      </div>
                      <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {ord.summary}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right font-mono-num">
                        <div className="font-bold text-slate-900 dark:text-white">
                          বিল: {formatTaka(ord.total)}
                        </div>
                        <div
                          className={`text-[11px] font-semibold ${
                            ord.due > 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {ord.due > 0 ? `বকেয়া: ${formatTaka(ord.due)}` : 'পরিশোধিত'}
                        </div>
                      </div>

                      {ord.due > 0 && onCollectDuePayment && (
                        <button
                          type="button"
                          onClick={async () => {
                            await onCollectDuePayment(ord.source, ord.id, ord.due);
                            setSelectedCustomer(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          বকেয়া আদায়
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
