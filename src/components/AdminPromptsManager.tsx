import React, { useEffect, useState } from 'react';
import { PromptItem } from '../types';
import {
  PROMPT_SCHEMA_LIMITS,
  SUGGESTED_PROMPT_SUBJECTS,
  validatePromptInput,
} from '../utils/communityLogic';
import {
  deletePromptForAdmin,
  listAllPromptsForAdmin,
  savePromptForAdmin,
} from '../utils/communityService';
import { compressResponsiveImage, validateAvatarFile } from '../utils/avatarUtils';
import { mapFirebaseAuthError } from '../utils/userDirectoryService';
import {
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

interface AdminPromptsManagerProps {
  adminEmail: string;
  onNotice?: (msg: string) => void;
}

export const AdminPromptsManager: React.FC<AdminPromptsManagerProps> = ({
  adminEmail,
  onNotice,
}) => {
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [subject, setSubject] = useState('');
  const [title, setTitle] = useState('');
  const [promptText, setPromptText] = useState('');
  const [previewImageUrl, setPreviewImageUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAllPrompts = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const items = await listAllPromptsForAdmin();
      setPrompts(items);
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllPrompts();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setSubject('');
    setTitle('');
    setPromptText('');
    setPreviewImageUrl('');
    setIsPublished(true);
  };

  const handleUploadPreview = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const err = validateAvatarFile(file);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg('');
    try {
      const compressed = await compressResponsiveImage(
        file,
        720,
        PROMPT_SCHEMA_LIMITS.IMAGE_URL_MAX - 5000
      );
      setPreviewImageUrl(compressed);
    } catch (uploadErr) {
      setErrorMsg(uploadErr instanceof Error ? uploadErr.message : 'ছবি আপলোড করা যায়নি।');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validatePromptInput({
      subject,
      title,
      promptText,
      previewImageUrl,
    });
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setSaving(true);
    try {
      const isNew = !editingId;
      const targetId = editingId || `prompt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const saved = await savePromptForAdmin(
        {
          id: targetId,
          subject,
          title,
          promptText,
          previewImageUrl,
          isPublished,
          createdByEmail: adminEmail,
        },
        isNew
      );

      if (isNew) {
        setPrompts((prev) => [saved, ...prev]);
      } else {
        setPrompts((prev) =>
          prev.map((p) => (p.id === saved.id ? { ...p, ...saved } : p))
        );
      }

      const msg = isNew
        ? 'নতুন প্রম্পট সফলভাবে আপলোড করা হয়েছে।'
        : 'প্রম্পট সফলভাবে আপডেট করা হয়েছে।';
      setSuccessMsg(msg);
      onNotice?.(msg);
      resetForm();
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (item: PromptItem) => {
    setEditingId(item.id);
    setSubject(item.subject);
    setTitle(item.title);
    setPromptText(item.promptText);
    setPreviewImageUrl(item.previewImageUrl);
    setIsPublished(item.isPublished);
    setErrorMsg('');
    setSuccessMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTogglePublish = async (item: PromptItem) => {
    try {
      const nextPub = !item.isPublished;
      await savePromptForAdmin(
        {
          id: item.id,
          subject: item.subject,
          title: item.title,
          promptText: item.promptText,
          previewImageUrl: item.previewImageUrl,
          isPublished: nextPub,
          createdByEmail: item.createdByEmail || adminEmail,
        },
        false
      );
      setPrompts((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, isPublished: nextPub } : p))
      );
      onNotice?.(nextPub ? 'প্রম্পটটি ইউজারদের জন্য প্রকাশিত হয়েছে।' : 'প্রম্পটটি খসড়া (Draft) করা হয়েছে।');
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err).message);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deletePromptForAdmin(id);
      setPrompts((prev) => prev.filter((p) => p.id !== id));
      if (editingId === id) resetForm();
      onNotice?.('প্রম্পট মুছে ফেলা হয়েছে।');
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err).message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Create / Edit Prompt Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-base font-bold text-[#0B162C] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#1E3A8A]" />
              {editingId ? 'প্রম্পট সম্পাদনা করুন' : 'নতুন Prompt আপলোড করুন'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              প্রম্পটের বিষয় (Subject), শিরোনাম এবং সম্পূর্ণ প্রম্পট লিখলে ইউজার প্যানেলের Prompts অংশে দেখাবে।
            </p>
          </div>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              নতুন প্রম্পট যোগ করুন
            </button>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium"
          >
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            {successMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label
              htmlFor="admin-prompt-subject"
              className="block text-xs font-semibold text-slate-700"
            >
              প্রম্পটের বিষয় (Subject) *
            </label>
            <input
              id="admin-prompt-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="যেমন: ফটো এডিটিং, ভিজিটিং কার্ড, ফেসবুক পোস্ট..."
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#1E3A8A]"
            />
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_PROMPT_SUBJECTS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSubject(s)}
                  className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-[11px] font-medium text-slate-700"
                >
                  + {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-prompt-title"
              className="block text-xs font-semibold text-slate-700 mb-2"
            >
              প্রম্পটের শিরোনাম (Title) *
            </label>
            <input
              id="admin-prompt-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="যেমন: প্রফেশনাল পাসপোর্ট ছবি ব্যাকগ্রাউন্ড পরিবর্তন"
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-prompt-text"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            সম্পূর্ণ প্রম্পট টেক্সট (Prompt Text) *
          </label>
          <textarea
            id="admin-prompt-text"
            rows={5}
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            placeholder="এখানে বিস্তারিত প্রম্পটটি লিখুন বা পেস্ট করুন..."
            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2.5 text-xs font-mono-num leading-relaxed focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>

        {/* Optional Preview Image & Publish Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-3">
            {previewImageUrl && (
              <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-300 bg-white shrink-0">
                <img
                  src={previewImageUrl}
                  alt="প্রম্পট নমুনা ছবি"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPreviewImageUrl('')}
                  aria-label="নমুনা ছবি সরান"
                  className="absolute top-0.5 right-0.5 p-0.5 rounded bg-slate-900/75 text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            <div>
              <label
                htmlFor="admin-prompt-image-upload"
                className="cursor-pointer px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5 text-[#1E3A8A]" />
                {previewImageUrl ? 'নমুনা ছবি পরিবর্তন' : 'নমুনা ছবি আপলোড (ঐচ্ছিক)'}
              </label>
              <input
                id="admin-prompt-image-upload"
                type="file"
                accept="image/*"
                onChange={handleUploadPreview}
                className="sr-only"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-[#1E3A8A]"
              />
              ইউজার প্যানেলে প্রকাশ করুন
            </label>

            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              {saving
                ? 'সংরক্ষণ হচ্ছে...'
                : editingId
                  ? 'আপডেট সংরক্ষণ'
                  : 'Prompt আপলোড করুন'}
            </button>
          </div>
        </div>
      </form>

      {/* Uploaded Prompts List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="text-sm font-bold text-[#0B162C]">
            আপলোডকৃত Prompts ({prompts.length})
          </div>
          <button
            type="button"
            onClick={loadAllPrompts}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            রিফ্রেশ
          </button>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2].map((r) => (
              <div key={r} className="h-14 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : prompts.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Sparkles className="w-7 h-7 text-slate-300 mx-auto" />
            <div className="text-xs font-semibold text-slate-600">
              এখনো কোনো প্রম্পট আপলোড করা হয়নি। উপরের ফরম থেকে নতুন প্রম্পট যোগ করুন।
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {prompts.map((item) => (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {item.previewImageUrl && (
                    <img
                      src={item.previewImageUrl}
                      alt={item.title}
                      className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[#1E3A8A] text-[10px] font-bold">
                        {item.subject}
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          item.isPublished ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {item.isPublished ? 'প্রকাশিত' : 'খসড়া (Hidden)'}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#0B162C] truncate">{item.title}</div>
                    <p className="text-[11px] text-slate-500 line-clamp-2 font-mono-num">
                      {item.promptText}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(item)}
                    aria-label={item.isPublished ? `${item.title} লুকান` : `${item.title} প্রকাশ করুন`}
                    title={item.isPublished ? 'খসড়া করুন' : 'প্রকাশ করুন'}
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                  >
                    {item.isPublished ? (
                      <Eye className="w-3.5 h-3.5 text-emerald-700" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartEdit(item)}
                    aria-label={`${item.title} সম্পাদনা করুন`}
                    title="সম্পাদনা"
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-[#1E3A8A] hover:bg-slate-100"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label={`${item.title} মুছে ফেলুন`}
                    title="মুছে ফেলুন"
                    className="p-2 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
