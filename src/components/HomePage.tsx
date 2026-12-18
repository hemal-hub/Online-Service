import React, { useEffect, useState } from 'react';
import { SiteBannerConfig, ThemeMode, UserAccountProfile } from '../types';
import { validateRegistrationInput } from '../utils/userAuthLogic';
import { compressAvatarFile, validateAvatarFile } from '../utils/avatarUtils';
import { createDefaultSiteBanner } from '../utils/communityLogic';
import { fetchSiteBanner } from '../utils/communityService';
import { WebsiteBanner } from './WebsiteBanner';
import {
  createUserProfileInFirestore,
  fetchUserProfile,
  getFirebaseAuthProvidersConsoleUrl,
  getFirestoreConsoleUrl,
  mapFirebaseAuthError,
  registerWithEmailAndPassword,
  signInWithEmailAndPasswordAuth,
  signInWithGooglePopup,
  signOutFirebaseAuth,
} from '../utils/userDirectoryService';
import {
  ArrowRight,
  Camera,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  LogIn,
  Moon,
  Sun,
  UserPlus,
  X,
} from 'lucide-react';

interface HomePageProps {
  onAuthenticatedUser: (user: UserAccountProfile) => void;
  suspendedNotice?: string;
  themeMode?: ThemeMode;
  onToggleTheme?: () => void;
}

const heroAssetModules = import.meta.glob<string>('../assets/images/hero_hemal_studio*.jpg', {
  eager: true,
  import: 'default',
});
const HERO_IMAGE_PATH = Object.values(heroAssetModules)[0] || '';

export const HomePage: React.FC<HomePageProps> = ({
  onAuthenticatedUser,
  suspendedNotice,
  themeMode = 'light',
  onToggleTheme,
}) => {
  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');

  // Registration form fields
  const [fullName, setFullName] = useState('');
  const [shopName, setShopName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Login form fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Feedback states
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [needsEmailProvider, setNeedsEmailProvider] = useState(false);
  const [needsFirestoreSetup, setNeedsFirestoreSetup] = useState(false);
  const [infoNotice, setInfoNotice] = useState('');

  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [siteBanner, setSiteBanner] = useState<SiteBannerConfig>(() => createDefaultSiteBanner());

  useEffect(() => {
    let active = true;
    fetchSiteBanner().then((loaded) => {
      if (active) setSiteBanner(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  const scrollToAuth = (tab: 'register' | 'login') => {
    setAuthTab(tab);
    setFormError('');
    setInfoNotice('');
    setNeedsEmailProvider(false);
    setNeedsFirestoreSetup(false);
    const el = document.getElementById('auth-portal');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const err = validateAvatarFile(file);
    if (err) {
      setFormError(err);
      return;
    }
    setFormError('');
    try {
      const compressed = await compressAvatarFile(file);
      setPhotoUrl(compressed);
    } catch (uploadErr) {
      setFormError(
        uploadErr instanceof Error ? uploadErr.message : 'ছবি আপলোড করতে সমস্যা হয়েছে।'
      );
    }
  };

  const handleRegisterEmailPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setInfoNotice('');
    setNeedsEmailProvider(false);
    setNeedsFirestoreSetup(false);

    const validationErr = validateRegistrationInput(
      { fullName, shopName, mobile, address, email, password, photoUrl },
      true
    );
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    setBusy(true);
    try {
      const { user: fbUser, verificationSent } = await registerWithEmailAndPassword(
        email,
        password
      );

      // Save profile details to Firestore if verified, or notify user to verify email
      if (fbUser.emailVerified) {
        const created = await createUserProfileInFirestore({
          uid: fbUser.uid,
          fullName,
          shopName,
          photoUrl,
          mobile,
          address,
          email: fbUser.email || email,
          role: 'user',
          status: 'active',
          voucherCount: 0,
          cvCount: 0,
          adminNote: '',
        });
        onAuthenticatedUser(created);
      } else {
        // Store pending registration details temporarily so after verifying email & signing in they auto-save to Firestore
        try {
          localStorage.setItem(
            `hos_pending_profile_${fbUser.uid}`,
            JSON.stringify({
              fullName: fullName.trim(),
              shopName: shopName.trim(),
              photoUrl,
              mobile: mobile.trim(),
              address: address.trim(),
              email: email.trim().toLowerCase(),
            })
          );
        } catch {
          // ignore storage error
        }
        await signOutFirebaseAuth();
        setInfoNotice(
          verificationSent
            ? `আপনার ইমেইলে (${email.trim()}) একটি ভেরিফিকেশন লিংক পাঠানো হয়েছে। লিংকটিতে ক্লিক করে ভেরিফাই করার পর লগইন করুন—অথবা এখনই "Google দিয়ে অ্যাকাউন্ট তৈরি করুন" বাটনে ক্লিক করে সাথে সাথে প্রবেশ করুন।`
            : 'অ্যাকাউন্ট তৈরি হয়েছে। ইমেইল ভেরিফাই করে লগইন করুন অথবা Google দিয়ে সাইন-ইন করুন।'
        );
        setAuthTab('login');
        setLoginEmail(email.trim());
      }
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setFormError(mapped.message);
      setNeedsEmailProvider(Boolean(mapped.needsEmailProviderEnable));
      setNeedsFirestoreSetup(Boolean(mapped.needsFirestoreSetup));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignUpOrLogin = async (isRegisterMode: boolean) => {
    setFormError('');
    setInfoNotice('');
    setNeedsEmailProvider(false);
    setNeedsFirestoreSetup(false);
    setBusy(true);
    try {
      const fbUser = await signInWithGooglePopup();
      const existing = await fetchUserProfile(fbUser.uid);

      if (existing) {
        if (existing.status === 'suspended') {
          await signOutFirebaseAuth();
          setFormError(
            'আপনার অ্যাকাউন্টটি অ্যাডমিন কর্তৃক সাময়িকভাবে স্থগিত (Suspended) করা হয়েছে। অনুগ্রহ করে Hemal Online Service অ্যাডমিনের সাথে যোগাযোগ করুন।'
          );
          return;
        }
        onAuthenticatedUser(existing);
        return;
      }

      // New user via Google — combine form inputs if filled, else clean Google profile defaults
      const resolvedFullName =
        (isRegisterMode && fullName.trim()) || fbUser.displayName?.trim() || 'নতুন ইউজার';
      const resolvedShopName =
        (isRegisterMode && shopName.trim()) ||
        (fbUser.displayName ? `${fbUser.displayName} অনলাইন সার্ভিস` : 'অনলাইন সার্ভিস সেন্টার');
      const resolvedMobile = (isRegisterMode && mobile.trim()) || '01XXXXXXXXX';
      const resolvedAddress = (isRegisterMode && address.trim()) || 'বাংলাদেশ';
      const resolvedPhoto = (isRegisterMode && photoUrl) || fbUser.photoURL || '';

      const created = await createUserProfileInFirestore({
        uid: fbUser.uid,
        fullName: resolvedFullName,
        shopName: resolvedShopName,
        photoUrl: resolvedPhoto,
        mobile: resolvedMobile,
        address: resolvedAddress,
        email: fbUser.email || email || `${fbUser.uid}@hemalservice.local`,
        role: 'user',
        status: 'active',
        voucherCount: 0,
        cvCount: 0,
        adminNote: '',
      });
      onAuthenticatedUser(created);
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setFormError(mapped.message);
      setNeedsFirestoreSetup(Boolean(mapped.needsFirestoreSetup));
    } finally {
      setBusy(false);
    }
  };

  const handleLoginEmailPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setInfoNotice('');
    setNeedsEmailProvider(false);
    setNeedsFirestoreSetup(false);

    if (!loginEmail.trim() || !loginPassword.trim()) {
      setFormError('অনুগ্রহ করে ইমেইল এবং পাসওয়ার্ড উভয়ই লিখুন।');
      return;
    }

    setBusy(true);
    try {
      const fbUser = await signInWithEmailAndPasswordAuth(loginEmail, loginPassword);

      if (!fbUser.emailVerified) {
        await signOutFirebaseAuth();
        setFormError(
          'আপনার ইমেইল এখনো ভেরিফাই করা হয়নি। ইমেইলের ইনবক্স থেকে ভেরিফিকেশন লিংকে ক্লিক করে আবার লগইন করুন।'
        );
        return;
      }

      let profile = await fetchUserProfile(fbUser.uid);
      if (!profile) {
        // Hydrate from pending registration details if present
        let pending: Partial<UserAccountProfile> = {};
        try {
          const raw = localStorage.getItem(`hos_pending_profile_${fbUser.uid}`);
          if (raw) {
            pending = JSON.parse(raw);
            localStorage.removeItem(`hos_pending_profile_${fbUser.uid}`);
          }
        } catch {
          // ignore
        }
        profile = await createUserProfileInFirestore({
          uid: fbUser.uid,
          fullName: pending.fullName || fbUser.displayName || 'নিবন্ধিত ইউজার',
          shopName: pending.shopName || 'অনলাইন সার্ভিস সেন্টার',
          photoUrl: pending.photoUrl || fbUser.photoURL || '',
          mobile: pending.mobile || '01XXXXXXXXX',
          address: pending.address || 'বাংলাদেশ',
          email: fbUser.email || loginEmail.trim(),
          role: 'user',
          status: 'active',
          voucherCount: 0,
          cvCount: 0,
          adminNote: '',
        });
      }

      if (profile.status === 'suspended') {
        await signOutFirebaseAuth();
        setFormError(
          'আপনার অ্যাকাউন্টটি অ্যাডমিন কর্তৃক স্থগিত (Suspended) করা হয়েছে। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।'
        );
        return;
      }

      onAuthenticatedUser(profile);
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setFormError(mapped.message);
      setNeedsEmailProvider(Boolean(mapped.needsEmailProviderEnable));
      setNeedsFirestoreSetup(Boolean(mapped.needsFirestoreSetup));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="no-print min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 flex flex-col overflow-x-hidden transition-colors duration-200">
      {/* Strictly 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 px-6 lg:px-10">
        <div className="max-w-[1400px] mx-auto h-full flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-lg font-extrabold tracking-tight text-[#0B162C] dark:text-white whitespace-nowrap shrink-0"
          >
            Hemal Online Service
          </a>

          {/* Zone 2: Clean Single-Line Text Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#capabilities"
              className="hover:text-[#0B162C] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              সেবাসমূহ
            </a>
            <a
              href="#auth-portal"
              onClick={(e) => {
                e.preventDefault();
                scrollToAuth('register');
              }}
              className="hover:text-[#0B162C] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              অ্যাকাউন্ট খুলুন
            </a>
            <a
              href="#auth-portal"
              onClick={(e) => {
                e.preventDefault();
                scrollToAuth('login');
              }}
              className="hover:text-[#0B162C] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              ইউজার লগইন
            </a>
          </nav>

          {/* Zone 3: Primary Action + Theme Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={themeMode === 'dark' ? 'লাইট মোড' : 'ডার্ক মোড'}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {themeMode === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-[#1E3A8A]" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => scrollToAuth('login')}
              className="px-4 py-2 rounded-lg bg-[#0B162C] dark:bg-blue-600 hover:bg-[#162849] dark:hover:bg-blue-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              লগইন করুন
            </button>
          </div>
        </div>
      </header>

      {suspendedNotice && (
        <div className="bg-rose-50 border-b border-rose-200 px-6 py-3">
          <div className="max-w-[1400px] mx-auto text-xs font-medium text-rose-800" role="alert">
            {suspendedNotice}
          </div>
        </div>
      )}

      {/* Admin-Editable Website Spotlight Banner */}
      <WebsiteBanner
        banner={siteBanner}
        onPrimaryAction={() => scrollToAuth('register')}
      />

      {/* Hero Section — Balanced 2-Column Editorial Split */}
      <section className="px-6 lg:px-10 pt-10 pb-12 lg:pt-14 lg:pb-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-[1400px] mx-auto space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Copy & Focal CTA */}
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div className="space-y-5">
                <p className="text-xs font-semibold text-[#1E3A8A] dark:text-blue-400 tracking-wide">
                  Hemal Online Service · ডিজিটাল প্রিন্ট ও বিজনেস ম্যানেজমেন্ট প্ল্যাটফর্ম
                </p>

                <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-extrabold text-[#0B162C] dark:text-white tracking-tight leading-[1.15] text-balance max-w-xl">
                  প্রিমিয়াম ভাউচার, POS বিলিং ও প্রফেশনাল সিভি তৈরি করুন একটিই প্ল্যাটফর্মে
                </h1>

                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  আপনার কম্পিউটার ও অনলাইন সার্ভিস সেন্টারের জন্য নিজের নাম, ছবি, মোবাইল ও ঠিকানা
                  দিয়ে অ্যাকাউন্ট খুলুন। এক জায়গাতেই পান বিজনেস ড্যাশবোর্ড, POS ইনভয়েস, গ্রাহক ও স্টক
                  হিসাব, PDF টুলস এবং প্রিন্ট-রেডি ভাউচার ও ৬টি সিভি স্টুডিও।
                </p>
              </div>

              <div className="pt-8 space-y-5">
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => scrollToAuth('register')}
                    className="px-6 py-3 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    নতুন অ্যাকাউন্ট খুলুন
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToAuth('login')}
                    className="text-sm font-semibold text-[#0B162C] dark:text-slate-200 hover:text-[#1E3A8A] dark:hover:text-blue-400 transition-colors underline underline-offset-4 whitespace-nowrap"
                  >
                    ইতিমধ্যে অ্যাকাউন্ট আছে? লগইন করুন
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>A4 ল্যান্ডস্কেপ ২ কপি ভাউচার</span>
                  <span aria-hidden="true">·</span>
                  <span>১ ও ২ পাতার ৬টি সিভি ডিজাইন</span>
                  <span aria-hidden="true">·</span>
                  <span>প্রাতিষ্ঠানিক কাজ (ভর্তি ফরম, বেতন রশিদ, ভাউচার ও OMR)</span>
                </div>
              </div>
            </div>

            {/* Right Dominant Studio Visual */}
            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] lg:min-h-[380px] rounded-xl overflow-hidden border border-slate-200 bg-[#0B162C]">
                {HERO_IMAGE_PATH && !heroImgFailed ? (
                  <img
                    src={HERO_IMAGE_PATH}
                    alt="Hemal Online Service digital printing and CV voucher studio workspace"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col justify-between p-6 sm:p-8 bg-gradient-to-br from-[#0B162C] via-[#102347] to-[#1E3A8A] text-white">
                    <div className="flex items-center justify-between border-b border-white/15 pb-3">
                      <span className="text-xs font-bold tracking-wide text-[#E8C87A]">
                        HEMAL ONLINE SERVICE
                      </span>
                      <span className="text-[11px] font-mono-num text-slate-300">A4 · 300 DPI</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 my-5">
                      <div className="bg-white text-slate-900 rounded-lg p-3.5 shadow-lg space-y-2">
                        <div className="h-2 w-20 bg-[#0B162C] rounded-xs" />
                        <div className="h-1.5 w-28 bg-slate-300 rounded-xs" />
                        <div className="border-t border-slate-200 pt-2 space-y-1.5">
                          <div className="flex justify-between">
                            <span className="h-1.5 w-16 bg-slate-200 rounded-xs" />
                            <span className="h-1.5 w-8 bg-slate-300 rounded-xs" />
                          </div>
                          <div className="flex justify-between">
                            <span className="h-1.5 w-20 bg-slate-200 rounded-xs" />
                            <span className="h-1.5 w-8 bg-slate-300 rounded-xs" />
                          </div>
                        </div>
                        <div className="pt-2 border-t border-slate-200 flex justify-between items-center">
                          <span className="text-[9px] font-bold text-[#1E3A8A]">A4 2-UP VOUCHER</span>
                          <span className="h-2 w-10 bg-[#1E3A8A] rounded-xs" />
                        </div>
                      </div>

                      <div className="bg-white text-slate-900 rounded-lg p-3.5 shadow-lg space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            <div className="h-2 w-20 bg-[#1E3A8A] rounded-xs" />
                            <div className="h-1.5 w-14 bg-slate-300 rounded-xs" />
                          </div>
                          <div className="w-6 h-7 rounded-xs bg-slate-200 border border-slate-300" />
                        </div>
                        <div className="border-t border-slate-200 pt-2 space-y-1.5">
                          <div className="h-1.5 w-full bg-slate-200 rounded-xs" />
                          <div className="h-1.5 w-5/6 bg-slate-200 rounded-xs" />
                          <div className="h-1.5 w-3/4 bg-slate-200 rounded-xs" />
                        </div>
                        <div className="pt-1 flex justify-between items-center">
                          <span className="text-[9px] font-bold text-slate-600">CURRICULUM VITAE</span>
                          <span className="h-1.5 w-8 bg-[#C89B3C] rounded-xs" />
                        </div>
                      </div>
                    </div>

                    <div className="h-6" />
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B162C]/85 via-[#0B162C]/40 to-transparent p-5 text-white">
                  <div className="text-xs font-semibold text-[#E8C87A]">
                    প্রিন্ট-রেডি A4 স্টুডিও ইঞ্জিন
                  </div>
                  <div className="text-xs text-slate-200 mt-0.5">
                    প্রতিটি ইউজার অ্যাকাউন্টের জন্য আলাদা দোকানের হেডার, পণ্য তালিকা ও সংরক্ষিত আর্কাইভ
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Hairline-Divided Capability Strip */}
          <div
            id="capabilities"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-slate-200 dark:border-slate-800 pt-8 gap-8"
          >
            <div className="space-y-1.5">
              <div className="text-xs font-mono-num font-bold text-[#1E3A8A] dark:text-blue-400">01</div>
              <h2 className="text-sm font-bold text-[#0B162C] dark:text-white">বিজনেস ড্যাশবোর্ড ও POS</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                দৈনিক ও মাসিক বিক্রয় অ্যানালিটিক্স, অটো ইনভয়েস নম্বর, বকেয়া ট্র্যাকিং ও PDF ইনভয়েস এক্সপোর্ট।
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-mono-num font-bold text-[#1E3A8A] dark:text-blue-400">02</div>
              <h2 className="text-sm font-bold text-[#0B162C] dark:text-white">গ্রাহক, স্টক ও লাভ-ক্ষতি রিপোর্ট</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                গ্রাহকের অর্ডার ইতিহাস, লো-স্টক অ্যালার্ট এবং Excel/PDF আকারে দৈনিক, সাপ্তাহিক ও মাসিক রিপোর্ট।
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-mono-num font-bold text-[#1E3A8A] dark:text-blue-400">03</div>
              <h2 className="text-sm font-bold text-[#0B162C] dark:text-white">ভাউচার, ৬টি সিভি ও প্রাতিষ্ঠানিক কাজ</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                A4 ২-আপ ক্যাশ মেমো, ১ ও ২ পাতার প্রফেশনাল সিভি, ভর্তি ফরম, বেতন রশিদ, পরীক্ষার রুটিন ও OMR।
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-mono-num font-bold text-[#1E3A8A] dark:text-blue-400">04</div>
              <h2 className="text-sm font-bold text-[#0B162C] dark:text-white">ডিজিটাল সার্ভিস টুলস</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                PDF মার্জ ও স্প্লিট, ইমেজ রিসাইজ/কম্প্রেস, ডকুমেন্ট ফরম্যাটার এবং প্রিন্ট ও স্ক্যান অর্ডার ম্যানেজমেন্ট।
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Account Registration & User Login Portal */}
      <section id="auth-portal" className="px-6 lg:px-10 py-14 flex-1">
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Clean 3-Step User Onboarding Guide */}
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-3">
              <h2 className="text-2xl font-extrabold text-[#0B162C] tracking-tight">
                ইউজার অ্যাকাউন্ট খুলুন অথবা লগইন করুন
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                আপনার নাম, ছবি, মোবাইল নম্বর, ঠিকানা এবং ইমেইল ও পাসওয়ার্ড দিয়ে অ্যাকাউন্ট তৈরি করলে
                আপনার দোকানের নিজস্ব ভাউচার ও সিভি স্টুডিও চালু হয়ে যাবে।
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              <div className="p-5 flex items-start gap-3.5">
                <span className="text-xs font-mono-num font-bold text-[#1E3A8A] pt-0.5">01</span>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#0B162C]">নিজস্ব ইউজার প্রোফাইল তৈরি</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    নাম, দোকানের নাম, ছবি, মোবাইল, ঠিকানা ও ইমেইল-পাসওয়ার্ড দিয়ে সহজেই রেজিস্ট্রেশন
                    করুন।
                  </p>
                </div>
              </div>

              <div className="p-5 flex items-start gap-3.5">
                <span className="text-xs font-mono-num font-bold text-[#1E3A8A] pt-0.5">02</span>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#0B162C]">নিজস্ব দোকানের হেডার ও রেট কার্ড</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    আপনার প্রতিটি ভাউচারে আপনার দোকানের নাম, ঠিকানা ও সেভ করা পণ্যের দর অটোমেটিক যুক্ত
                    থাকবে।
                  </p>
                </div>
              </div>

              <div className="p-5 flex items-start gap-3.5">
                <span className="text-xs font-mono-num font-bold text-[#1E3A8A] pt-0.5">03</span>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#0B162C]">তাৎক্ষণিক A4 প্রিন্ট ও আর্কাইভ</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    A4 ল্যান্ডস্কেপ ২-আপ ভাউচার এবং ১ ও ২ পাতার গ্রাফিক ডিজাইনার সিভি এক ক্লিকেই প্রিন্ট
                    করুন।
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Registration & Login Card */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            {/* Segmented Mode Switcher */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setFormError('');
                  setInfoNotice('');
                  setNeedsEmailProvider(false);
                }}
                className={`flex-1 py-2.5 px-4 rounded-md text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  authTab === 'register'
                    ? 'bg-white text-[#0B162C] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B162C]'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                নতুন অ্যাকাউন্ট খুলুন
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setFormError('');
                  setInfoNotice('');
                  setNeedsEmailProvider(false);
                }}
                className={`flex-1 py-2.5 px-4 rounded-md text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  authTab === 'login'
                    ? 'bg-white text-[#0B162C] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B162C]'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                ইউজার লগইন
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium space-y-2 break-words overflow-hidden"
              >
                <p className="break-words">{formError}</p>
                {needsEmailProvider && (
                  <a
                    href={getFirebaseAuthProvidersConsoleUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#1E3A8A] underline break-all"
                  >
                    Firebase Console → Email/Password চালু করুন
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                )}
                {needsFirestoreSetup && (
                  <a
                    href={getFirestoreConsoleUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#1E3A8A] underline break-all"
                  >
                    Firebase Console → Firestore Database চেক/তৈরি করুন
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                )}
              </div>
            )}

            {infoNotice && (
              <div
                role="status"
                className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-start gap-2"
              >
                <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                <span>{infoNotice}</span>
              </div>
            )}

            {authTab === 'register' ? (
              <form onSubmit={handleRegisterEmailPassword} className="space-y-4">
                {/* Profile Photo Picker */}
                <div className="flex items-center gap-4 pb-2 border-b border-slate-100">
                  <div className="w-16 h-16 rounded-full border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt="ইউজারের ছবি প্রিভিউ"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Camera className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="text-xs font-semibold text-slate-800">
                      প্রোফাইল বা দোকানের ছবি (Photo)
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor="reg-photo-upload"
                        className="cursor-pointer px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Camera className="w-3.5 h-3.5 text-[#1E3A8A]" />
                        {photoUrl ? 'ছবি পরিবর্তন করুন' : 'ছবি আপলোড করুন'}
                      </label>
                      <input
                        id="reg-photo-upload"
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="sr-only"
                      />
                      {photoUrl && (
                        <button
                          type="button"
                          onClick={() => setPhotoUrl('')}
                          aria-label="প্রোফাইল ছবি মুছুন"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="reg-full-name"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      আপনার পূর্ণ নাম *
                    </label>
                    <input
                      id="reg-full-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="যেমন: মো: রফিকুল ইসলাম"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-shop-name"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      দোকান / প্রতিষ্ঠানের নাম *
                    </label>
                    <input
                      id="reg-shop-name"
                      type="text"
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      placeholder="যেমন: ডিজিটাল কম্পিউটার পয়েন্ট"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="reg-mobile"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      মোবাইল নম্বর *
                    </label>
                    <input
                      id="reg-mobile"
                      type="tel"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-address"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      ঠিকানা *
                    </label>
                    <input
                      id="reg-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="বাজার / রোড, উপজেলা, জেলা"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      ইমেইল ঠিকানা *
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="example@gmail.com"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *
                    </label>
                    <div className="relative">
                      <input
                        id="reg-password"
                        type={showRegPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((p) => !p)}
                        aria-label={showRegPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700"
                      >
                        {showRegPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-2 space-y-2.5">
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                  >
                    {busy ? 'অ্যাকাউন্ট তৈরি হচ্ছে...' : 'ইমেইল ও পাসওয়ার্ড দিয়ে অ্যাকাউন্ট খুলুন'}
                  </button>

                  <div className="relative py-1 flex items-center">
                    <div className="flex-1 border-t border-slate-200" />
                    <span className="px-3 text-[11px] text-slate-400">অথবা তাৎক্ষণিক রেজিস্ট্রেশন</span>
                    <div className="flex-1 border-t border-slate-200" />
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleGoogleSignUpOrLogin(true)}
                    className="w-full py-2.5 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-800 text-xs font-semibold transition-colors"
                  >
                    Google অ্যাকাউন্ট দিয়ে সরাসরি ইউজার হোন
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleLoginEmailPassword} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    আপনার নিবন্ধিত ইমেইল *
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    পাসওয়ার্ড *
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((p) => !p)}
                      aria-label={showLoginPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700"
                    >
                      {showLoginPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="pt-2 space-y-2.5">
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                  >
                    {busy ? 'লগইন হচ্ছে...' : 'লগইন করুন'}
                  </button>

                  <div className="relative py-1 flex items-center">
                    <div className="flex-1 border-t border-slate-200" />
                    <span className="px-3 text-[11px] text-slate-400">অথবা</span>
                    <div className="flex-1 border-t border-slate-200" />
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleGoogleSignUpOrLogin(false)}
                    className="w-full py-2.5 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-800 text-xs font-semibold transition-colors"
                  >
                    Google দিয়ে লগইন করুন
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 lg:px-10 py-6">
        <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="font-semibold text-[#0B162C] dark:text-white">Hemal Online Service</div>
          <span>© {new Date().getFullYear()} Hemal Online Service</span>
        </div>
      </footer>
    </div>
  );
};
