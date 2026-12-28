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
      <div className="cyber-glass-strong cyber-hairline-top rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-[#f2fbff]">লাইভ ওয়েবসাইট ব্যানার প্রিভিউ</h2>
            <p className="text-xs text-[#7d97a1]">
              হোমপেইজের শুরুতেই দর্শনার্থীরা এই ব্যানারটি দেখতে পাবেন।
            </p>
          </div>
          <span
            className={`text-xs font-bold px-2.5 py-1 rounded-md border ${
              banner.enabled
                ? 'bg-[#2bf2b6]/12 border-[#2bf2b6]/35 text-[#8dff5e]'
                : 'bg-[#07141a] border-[#8cffd4]/18 text-[#7d97a1]'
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
        className="cyber-glass-strong cyber-hairline-top rounded-2xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#8cffd4]/14 pb-4">
          <div>
            <h3 className="text-base font-bold text-[#f2fbff]">ব্যানার তথ্য ও ছবি পরিবর্তন করুন</h3>
            <p className="text-xs text-[#7d97a1]">
              নতুন ছবি আপলোড করলে বা টেক্সট পরিবর্তন করে সংরক্ষণ করলে মূল ওয়েবসাইটের ব্যানার আপডেট হবে।
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#d3e6ec] cursor-pointer">
            <input
              type="checkbox"
              checked={banner.enabled}
              onChange={(e) => setBanner((prev) => ({ ...prev, enabled: e.target.checked }))}
              className="w-4 h-4 rounded border-[#8cffd4]/30 accent-[#2bf2b6]"
            />
            ওয়েবসাইটে ব্যানার দেখান
          </label>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-rose-500/12 border border-rose-400/35 text-rose-200 text-xs font-medium"
          >
            {errorMsg}
          </div>
        )}

        {savedBannerMsg && (
          <div
            role="status"
            className="p-3 rounded-lg bg-[#2bf2b6]/12 border border-[#2bf2b6]/35 text-[#9ef8d8] text-xs font-medium flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-[#8dff5e] shrink-0" />
            {savedBannerMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="banner-badge-input"
              className="block text-xs font-semibold text-[#9cb6c0] mb-1"
            >
              উপরের ব্যাজ / ট্যাগলাইন
            </label>
            <input
              id="banner-badge-input"
              type="text"
              value={banner.badgeText}
              onChange={(e) => setBanner((prev) => ({ ...prev, badgeText: e.target.value }))}
              className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
            />
          </div>

          <div>
            <label
              htmlFor="banner-cta-input"
              className="block text-xs font-semibold text-[#9cb6c0] mb-1"
            >
              বাটনের লেখা (CTA)
            </label>
            <input
              id="banner-cta-input"
              type="text"
              value={banner.ctaLabel}
              onChange={(e) => setBanner((prev) => ({ ...prev, ctaLabel: e.target.value }))}
              className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="banner-headline-input"
            className="block text-xs font-semibold text-[#9cb6c0] mb-1"
          >
            ব্যানার শিরোনাম (Headline) *
          </label>
          <input
            id="banner-headline-input"
            type="text"
            value={banner.headline}
            onChange={(e) => setBanner((prev) => ({ ...prev, headline: e.target.value }))}
            className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-sm font-semibold text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
          />
        </div>

        <div>
          <label
            htmlFor="banner-subtitle-input"
            className="block text-xs font-semibold text-[#9cb6c0] mb-1"
          >
            বিস্তারিত বিবরণ (Subtitle)
          </label>
          <textarea
            id="banner-subtitle-input"
            rows={2}
            value={banner.subtitle}
            onChange={(e) => setBanner((prev) => ({ ...prev, subtitle: e.target.value }))}
            className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
          />
        </div>

        {/* Image Upload or Custom Path */}
        <div className="p-4 rounded-xl bg-[#040d13]/85 border border-[#8cffd4]/16 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-bold text-[#f2fbff]">ব্যানারের ছবি পরিবর্তন করুন</div>
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="admin-banner-image-upload"
                className="cyber-cta cursor-pointer px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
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
                className="cyber-ghost px-3 py-1.5 rounded-lg text-xs font-semibold"
              >
                ডিফল্ট ছবি বসান
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="banner-image-url-input"
              className="block text-[11px] font-medium text-[#7d97a1] mb-1"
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
              className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs font-mono-num text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#8cffd4]/14">
          <button
            type="button"
            onClick={handleResetDefault}
            className="cyber-ghost px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#2bf2b6]" />
            সবকিছু ডিফল্টে ফিরিয়ে নিন
          </button>

          <button
            type="submit"
            disabled={saving || loading}
            className="cyber-cta px-5 py-2.5 rounded-xl disabled:opacity-60 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'সংরক্ষণ হচ্ছে...' : 'ব্যানার সংরক্ষণ করুন'}
          </button>
        </div>
      </form>
    </div>
  );
};
