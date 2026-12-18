import React, { useMemo, useState } from 'react';
import { InventoryCategory, InventoryItem } from '../types';
import {
  INVENTORY_CATEGORIES,
  adjustInventoryStockItem,
  validateInventoryInput,
} from '../utils/businessLogic';
import { formatTaka } from '../utils/documentLogic';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  CheckCircle2,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';

interface InventoryManagerProps {
  ownerId: string;
  inventory: InventoryItem[];
  defaultLowStockAlert?: number;
  onSaveItem: (item: InventoryItem) => Promise<void> | void;
  onDeleteItem: (id: string) => Promise<void> | void;
}

export const InventoryManager: React.FC<InventoryManagerProps> = ({
  ownerId,
  inventory,
  defaultLowStockAlert = 10,
  onSaveItem,
  onDeleteItem,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryCategory>('কাগজ ও প্রিন্টিং');
  const [unit, setUnit] = useState('পিস');
  const [purchasePrice, setPurchasePrice] = useState<number>(0);
  const [sellingPrice, setSellingPrice] = useState<number>(0);
  const [stockQty, setStockQty] = useState<number>(0);
  const [minStockAlert, setMinStockAlert] = useState<number>(defaultLowStockAlert);
  const [formErr, setFormErr] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null);
  const [adjustType, setAdjustType] = useState<'purchase' | 'sale' | 'adjustment'>('purchase');
  const [adjustQty, setAdjustQty] = useState<number>(1);
  const [adjustNote, setAdjustNote] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.sku.toLowerCase().includes(q);
    });
  }, [inventory, search, categoryFilter]);

  const lowStockItems = useMemo(
    () => inventory.filter((item) => item.stockQty <= item.minStockAlert),
    [inventory]
  );

  const totalInventoryValue = useMemo(
    () => inventory.reduce((sum, item) => sum + item.purchasePrice * item.stockQty, 0),
    [inventory]
  );

  const resetForm = () => {
    setEditingId(null);
    setSku('');
    setName('');
    setCategory('কাগজ ও প্রিন্টিং');
    setUnit('পিস');
    setPurchasePrice(0);
    setSellingPrice(0);
    setStockQty(0);
    setMinStockAlert(defaultLowStockAlert);
    setFormErr('');
  };

  const handleEdit = (item: InventoryItem) => {
    setEditingId(item.id);
    setSku(item.sku);
    setName(item.name);
    setCategory(item.category);
    setUnit(item.unit);
    setPurchasePrice(item.purchasePrice);
    setSellingPrice(item.sellingPrice);
    setStockQty(item.stockQty);
    setMinStockAlert(item.minStockAlert);
    setFormErr('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateInventoryInput({ name, sellingPrice, stockQty });
    if (err) {
      setFormErr(err);
      return;
    }
    setFormErr('');
    const existing = editingId ? inventory.find((i) => i.id === editingId) : undefined;
    const item: InventoryItem = {
      id: existing?.id || `stk-${Date.now()}`,
      ownerId,
      sku: sku.trim() || `SKU-${String(inventory.length + 1).padStart(3, '0')}`,
      name: name.trim(),
      category,
      unit: unit.trim() || 'পিস',
      purchasePrice: Math.max(0, Number(purchasePrice) || 0),
      sellingPrice: Math.max(0, Number(sellingPrice) || 0),
      stockQty: Math.max(0, Number(stockQty) || 0),
      minStockAlert: Math.max(0, Number(minStockAlert) || 0),
      transactions: existing?.transactions || [],
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await onSaveItem(item);
    resetForm();
    setStatusMsg('পণ্য ও স্টক সংরক্ষিত হয়েছে।');
    window.setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleApplyAdjustment = async () => {
    if (!adjustItem) return;
    const updated = adjustInventoryStockItem(adjustItem, adjustType, adjustQty, adjustNote);
    await onSaveItem(updated);
    setAdjustItem(null);
    setAdjustQty(1);
    setAdjustNote('');
    setStatusMsg(`${updated.name}-এর স্টক আপডেট করা হয়েছে।`);
    window.setTimeout(() => setStatusMsg(''), 3000);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            মোট পণ্য আইটেম
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-[#0B162C] dark:text-white mt-1">
            {inventory.length} টি
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            বর্তমান স্টক মূল্য (Purchase Value)
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-[#1E3A8A] dark:text-blue-400 mt-1">
            {formatTaka(totalInventoryValue)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            লো-স্টক সতর্কতা
          </div>
          <div
            className={`text-2xl font-extrabold font-mono-num mt-1 ${
              lowStockItems.length > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {lowStockItems.length} টি পণ্য
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Product Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3.5 text-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0B162C] dark:text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
              {editingId ? 'পণ্য আপডেট করুন' : 'নতুন পণ্য যোগ করুন'}
            </h3>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-slate-500 hover:text-slate-900">
                বাতিল
              </button>
            )}
          </div>

          {formErr && (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-semibold">
              {formErr}
            </div>
          )}
          {statusMsg && (
            <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {statusMsg}
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              পণ্যের নাম *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="উদাহরণ: A4 পেপার (৮০ জিএসএম রিম)"
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                ক্যাটাগরি
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as InventoryCategory)}
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-slate-900 dark:text-white"
              >
                {INVENTORY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                SKU / কোড
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="SKU-001"
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                ক্রয় মূল্য (৳)
              </label>
              <input
                type="number"
                min={0}
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(Number(e.target.value))}
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                বিক্রয় মূল্য (৳) *
              </label>
              <input
                type="number"
                min={0}
                value={sellingPrice}
                onChange={(e) => setSellingPrice(Number(e.target.value))}
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                বর্তমান স্টক
              </label>
              <input
                type="number"
                min={0}
                value={stockQty}
                onChange={(e) => setStockQty(Number(e.target.value))}
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 font-mono-num text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                একক (Unit)
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="রিম/পিস"
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                সতর্কতা সীমা
              </label>
              <input
                type="number"
                min={0}
                value={minStockAlert}
                onChange={(e) => setMinStockAlert(Number(e.target.value))}
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 font-mono-num text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            {editingId ? 'পণ্য আপডেট করুন' : 'পণ্য যোগ করুন'}
          </button>
        </form>

        {/* Right: Inventory Table */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <select
              aria-label="ক্যাটাগরি ফিল্টার"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <option value="all">সব ক্যাটাগরি</option>
              {INVENTORY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="পণ্য বা SKU খুঁজুন..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              এখনো কোনো পণ্য যোগ করা হয়নি। বাম পাশের ফর্ম থেকে পণ্য যুক্ত করুন।
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 px-4 font-semibold">পণ্য ও SKU</th>
                    <th className="py-3 px-4 font-semibold">ক্যাটাগরি</th>
                    <th className="py-3 px-4 font-semibold text-right">বিক্রয় দর</th>
                    <th className="py-3 px-4 font-semibold text-right">বর্তমান স্টক</th>
                    <th className="py-3 px-4 font-semibold text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map((item) => {
                    const isLow = item.stockQty <= item.minStockAlert;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {item.name}
                          </div>
                          <div className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                            {item.sku} · ক্রয়: {formatTaka(item.purchasePrice)}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                          {item.category}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-bold text-[#1E3A8A] dark:text-blue-400">
                          {formatTaka(item.sellingPrice)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num">
                          <span
                            className={`px-2 py-0.5 rounded font-bold ${
                              isLow
                                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {item.stockQty} {item.unit}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setAdjustItem(item);
                                setAdjustType('purchase');
                                setAdjustQty(1);
                                setAdjustNote('');
                              }}
                              className="px-2 py-1 rounded bg-[#EFF6FF] dark:bg-blue-950/60 text-[#1E3A8A] dark:text-blue-300 font-semibold"
                            >
                              স্টক ইন/আউট
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEdit(item)}
                              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold"
                            >
                              এডিট
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteItem(item.id)}
                              aria-label="ডিলিট"
                              className="p-1 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
      </div>

      {/* Stock Adjustment Modal */}
      {adjustItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl p-5 space-y-4 text-xs">
            <div>
              <h3 className="text-sm font-extrabold text-[#0B162C] dark:text-white">
                স্টক সমন্বয় — {adjustItem.name}
              </h3>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5 font-mono-num">
                বর্তমান স্টক: {adjustItem.stockQty} {adjustItem.unit}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setAdjustType('purchase')}
                className={`py-2 rounded-lg font-semibold flex items-center justify-center gap-1 border ${
                  adjustType === 'purchase'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <ArrowUpCircle className="w-3.5 h-3.5" />
                ক্রয় (ইন)
              </button>
              <button
                type="button"
                onClick={() => setAdjustType('sale')}
                className={`py-2 rounded-lg font-semibold flex items-center justify-center gap-1 border ${
                  adjustType === 'sale'
                    ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-700 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <ArrowDownCircle className="w-3.5 h-3.5" />
                বিক্রয় (আউট)
              </button>
              <button
                type="button"
                onClick={() => setAdjustType('adjustment')}
                className={`py-2 rounded-lg font-semibold border ${
                  adjustType === 'adjustment'
                    ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                সমন্বয়
              </button>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                পরিমাণ ({adjustItem.unit})
              </label>
              <input
                type="number"
                value={adjustQty}
                onChange={(e) => setAdjustQty(Number(e.target.value))}
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                নোট / কারণ
              </label>
              <input
                type="text"
                value={adjustNote}
                onChange={(e) => setAdjustNote(e.target.value)}
                placeholder="যেমন: নতুন লট ক্রয় বা ড্যামেজ সমন্বয়"
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
              />
            </div>

            {adjustItem.transactions.length > 0 && (
              <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5 max-h-28 overflow-y-auto space-y-1">
                <div className="text-[11px] font-bold text-slate-500">সর্বশেষ স্টক রেকর্ড:</div>
                {adjustItem.transactions.slice(0, 4).map((t) => (
                  <div key={t.id} className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                    <span>{t.note}</span>
                    <span className="font-mono-num font-bold">
                      {t.qtyDelta > 0 ? `+${t.qtyDelta}` : t.qtyDelta}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustItem(null)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold"
              >
                বন্ধ করুন
              </button>
              <button
                type="button"
                onClick={handleApplyAdjustment}
                className="px-4 py-2 rounded-lg bg-[#1E3A8A] text-white font-semibold"
              >
                আপডেট নিশ্চিত করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
