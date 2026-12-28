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
        className="cyber-glass-strong cyber-hairline-top rounded-2xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#8cffd4]/14 pb-4">
          <div>
            <h2 className="text-base font-bold text-[#f2fbff] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#8dff5e]" />
              {editingId ? 'প্রম্পট সম্পাদনা করুন' : 'নতুন Prompt আপলোড করুন'}
            </h2>
            <p className="text-xs text-[#7d97a1] mt-0.5">
              প্রম্পটের বিষয় (Subject), শিরোনাম এবং সম্পূর্ণ প্রম্পট লিখলে ইউজার প্যানেলের Prompts অংশে দেখাবে।
            </p>
          </div>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="cyber-ghost px-3 py-1.5 rounded-lg text-xs font-semibold"
            >
              নতুন প্রম্পট যোগ করুন
            </button>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-rose-500/12 border border-rose-400/35 text-rose-200 text-xs font-medium"
          >
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="p-3 rounded-lg bg-[#2bf2b6]/12 border border-[#2bf2b6]/35 text-[#9ef8d8] text-xs font-medium flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-[#8dff5e] shrink-0" />
            {successMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label
              htmlFor="admin-prompt-subject"
              className="block text-xs font-semibold text-[#9cb6c0]"
            >
              প্রম্পটের বিষয় (Subject) *
            </label>
            <input
              id="admin-prompt-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="যেমন: ফটো এডিটিং, ভিজিটিং কার্ড, ফেসবুক পোস্ট..."
              className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6]"
            />
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_PROMPT_SUBJECTS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSubject(s)}
                  className="px-2 py-1 rounded bg-[#071820] hover:bg-[#2bf2b6]/15 border border-[#8cffd4]/18 text-[11px] font-medium text-[#9cb6c0] hover:text-[#8dff5e] transition-colors"
                >
                  + {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-prompt-title"
              className="block text-xs font-semibold text-[#9cb6c0] mb-2"
            >
              প্রম্পটের শিরোনাম (Title) *
            </label>
            <input
              id="admin-prompt-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="যেমন: প্রফেশনাল পাসপোর্ট ছবি ব্যাকগ্রাউন্ড পরিবর্তন"
              className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-prompt-text"
            className="block text-xs font-semibold text-[#9cb6c0] mb-1.5"
          >
            সম্পূর্ণ প্রম্পট টেক্সট (Prompt Text) *
          </label>
          <textarea
            id="admin-prompt-text"
            rows={5}
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            placeholder="এখানে বিস্তারিত প্রম্পটটি লিখুন বা পেস্ট করুন..."
            className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2.5 text-xs font-mono-num text-[#f2fbff] placeholder:text-[#55707a] leading-relaxed focus:outline-none focus:border-[#2bf2b6]"
          />
        </div>

        {/* Optional Preview Image & Publish Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[#040d13]/85 border border-[#8cffd4]/16">
          <div className="flex items-center gap-3">
            {previewImageUrl && (
              <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-[#2bf2b6]/35 bg-[#020a0e] shrink-0">
                <img
                  src={previewImageUrl}
                  alt="প্রম্পট নমুনা ছবি"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPreviewImageUrl('')}
                  aria-label="নমুনা ছবি সরান"
                  className="absolute top-0.5 right-0.5 p-0.5 rounded bg-[#02060a]/85 text-[#f2fbff]"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            <div>
              <label
                htmlFor="admin-prompt-image-upload"
                className="cyber-ghost cursor-pointer px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5 text-[#2bf2b6]" />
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
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#d3e6ec] cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 rounded border-[#8cffd4]/30 accent-[#2bf2b6]"
              />
              ইউজার প্যানেলে প্রকাশ করুন
            </label>

            <button
              type="submit"
              disabled={saving}
              className="cyber-cta px-4 py-2 rounded-xl disabled:opacity-60 text-xs font-bold inline-flex items-center gap-1.5"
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
      <div className="cyber-glass-strong cyber-hairline-top rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#8cffd4]/14 flex items-center justify-between gap-4">
          <div className="text-sm font-bold text-[#f2fbff]">
            আপলোডকৃত Prompts ({prompts.length})
          </div>
          <button
            type="button"
            onClick={loadAllPrompts}
            disabled={loading}
            className="cyber-ghost px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#2bf2b6] ${loading ? 'animate-spin' : ''}`} />
            রিফ্রেশ
          </button>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2].map((r) => (
              <div key={r} className="h-14 bg-[#8cffd4]/8 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : prompts.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Sparkles className="w-7 h-7 text-[#2bf2b6]/40 mx-auto" />
            <div className="text-xs font-semibold text-[#9cb6c0]">
              এখনো কোনো প্রম্পট আপলোড করা হয়নি। উপরের ফরম থেকে নতুন প্রম্পট যোগ করুন।
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#8cffd4]/10">
            {prompts.map((item) => (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#2bf2b6]/6 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {item.previewImageUrl && (
                    <img
                      src={item.previewImageUrl}
                      alt={item.title}
                      className="w-12 h-12 rounded-lg object-cover border border-[#8cffd4]/20 shrink-0"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#34e7ff]/12 border border-[#34e7ff]/30 text-[#34e7ff] text-[10px] font-bold">
                        {item.subject}
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          item.isPublished ? 'text-[#8dff5e]' : 'text-amber-300'
                        }`}
                      >
                        {item.isPublished ? 'প্রকাশিত' : 'খসড়া (Hidden)'}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#f2fbff] truncate">{item.title}</div>
                    <p className="text-[11px] text-[#7d97a1] line-clamp-2 font-mono-num">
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
                    className="p-2 rounded-lg border border-[#8cffd4]/18 text-[#9cb6c0] hover:bg-[#2bf2b6]/10"
                  >
                    {item.isPublished ? (
                      <Eye className="w-3.5 h-3.5 text-[#8dff5e]" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-amber-300" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartEdit(item)}
                    aria-label={`${item.title} সম্পাদনা করুন`}
                    title="সম্পাদনা"
                    className="p-2 rounded-lg border border-[#8cffd4]/18 text-[#9cb6c0] hover:text-[#34e7ff] hover:bg-[#34e7ff]/10"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label={`${item.title} মুছে ফেলুন`}
                    title="মুছে ফেলুন"
                    className="p-2 rounded-lg border border-[#8cffd4]/18 text-[#7d97a1] hover:text-rose-400 hover:bg-rose-500/15"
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
