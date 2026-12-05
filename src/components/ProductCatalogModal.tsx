import React, { useMemo, useState } from 'react';
import { ServicePreset } from '../types';
import {
  DEFAULT_SERVICE_PRESETS,
  deleteServicePreset,
  upsertServicePreset,
} from '../utils/documentLogic';
import { Check, Pencil, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';

interface ProductCatalogModalProps {
  presets: ServicePreset[];
  onChangePresets: (updated: ServicePreset[]) => void;
  onClose: () => void;
}

export const ProductCatalogModal: React.FC<ProductCatalogModalProps> = ({
  presets,
  onChangePresets,
  onClose,
}) => {
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');

  const filteredPresets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return presets;
    return presets.filter((p) => p.name.toLowerCase().includes(q));
  }, [presets, searchQuery]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const res = upsertServicePreset(presets, {
      name: newName,
      defaultPrice: parseFloat(newPrice) || 0,
    });
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    onChangePresets(res.presets);
    setNewName('');
    setNewPrice('');
    setErrorMsg('');
  };

  const startEdit = (preset: ServicePreset) => {
    setEditingId(preset.id);
    setEditName(preset.name);
    setEditPrice(String(preset.defaultPrice));
    setErrorMsg('');
  };

  const saveEdit = () => {
    if (!editingId) return;
    const res = upsertServicePreset(presets, {
      id: editingId,
      name: editName,
      defaultPrice: parseFloat(editPrice) || 0,
    });
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    onChangePresets(res.presets);
    setEditingId(null);
    setErrorMsg('');
  };

  const handleDelete = (id: string) => {
    onChangePresets(deleteServicePreset(presets, id));
    if (editingId === id) setEditingId(null);
  };

  const handleResetDefaults = () => {
    onChangePresets(DEFAULT_SERVICE_PRESETS);
    setEditingId(null);
    setErrorMsg('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-catalog-title"
      className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-2xl flex flex-col max-h-[88vh] overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div>
            <h2 id="product-catalog-title" className="text-base font-bold text-slate-900">
              পণ্য ও সেবার নাম এবং দর সেটআপ
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              এখানে পণ্য ও নির্ধারিত দর সেভ করে রাখলে ভাউচার তৈরির সময় এক ক্লিকেই অটোমেটিক বসে যাবে।
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="পণ্য তালিকা বন্ধ করুন"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Add New Product Form */}
        <form
          onSubmit={handleAdd}
          className="px-6 py-4 bg-[#F8FAFC] border-b border-slate-200 space-y-2.5 shrink-0"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-7">
              <label
                htmlFor="preset-new-name"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                নতুন পণ্য বা সেবার নাম *
              </label>
              <input
                id="preset-new-name"
                type="text"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="যেমন: প্লাস্টিক আইডি কার্ড প্রিন্ট"
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
              />
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="preset-new-price"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                নির্ধারিত দর (৳) *
              </label>
              <input
                id="preset-new-price"
                type="number"
                min="0"
                step="any"
                value={newPrice}
                onChange={(e) => {
                  setNewPrice(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="যেমন: 100"
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono-num text-right focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
              />
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full px-3 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                যোগ করুন
              </button>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium"
            >
              {errorMsg}
            </div>
          )}
        </form>

        {/* Search & Count Bar */}
        <div className="px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="সেট করা পণ্য খুঁজুন"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="পণ্য বা সেবার নাম দিয়ে খুঁজুন..."
              className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 font-medium">
              মোট {presets.length} টি পণ্য সেট করা আছে
            </span>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1"
              title="ডিফল্ট তালিকা ফিরিয়ে আনুন"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              ডিফল্ট
            </button>
          </div>
        </div>

        {/* Saved Presets List */}
        <div className="flex-1 overflow-y-auto px-6 py-3">
          {filteredPresets.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              কোনো পণ্য বা সেবা পাওয়া যায়নি।
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredPresets.map((preset) => {
                const isEditing = editingId === preset.id;
                return (
                  <div
                    key={preset.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    {isEditing ? (
                      <>
                        <input
                          type="text"
                          aria-label="পণ্যের নাম সম্পাদনা"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="flex-1 bg-white border border-[#1E3A8A] rounded-lg px-2.5 py-1.5 text-xs focus:outline-none"
                        />
                        <input
                          type="number"
                          min="0"
                          step="any"
                          aria-label="পণ্যের দর সম্পাদনা"
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          className="w-24 bg-white border border-[#1E3A8A] rounded-lg px-2.5 py-1.5 text-xs font-mono-num text-right focus:outline-none"
                        />
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={saveEdit}
                            aria-label="পরিবর্তন সংরক্ষণ করুন"
                            className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            aria-label="সম্পাদনা বাতিল"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-700"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <span className="text-xs font-medium text-slate-800 flex-1 min-w-0 truncate">
                          {preset.name}
                        </span>
                        <span className="font-mono-num text-xs font-bold text-[#1E3A8A] shrink-0">
                          ৳ {preset.defaultPrice.toFixed(2)}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(preset)}
                            aria-label={`${preset.name} সম্পাদনা করুন`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#1E3A8A] hover:bg-slate-100 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(preset.id)}
                            aria-label={`${preset.name} মুছে ফেলুন`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-[#F8FAFC] flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
          >
            সম্পন্ন
          </button>
        </div>
      </div>
    </div>
  );
};
