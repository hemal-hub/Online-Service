import React, { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { ShopProfile } from '../types';

interface LockScreenProps {
  shop: ShopProfile;
  onUnlock: () => void;
}

const ACCESS_PASSWORD = 'hemal521';

export const LockScreen: React.FC<LockScreenProps> = ({ shop, onUnlock }) => {
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim() === ACCESS_PASSWORD) {
      setError('');
      onUnlock();
    } else {
      setError('পাসওয়ার্ডটি সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।');
    }
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-[0_12px_36px_rgba(15,23,42,0.08)] p-8 space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-500">
            নিরাপত্তা যাচাই · প্রিমিয়াম ভাউচার ও সিভি স্টুডিও
          </p>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            {shop.name}
          </h1>
          <p className="text-sm text-slate-600">
            সফটওয়্যারে প্রবেশ করতে নির্ধারিত পাসওয়ার্ড দিন।
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="studio-password"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              পাসওয়ার্ড
            </label>
            <div className="relative">
              <input
                id="studio-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                autoFocus
                placeholder="পাসওয়ার্ড লিখুন"
                className="w-full bg-white border border-slate-300 rounded-lg pl-3.5 pr-11 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" aria-hidden="true" />
            প্রবেশ করুন
          </button>
        </form>
      </div>
    </div>
  );
};
