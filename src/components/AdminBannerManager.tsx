import React, { useEffect, useState } from 'react';
import { SiteBannerConfig } from '../types';
import {
  BANNER_SCHEMA_LIMITS,
  createDefaultSiteBanner,
  DEFAULT_BANNER_IMAGE_PATH,
  validateBannerInput,
} from '../utils/communityLogic';
import { fetchSiteBanner, saveSiteBannerForAdmin } from '../utils/communityService';
import { compressResponsiveImage, validateAvatarFile } from '../utils/avatarUtils';
import { mapFirebaseAuthError } from '../utils/userDirectoryService';
import { WebsiteBanner } from './WebsiteBanner';
import { Camera, CheckCircle2, RotateCcw, Save } from 'lucide-react';

interface AdminBannerManagerProps {
  onSavedNotice?: (msg: string) => void;
}

export const AdminBannerManager: React.FC<AdminBannerManagerProps> = ({ onSavedNotice }) => {
  const [banner, setBanner] = useState<SiteBannerConfig>(() => createDefaultSiteBanner());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedBannerMsg, setSavedBannerMsg] = useState('');

  useEffect(() => {
    let active = true;
    fetchSiteBanner()
      .then((loaded) => {
        if (active) setBanner(loaded);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const fileErr = validateAvatarFile(file);
    if (fileErr) {
      setErrorMsg(fileErr);
      return;
    }

    setErrorMsg('');
    try {
      const compressed = await compressResponsiveImage(
        file,
        960,
        BANNER_SCHEMA_LIMITS.IMAGE_URL_MAX - 5000
      );
      setBanner((prev) => ({ ...prev, imageUrl: compressed }));
    } catch (uploadErr) {
      setErrorMsg(uploadErr instanceof Error ? uploadErr.message : 'ছবি আপলোড করা যায়নি।');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateBannerInput(banner);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }
    setErrorMsg('');
    setSavedBannerMsg('');
    setSaving(true);
    try {
      const updated = await saveSiteBannerForAdmin(banner);
      setBanner(updated);
      const msg = 'ওয়েবসাইট ব্যানার সফলভাবে আপডেট ও সংরক্ষণ করা হয়েছে।';
      setSavedBannerMsg(msg);
      onSavedNotice?.(msg);
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = () => {
    setBanner(createDefaultSiteBanner());
    setErrorMsg('');
  };

  return (
    <div className="space-y-6">
      {/* Live Banner Preview */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-[#0B162C]">লাইভ ওয়েবসাইট ব্যানার প্রিভিউ</h2>
            <p className="text-xs text-slate-500">
              হোমপেইজের শুরুতেই দর্শনার্থীরা এই ব্যানারটি দেখতে পাবেন।
            </p>
          </div>
          <span
            className={`text-xs font-bold px-2.5 py-1 rounded-md border ${
              banner.enabled
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            {banner.enabled ? 'চালু (Visible)' : 'বন্ধ (Hidden)'}
          </span>
        </div>

        <WebsiteBanner banner={banner} compactPreview />
      </div>

      {/* Editor Form */}
      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h3 className="text-base font-bold text-[#0B162C]">ব্যানার তথ্য ও ছবি পরিবর্তন করুন</h3>
            <p className="text-xs text-slate-500">
              নতুন ছবি আপলোড করলে বা টেক্সট পরিবর্তন করে সংরক্ষণ করলে মূল ওয়েবসাইটের ব্যানার আপডেট হবে।
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={banner.enabled}
              onChange={(e) => setBanner((prev) => ({ ...prev, enabled: e.target.checked }))}
              className="w-4 h-4 rounded border-slate-300 text-[#1E3A8A]"
            />
            ওয়েবসাইটে ব্যানার দেখান
          </label>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium"
          >
            {errorMsg}
          </div>
        )}

        {savedBannerMsg && (
          <div
            role="status"
            className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            {savedBannerMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="banner-badge-input"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              উপরের ব্যাজ / ট্যাগলাইন
            </label>
            <input
              id="banner-badge-input"
              type="text"
              value={banner.badgeText}
              onChange={(e) => setBanner((prev) => ({ ...prev, badgeText: e.target.value }))}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div>
            <label
              htmlFor="banner-cta-input"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              বাটনের লেখা (CTA)
            </label>
            <input
              id="banner-cta-input"
              type="text"
              value={banner.ctaLabel}
              onChange={(e) => setBanner((prev) => ({ ...prev, ctaLabel: e.target.value }))}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="banner-headline-input"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            ব্যানার শিরোনাম (Headline) *
          </label>
          <input
            id="banner-headline-input"
            type="text"
            value={banner.headline}
            onChange={(e) => setBanner((prev) => ({ ...prev, headline: e.target.value }))}
            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>

        <div>
          <label
            htmlFor="banner-subtitle-input"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            বিস্তারিত বিবরণ (Subtitle)
          </label>
          <textarea
            id="banner-subtitle-input"
            rows={2}
            value={banner.subtitle}
            onChange={(e) => setBanner((prev) => ({ ...prev, subtitle: e.target.value }))}
            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>

        {/* Image Upload or Custom Path */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-bold text-slate-800">ব্যানারের ছবি পরিবর্তন করুন</div>
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="admin-banner-image-upload"
                className="cursor-pointer px-3 py-1.5 rounded-lg bg-[#0B162C] hover:bg-[#162849] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" />
                নতুন ছবি আপলোড করুন
              </label>
              <input
                id="admin-banner-image-upload"
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() =>
                  setBanner((prev) => ({ ...prev, imageUrl: DEFAULT_BANNER_IMAGE_PATH }))
                }
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700"
              >
                ডিফল্ট ছবি বসান
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="banner-image-url-input"
              className="block text-[11px] font-medium text-slate-600 mb-1"
            >
              অথবা ছবির লিংক / পাথ (Image URL)
            </label>
            <input
              id="banner-image-url-input"
              type="text"
              value={banner.imageUrl.startsWith('data:') ? '(আপলোডকৃত কাস্টম ছবি)' : banner.imageUrl}
              onChange={(e) => {
                if (!e.target.value.startsWith('(আপলোডকৃত')) {
                  setBanner((prev) => ({ ...prev, imageUrl: e.target.value }));
                }
              }}
              placeholder="https://... অথবা ছবি আপলোড বাটনে ক্লিক করুন"
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono-num focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={handleResetDefault}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            সবকিছু ডিফল্টে ফিরিয়ে নিন
          </button>

          <button
            type="submit"
            disabled={saving || loading}
            className="px-5 py-2.5 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'সংরক্ষণ হচ্ছে...' : 'ব্যানার সংরক্ষণ করুন'}
          </button>
        </div>
      </form>
    </div>
  );
};
