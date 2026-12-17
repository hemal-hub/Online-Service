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
        className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-sm font-bold text-[#0B162C] flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
              অ্যাডমিন পরিচিতি ও ছবি পরিবর্তন
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              এখানে দেওয়া আপনার নাম, পদবি ও ছবি অ্যাডমিন প্যানেল এবং সকল ইউজার প্যানেলে একসাথে দেখাবে।
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetDefault}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1 shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            ডিফল্ট
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium"
          >
            {errorMsg}
          </div>
        )}

        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-full border-2 border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center shrink-0">
            {photoUrl && !previewFailed ? (
              <img
                src={photoUrl}
                alt={displayName || 'Admin'}
                referrerPolicy="no-referrer"
                onError={() => setPreviewFailed(true)}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <ShieldCheck className="w-8 h-8 text-slate-400" />
            )}
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="admin-profile-photo-upload"
                className="cursor-pointer px-3.5 py-2 rounded-lg bg-[#0B162C] hover:bg-[#162849] text-white text-xs font-semibold inline-flex items-center gap-1.5"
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
                  className="px-3 py-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold"
                >
                  ছবি সরান
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              সর্বোচ্চ ৬৫ KB সাইজে স্বয়ংক্রিয়ভাবে অপ্টিমাইজ হয়ে সংরক্ষিত হবে।
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="admin-display-name" className="block text-xs font-medium text-slate-700 mb-1">
              অ্যাডমিনের নাম *
            </label>
            <input
              id="admin-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Niloy Ahmed Hemal"
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div>
            <label htmlFor="admin-designation" className="block text-xs font-medium text-slate-700 mb-1">
              পদবি / পরিচিতি *
            </label>
            <input
              id="admin-designation"
              type="text"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="প্রতিষ্ঠাতা ও অ্যাডমিন · Hemal Online Service"
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            {saving ? 'সংরক্ষণ হচ্ছে...' : 'প্রোফাইল সংরক্ষণ করুন'}
          </button>
        </div>
      </form>

      {/* Right Column: Live Side-by-Side Preview */}
      <div className="lg:col-span-5 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="text-xs font-bold text-slate-600">
            ইউজার প্যানেলে যেমন দেখাবে (প্রিভিউ)
          </div>
          <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 flex items-center gap-3">
            {photoUrl && !previewFailed ? (
              <img
                src={photoUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover object-top border border-slate-300 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#0B162C] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {(displayName || 'A').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[#0B162C] truncate">
                  {displayName || 'Admin'}
                </span>
                <span className="text-[10px] font-bold text-[#1E3A8A] inline-flex items-center gap-0.5">
                  <ShieldCheck className="w-3 h-3" />
                  অ্যাডমিন
                </span>
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                {designation || 'অ্যাডমিন'}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#0B162C] text-white rounded-xl p-5 space-y-3">
          <div className="text-xs font-semibold text-slate-300">
            অ্যাডমিন সাইডবারে যেমন দেখাবে (প্রিভিউ)
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/10">
            {photoUrl && !previewFailed ? (
              <img
                src={photoUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover object-top border border-[#E8C87A]/50 shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-[#1E3A8A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {(displayName || 'A').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate">
                {displayName || 'Admin'}
              </div>
              <div className="text-[11px] text-[#E8C87A] truncate">
                {designation || 'Super Admin'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
