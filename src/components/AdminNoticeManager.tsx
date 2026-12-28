import React, { useEffect, useState } from 'react';
import { AdminProfileConfig, NoticeItem, NoticePriority } from '../types';
import {
  NOTICE_SCHEMA_LIMITS,
  validateNoticeInput,
  validateSafeExternalLink,
} from '../utils/communityLogic';
import {
  deleteNoticeForAdmin,
  listAllNoticesForAdmin,
  saveNoticeForAdmin,
} from '../utils/communityService';
import { compressResponsiveImage, validateAvatarFile } from '../utils/avatarUtils';
import { mapFirebaseAuthError } from '../utils/userDirectoryService';
import {
  Camera,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';

interface AdminNoticeManagerProps {
  adminProfile: AdminProfileConfig;
  onNoticeToast: (msg: string) => void;
}

function formatDateBn(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('bn-BD', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const AdminNoticeManager: React.FC<AdminNoticeManagerProps> = ({
  adminProfile,
  onNoticeToast,
}) => {
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Composer / Editor State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<NoticePriority>('normal');
  const [imageUrl, setImageUrl] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchNotices = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const list = await listAllNoticesForAdmin();
      setNotices(list);
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotices();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setBody('');
    setPriority('normal');
    setImageUrl('');
    setAttachmentUrl('');
    setIsPublished(true);
    setErrorMsg('');
  };

  const startEdit = (item: NoticeItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setBody(item.body);
    setPriority(item.priority);
    setImageUrl(item.imageUrl);
    setAttachmentUrl(item.attachmentUrl);
    setIsPublished(item.isPublished);
    setErrorMsg('');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const fileErr = validateAvatarFile(file);
    if (fileErr) {
      setErrorMsg(fileErr);
      return;
    }
    try {
      const compressed = await compressResponsiveImage(
        file,
        900,
        NOTICE_SCHEMA_LIMITS.IMAGE_URL_MAX - 5000
      );
      setImageUrl(compressed);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ছবি লোড করা যায়নি।');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateNoticeInput({ title, body, imageUrl, attachmentUrl });
    if (err) {
      setErrorMsg(err);
      return;
    }

    setErrorMsg('');
    setSaving(true);
    const isNew = !editingId;
    const targetId =
      editingId || `notice-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    try {
      const saved = await saveNoticeForAdmin(
        {
          id: targetId,
          title,
          body,
          imageUrl,
          attachmentUrl,
          priority,
          isPublished,
          authorName: adminProfile.displayName,
          authorPhotoUrl: adminProfile.photoUrl,
        },
        isNew
      );
      setNotices((prev) =>
        isNew ? [saved, ...prev] : prev.map((n) => (n.id === saved.id ? saved : n))
      );
      resetForm();
      onNoticeToast(
        isNew
          ? 'নতুন নোটিশ সফলভাবে প্রকাশ ও সংরক্ষণ করা হয়েছে।'
          : 'নোটিশ সফলভাবে আপডেট করা হয়েছে।'
      );
    } catch (saveErr) {
      setErrorMsg(mapFirebaseAuthError(saveErr).message);
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item: NoticeItem) => {
    try {
      const updated = await saveNoticeForAdmin({ ...item, isPublished: !item.isPublished }, false);
      setNotices((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      onNoticeToast(updated.isPublished ? 'নোটিশটি ইউজারদের জন্য চালু করা হয়েছে।' : 'নোটিশটি লুকানো হয়েছে।');
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err).message);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteNoticeForAdmin(id);
      setNotices((prev) => prev.filter((n) => n.id !== id));
      if (editingId === id) resetForm();
      onNoticeToast('নোটিশটি মুছে ফেলা হয়েছে।');
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err).message);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Form: Publish / Edit Notice */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 cyber-glass-strong cyber-hairline-top rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#8cffd4]/14">
          <div>
            <h2 className="text-sm font-bold text-[#f2fbff] flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#2bf2b6]" aria-hidden="true" />
              {editingId ? 'নোটিশ সম্পাদনা করুন' : 'নতুন নোটিশ আপলোড করুন'}
            </h2>
            <p className="text-[11px] text-[#7d97a1] mt-0.5">
              এখানে প্রকাশিত নোটিশ সকল ইউজারের প্যানেলে সাথে সাথে দেখাবে।
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-[#9cb6c0] hover:text-[#f2fbff] flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              বাতিল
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

        <div>
          <label htmlFor="notice-title-input" className="block text-xs font-medium text-[#9cb6c0] mb-1">
            নোটিশের শিরোনাম *
          </label>
          <input
            id="notice-title-input"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="যেমন: সকল ইউজারের জন্য Date Maker যুক্ত হয়েছে"
            className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="notice-priority-select"
              className="block text-xs font-medium text-[#9cb6c0] mb-1"
            >
              গুরুত্ব (Priority)
            </label>
            <select
              id="notice-priority-select"
              value={priority}
              onChange={(e) => setPriority(e.target.value as NoticePriority)}
              className="w-full bg-[#020a0e] border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
            >
              <option value="normal">সাধারণ নোটিশ</option>
              <option value="important">জরুরি নোটিশ</option>
            </select>
          </div>
          <div className="flex items-end pb-1.5">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#d3e6ec] cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 rounded border-[#8cffd4]/30 accent-[#2bf2b6]"
              />
              সকল ইউজারকে দেখান
            </label>
          </div>
        </div>

        <div>
          <label htmlFor="notice-body-input" className="block text-xs font-medium text-[#9cb6c0] mb-1">
            নোটিশের বিস্তারিত বিবরণ *
          </label>
          <textarea
            id="notice-body-input"
            rows={5}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="নোটিশের মূল বার্তা বা নির্দেশনা এখানে লিখুন..."
            className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6] leading-relaxed"
          />
        </div>

        <div>
          <label
            htmlFor="notice-link-input"
            className="block text-xs font-medium text-[#9cb6c0] mb-1"
          >
            সংযুক্ত লিংক (ঐচ্ছিক, https://...)
          </label>
          <input
            id="notice-link-input"
            type="url"
            value={attachmentUrl}
            onChange={(e) => setAttachmentUrl(e.target.value)}
            placeholder="https://example.com/details"
            className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6]"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="notice-image-upload"
              className="cyber-ghost cursor-pointer px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Camera className="w-3.5 h-3.5 text-[#2bf2b6]" aria-hidden="true" />
              নোটিশের ছবি সংযুক্ত করুন (ঐচ্ছিক)
            </label>
            <input
              id="notice-image-upload"
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="sr-only"
            />
            {imageUrl && (
              <button
                type="button"
                onClick={() => setImageUrl('')}
                className="text-xs font-semibold text-rose-400 hover:underline"
              >
                ছবি সরান
              </button>
            )}
          </div>
          {imageUrl && (
            <div className="rounded-lg overflow-hidden border border-[#8cffd4]/18 bg-[#020a0e]">
              <img
                src={imageUrl}
                alt="নোটিশ প্রিভিউ"
                referrerPolicy="no-referrer"
                className="w-full max-h-44 object-contain"
              />
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="cyber-cta w-full py-2.5 px-4 rounded-xl disabled:opacity-60 text-xs font-bold flex items-center justify-center gap-1.5"
        >
          {editingId ? <CheckCircle2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {saving
            ? 'সংরক্ষণ হচ্ছে...'
            : editingId
              ? 'পরিবর্তন সংরক্ষণ করুন'
              : 'নোটিশ প্রকাশ করুন'}
        </button>
      </form>

      {/* Right Column: Notices List */}
      <div className="lg:col-span-7 cyber-glass-strong cyber-hairline-top rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#8cffd4]/14 pb-3">
          <div>
            <h2 className="text-sm font-bold text-[#f2fbff]">
              সকল নোটিশ ({notices.length})
            </h2>
            <p className="text-[11px] text-[#7d97a1]">
              সর্বশেষ প্রকাশিত নোটিশটি ইউজারদের টপ বারে স্বয়ংক্রিয়ভাবে দেখাবে।
            </p>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 py-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-24 rounded-xl bg-[#8cffd4]/8 animate-pulse" />
            ))}
          </div>
        ) : notices.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <Megaphone className="w-8 h-8 text-[#2bf2b6]/40 mx-auto" />
            <div className="text-xs font-semibold text-[#d3e6ec]">
              এখনো কোনো নোটিশ প্রকাশ করা হয়নি
            </div>
            <p className="text-[11px] text-[#7d97a1]">
              বাম পাশের ফর্ম থেকে একটি নোটিশ লিখলে সকল ইউজারের প্যানেলে তাৎক্ষণিক পৌঁছে যাবে।
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notices.map((item) => {
              const safeLink =
                item.attachmentUrl && validateSafeExternalLink(item.attachmentUrl)
                  ? item.attachmentUrl
                  : '';
              return (
                <article
                  key={item.id}
                  className="border border-[#8cffd4]/16 rounded-xl p-4 space-y-2.5 bg-[#040d13]/85"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            item.priority === 'important'
                              ? 'bg-amber-400/15 text-amber-300 border-amber-400/35'
                              : 'bg-[#34e7ff]/12 text-[#34e7ff] border-[#34e7ff]/30'
                          }`}
                        >
                          {item.priority === 'important' ? 'জরুরি' : 'সাধারণ'}
                        </span>
                        <span
                          className={`text-[10px] font-semibold ${
                            item.isPublished ? 'text-[#8dff5e]' : 'text-[#7d97a1]'
                          }`}
                        >
                          {item.isPublished ? '· প্রকাশিত' : '· খসড়া (লুকানো)'}
                        </span>
                        <span className="text-[11px] text-[#7d97a1] font-mono-num">
                          {formatDateBn(item.createdAt)}
                        </span>
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-[#f2fbff]">
                        {item.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(item)}
                        title={item.isPublished ? 'ইউজার থেকে লুকান' : 'প্রকাশ করুন'}
                        aria-label={item.isPublished ? `${item.title} লুকান` : `${item.title} প্রকাশ করুন`}
                        className="p-1.5 rounded-md text-[#9cb6c0] hover:text-[#2bf2b6] hover:bg-[#2bf2b6]/10"
                      >
                        {item.isPublished ? (
                          <Eye className="w-3.5 h-3.5 text-[#8dff5e]" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        title="সম্পাদনা করুন"
                        aria-label={`${item.title} সম্পাদনা করুন`}
                        className="p-1.5 rounded-md text-[#9cb6c0] hover:text-[#34e7ff] hover:bg-[#34e7ff]/10"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="মুছে ফেলুন"
                        aria-label={`${item.title} মুছে ফেলুন`}
                        className="p-1.5 rounded-md text-[#7d97a1] hover:text-rose-400 hover:bg-rose-500/15"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-[#9cb6c0] whitespace-pre-wrap leading-relaxed">
                    {item.body}
                  </p>

                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="max-h-40 rounded-lg border border-[#8cffd4]/18 object-contain bg-[#020a0e]"
                    />
                  )}

                  {safeLink && (
                    <a
                      href={safeLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#34e7ff] hover:underline"
                    >
                      {safeLink}
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
