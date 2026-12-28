import React, { useEffect, useRef, useState } from 'react';
import { SiteBannerConfig, ThemeMode, UserAccountProfile } from '../types';
import { validateRegistrationInput } from '../utils/userAuthLogic';
import { compressAvatarFile, validateAvatarFile } from '../utils/avatarUtils';
import { createDefaultSiteBanner } from '../utils/communityLogic';
import { fetchSiteBanner } from '../utils/communityService';
import { WebsiteBanner } from './WebsiteBanner';
import { HemalHexLogo } from './HemalHexLogo';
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
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  Camera,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  LogIn,
  Mail,
  Send,
  UserPlus,
  Wrench,
  X,
} from 'lucide-react';

interface HomePageProps {
  onAuthenticatedUser: (user: UserAccountProfile) => void;
  suspendedNotice?: string;
  themeMode?: ThemeMode;
  onToggleTheme?: () => void;
}

const FIXED_PORTRAIT_URL = '/assets/aistudio/hemal-homepage-1920x1080_1fa88425.png';

type NavKey = 'HOME' | 'SERVICES' | 'ABOUT' | 'PROJECTS' | 'AUTH';

const NAV_ITEMS: Array<{ key: NavKey; label: string; target: string }> = [
  { key: 'HOME', label: 'হোম', target: '#home' },
  { key: 'SERVICES', label: 'সেবাসমূহ', target: '#services' },
  { key: 'ABOUT', label: 'বিস্তারিত', target: '#about' },
  { key: 'PROJECTS', label: 'টুলস', target: '#projects' },
  { key: 'AUTH', label: 'অ্যাকাউন্ট', target: '#auth-portal' },
];

const FEATURED_MODULES = [
  {
    num: '01',
    title: 'বিজনেস ড্যাশবোর্ড ও POS',
    tag: 'BILLING · ANALYTICS',
    desc: 'দৈনিক ও মাসিক বিক্রয় অ্যানালিটিক্স, অটো ইনভয়েস নম্বর, বকেয়া হিসাব এবং PDF ইনভয়েস এক্সপোর্ট।',
    icon: FileSpreadsheet,
    tone: 'text-[#8dff5e] border-[#8dff5e]/30 bg-[#8dff5e]/10',
  },
  {
    num: '02',
    title: 'A4 ২-আপ ভাউচার ও ৬টি সিভি',
    tag: 'PRINT STUDIO · 300 DPI',
    desc: 'ল্যান্ডস্কেপে ২ কপি ক্যাশ মেমো এবং ১ ও ২ পাতার গ্রাফিক ডিজাইনার প্রফেশনাল সিভি স্টুডিও।',
    icon: FileText,
    tone: 'text-[#34e7ff] border-[#34e7ff]/30 bg-[#34e7ff]/10',
  },
  {
    num: '03',
    title: 'ছবি এডিট ও ডিজিটাল টুলস',
    tag: 'PHOTO · PDF · CONVERT',
    desc: 'পাসপোর্ট সাইজ ক্রপ, শক্তিশালী ব্যাকগ্রাউন্ট রিমুভ, ফটো অ্যাডজাস্টমেন্ট, PDF মার্জ ও কনভার্টার।',
    icon: Wrench,
    tone: 'text-[#2bf2b6] border-[#2bf2b6]/30 bg-[#2bf2b6]/10',
  },
  {
    num: '04',
    title: 'মাদ্রাসার কাজ ও রেজাল্ট শিট',
    tag: 'ACADEMIC · ROUTINE',
    desc: 'সাপ্তাহিক পরিক্ষার তালিকা, নূরানী পরীক্ষার রুটিন এবং A4 ল্যান্ডস্কেপ ২-কপি রেজাল্ট শিট মেকার।',
    icon: BookOpenCheck,
    tone: 'text-[#c4ff64] border-[#c4ff64]/30 bg-[#c4ff64]/10',
  },
];

/**
 * Calm face-safe digital particles canvas layered behind scrollable sections.
 */
const AmbientParticlesCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = 0;
    let H = 0;
    let DPR = 1;
    let rafId = 0;
    let seed = 20261228;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const palette = ['126,255,178', '74,240,255', '200,255,122', '255,255,255'];

    type Particle = {
      x: number;
      y: number;
      size: number;
      alpha: number;
      color: string;
      vx: number;
      vy: number;
      phase: number;
      twinkle: number;
      cross: boolean;
    };
    let particles: Particle[] = [];

    const inFaceZone = (x: number, y: number) => {
      const dx = (x - W * 0.62) / (W * 0.2);
      const dy = (y - H * 0.44) / (H * 0.42);
      return dx * dx + dy * dy < 1;
    };

    const build = () => {
      seed = 20261228;
      particles = [];
      let guard = 0;
      while (particles.length < 52 && guard < 800) {
        guard++;
        const x = rnd() * W;
        const y = rnd() * H;
        if (inFaceZone(x, y)) continue;
        const leftSide = x < W * 0.45;
        particles.push({
          x,
          y,
          size: leftSide ? 0.6 + rnd() * 0.95 : 0.7 + rnd() * 1.4,
          alpha: leftSide ? 0.14 + rnd() * 0.24 : 0.2 + rnd() * 0.42,
          color: palette[Math.floor(rnd() * palette.length)],
          vx: (rnd() - 0.35) * 0.08,
          vy: -(0.04 + rnd() * 0.16),
          phase: rnd() * Math.PI * 2,
          twinkle: 0.5 + rnd() * 1.2,
          cross: rnd() > 0.84,
        });
      }
    };

    const resize = () => {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      build();
    };

    const t0 = performance.now();
    const draw = (now: number) => {
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      for (const p of particles) {
        if (!reduceMotion) {
          p.x += p.vx + Math.sin(t * 0.32 + p.phase) * 0.045;
          p.y += p.vy;
          if (p.y < -10) {
            p.y = H + 10;
            p.x = rnd() * W;
          }
          if (p.x < -10) p.x = W + 10;
          if (p.x > W + 10) p.x = -10;
        }
        const tw = 0.62 + 0.38 * Math.sin(t * p.twinkle + p.phase);
        ctx.fillStyle = `rgba(${p.color},${(p.alpha * tw).toFixed(3)})`;
        if (p.cross) {
          const s = p.size * 2.5;
          ctx.fillRect(p.x - s, p.y - 0.5, s * 2, 1);
          ctx.fillRect(p.x - 0.5, p.y - s, 1, s * 2);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (!reduceMotion) rafId = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    if (reduceMotion) draw(performance.now());
    else rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[2] w-full h-full pointer-events-none"
    />
  );
};

export const HomePage: React.FC<HomePageProps> = ({
  onAuthenticatedUser,
  suspendedNotice,
}) => {
  const [activeNav, setActiveNav] = useState<NavKey>('HOME');
  const [contactOpen, setContactOpen] = useState(false);
  const [contactSentRef, setContactSentRef] = useState('');
  const [cfName, setCfName] = useState('');
  const [cfEmail, setCfEmail] = useState('');
  const [cfMessage, setCfMessage] = useState('');
  const [cfError, setCfError] = useState('');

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
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [scrolledDepth, setScrolledDepth] = useState(0);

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

  // Subtle dimming veil ONLY (never moves the portrait!) + active nav spy on scroll
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const vh = window.innerHeight || 900;
      setScrolledDepth(Math.min(1, y / (vh * 0.72)));

      const sections: Array<{ key: NavKey; id: string }> = [
        { key: 'AUTH', id: 'auth-portal' },
        { key: 'PROJECTS', id: 'projects' },
        { key: 'ABOUT', id: 'about' },
        { key: 'SERVICES', id: 'services' },
        { key: 'HOME', id: 'home' },
      ];
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= vh * 0.38) {
            setActiveNav(s.key);
            break;
          }
        }
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!contactOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContactOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [contactOpen]);

  const scrollToSection = (selector: string, navKey?: NavKey) => {
    if (navKey) setActiveNav(navKey);
    const el = document.querySelector(selector);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToAuth = (tab: 'register' | 'login') => {
    setAuthTab(tab);
    setFormError('');
    setInfoNotice('');
    setNeedsEmailProvider(false);
    setNeedsFirestoreSetup(false);
    scrollToSection('#auth-portal', 'AUTH');
  };

  const openContact = () => {
    setCfError('');
    setContactSentRef('');
    setContactOpen(true);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfName.trim()) {
      setCfError('অনুগ্রহ করে আপনার নাম লিখুন।');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cfEmail.trim())) {
      setCfError('সঠিক ইমেইল ঠিকানা লিখুন।');
      return;
    }
    if (!cfMessage.trim()) {
      setCfError('আপনার বার্তা লিখুন।');
      return;
    }
    setCfError('');
    const code = String(Math.floor(1000 + Math.random() * 9000));
    setContactSentRef(`TRANSMISSION ID // HM-${code}`);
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
    <div className="no-print relative min-h-screen bg-[#02060a] text-[#f2fbff] overflow-x-hidden">
      {/* ================================================================
          FIXED STATIONARY PORTRAIT BACKGROUND (ZERO PARALLAX / ZERO MOVE)
          ================================================================ */}
      <div
        aria-hidden="true"
        data-testid="fixed-hero-bg"
        className="fixed inset-0 z-0 overflow-hidden bg-[#02060a] pointer-events-none select-none"
      >
        {!portraitFailed && (
          <img
            src={FIXED_PORTRAIT_URL}
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-[center_center] max-md:object-[68%_24%]"
            onError={() => setPortraitFailed(true)}
            draggable={false}
          />
        )}

        {/* Feathered left scrim cleanly hides baked-in hero copy & clears face completely */}
        <div
          className="absolute inset-0 hidden md:block"
          style={{
            background:
              'linear-gradient(90deg, #02060a 0%, #02060a 40.5%, rgba(2,6,10,0.98) 45%, rgba(2,6,10,0.82) 48%, rgba(2,6,10,0.22) 51%, rgba(2,6,10,0) 53.5%)',
          }}
        />
        {/* Mobile portrait gradient scrim — keeps face visible at top, high-contrast dark backing behind copy */}
        <div
          className="absolute inset-0 md:hidden"
          style={{
            background:
              'linear-gradient(180deg, rgba(2,6,10,0.72) 0%, rgba(2,6,10,0.28) 14%, rgba(2,6,10,0.52) 32%, rgba(2,6,10,0.86) 46%, rgba(2,6,10,0.95) 66%, #02060a 88%)',
          }}
        />

        {/* Top scrim covers baked-in top navbar cleanly */}
        <div
          className="absolute inset-x-0 top-0 h-[22vh]"
          style={{
            background:
              'linear-gradient(180deg, #02060a 0%, #02060a 48%, rgba(2,6,10,0.82) 66%, rgba(2,6,10,0) 100%)',
          }}
        />

        {/* Bottom scrim covers baked-in bottom domain strip cleanly */}
        <div
          className="absolute inset-x-0 bottom-0 h-[34vh]"
          style={{
            background:
              'linear-gradient(0deg, #02060a 0%, #02060a 36%, rgba(2,6,10,0.82) 56%, rgba(2,6,10,0.32) 78%, rgba(2,6,10,0) 100%)',
          }}
        />

        {/* Right edge scrim softens baked-in right rail */}
        <div
          className="absolute inset-y-0 right-0 w-[10vw]"
          style={{
            background:
              'linear-gradient(270deg, #02060a 0%, rgba(2,6,10,0.88) 42%, rgba(2,6,10,0) 100%)',
          }}
        />

        {/* Emerald/cyan ambient tint matching template */}
        <div
          className="absolute inset-0 mix-blend-screen"
          style={{
            background:
              'radial-gradient(50vw 52vh at 8% 82%, rgba(20,255,158,0.11), transparent 70%), radial-gradient(42vw 46vh at 88% 20%, rgba(22,150,255,0.09), transparent 72%)',
          }}
        />

        {/* Gentle scroll readability veil — fades darkness ONLY, image stays 100% locked */}
        <div
          className="absolute inset-0 bg-[#02060a] transition-opacity duration-300"
          style={{ opacity: Number((scrolledDepth * 0.62).toFixed(3)) }}
        />
      </div>

      {/* Subtle atmospheric FX */}
      <AmbientParticlesCanvas />
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[3] cyber-scanlines opacity-20 pointer-events-none"
      />

      {/* Edge Circuit SVGs */}
      <svg
        aria-hidden="true"
        viewBox="0 0 430 330"
        fill="none"
        className="fixed -left-8 top-28 z-[4] w-72 sm:w-96 opacity-30 pointer-events-none hidden sm:block"
      >
        <defs>
          <linearGradient id="hp-ct1" x1="0" y1="0" x2="430" y2="330" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#8dff5e" stopOpacity="0" />
            <stop offset="0.45" stopColor="#56f7ae" stopOpacity="0.6" />
            <stop offset="1" stopColor="#2fd8ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M-10 58 H74 L104 88 H196 L226 58 H320" stroke="url(#hp-ct1)" strokeWidth="1" />
        <path d="M-10 96 H52 L86 130 H170 L198 102 H268 L298 132 H390" stroke="url(#hp-ct1)" strokeWidth="1" />
        <path d="M104 88 V148 L132 176 V236" stroke="url(#hp-ct1)" strokeWidth="1" />
        <circle cx="104" cy="88" r="3" fill="#7dff8f" />
        <circle cx="226" cy="58" r="3" fill="#5ef3d0" />
        <circle cx="298" cy="132" r="2.6" fill="#3bdcff" />
      </svg>

      {/* ================================================================
          FIXED GLASS TOP NAVBAR (Matches template_f3ef5862.html)
          ================================================================ */}
      <header className="fixed top-3 sm:top-5 inset-x-0 z-40 px-3 sm:px-6 lg:px-14">
        <nav
          aria-label="Primary navigation"
          className="cyber-glass cyber-hairline-top relative h-[60px] sm:h-[70px] max-w-[1680px] mx-auto rounded-[18px] px-4 sm:px-6 flex items-center justify-between gap-4"
        >
          {/* Subtle bottom-left lime accent hairline */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-7 -bottom-px w-28 h-px bg-gradient-to-r from-[#8dff5e] via-[#2bf2b6]/40 to-transparent shadow-[0_0_12px_rgba(100,255,150,0.45)]"
          />

          {/* Brand Zone */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('#home', 'HOME');
            }}
            className="group inline-flex items-center gap-3 whitespace-nowrap shrink-0"
          >
            <HemalHexLogo
              className="w-8 h-8 sm:w-9 sm:h-9 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105 drop-shadow-[0_0_12px_rgba(70,255,185,0.4)]"
              idSuffix="nav"
            />
            <span className="text-lg sm:text-[20px] font-bold tracking-[0.2em] text-[#f4fdff] drop-shadow-[0_0_18px_rgba(90,255,210,0.28)]">
              HEMAL
            </span>
          </a>

          {/* Center Nav Links */}
          <ul className="hidden lg:flex items-center gap-7 m-0 p-0 list-none">
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.key;
              return (
                <li key={item.key}>
                  <a
                    href={item.target}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection(item.target, item.key);
                    }}
                    className={`relative inline-block py-2 text-[12px] font-medium tracking-[0.16em] whitespace-nowrap transition-colors ${
                      isActive ? 'text-white' : 'text-[#def1f6]/65 hover:text-white'
                    }`}
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className={`absolute left-1/2 -bottom-0.5 h-[2px] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#8dff5e] to-[#2bf2b6] shadow-[0_0_10px_rgba(90,255,170,0.85)] transition-all duration-300 ${
                        isActive ? 'w-5 opacity-100' : 'w-0 opacity-0'
                      }`}
                    />
                  </a>
                </li>
              );
            })}
          </ul>

          {/* Right Primary CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => scrollToAuth('login')}
              className="cyber-ghost hidden sm:inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-[11px] font-semibold tracking-[0.12em] whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-[#7dffb3]" />
              লগইন
            </button>
            <button
              type="button"
              onClick={openContact}
              className="cyber-cta group inline-flex items-center gap-2.5 h-10 sm:h-11 pl-4 pr-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <span className="hidden sm:inline">যোগাযোগ করুন</span>
              <span className="sm:hidden">যোগাযোগ</span>
              <span className="w-7 h-7 rounded-lg bg-[#021e10]/15 grid place-items-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>
        </nav>

        {suspendedNotice && (
          <div className="max-w-[1680px] mx-auto mt-2.5 px-4 py-2.5 rounded-xl bg-rose-950/85 border border-rose-500/40 backdrop-blur-md text-xs font-medium text-rose-200" role="alert">
            {suspendedNotice}
          </div>
        )}
      </header>

      {/* ================================================================
          RIGHT FIXED SOCIAL RAIL (Desktop)
          ================================================================ */}
      <aside
        aria-label="Social links"
        className="hidden xl:flex fixed right-6 top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-3"
      >
        <span className="w-px h-10 bg-gradient-to-b from-transparent to-[#82ffd4]/55" />
        <a
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub"
          className="cyber-ghost w-9 h-9 rounded-[10px] grid place-items-center text-[#d6f4f0]/75 hover:text-[#c9ffb0]"
        >
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
            <path d="M12 .6C5.7.6.6 5.7.6 12c0 5.05 3.27 9.33 7.81 10.84.57.1.78-.25.78-.55v-2.15c-3.18.69-3.85-1.35-3.85-1.35-.52-1.32-1.27-1.67-1.27-1.67-1.04-.7.08-.69.08-.69 1.15.08 1.75 1.18 1.75 1.18 1.02 1.75 2.67 1.24 3.32.95.1-.74.4-1.24.72-1.53-2.53-.29-5.2-1.27-5.2-5.63 0-1.25.44-2.26 1.17-3.06-.12-.29-.51-1.45.11-3.02 0 0 .96-.31 3.13 1.17a10.8 10.8 0 0 1 5.7 0c2.17-1.48 3.13-1.17 3.13-1.17.62 1.57.23 2.73.11 3.02.73.8 1.17 1.81 1.17 3.06 0 4.37-2.67 5.34-5.21 5.62.41.35.77 1.05.77 2.12v3.14c0 .31.21.66.79.55A11.41 11.41 0 0 0 23.4 12C23.4 5.7 18.3.6 12 .6Z" />
          </svg>
        </a>
        <a
          href="https://www.linkedin.com"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="LinkedIn"
          className="cyber-ghost w-9 h-9 rounded-[10px] grid place-items-center text-[#d6f4f0]/75 hover:text-[#c9ffb0]"
        >
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
            <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13ZM7.12 20.45H3.55V9h3.57v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0Z" />
          </svg>
        </a>
        <a
          href="https://x.com"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="X"
          className="cyber-ghost w-9 h-9 rounded-[10px] grid place-items-center text-[#d6f4f0]/75 hover:text-[#c9ffb0]"
        >
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
            <path d="M18.9 2h3.1l-6.8 7.8L23.2 22h-6.3l-4.9-6.4L6.4 22H3.3l7.3-8.3L1.1 2h6.4l4.4 5.9L18.9 2Zm-1.1 18h1.7L7.6 3.9H5.8L17.8 20Z" />
          </svg>
        </a>
        <span className="w-px h-10 bg-gradient-to-b from-[#82ffd4]/55 to-transparent" />
        <span className="font-mono text-[8.5px] tracking-[0.28em] text-[#c6eee4]/55 [writing-mode:vertical-rl] select-none">
          HEMAL ONLINE SERVICE
        </span>
      </aside>

      {/* ================================================================
          SCROLLABLE FOREGROUND CONTENT OVER FIXED PORTRAIT
          ================================================================ */}
      <main className="relative z-10">
        {/* SECTION 1: HERO (Full 100svh viewport) */}
        <section
          id="home"
          className="min-h-[100svh] flex flex-col justify-between px-4 sm:px-8 lg:px-14 pt-28 sm:pt-32 pb-6 sm:pb-8 max-w-[1680px] mx-auto"
        >
          <div className="my-auto pt-28 pb-8 sm:py-10 lg:pl-6 max-w-[680px] panel-enter">
            {/* Eyebrow pill */}
            <div className="inline-flex items-center gap-2 sm:gap-3 min-h-9 py-1.5 px-3 sm:px-4 rounded-full border border-[#7affd2]/25 bg-[#0a1e1e]/82 backdrop-blur-md shadow-[0_10px_26px_rgba(0,0,0,0.3)] max-w-full">
              <span className="cyber-dot-ping shrink-0" aria-hidden="true">
                <i />
              </span>
              <span className="text-[10.5px] sm:text-xs font-medium tracking-wide text-[#d9f6ee]">
                ভাউচার <b className="text-[#2bf2b6] mx-1">•</b> সিভি <b className="text-[#2bf2b6] mx-1">•</b> ছবি এডিট{' '}
                <b className="text-[#2bf2b6] mx-1">•</b> মাদ্রাসার কাজ
              </span>
            </div>

            {/* Hero Display Title */}
            <h1 className="mt-6 uppercase flex flex-col items-start">
              <span
                className="text-3xl sm:text-[42px] lg:text-[48px] xl:text-[54px] font-semibold leading-[1.08] tracking-[-0.025em] text-[#f4fcff] md:whitespace-nowrap"
                style={{ textShadow: '0 4px 34px rgba(0,10,18,0.65)' }}
              >
                HEMAL ONLINE
              </span>
              <span className="mt-1 text-[38px] sm:text-5xl lg:text-[58px] xl:text-[68px] font-extrabold leading-[1.06] tracking-[-0.04em] cyber-grad-text drop-shadow-[0_0_26px_rgba(45,238,205,0.22)] md:whitespace-nowrap">
                SERVICE STUDIO
              </span>
            </h1>

            <p className="mt-5 text-[15px] sm:text-[17px] lg:text-[18px] leading-[1.68] text-[#d4e8ed]/88 max-w-[560px]">
              প্রিমিয়াম ভাউচার ও <span className="text-[#b6ffdc] font-semibold">প্রফেশনাল সিভি স্টুডিও।</span>
            </p>
            <p className="mt-2 text-xs sm:text-sm text-[#a6c9cf]/80 max-w-[540px]">
              POS বিলিং, A4 ল্যান্ডস্কেপ ২-আপ ভাউচার, ৬টি প্রফেশনাল সিভি, ছবি এডিট ও ব্যাকগ্রাউন্ট রিমুভ, রেজাল্ট শিট এবং মাদ্রাসার কাজ — সবকিছু একটিই আধুনিক প্ল্যাটফর্মে।
            </p>

            {/* Primary Hero Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => scrollToAuth('register')}
                className="cyber-cta group inline-flex items-center gap-3 h-[52px] pl-6 pr-2.5 rounded-[14px] text-[12.5px] font-bold whitespace-nowrap cursor-pointer"
              >
                <span>অ্যাকাউন্ট খুলুন</span>
                <span className="w-8 h-8 rounded-[9px] bg-[#022011]/15 grid place-items-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5">
                  <ArrowDownRight className="w-4 h-4" />
                </span>
              </button>

              <button
                type="button"
                onClick={openContact}
                className="cyber-ghost group inline-flex items-center gap-3 h-[52px] pl-6 pr-3 rounded-[14px] text-[12.5px] font-bold whitespace-nowrap cursor-pointer"
              >
                <span>যোগাযোগ করুন</span>
                <span className="w-7 h-7 rounded-lg bg-[#46ffbe]/10 border border-[#78ffd2]/25 text-[#9dffd2] grid place-items-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => scrollToAuth('login')}
                className="text-xs font-semibold text-[#8ff7c8] hover:text-[#c4ff64] underline underline-offset-4 px-2 py-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                লগইন করুন →
              </button>
            </div>
          </div>

          {/* Bottom 3-Column Studio Highlights Strip */}
          <div className="cyber-glass cyber-hairline-top rounded-[18px] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#8cffd4]/15 overflow-hidden">
            <button
              type="button"
              onClick={() => scrollToSection('#services', 'SERVICES')}
              className="group text-left px-6 py-4 sm:py-5 flex items-center gap-4 hover:bg-white/[0.025] transition-colors cursor-pointer"
            >
              <span className="w-11 h-11 rounded-[13px] shrink-0 grid place-items-center border border-[#7effd4]/35 bg-gradient-to-br from-[#54ffb4]/20 to-[#146e82]/10 text-[#a5ffb2] transition-transform duration-300 group-hover:-translate-y-0.5">
                <FileSpreadsheet className="w-5 h-5" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-[13px] sm:text-[14px] font-semibold text-[#f0fbff]">
                  <span className="font-mono text-[9.5px] text-[#74f7b6]">01</span>
                  ভাউচার ও POS বিলিং
                </span>
                <span className="block mt-1 text-[11px] sm:text-xs text-[#c8e6ea]/70 truncate">
                  A4 ল্যান্ডস্কেপ ২-আপ মেমো · অটো হিসাব
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('#projects', 'PROJECTS')}
              className="group text-left px-6 py-4 sm:py-5 flex items-center gap-4 hover:bg-white/[0.025] transition-colors cursor-pointer"
            >
              <span className="w-11 h-11 rounded-[13px] shrink-0 grid place-items-center border border-[#64e1ff]/35 bg-gradient-to-br from-[#3cdcff]/20 to-[#145a82]/10 text-[#7cecff] transition-transform duration-300 group-hover:-translate-y-0.5">
                <FileText className="w-5 h-5" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-[13px] sm:text-[14px] font-semibold text-[#f0fbff]">
                  <span className="font-mono text-[9.5px] text-[#74f7b6]">02</span>
                  সিভি ও ডকুমেন্ট স্টুডিও
                </span>
                <span className="block mt-1 text-[11px] sm:text-xs text-[#c8e6ea]/70 truncate">
                  ৬টি প্রফেশনাল সিভি · ভর্তি ফরম · OMR
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => scrollToAuth('register')}
              className="group text-left px-6 py-4 sm:py-5 flex items-center gap-4 hover:bg-white/[0.025] transition-colors cursor-pointer"
            >
              <span className="w-11 h-11 rounded-[13px] shrink-0 grid place-items-center border border-[#beff82]/35 bg-gradient-to-br from-[#b4ff6e]/18 to-[#1e6e64]/10 text-[#d2ff82] transition-transform duration-300 group-hover:-translate-y-0.5">
                <BookOpenCheck className="w-5 h-5" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-[13px] sm:text-[14px] font-semibold text-[#f0fbff]">
                  <span className="font-mono text-[9.5px] text-[#74f7b6]">03</span>
                  ছবি এডিট ও মাদ্রাসার কাজ
                </span>
                <span className="block mt-1 text-[11px] sm:text-xs text-[#c8e6ea]/70 truncate">
                  পাসপোর্ট ছবি · সাপ্তাহিক তালিকা · রুটিন
                </span>
              </span>
            </button>
          </div>
        </section>

        {/* SECTION 2: SERVICES / CAPABILITIES */}
        <section
          id="services"
          className="scroll-mt-24 px-4 sm:px-8 lg:px-14 py-16 sm:py-24 max-w-[1680px] mx-auto space-y-10"
        >
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-wide text-[#8ff7c8]">
              <span className="w-2 h-2 rounded-full bg-[#8dff5e] shadow-[0_0_10px_rgba(141,255,94,0.8)]" />
              আমাদের সেবাসমূহ
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.15] text-[#f4fdff]">
              সব ডিজিটাল সার্ভিস, <span className="cyber-grad-text">এক প্ল্যাটফর্মে</span>
            </h2>
            <p className="text-sm sm:text-base text-[#cee5e9]/75 leading-relaxed">
              অনলাইন সার্ভিস সেন্টার, শিক্ষা প্রতিষ্ঠান ও দোকানের দৈনন্দিন কাজের জন্য তৈরি — দ্রুত, সহজ ও প্রিন্ট-রেডি।
            </p>
          </div>

          <WebsiteBanner
            banner={siteBanner}
            onPrimaryAction={() => scrollToAuth('register')}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURED_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <article
                  key={mod.num}
                  className="cyber-glass cyber-hairline-top card-interactive rounded-2xl p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`w-11 h-11 rounded-xl border grid place-items-center ${mod.tone}`}>
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#74f7b6]">
                        {mod.num}
                      </span>
                    </div>
                    <div className="space-y-2">
                      <div className="font-mono text-[10px] tracking-[0.14em] text-[#8ff7c8]/75">
                        {mod.tag}
                      </div>
                      <h3 className="text-base font-bold text-[#f4fdff]">{mod.title}</h3>
                      <p className="text-xs sm:text-[13px] text-[#c6e0e4]/72 leading-relaxed">
                        {mod.desc}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => scrollToAuth('register')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8dff5e] hover:text-[#34e7ff] transition-colors cursor-pointer w-fit"
                  >
                    ব্যবহার শুরু করুন
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        {/* SECTION 3: ABOUT / PROFILE */}
        <section
          id="about"
          className="scroll-mt-24 px-4 sm:px-8 lg:px-14 py-14 sm:py-20 max-w-[1680px] mx-auto"
        >
          <div className="cyber-glass-strong cyber-hairline-top rounded-[24px] p-7 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-wide text-[#8ff7c8]">
                <span className="w-2 h-2 rounded-full bg-[#34e7ff] shadow-[0_0_10px_rgba(52,231,255,0.85)]" />
                কেন Hemal Online Service
              </div>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight leading-[1.18] text-[#f4fdff]">
                সহজ ব্যবহার। <span className="cyber-grad-text">নিখুঁত প্রিন্ট।</span>
              </h2>
              <p className="text-sm sm:text-[15px] text-[#cee5e9]/78 leading-relaxed max-w-2xl">
                আপনার দোকান বা প্রতিষ্ঠানের ভাউচার, ক্যাশ মেমো, প্রফেশনাল সিভি, পাসপোর্ট ছবি এডিট, রেজাল্ট শিট ও মাদ্রাসার সাপ্তাহিক তালিকা — সবকিছু কয়েক ক্লিকেই প্রস্তুত ও প্রিন্ট করুন।
              </p>

              <div className="flex flex-wrap gap-2.5 pt-1">
                {['দ্রুত প্রিন্ট', 'সহজ কাস্টমাইজেশন', 'A4 রেডি ফরম্যাট'].map((v) => (
                  <span
                    key={v}
                    className="text-xs font-medium px-3.5 py-2 rounded-lg border border-[#84ffd4]/20 bg-[#0a1e1c]/65 text-[#a7f8d2]"
                  >
                    {v}
                  </span>
                ))}
              </div>

              <div className="mt-2 p-4 sm:p-5 rounded-xl bg-gradient-to-r from-[#28ffaa]/10 to-transparent border border-[#8cffd4]/15 text-sm sm:text-base text-[#e9fbf6]">
                একটি প্ল্যাটফর্মেই আপনার দোকানের প্রতিদিনের সকল কাজ —{' '}
                <strong className="text-[#8dff5e] font-semibold">সময় বাঁচান, কাজ করুন দ্রুত।</strong>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3.5">
              {[
                {
                  step: '01',
                  title: 'নিজস্ব ইউজার প্রোফাইল তৈরি',
                  text: 'নাম, দোকানের নাম, ছবি, মোবাইল ও ঠিকানা দিয়ে কয়েক সেকেন্ডেই অ্যাকাউন্ট তৈরি করুন।',
                },
                {
                  step: '02',
                  title: 'নিজস্ব দোকানের হেডার ও রেট কার্ড',
                  text: 'প্রতিটি ভাউচার ও ইনভয়েসে আপনার দোকানের নাম, ঠিকানা ও সেভ করা দর অটো যুক্ত থাকবে।',
                },
                {
                  step: '03',
                  title: 'তাৎক্ষণিক A4 প্রিন্ট ও আর্কাইভ',
                  text: 'এক ক্লিকেই A4 ল্যান্ডস্কেপ ভাউচার, সিভি, মাদ্রাসা তালিকা ও রেজাল্ট শিট প্রিন্ট করুন।',
                },
              ].map((row) => (
                <div
                  key={row.step}
                  className="p-4 rounded-xl border border-[#8cffd4]/14 bg-[#030e13]/65 flex items-start gap-3.5"
                >
                  <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#c4ff64] to-[#2bf2b6] text-[#03150c] font-mono text-xs font-extrabold grid place-items-center shrink-0">
                    {row.step}
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-[#f0fbff]">{row.title}</h3>
                    <p className="text-xs text-[#c6e0e4]/70 leading-relaxed">{row.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: PROJECTS / WORKSPACE SHOWCASE */}
        <section
          id="projects"
          className="scroll-mt-24 px-4 sm:px-8 lg:px-14 py-14 sm:py-20 max-w-[1680px] mx-auto space-y-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-wide text-[#8ff7c8]">
                <span className="w-2 h-2 rounded-full bg-[#8dff5e] shadow-[0_0_10px_rgba(141,255,94,0.85)]" />
                জনপ্রিয় টুলস ও ফিচার
              </div>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#f4fdff]">
                এক স্টুডিও, <span className="cyber-grad-text">সব ধরনের ডকুমেন্ট</span>
              </h2>
            </div>
            <button
              type="button"
              onClick={openContact}
              className="cyber-ghost px-5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto"
            >
              <Mail className="w-3.5 h-3.5 text-[#8ff7c8]" />
              যোগাযোগ করুন
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                title: 'A4 ল্যান্ডস্কেপ ২-আপ প্রিন্ট ইঞ্জিন',
                meta: 'VOUCHER · RESULT SHEET',
                body: 'একটি A4 ল্যান্ডস্কেপ পাতায় ২ কপি ভাউচার বা ২ কপি রেজাল্ট শিট নিখুঁত মার্জিনে প্রিন্ট ও PDF ডাউনলোড।',
              },
              {
                title: 'পাসপোর্ট ছবি এডিট ও ব্যাকগ্রাউন্ট রিমুভ',
                meta: '1.6:2 · COLOR ADJUST',
                body: 'স্টিকি প্রিভিউ, Brightness/Contrast/Selective Color অ্যাডজাস্টমেন্ট, Size Converter এবং উন্নত ব্যাকগ্রাউন্ট ক্লিনিং।',
              },
              {
                title: 'মাদ্রাসা ও একাডেমিক ডকুমেন্ট',
                meta: 'WEEKLY LIST · ROUTINE',
                body: 'সাপ্তাহিক পরিক্ষার তালিকা, নূরানী পরীক্ষার রুটিন, ভর্তি ফরম, বেতন রশিদ ও OMR শিট কাস্টমাইজেশন।',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="cyber-glass cyber-hairline-top rounded-2xl p-6 space-y-3"
              >
                <div className="font-mono text-[10px] tracking-[0.16em] text-[#34e7ff]">
                  {item.meta}
                </div>
                <h3 className="text-base font-bold text-[#f4fdff]">{item.title}</h3>
                <p className="text-xs sm:text-[13px] text-[#c6e0e4]/72 leading-relaxed">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 5: LIVE ACCOUNT REGISTRATION & LOGIN PORTAL */}
        <section
          id="auth-portal"
          className="scroll-mt-24 px-4 sm:px-8 lg:px-14 py-14 sm:py-24 max-w-[1680px] mx-auto"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Intro */}
            <div className="lg:col-span-5 space-y-5">
              <div className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-wide text-[#8ff7c8]">
                <span className="cyber-dot-ping" aria-hidden="true">
                  <i />
                </span>
                ইউজার অ্যাকাউন্ট
              </div>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-[-0.025em] leading-[1.15] text-[#f4fdff]">
                ইউজার অ্যাকাউন্ট খুলুন অথবা <span className="cyber-grad-text">লগইন করুন</span>
              </h2>
              <p className="text-sm text-[#cee5e9]/75 leading-relaxed">
                আপনার নাম, ছবি, মোবাইল নম্বর, ঠিকানা এবং ইমেইল ও পাসওয়ার্ড দিয়ে অ্যাকাউন্ট তৈরি করলে আপনার দোকানের নিজস্ব বিজনেস ড্যাশবোর্ড ও প্রিন্ট স্টুডিও চালু হয়ে যাবে।
              </p>
            </div>

            {/* Right Glass Auth Form Card */}
            <div className="lg:col-span-7 cyber-glass-strong cyber-hairline-top rounded-[22px] p-6 sm:p-8 space-y-6">
              {/* Segmented Switcher */}
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#020a0e]/85 border border-[#8cffd4]/15">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setFormError('');
                    setInfoNotice('');
                    setNeedsEmailProvider(false);
                  }}
                  className={`flex-1 py-2.5 px-4 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                    authTab === 'register'
                      ? 'cyber-cta'
                      : 'text-[#cde6e8]/75 hover:text-white'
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
                  className={`flex-1 py-2.5 px-4 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                    authTab === 'login'
                      ? 'cyber-cta'
                      : 'text-[#cde6e8]/75 hover:text-white'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  ইউজার লগইন
                </button>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-950/75 border border-rose-500/40 text-rose-200 text-xs font-medium space-y-2 break-words overflow-hidden"
                >
                  <p className="break-words">{formError}</p>
                  {needsEmailProvider && (
                    <a
                      href={getFirebaseAuthProvidersConsoleUrl()}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#8dff5e] underline break-all"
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
                      className="inline-flex items-center gap-1 font-semibold text-[#8dff5e] underline break-all"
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
                  className="p-3.5 rounded-xl bg-emerald-950/75 border border-[#2bf2b6]/40 text-[#c9ffea] text-xs font-medium flex items-start gap-2"
                >
                  <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#8dff5e]" />
                  <span>{infoNotice}</span>
                </div>
              )}

              {authTab === 'register' ? (
                <form onSubmit={handleRegisterEmailPassword} className="space-y-4">
                  {/* Profile Photo Picker */}
                  <div className="flex items-center gap-4 pb-3 border-b border-[#8cffd4]/12">
                    <div className="w-16 h-16 rounded-full border border-[#8cffd4]/30 bg-[#041116] overflow-hidden flex items-center justify-center shrink-0">
                      {photoUrl ? (
                        <img
                          src={photoUrl}
                          alt="ইউজারের ছবি প্রিভিউ"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Camera className="w-5 h-5 text-[#74f7b6]/70" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="text-xs font-semibold text-[#e6f8f6]">
                        প্রোফাইল বা দোকানের ছবি (Photo)
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label
                          htmlFor="reg-photo-upload"
                          className="cyber-ghost cursor-pointer px-3 py-1.5 rounded-lg text-xs font-medium text-[#d4f6ef] inline-flex items-center gap-1.5"
                        >
                          <Camera className="w-3.5 h-3.5 text-[#2bf2b6]" />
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
                            className="p-1.5 rounded-lg border border-rose-500/35 text-rose-300 hover:bg-rose-950/60"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="reg-full-name" className="block font-mono text-[10px] tracking-[0.1em] text-[#b6e6de]/75 mb-1.5">
                        আপনার পূর্ণ নাম *
                      </label>
                      <input
                        id="reg-full-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="যেমন: মো: রফিকুল ইসলাম"
                        className="w-full bg-[#020a0e]/80 border border-[#82ebd2]/20 text-[#f0fcff] placeholder:text-[#a0c3c8]/40 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2bf2b6] focus:ring-2 focus:ring-[#2bf2b6]/15"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-shop-name" className="block font-mono text-[10px] tracking-[0.1em] text-[#b6e6de]/75 mb-1.5">
                        দোকান / প্রতিষ্ঠানের নাম *
                      </label>
                      <input
                        id="reg-shop-name"
                        type="text"
                        value={shopName}
                        onChange={(e) => setShopName(e.target.value)}
                        placeholder="যেমন: ডিজিটাল কম্পিউটার পয়েন্ট"
                        className="w-full bg-[#020a0e]/80 border border-[#82ebd2]/20 text-[#f0fcff] placeholder:text-[#a0c3c8]/40 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2bf2b6] focus:ring-2 focus:ring-[#2bf2b6]/15"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="reg-mobile" className="block font-mono text-[10px] tracking-[0.1em] text-[#b6e6de]/75 mb-1.5">
                        মোবাইল নম্বর *
                      </label>
                      <input
                        id="reg-mobile"
                        type="tel"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        className="w-full bg-[#020a0e]/80 border border-[#82ebd2]/20 text-[#f0fcff] placeholder:text-[#a0c3c8]/40 rounded-xl px-3.5 py-2.5 text-sm font-mono-num focus:outline-none focus:border-[#2bf2b6] focus:ring-2 focus:ring-[#2bf2b6]/15"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-address" className="block font-mono text-[10px] tracking-[0.1em] text-[#b6e6de]/75 mb-1.5">
                        ঠিকানা *
                      </label>
                      <input
                        id="reg-address"
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="বাজার / রোড, উপজেলা, জেলা"
                        className="w-full bg-[#020a0e]/80 border border-[#82ebd2]/20 text-[#f0fcff] placeholder:text-[#a0c3c8]/40 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2bf2b6] focus:ring-2 focus:ring-[#2bf2b6]/15"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="reg-email" className="block font-mono text-[10px] tracking-[0.1em] text-[#b6e6de]/75 mb-1.5">
                        ইমেইল ঠিকানা *
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="example@gmail.com"
                        className="w-full bg-[#020a0e]/80 border border-[#82ebd2]/20 text-[#f0fcff] placeholder:text-[#a0c3c8]/40 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2bf2b6] focus:ring-2 focus:ring-[#2bf2b6]/15"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-password" className="block font-mono text-[10px] tracking-[0.1em] text-[#b6e6de]/75 mb-1.5">
                        পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *
                      </label>
                      <div className="relative">
                        <input
                          id="reg-password"
                          type={showRegPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-[#020a0e]/80 border border-[#82ebd2]/20 text-[#f0fcff] placeholder:text-[#a0c3c8]/40 rounded-xl px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:border-[#2bf2b6] focus:ring-2 focus:ring-[#2bf2b6]/15"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((p) => !p)}
                          aria-label={showRegPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                          className="absolute right-3 top-3 text-[#a0c3c8]/60 hover:text-[#2bf2b6] cursor-pointer"
                        >
                          {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 space-y-3">
                    <button
                      type="submit"
                      disabled={busy}
                      className="cyber-cta w-full py-3 px-4 rounded-xl disabled:opacity-60 text-sm font-bold cursor-pointer"
                    >
                      {busy ? 'অ্যাকাউন্ট তৈরি হচ্ছে...' : 'ইমেইল ও পাসওয়ার্ড দিয়ে অ্যাকাউন্ট খুলুন'}
                    </button>

                    <div className="relative py-1 flex items-center">
                      <div className="flex-1 border-t border-[#8cffd4]/15" />
                      <span className="px-3 font-mono text-[10px] tracking-[0.1em] text-[#a0c3c8]/60">
                        অথবা তাৎক্ষণিক রেজিস্ট্রেশন
                      </span>
                      <div className="flex-1 border-t border-[#8cffd4]/15" />
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleGoogleSignUpOrLogin(true)}
                      className="cyber-ghost w-full py-2.5 px-4 rounded-xl disabled:opacity-60 text-[#d8f8ef] text-xs font-bold cursor-pointer"
                    >
                      Google অ্যাকাউন্ট দিয়ে সরাসরি ইউজার হোন
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleLoginEmailPassword} className="space-y-4">
                  <div>
                    <label htmlFor="login-email" className="block font-mono text-[10px] tracking-[0.1em] text-[#b6e6de]/75 mb-1.5">
                      আপনার নিবন্ধিত ইমেইল *
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="example@gmail.com"
                      className="w-full bg-[#020a0e]/80 border border-[#82ebd2]/20 text-[#f0fcff] placeholder:text-[#a0c3c8]/40 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2bf2b6] focus:ring-2 focus:ring-[#2bf2b6]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="login-password" className="block font-mono text-[10px] tracking-[0.1em] text-[#b6e6de]/75 mb-1.5">
                      পাসওয়ার্ড *
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-[#020a0e]/80 border border-[#82ebd2]/20 text-[#f0fcff] placeholder:text-[#a0c3c8]/40 rounded-xl px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:border-[#2bf2b6] focus:ring-2 focus:ring-[#2bf2b6]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((p) => !p)}
                        aria-label={showLoginPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                        className="absolute right-3 top-3 text-[#a0c3c8]/60 hover:text-[#2bf2b6] cursor-pointer"
                      >
                        {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 space-y-3">
                    <button
                      type="submit"
                      disabled={busy}
                      className="cyber-cta w-full py-3 px-4 rounded-xl disabled:opacity-60 text-sm font-bold cursor-pointer"
                    >
                      {busy ? 'লগইন হচ্ছে...' : 'লগইন করুন'}
                    </button>

                    <div className="relative py-1 flex items-center">
                      <div className="flex-1 border-t border-[#8cffd4]/15" />
                      <span className="px-3 font-mono text-[10px] tracking-[0.1em] text-[#a0c3c8]/60">
                        অথবা
                      </span>
                      <div className="flex-1 border-t border-[#8cffd4]/15" />
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleGoogleSignUpOrLogin(false)}
                      className="cyber-ghost w-full py-2.5 px-4 rounded-xl disabled:opacity-60 text-[#d8f8ef] text-xs font-bold cursor-pointer"
                    >
                      Google দিয়ে লগইন করুন
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-[#8cffd4]/14 bg-[#02060a]/80 backdrop-blur-xl px-4 sm:px-8 lg:px-14 py-7">
          <div className="max-w-[1680px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2.5 font-bold tracking-[0.16em] text-[#f2fbff]">
              <HemalHexLogo className="w-7 h-7" idSuffix="footer" />
              HEMAL ONLINE SERVICE
            </div>
            <div className="flex items-center gap-5 text-xs text-[#a6c9cf]/75">
              <span>প্রিমিয়াম ভাউচার ও প্রফেশনাল সিভি স্টুডিও</span>
              <span className="font-mono">© {new Date().getFullYear()}</span>
            </div>
          </div>
        </footer>
      </main>

      {/* ================================================================
          CONTACT MODAL (matches template_f3ef5862.html)
          ================================================================ */}
      {contactOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="contactModalTitle"
          className="fixed inset-0 z-[80] grid place-items-center p-4 sm:p-6"
        >
          <div
            onClick={() => setContactOpen(false)}
            className="absolute inset-0 bg-[#010509]/85 backdrop-blur-md"
            aria-hidden="true"
          />
          <div className="cyber-glass-strong cyber-hairline-top relative w-full max-w-[478px] rounded-[20px] p-7">
            <button
              type="button"
              onClick={() => setContactOpen(false)}
              aria-label="Close contact form"
              className="absolute top-4 right-4 w-8 h-8 rounded-[10px] bg-white/5 border border-[#96f0dc]/20 text-[#e1f5f5]/75 hover:text-white hover:border-[#96f0dc]/45 grid place-items-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#8ff7c8]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8dff5e] shadow-[0_0_10px_rgba(125,255,94,0.9)]" />
              HEMAL ONLINE SERVICE
            </div>
            <h2 id="contactModalTitle" className="mt-3 text-3xl font-bold tracking-tight text-[#f4fdff]">
              যোগাযোগ <span className="cyber-grad-text">করুন</span>
            </h2>
            <p className="mt-2 text-xs sm:text-[13.5px] leading-relaxed text-[#cde4e8]/75">
              যেকোনো সেবা, সহায়তা বা মতামতের জন্য আমাদের বার্তা পাঠান।
            </p>

            {contactSentRef ? (
              <div className="text-center py-7 space-y-3">
                <div className="w-14 h-14 mx-auto rounded-full grid place-items-center bg-[#2bf2b6]/15 border border-[#8dff5e]/50 text-[#a8ff9a]">
                  <Check className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-[#f4fdff]">বার্তা পাঠানো হয়েছে</h3>
                <p className="text-xs text-[#cde4e8]/72">
                  আপনার বার্তা সফলভাবে সংরক্ষিত হয়েছে। শীঘ্রই যোগাযোগ করা হবে।
                </p>
                <div className="inline-block mt-2 px-3 py-1.5 rounded-lg font-mono text-[9.5px] tracking-[0.14em] text-[#8ff7c8] border border-[#78ffc8]/25 bg-[#081e1c]/70">
                  {contactSentRef}
                </div>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="mt-5 space-y-3.5" noValidate>
                {cfError && (
                  <div role="alert" className="p-2.5 rounded-lg bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs">
                    {cfError}
                  </div>
                )}
                <div>
                  <label htmlFor="cfName" className="block font-mono text-[9.5px] tracking-[0.15em] text-[#b6e6de]/68 mb-1.5">
                    YOUR NAME
                  </label>
                  <input
                    id="cfName"
                    type="text"
                    value={cfName}
                    onChange={(e) => setCfName(e.target.value)}
                    placeholder="আপনার নাম লিখুন"
                    className="w-full rounded-xl bg-[#020a0e]/75 border border-[#82ebd2]/20 px-3.5 py-2.5 text-sm text-[#f0fcff] placeholder:text-[#a0c3c8]/40 focus:outline-none focus:border-[#2bf2b6]"
                  />
                </div>
                <div>
                  <label htmlFor="cfEmail" className="block font-mono text-[9.5px] tracking-[0.15em] text-[#b6e6de]/68 mb-1.5">
                    EMAIL ADDRESS
                  </label>
                  <input
                    id="cfEmail"
                    type="email"
                    value={cfEmail}
                    onChange={(e) => setCfEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded-xl bg-[#020a0e]/75 border border-[#82ebd2]/20 px-3.5 py-2.5 text-sm text-[#f0fcff] placeholder:text-[#a0c3c8]/40 focus:outline-none focus:border-[#2bf2b6]"
                  />
                </div>
                <div>
                  <label htmlFor="cfMessage" className="block font-mono text-[9.5px] tracking-[0.15em] text-[#b6e6de]/68 mb-1.5">
                    MESSAGE
                  </label>
                  <textarea
                    id="cfMessage"
                    value={cfMessage}
                    onChange={(e) => setCfMessage(e.target.value)}
                    placeholder="আপনার প্রজেক্ট বা মতামত লিখুন..."
                    className="w-full min-h-[88px] rounded-xl bg-[#020a0e]/75 border border-[#82ebd2]/20 px-3.5 py-2.5 text-sm text-[#f0fcff] placeholder:text-[#a0c3c8]/40 focus:outline-none focus:border-[#2bf2b6] resize-none"
                  />
                </div>
                <button
                  type="submit"
                  className="cyber-cta w-full h-12 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  বার্তা পাঠান
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
