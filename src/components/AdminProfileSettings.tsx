import React, { useEffect, useState } from 'react';
import { AdminProfileConfig } from '../types';
import {
  createDefaultAdminProfile,
  validateAdminProfileInput,
} from '../utils/communityLogic';
import { saveAdminProfileForAdmin } from '../utils/communityService';
import { compressAvatarFile, validateAvatarFile } from '../utils/avatarUtils';
import { mapFirebaseAuthError } from '../utils/userDirectoryService';
import { Camera, RotateCcw, Save, ShieldCheck, UserCheck } from 'lucide-react';

interface AdminProfileSettingsProps {
  currentProfile: AdminProfileConfig;
  onUpdated: (next: AdminProfileConfig) => void;
  onSavedNotice: (msg: string) => void;
}

export const AdminProfileSettings: React.FC<AdminProfileSettingsProps> = ({
  currentProfile,
  onUpdated,
  onSavedNotice,
}) => {
  const [displayName, setDisplayName] = useState(currentProfile.displayName);
  const [designation, setDesignation] = useState(currentProfile.designation);
  const [photoUrl, setPhotoUrl] = useState(currentProfile.photoUrl);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    setDisplayName(currentProfile.displayName);
    setDesignation(currentProfile.designation);
    setPhotoUrl(currentProfile.photoUrl);
  }, [currentProfile.displayName, currentProfile.designation, currentProfile.photoUrl]);

  useEffect(() => {
    setPreviewFailed(false);
  }, [photoUrl]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const err = validateAvatarFile(file);
    if (err) {
      setErrorMsg(err);
      return;
    }
    try {
      const compressed = await compressAvatarFile(file);
      setPhotoUrl(compressed);
      setErrorMsg('');
    } catch (uploadErr) {
      setErrorMsg(uploadErr instanceof Error ? uploadErr.message : 'ছবি আপলোড করা যায়নি।');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateAdminProfileInput({ displayName, designation, photoUrl });
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }
    setErrorMsg('');
    setSaving(true);
    try {
      const updated = await saveAdminProfileForAdmin({
        id: 'adminProfile',
        displayName,
        designation,
        photoUrl,
      });
      onUpdated(updated);
      onSavedNotice('অ্যাডমিনের নাম ও ছবি সফলভাবে সংরক্ষণ করা হয়েছে।');
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = () => {
    const def = createDefaultAdminProfile();
    setDisplayName(def.displayName);
    setDesignation(def.designation);
    setPhotoUrl(def.photoUrl);
    setErrorMsg('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Form */}
      <form
        onSubmit={handleSave}
        className="lg:col-span-7 cyber-glass-strong cyber-hairline-top rounded-2xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#8cffd4]/14">
          <div>
            <h2 className="text-sm font-bold text-[#f2fbff] flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#2bf2b6]" aria-hidden="true" />
              অ্যাডমিন পরিচিতি ও ছবি পরিবর্তন
            </h2>
            <p className="text-xs text-[#7d97a1] mt-0.5">
              এখানে দেওয়া আপনার নাম, পদবি ও ছবি অ্যাডমিন প্যানেল এবং সকল ইউজার প্যানেলে একসাথে দেখাবে।
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetDefault}
            className="cyber-ghost px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#2bf2b6]" />
            ডিফল্ট
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-rose-500/12 border border-rose-400/35 text-rose-200 text-xs font-medium"
          >
            {errorMsg}
          </div>
        )}

        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-full border-2 border-[#2bf2b6]/45 bg-[#020a0e] overflow-hidden flex items-center justify-center shrink-0">
            {photoUrl && !previewFailed ? (
              <img
                src={photoUrl}
                alt={displayName || 'Admin'}
                referrerPolicy="no-referrer"
                onError={() => setPreviewFailed(true)}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <ShieldCheck className="w-8 h-8 text-[#2bf2b6]/55" />
            )}
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="admin-profile-photo-upload"
                className="cyber-cta cursor-pointer px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                নতুন ছবি আপলোড করুন
              </label>
              <input
                id="admin-profile-photo-upload"
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="sr-only"
              />
              {photoUrl && (
                <button
                  type="button"
                  onClick={() => setPhotoUrl('')}
                  className="px-3 py-2 rounded-lg border border-rose-400/35 text-rose-300 hover:bg-rose-500/15 text-xs font-semibold"
                >
                  ছবি সরান
                </button>
              )}
            </div>
            <p className="text-[11px] text-[#7d97a1]">
              সর্বোচ্চ ৬৫ KB সাইজে স্বয়ংক্রিয়ভাবে অপ্টিমাইজ হয়ে সংরক্ষিত হবে।
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="admin-display-name" className="block text-xs font-medium text-[#9cb6c0] mb-1">
              অ্যাডমিনের নাম *
            </label>
            <input
              id="admin-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Niloy Ahmed Hemal"
              className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6]"
            />
          </div>

          <div>
            <label htmlFor="admin-designation" className="block text-xs font-medium text-[#9cb6c0] mb-1">
              পদবি / পরিচিতি *
            </label>
            <input
              id="admin-designation"
              type="text"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="প্রতিষ্ঠাতা ও অ্যাডমিন · Hemal Online Service"
              className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6]"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="cyber-cta px-5 py-2.5 rounded-xl disabled:opacity-60 text-xs font-bold flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            {saving ? 'সংরক্ষণ হচ্ছে...' : 'প্রোফাইল সংরক্ষণ করুন'}
          </button>
        </div>
      </form>

      {/* Right Column: Live Side-by-Side Preview */}
      <div className="lg:col-span-5 space-y-4">
        <div className="cyber-glass-strong cyber-hairline-top rounded-2xl p-5 space-y-3">
          <div className="text-xs font-bold text-[#9cb6c0]">
            ইউজার প্যানেলে যেমন দেখাবে (প্রিভিউ)
          </div>
          <div className="border border-[#8cffd4]/18 rounded-xl p-3 bg-[#040d13]/85 flex items-center gap-3">
            {photoUrl && !previewFailed ? (
              <img
                src={photoUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover object-top border border-[#2bf2b6]/50 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#c4ff64] to-[#2bf2b6] text-[#03150c] text-xs font-extrabold flex items-center justify-center shrink-0">
                {(displayName || 'A').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[#f2fbff] truncate">
                  {displayName || 'Admin'}
                </span>
                <span className="text-[10px] font-bold text-[#8dff5e] inline-flex items-center gap-0.5">
                  <ShieldCheck className="w-3 h-3" />
                  অ্যাডমিন
                </span>
              </div>
              <div className="text-[11px] text-[#7d97a1] truncate">
                {designation || 'অ্যাডমিন'}
              </div>
            </div>
          </div>
        </div>

        <div className="cyber-glass-strong cyber-hairline-top rounded-2xl p-5 space-y-3">
          <div className="text-xs font-semibold text-[#9cb6c0]">
            অ্যাডমিন সাইডবারে যেমন দেখাবে (প্রিভিউ)
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-[#040d13]/90 border border-[#8cffd4]/20">
            {photoUrl && !previewFailed ? (
              <img
                src={photoUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover object-top border border-[#2bf2b6]/55 shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#c4ff64] to-[#2bf2b6] text-[#03150c] text-xs font-extrabold flex items-center justify-center shrink-0">
                {(displayName || 'A').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#f2fbff] truncate">
                {displayName || 'Admin'}
              </div>
              <div className="text-[11px] text-[#8dff5e] truncate">
                {designation || 'Super Admin'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
