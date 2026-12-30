import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { ADMIN_OWNER_EMAIL, auth, IS_FIREBASE_CONFIGURED } from '../firebase';
import { AdminProfileConfig, UserAccountProfile, UserAccountStatus } from '../types';
import { createDefaultAdminProfile } from '../utils/communityLogic';
import { computeAdminStats, filterAdminUsers } from '../utils/userAuthLogic';
import { compressAvatarFile, validateAvatarFile } from '../utils/avatarUtils';
import {
  DateMakerConfig,
  loadAdminDateMakerConfig,
  persistAdminDateMakerConfig,
} from '../utils/dateMakerLogic';
import { downloadPrintableHtml, triggerNativePrint } from '../utils/printDocument';
import {
  adminDeleteUserFromFirestore,
  adminUpdateUserInFirestore,
  checkIsFirebaseAdmin,
  createUserProfileInFirestore,
  listAllUsersForAdmin,
  mapFirebaseAuthError,
  signInWithEmailAndPasswordAuth,
  signInWithGooglePopup,
  signOutFirebaseAuth,
} from '../utils/userDirectoryService';
import {
  subscribeAdminChatThreads,
  subscribeAdminProfile,
} from '../utils/communityService';
import { AdminBannerManager } from './AdminBannerManager';
import { AdminPromptsManager } from './AdminPromptsManager';
import { AdminChatInbox } from './AdminChatInbox';
import { AdminDateMaker } from './AdminDateMaker';
import { AdminDateMakerSheet } from './AdminDateMakerSheet';
import { AdminNoticeManager } from './AdminNoticeManager';
import { AdminProfileSettings } from './AdminProfileSettings';
import { AdminFeatureVisibilityManager } from './AdminFeatureVisibilityManager';
import {
  AdminActivityLogsView,
  AdminStaffManager,
  AdminSystemSettingsView,
} from './AdminStaffAndSettings';
import { HemalHexLogo } from './HemalHexLogo';
import {
  Activity,
  ArrowLeft,
  Ban,
  CalendarDays,
  Camera,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  LogOut,
  Megaphone,
  MessageSquare,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserCog,
  Users,
  X,
} from 'lucide-react';

interface AdminPanelProps {
  onNavigateHome: () => void;
  onInspectUserStudio: (user: UserAccountProfile) => void;
}

const STATUS_META: Record<UserAccountStatus, { label: string; textClass: string }> = {
  active: { label: 'সক্রিয় (Active)', textClass: 'text-[#8dff5e]' },
  suspended: { label: 'স্থগিত (Suspended)', textClass: 'text-rose-400' },
  pending: { label: 'অপেক্ষমাণ (Pending)', textClass: 'text-amber-300' },
};

export const AdminPanel: React.FC<AdminPanelProps> = ({
  onNavigateHome,
  onInspectUserStudio,
}) => {
  const isLocalAdminAutostart =
    typeof window !== 'undefined' &&
    (!IS_FIREBASE_CONFIGURED ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1') &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [authReady, setAuthReady] = useState(() => isLocalAdminAutostart);
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(() => isLocalAdminAutostart);

  // Admin Login Form
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  // Active Admin Section & Users Directory State
  const [adminSection, setAdminSection] = useState<
    | 'users'
    | 'chat'
    | 'notices'
    | 'prompts'
    | 'banner'
    | 'date-maker'
    | 'profile'
    | 'staff'
    | 'logs'
    | 'features'
    | 'settings'
  >('users');
  const [adminProfile, setAdminProfile] = useState<AdminProfileConfig>(() =>
    createDefaultAdminProfile()
  );
  const [chatTargetUserId, setChatTargetUserId] = useState<string>('');
  const [dateMakerConfig, setDateMakerConfig] = useState<DateMakerConfig>(() =>
    loadAdminDateMakerConfig()
  );
  const [dateMakerPrintHelperOpen, setDateMakerPrintHelperOpen] = useState(false);
  const [unreadChatTotal, setUnreadChatTotal] = useState<number>(0);
  const [users, setUsers] = useState<UserAccountProfile[]>(() =>
    isLocalAdminAutostart
      ? [
          {
            uid: 'demo-local-studio',
            fullName: 'হিমেল আহমেদ',
            shopName: 'Hemal Online Service',
            photoUrl: '',
            mobile: '01700-000000',
            address: 'চট্টগ্রাম, বাংলাদেশ',
            email: 'demo@hemalservice.local',
            role: 'user',
            status: 'active',
            voucherCount: 2,
            cvCount: 1,
            adminNote: 'লোকাল প্রিভিউ ইউজার',
            authSource: 'local',
          },
          {
            uid: 'user-karim-digital',
            fullName: 'করিম উদ্দিন',
            shopName: 'করিম ডিজিটাল স্টুডিও',
            photoUrl: '',
            mobile: '01811-223344',
            address: 'নেত্রকোনা সদর',
            email: 'karim@studio.local',
            role: 'user',
            status: 'active',
            voucherCount: 5,
            cvCount: 3,
            adminNote: '',
            authSource: 'local',
          },
        ]
      : []
  );
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [directoryError, setDirectoryError] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | UserAccountStatus>('all');

  // Detail / Edit / Add Modals
  const [viewingUser, setViewingUser] = useState<UserAccountProfile | null>(null);
  const [editingUser, setEditingUser] = useState<UserAccountProfile | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UserAccountProfile | null>(null);

  // Modal Form Fields
  const [formFullName, setFormFullName] = useState('');
  const [formShopName, setFormShopName] = useState('');
  const [formMobile, setFormMobile] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhotoUrl, setFormPhotoUrl] = useState('');
  const [formStatus, setFormStatus] = useState<UserAccountStatus>('active');
  const [formAdminNote, setFormAdminNote] = useState('');
  const [savingUser, setSavingUser] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadDirectory = useCallback(async () => {
    setLoadingUsers(true);
    setDirectoryError('');
    try {
      const list = await listAllUsersForAdmin();
      // Auto-purge legacy hardcoded ma-baba-computer record from Firestore if previously seeded
      const hasLegacyMaBaba = list.some((u) => u.uid === 'ma-baba-computer');
      if (hasLegacyMaBaba) {
        adminDeleteUserFromFirestore('ma-baba-computer').catch(() => {});
      }
      setUsers(list.filter((u) => u.uid !== 'ma-baba-computer'));
    } catch (err) {
      setDirectoryError(mapFirebaseAuthError(err).message);
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    persistAdminDateMakerConfig(dateMakerConfig);
  }, [dateMakerConfig]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (current) => {
      setFbUser(current);
      if (current) {
        const verifiedAdmin = await checkIsFirebaseAdmin(current);
        setIsAdmin(verifiedAdmin);
      } else if (!isLocalAdminAutostart) {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [isLocalAdminAutostart]);

  useEffect(() => {
    if (authReady && isAdmin && !isLocalAdminAutostart) {
      loadDirectory();
    }
  }, [authReady, isAdmin, isLocalAdminAutostart, loadDirectory]);

  useEffect(() => {
    if (!authReady || !isAdmin) return;
    const unsubProf = subscribeAdminProfile(
      (prof) => setAdminProfile(prof),
      () => {}
    );
    const unsubChat = subscribeAdminChatThreads(
      (threads) => {
        const total = threads.reduce((sum, t) => sum + Math.max(0, t.unreadByAdmin || 0), 0);
        setUnreadChatTotal(total);
      },
      () => {}
    );
    return () => {
      unsubProf();
      unsubChat();
    };
  }, [authReady, isAdmin]);

  const showToast = (msg: string) => {
    setActionNotice(msg);
    window.setTimeout(() => setActionNotice(''), 3000);
  };

  const handlePrintDateMaker = async () => {
    const opened = await triggerNativePrint('portrait');
    if (!opened) {
      setDateMakerPrintHelperOpen(true);
    }
  };

  const handleDownloadDateMakerPrintFile = () => {
    downloadPrintableHtml(
      '#admin-date-maker-print-root',
      `Date_Maker_${dateMakerConfig.date1 || 'A4'}`,
      `Date Maker (${dateMakerConfig.label1} ${dateMakerConfig.date1})`,
      'portrait'
    );
  };

  const handleGoogleAdminSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      const signed = await signInWithGooglePopup();
      const verifiedAdmin = await checkIsFirebaseAdmin(signed);
      if (!verifiedAdmin) {
        setAuthError(
          `দুঃখিত, ${signed.email || 'এই অ্যাকাউন্টটি'} Hemal Online Service অ্যাডমিন হিসেবে অনুমোদিত নয়। অনুগ্রহ করে মূল অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।`
        );
      }
      setIsAdmin(verifiedAdmin);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err).message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminEmail.trim() || !adminPassword.trim()) {
      setAuthError('অ্যাডমিন ইমেইল এবং পাসওয়ার্ড দিন।');
      return;
    }
    setAuthError('');
    setAuthBusy(true);
    try {
      const signed = await signInWithEmailAndPasswordAuth(adminEmail, adminPassword);
      const verifiedAdmin = await checkIsFirebaseAdmin(signed);
      if (!verifiedAdmin) {
        setAuthError('এই ইমেইলটি অ্যাডমিন হিসেবে অনুমোদিত নয়।');
      }
      setIsAdmin(verifiedAdmin);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err).message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminSignOut = async () => {
    await signOutFirebaseAuth();
    setIsAdmin(false);
    setUsers([]);
  };

  const openCreateModal = () => {
    setIsCreatingNew(true);
    setEditingUser(null);
    setFormFullName('');
    setFormShopName('');
    setFormMobile('');
    setFormAddress('');
    setFormEmail('');
    setFormPhotoUrl('');
    setFormStatus('active');
    setFormAdminNote('');
    setModalError('');
  };

  const openEditModal = (user: UserAccountProfile) => {
    setIsCreatingNew(false);
    setEditingUser(user);
    setFormFullName(user.fullName);
    setFormShopName(user.shopName);
    setFormMobile(user.mobile);
    setFormAddress(user.address);
    setFormEmail(user.email);
    setFormPhotoUrl(user.photoUrl);
    setFormStatus(user.status);
    setFormAdminNote(user.adminNote || '');
    setModalError('');
  };

  const closeFormModal = () => {
    setIsCreatingNew(false);
    setEditingUser(null);
    setModalError('');
  };

  const handleModalPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const err = validateAvatarFile(file);
    if (err) {
      setModalError(err);
      return;
    }
    try {
      const compressed = await compressAvatarFile(file);
      setFormPhotoUrl(compressed);
      setModalError('');
    } catch (uploadErr) {
      setModalError(uploadErr instanceof Error ? uploadErr.message : 'ছবি লোড করা যায়নি।');
    }
  };

  const handleSaveUserForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      formFullName.trim().length < 2 ||
      formShopName.trim().length < 2 ||
      formMobile.trim().length < 6 ||
      formAddress.trim().length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formEmail.trim())
    ) {
      setModalError('অনুগ্রহ করে নাম, দোকানের নাম, মোবাইল, ঠিকানা ও সঠিক ইমেইল পূরণ করুন।');
      return;
    }

    setSavingUser(true);
    setModalError('');
    try {
      if (isCreatingNew) {
        const uid = `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const created = await createUserProfileInFirestore({
          uid,
          fullName: formFullName,
          shopName: formShopName,
          photoUrl: formPhotoUrl,
          mobile: formMobile,
          address: formAddress,
          email: formEmail,
          role: 'user',
          status: formStatus,
          voucherCount: 0,
          cvCount: 0,
          adminNote: formAdminNote,
        });
        setUsers((prev) => [created, ...prev]);
        closeFormModal();
        showToast('নতুন ইউজার সফলভাবে যুক্ত হয়েছে।');
      } else if (editingUser) {
        await adminUpdateUserInFirestore(editingUser.uid, {
          fullName: formFullName.trim(),
          shopName: formShopName.trim(),
          photoUrl: formPhotoUrl,
          mobile: formMobile.trim(),
          address: formAddress.trim(),
          email: formEmail.trim().toLowerCase(),
          status: formStatus,
          adminNote: formAdminNote.trim(),
        });
        setUsers((prev) =>
          prev.map((u) =>
            u.uid === editingUser.uid
              ? {
                  ...u,
                  fullName: formFullName.trim(),
                  shopName: formShopName.trim(),
                  photoUrl: formPhotoUrl,
                  mobile: formMobile.trim(),
                  address: formAddress.trim(),
                  email: formEmail.trim().toLowerCase(),
                  status: formStatus,
                  adminNote: formAdminNote.trim(),
                }
              : u
          )
        );
        closeFormModal();
        showToast('ইউজারের তথ্য আপডেট করা হয়েছে।');
      }
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'সংরক্ষণ করতে সমস্যা হয়েছে।');
    } finally {
      setSavingUser(false);
    }
  };

  const handleToggleUserStatus = async (user: UserAccountProfile) => {
    const nextStatus: UserAccountStatus = user.status === 'active' ? 'suspended' : 'active';
    try {
      await adminUpdateUserInFirestore(user.uid, { status: nextStatus });
      setUsers((prev) =>
        prev.map((u) => (u.uid === user.uid ? { ...u, status: nextStatus } : u))
      );
      if (viewingUser?.uid === user.uid) {
        setViewingUser({ ...viewingUser, status: nextStatus });
      }
      showToast(
        nextStatus === 'active'
          ? `${user.shopName} পুনরায় সক্রিয় করা হয়েছে।`
          : `${user.shopName} স্থগিত (Suspended) করা হয়েছে।`
      );
    } catch (err) {
      setDirectoryError(err instanceof Error ? err.message : 'স্ট্যাটাস পরিবর্তন করা যায়নি।');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminDeleteUserFromFirestore(deleteTarget.uid);
      setUsers((prev) => prev.filter((u) => u.uid !== deleteTarget.uid));
      if (viewingUser?.uid === deleteTarget.uid) setViewingUser(null);
      showToast(`${deleteTarget.shopName} তালিকা থেকে মুছে ফেলা হয়েছে।`);
      setDeleteTarget(null);
    } catch (err) {
      setDirectoryError(err instanceof Error ? err.message : 'ইউজার মুছে ফেলা যায়নি।');
      setDeleteTarget(null);
    }
  };

  const stats = useMemo(() => computeAdminStats(users), [users]);
  const filteredUsers = useMemo(
    () => filterAdminUsers(users, searchQuery, statusFilter),
    [users, searchQuery, statusFilter]
  );

  /* ---------- Loading Auth State ---------- */
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#02060a] text-[#f2fbff] flex items-center justify-center p-6 relative overflow-hidden">
        <div className="cyber-grid-bg fixed inset-0 pointer-events-none opacity-60" aria-hidden="true" />
        <div className="cyber-scanlines fixed inset-0 pointer-events-none opacity-40" aria-hidden="true" />
        <div className="relative text-center space-y-3 cyber-glass-strong cyber-hairline-top rounded-2xl px-8 py-7">
          <div className="flex justify-center">
            <HemalHexLogo className="w-[42px] h-[42px]" idSuffix="admin-load" />
          </div>
          <div className="text-lg font-extrabold tracking-wide font-display cyber-grad-text">
            HEMAL
          </div>
          <div className="text-xs font-mono text-[#7d97a1] tracking-[0.14em] uppercase">
            অ্যাডমিন সেশন যাচাই হচ্ছে...
          </div>
        </div>
      </div>
    );
  }

  /* ---------- Admin Login Gate (/admin) ---------- */
  if (!isAdmin) {
    return (
      <div className="no-print min-h-screen bg-[#02060a] text-[#f2fbff] flex flex-col relative overflow-hidden">
        <div className="cyber-grid-bg fixed inset-0 pointer-events-none opacity-60" aria-hidden="true" />
        <div className="cyber-scanlines fixed inset-0 pointer-events-none opacity-35" aria-hidden="true" />

        <header className="relative z-10 h-16 bg-[#040d13]/88 backdrop-blur-xl border-b border-[#8cffd4]/14 px-6 lg:px-10 flex items-center justify-between gap-8">
          <div className="flex items-center gap-2.5 whitespace-nowrap">
            <HemalHexLogo className="w-8 h-8" idSuffix="admin-gate" />
            <span className="text-base font-extrabold tracking-[0.18em] text-[#f2fbff] font-display">
              HEMAL
            </span>
          </div>
          <button
            type="button"
            onClick={onNavigateHome}
            className="cyber-ghost px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#2bf2b6]" />
            মূল ওয়েবসাইটে ফিরুন
          </button>
        </header>

        <main className="relative z-10 flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md cyber-glass-strong cyber-hairline-top rounded-2xl p-7 space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#8dff5e]">
                <span className="w-2 h-2 rounded-full bg-[#8dff5e] cyber-dot-ping" aria-hidden="true" />
                <ShieldCheck className="w-4 h-4 text-[#2bf2b6]" />
                <span>Admin Control · /admin</span>
              </div>
              <h1 className="text-2xl font-extrabold font-display tracking-tight">
                <span className="text-[#f2fbff]">Hemal Online </span>
                <span className="cyber-grad-text">Admin</span>
              </h1>
              <p className="text-xs text-[#9cb6c0] leading-relaxed">
                সকল নিবন্ধিত ইউজার ও তাদের তথ্য নিয়ন্ত্রণ করতে অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-rose-500/12 border border-rose-400/35 text-rose-200 text-xs font-medium"
              >
                {authError}
              </div>
            )}

            {fbUser && !isAdmin && (
              <div className="p-3 rounded-lg bg-amber-400/12 border border-amber-400/35 text-amber-200 text-xs space-y-2">
                <div>
                  বর্তমানে সাইন-ইন করা অ্যাকাউন্ট:{' '}
                  <span className="font-mono-num font-semibold text-amber-100">{fbUser.email}</span>
                </div>
                <button
                  type="button"
                  onClick={handleAdminSignOut}
                  className="text-xs font-semibold underline text-[#8dff5e]"
                >
                  এই অ্যাকাউন্ট থেকে সাইন আউট করুন
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={authBusy}
              onClick={handleGoogleAdminSignIn}
              className="cyber-cta w-full py-2.5 px-4 rounded-xl disabled:opacity-60 text-sm font-bold flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              {authBusy ? 'যাচাই হচ্ছে...' : 'Google দিয়ে অ্যাডমিন লগইন করুন'}
            </button>

            <div className="relative flex items-center">
              <div className="flex-1 border-t border-[#8cffd4]/14" />
              <span className="px-3 text-[11px] font-mono text-[#7d97a1]">অথবা ইমেইল ও পাসওয়ার্ড</span>
              <div className="flex-1 border-t border-[#8cffd4]/14" />
            </div>

            <form onSubmit={handleEmailAdminSignIn} className="space-y-3.5">
              <div>
                <label
                  htmlFor="admin-email-input"
                  className="block text-xs font-medium text-[#9cb6c0] mb-1"
                >
                  অ্যাডমিন ইমেইল
                </label>
                <input
                  id="admin-email-input"
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder={ADMIN_OWNER_EMAIL}
                  className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-sm text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6]"
                />
              </div>
              <div>
                <label
                  htmlFor="admin-pass-input"
                  className="block text-xs font-medium text-[#9cb6c0] mb-1"
                >
                  পাসওয়ার্ড
                </label>
                <input
                  id="admin-pass-input"
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-sm text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6]"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="cyber-ghost w-full py-2.5 px-4 rounded-xl text-xs font-semibold"
              >
                ইমেইল দিয়ে প্রবেশ করুন
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  /* ---------- Authenticated Admin Control Center (/admin) ---------- */
  return (
    <>
    <div className="no-print min-h-screen bg-[#02060a] text-[#f2fbff] flex flex-col lg:flex-row relative">
      {/* Ambient subtle obsidian cyber grid backdrop */}
      <div
        className="cyber-grid-bg fixed inset-0 pointer-events-none opacity-45 z-0"
        aria-hidden="true"
      />
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background:
            'radial-gradient(640px 420px at 8% 0%, rgba(43,242,182,0.09), transparent 70%), radial-gradient(680px 460px at 96% 10%, rgba(52,231,255,0.07), transparent 72%)',
        }}
        aria-hidden="true"
      />

      {/* Left Fixed Admin Sidebar */}
      <aside className="relative z-10 w-full lg:w-[260px] shrink-0 lg:h-screen lg:sticky lg:top-0 bg-[#040d13]/92 backdrop-blur-xl border-b lg:border-b-0 lg:border-r border-[#8cffd4]/14 text-[#f2fbff] flex flex-col justify-between">
        <div className="min-h-0 flex-1 flex flex-col">
          <div className="px-4 py-3 border-b border-[#8cffd4]/12 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <HemalHexLogo className="w-[32px] h-[32px] shrink-0" idSuffix="admin-sb" />
              <div className="min-w-0">
                <div className="text-sm font-extrabold tracking-[0.14em] text-[#f2fbff] font-display leading-none">
                  HEMAL
                </div>
                <div className="text-[10px] font-mono text-[#8dff5e] mt-0.5 tracking-[0.1em] uppercase truncate">
                  Admin Console · /admin
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAdminSection('profile')}
              className="w-full p-2 rounded-xl bg-[#071820]/90 hover:bg-[#0b232e]/90 border border-[#8cffd4]/18 hover:border-[#2bf2b6]/40 flex items-center gap-2.5 text-left transition-all"
              title="অ্যাডমিনের নাম ও ছবি পরিবর্তন করুন"
            >
              {adminProfile.photoUrl ? (
                <img
                  src={adminProfile.photoUrl}
                  alt={adminProfile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover object-top border border-[#2bf2b6]/55 shrink-0 bg-[#020a0e]"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#c4ff64] to-[#2bf2b6] text-[#03150c] text-xs font-extrabold flex items-center justify-center shrink-0">
                  {(adminProfile.displayName || 'A').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-[#f2fbff] truncate">
                  {adminProfile.displayName}
                </div>
                <div className="text-[10px] text-[#7d97a1] truncate">
                  {adminProfile.designation}
                </div>
              </div>
            </button>
          </div>

          <nav aria-label="অ্যাডমিন মেনু" className="px-3 py-2.5 space-y-0.5 flex-1 overflow-y-auto no-scrollbar">
            <div className="px-3 py-1 text-[9.5px] font-mono font-bold uppercase tracking-[0.14em] text-[#55707a]">
              ইউজার ম্যানেজমেন্ট
            </div>
            {(
              [
                { id: 'all', label: 'সকল ইউজার', count: stats.total },
                { id: 'active', label: 'সক্রিয় ইউজার', count: stats.active },
                { id: 'suspended', label: 'স্থগিত ইউজার', count: stats.suspended },
                { id: 'pending', label: 'অপেক্ষমাণ', count: stats.pending },
              ] as Array<{ id: 'all' | UserAccountStatus; label: string; count: number }>
            ).map((item) => {
              const active = adminSection === 'users' && statusFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setAdminSection('users');
                    setStatusFilter(item.id);
                  }}
                  className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all ${
                    active
                      ? 'cyber-cta font-bold shadow-[0_6px_18px_-6px_rgba(43,242,182,0.5)]'
                      : 'text-[#9cb6c0] hover:bg-[#8cffd4]/8 hover:text-[#f2fbff]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5" />
                    {item.label}
                  </span>
                  <span className={`font-mono-num text-[11px] ${active ? 'text-[#03150c]/85 font-bold' : 'text-[#7d97a1]'}`}>
                    {item.count}
                  </span>
                </button>
              );
            })}

            <div className="pt-2.5 pb-0.5 px-3 text-[9.5px] font-mono font-bold uppercase tracking-[0.14em] text-[#55707a]">
              সাপোর্ট ও কনটেন্ট
            </div>

            <button
              type="button"
              onClick={() => setAdminSection('chat')}
              className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all ${
                adminSection === 'chat'
                  ? 'cyber-cta font-bold shadow-[0_6px_18px_-6px_rgba(43,242,182,0.5)]'
                  : 'text-[#9cb6c0] hover:bg-[#8cffd4]/8 hover:text-[#f2fbff]'
              }`}
            >
              <span className="flex items-center gap-2">
                <MessageSquare className="w-3.5 h-3.5" />
                Chat With Admin
              </span>
              {unreadChatTotal > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[10px] font-bold font-mono-num">
                  {unreadChatTotal}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setAdminSection('notices')}
              className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all ${
                adminSection === 'notices'
                  ? 'cyber-cta font-bold shadow-[0_6px_18px_-6px_rgba(43,242,182,0.5)]'
                  : 'text-[#9cb6c0] hover:bg-[#8cffd4]/8 hover:text-[#f2fbff]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Megaphone className="w-3.5 h-3.5" />
                নোটিশ বোর্ড
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAdminSection('prompts')}
              className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all ${
                adminSection === 'prompts'
                  ? 'cyber-cta font-bold shadow-[0_6px_18px_-6px_rgba(43,242,182,0.5)]'
                  : 'text-[#9cb6c0] hover:bg-[#8cffd4]/8 hover:text-[#f2fbff]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5" />
                Prompts ম্যানেজার
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAdminSection('banner')}
              className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all ${
                adminSection === 'banner'
                  ? 'cyber-cta font-bold shadow-[0_6px_18px_-6px_rgba(43,242,182,0.5)]'
                  : 'text-[#9cb6c0] hover:bg-[#8cffd4]/8 hover:text-[#f2fbff]'
              }`}
            >
              <span className="flex items-center gap-2">
                <ImageIcon className="w-3.5 h-3.5" />
                ওয়েবসাইট ব্যানার
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAdminSection('profile')}
              className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all ${
                adminSection === 'profile'
                  ? 'cyber-cta font-bold shadow-[0_6px_18px_-6px_rgba(43,242,182,0.5)]'
                  : 'text-[#9cb6c0] hover:bg-[#8cffd4]/8 hover:text-[#f2fbff]'
              }`}
            >
              <span className="flex items-center gap-2">
                <UserCog className="w-3.5 h-3.5" />
                অ্যাডমিন প্রোফাইল
              </span>
            </button>

            <div className="pt-2.5 pb-0.5 px-3 text-[9.5px] font-mono font-bold uppercase tracking-[0.14em] text-[#55707a]">
              অ্যাডমিন প্রিন্ট টুল
            </div>

            <button
              type="button"
              onClick={() => setAdminSection('date-maker')}
              className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all ${
                adminSection === 'date-maker'
                  ? 'cyber-cta font-bold shadow-[0_6px_18px_-6px_rgba(43,242,182,0.5)]'
                  : 'text-[#9cb6c0] hover:bg-[#8cffd4]/8 hover:text-[#f2fbff]'
              }`}
            >
              <span className="flex items-center gap-2">
                <CalendarDays className="w-3.5 h-3.5" />
                Date Maker
              </span>
            </button>

            <div className="pt-2.5 pb-0.5 px-3 text-[9.5px] font-mono font-bold uppercase tracking-[0.14em] text-[#55707a]">
              স্টাফ ও সিস্টেম কন্ট্রোল
            </div>

            <button
              type="button"
              onClick={() => setAdminSection('staff')}
              className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all ${
                adminSection === 'staff'
                  ? 'cyber-cta font-bold shadow-[0_6px_18px_-6px_rgba(43,242,182,0.5)]'
                  : 'text-[#9cb6c0] hover:bg-[#8cffd4]/8 hover:text-[#f2fbff]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Shield className="w-3.5 h-3.5" />
                স্টাফ ও রোলস (Staff)
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAdminSection('logs')}
              className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all ${
                adminSection === 'logs'
                  ? 'cyber-cta font-bold shadow-[0_6px_18px_-6px_rgba(43,242,182,0.5)]'
                  : 'text-[#9cb6c0] hover:bg-[#8cffd4]/8 hover:text-[#f2fbff]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Activity className="w-3.5 h-3.5" />
                অ্যাক্টিভিটি লগস
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAdminSection('features')}
              data-testid="admin-nav-features"
              className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all ${
                adminSection === 'features'
                  ? 'cyber-cta font-bold shadow-[0_6px_18px_-6px_rgba(43,242,182,0.5)]'
                  : 'text-[#9cb6c0] hover:bg-[#8cffd4]/8 hover:text-[#f2fbff]'
              }`}
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                অপশন হাইড / শো
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAdminSection('settings')}
              className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all ${
                adminSection === 'settings'
                  ? 'cyber-cta font-bold shadow-[0_6px_18px_-6px_rgba(43,242,182,0.5)]'
                  : 'text-[#9cb6c0] hover:bg-[#8cffd4]/8 hover:text-[#f2fbff]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Settings className="w-3.5 h-3.5" />
                সিস্টেম সেটিংস
              </span>
            </button>
          </nav>
        </div>

        <div className="p-3 border-t border-[#8cffd4]/12 space-y-1.5">
          <div className="text-[10.5px] font-mono text-[#7d97a1] truncate px-1">{fbUser?.email}</div>
          <button
            type="button"
            onClick={onNavigateHome}
            className="cyber-ghost w-full px-3 py-1.5 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#2bf2b6]" />
            মূল ওয়েবসাইট (/)
          </button>
          <button
            type="button"
            onClick={handleAdminSignOut}
            className="w-full px-3 py-2 rounded-xl bg-rose-500/12 hover:bg-rose-500/20 border border-rose-400/25 text-xs font-semibold text-rose-200 flex items-center justify-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            সাইন আউট
          </button>
        </div>
      </aside>

      {/* Right Main Content Viewport */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Top Bar with Breadcrumbs & Primary Action */}
        <header className="h-16 bg-[#040d13]/85 backdrop-blur-xl border-b border-[#8cffd4]/14 px-6 flex items-center justify-between gap-4 shrink-0 cyber-hairline-top">
          <div className="text-xs sm:text-sm font-semibold text-[#7d97a1] truncate flex items-center">
            <span className="font-display tracking-[0.1em] text-[#9cb6c0]">HEMAL</span>
            <span className="mx-2 text-[#2bf2b6]/45">/</span>
            <span className="text-[#f2fbff] font-bold">
              {adminSection === 'users'
                ? 'ইউজার কন্ট্রোল প্যানেল'
                : adminSection === 'chat'
                  ? 'সকল ইউজার মেসেজ ও ইনবক্স'
                  : adminSection === 'notices'
                    ? 'গ্লোবাল নোটিশ বোর্ড ম্যানেজার'
                    : adminSection === 'prompts'
                      ? 'Prompts আপলোড ও ম্যানেজমেন্ট'
                      : adminSection === 'date-maker'
                        ? 'Date Maker (MFG / Exp)'
                        : adminSection === 'profile'
                          ? 'অ্যাডমিন পরিচিতি ও ছবি সেটিংস'
                          : adminSection === 'staff'
                            ? 'স্টাফ ও রোল-ভিত্তিক পারমিশন'
                            : adminSection === 'logs'
                              ? 'সিস্টেম অ্যাক্টিভিটি লগস'
                              : adminSection === 'features'
                                ? 'ইউজার অপশন হাইড ও শো কন্ট্রোল'
                                : adminSection === 'settings'
                                  ? 'সিস্টেম ও বিলিং সেটিংস'
                                  : 'ওয়েবসাইট ব্যানার সেটিংস'}
            </span>
          </div>

          {adminSection === 'users' && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={loadDirectory}
                disabled={loadingUsers}
                className="cyber-ghost px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#2bf2b6] ${loadingUsers ? 'animate-spin' : ''}`} />
                রিফ্রেশ
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="cyber-cta px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                নতুন ইউজার যোগ করুন
              </button>
            </div>
          )}
        </header>

        <main className="flex-1 p-6 space-y-6 max-w-[1360px] w-full mx-auto">
          {actionNotice && (
            <div
              role="status"
              className="p-3 rounded-xl bg-[#2bf2b6]/12 border border-[#2bf2b6]/35 text-[#9ef8d8] text-xs font-medium flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-[#8dff5e] shrink-0" />
              {actionNotice}
            </div>
          )}

          {adminSection === 'chat' ? (
            <AdminChatInbox
              adminUid={fbUser?.uid || 'admin'}
              users={users}
              adminProfile={adminProfile}
              initialSelectedUserId={chatTargetUserId}
            />
          ) : adminSection === 'notices' ? (
            <AdminNoticeManager adminProfile={adminProfile} onNoticeToast={showToast} />
          ) : adminSection === 'prompts' ? (
            <AdminPromptsManager
              adminEmail={fbUser?.email || ADMIN_OWNER_EMAIL}
              onNotice={showToast}
            />
          ) : adminSection === 'banner' ? (
            <AdminBannerManager onSavedNotice={showToast} />
          ) : adminSection === 'profile' ? (
            <AdminProfileSettings
              currentProfile={adminProfile}
              onUpdated={setAdminProfile}
              onSavedNotice={showToast}
            />
          ) : adminSection === 'date-maker' ? (
            <AdminDateMaker
              config={dateMakerConfig}
              onChangeConfig={setDateMakerConfig}
              onPrint={handlePrintDateMaker}
              onDownloadPrintFile={handleDownloadDateMakerPrintFile}
            />
          ) : adminSection === 'staff' ? (
            <AdminStaffManager
              adminUid={fbUser?.uid || 'admin'}
              adminName={adminProfile.displayName}
              onNotice={showToast}
            />
          ) : adminSection === 'logs' ? (
            <AdminActivityLogsView />
          ) : adminSection === 'features' ? (
            <AdminFeatureVisibilityManager
              adminUid={fbUser?.uid || 'admin'}
              adminName={adminProfile.displayName}
              onNotice={showToast}
            />
          ) : adminSection === 'settings' ? (
            <AdminSystemSettingsView
              adminUid={fbUser?.uid || 'admin'}
              adminName={adminProfile.displayName}
              onNotice={showToast}
            />
          ) : (
            <>
              {/* 4-Metric Hairline KPI Bar */}
              <div className="cyber-glass-strong cyber-hairline-top rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#8cffd4]/14 overflow-hidden">
                <div className="p-5">
                  <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#7d97a1]">
                    মোট নিবন্ধিত ইউজার
                  </div>
                  <div className="text-2xl font-extrabold font-mono-num text-[#f2fbff] mt-1">
                    {stats.total}
                  </div>
                </div>
                <div className="p-5">
                  <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#7d97a1]">
                    সক্রিয় অ্যাকাউন্ট
                  </div>
                  <div className="text-2xl font-extrabold font-mono-num text-[#8dff5e] mt-1">
                    {stats.active}
                  </div>
                </div>
                <div className="p-5">
                  <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#7d97a1]">
                    স্থগিত / অপেক্ষমাণ
                  </div>
                  <div className="text-2xl font-extrabold font-mono-num text-rose-400 mt-1">
                    {stats.suspended + stats.pending}
                  </div>
                </div>
                <div className="p-5">
                  <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#7d97a1]">
                    মোট ভাউচার / সিভি
                  </div>
                  <div className="text-2xl font-extrabold font-mono-num text-[#34e7ff] mt-1">
                    {stats.totalVouchers} / {stats.totalCvs}
                  </div>
                </div>
              </div>

          {directoryError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-500/12 border border-rose-400/35 text-rose-200 text-xs font-medium"
            >
              {directoryError}
            </div>
          )}

          {/* Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[260px] max-w-md">
              <Search
                className="w-4 h-4 text-[#2bf2b6]/75 absolute left-3 top-2.5"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="ইউজার খুঁজুন"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="নাম, দোকান, মোবাইল, ইমেইল বা ঠিকানা দিয়ে খুঁজুন..."
                className="w-full bg-[#07141a]/90 text-[#f2fbff] placeholder:text-[#55707a] border border-[#8cffd4]/20 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#2bf2b6]"
              />
            </div>
          </div>

          {/* Users Directory Data Grid */}
          <div className="cyber-glass-strong rounded-2xl overflow-hidden">
            {loadingUsers ? (
              <div className="p-8 space-y-3">
                {[1, 2, 3].map((row) => (
                  <div key={row} className="h-12 bg-[#8cffd4]/8 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <Users className="w-8 h-8 text-[#2bf2b6]/40 mx-auto" />
                <div className="text-sm font-semibold text-[#f2fbff]">
                  কোনো ইউজার পাওয়া যায়নি
                </div>
                <p className="text-xs text-[#7d97a1]">
                  হোমপেইজ থেকে নতুন ইউজার রেজিস্ট্রেশন করলে অথবা “নতুন ইউজার যোগ করুন” বাটনে ক্লিক
                  করলে এখানে দেখাবে।
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#040d13]/85 border-b border-[#8cffd4]/14 text-[#7d97a1] font-semibold">
                      <th className="py-3 px-4">ইউজার ও ইমেইল</th>
                      <th className="py-3 px-4">দোকান / প্রতিষ্ঠান</th>
                      <th className="py-3 px-4">মোবাইল ও ঠিকানা</th>
                      <th className="py-3 px-4 text-right">ভাউচার / সিভি</th>
                      <th className="py-3 px-4">স্ট্যাটাস</th>
                      <th className="py-3 px-4 text-right">কন্ট্রোল অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#8cffd4]/10">
                    {filteredUsers.map((u) => {
                      const statusInfo = STATUS_META[u.status] || STATUS_META.active;
                      return (
                        <tr key={u.uid} className="hover:bg-[#2bf2b6]/6 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full border border-[#8cffd4]/25 bg-[#020a0e] overflow-hidden flex items-center justify-center shrink-0">
                                {u.photoUrl ? (
                                  <img
                                    src={u.photoUrl}
                                    alt={u.fullName}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span className="font-bold text-[#2bf2b6] text-xs">
                                    {(u.fullName || 'U').slice(0, 1).toUpperCase()}
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-[#f2fbff] truncate max-w-[190px]">
                                  {u.fullName}
                                </div>
                                <div className="text-[11px] text-[#7d97a1] font-mono-num truncate max-w-[190px]">
                                  {u.email}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#d3e6ec] max-w-[180px] truncate">
                            {u.shopName}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-mono-num font-medium text-[#d3e6ec]">
                              {u.mobile}
                            </div>
                            <div className="text-[11px] text-[#7d97a1] truncate max-w-[200px]">
                              {u.address}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#34e7ff] whitespace-nowrap">
                            {u.voucherCount} / {u.cvCount}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className={`font-semibold ${statusInfo.textClass}`}>
                              {statusInfo.label}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setViewingUser(u)}
                                aria-label={`${u.fullName} বিস্তারিত দেখুন`}
                                title="বিস্তারিত দেখুন"
                                className="p-1.5 rounded-md text-[#9cb6c0] hover:text-[#34e7ff] hover:bg-[#34e7ff]/10"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(u)}
                                aria-label={`${u.fullName} সম্পাদনা করুন`}
                                title="তথ্য সম্পাদনা"
                                className="p-1.5 rounded-md text-[#9cb6c0] hover:text-[#2bf2b6] hover:bg-[#2bf2b6]/10"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleUserStatus(u)}
                                aria-label={
                                  u.status === 'active'
                                    ? `${u.fullName} স্থগিত করুন`
                                    : `${u.fullName} সক্রিয় করুন`
                                }
                                title={u.status === 'active' ? 'স্থগিত করুন' : 'সক্রিয় করুন'}
                                className={`px-2 py-1 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                                  u.status === 'active'
                                    ? 'border-rose-400/30 text-rose-300 hover:bg-rose-500/15'
                                    : 'border-[#8dff5e]/35 text-[#8dff5e] hover:bg-[#8dff5e]/15'
                                }`}
                              >
                                {u.status === 'active' ? (
                                  <>
                                    <Ban className="w-3 h-3" />
                                    স্থগিত
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="w-3 h-3" />
                                    সক্রিয়
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setChatTargetUserId(u.uid);
                                  setAdminSection('chat');
                                }}
                                aria-label={`${u.fullName} কে মেসেজ দিন`}
                                title="সরাসরি মেসেজ পাঠান"
                                className="px-2 py-1 rounded-md border border-[#34e7ff]/30 text-[#34e7ff] hover:bg-[#34e7ff]/12 text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <MessageSquare className="w-3 h-3" />
                                মেসেজ
                              </button>
                              <button
                                type="button"
                                onClick={() => onInspectUserStudio(u)}
                                title="ইউজারের স্টুডিও খুলুন"
                                className="px-2 py-1 rounded-md border border-[#8cffd4]/22 text-[#d3e6ec] hover:bg-[#8cffd4]/10 text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <ExternalLink className="w-3 h-3" />
                                স্টুডিও
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(u)}
                                aria-label={`${u.fullName} মুছে ফেলুন`}
                                title="মুছে ফেলুন"
                                className="p-1.5 rounded-md text-[#7d97a1] hover:text-rose-400 hover:bg-rose-500/15"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
            </>
          )}
        </main>
      </div>

      {/* User Full Details Modal */}
      {viewingUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="user-detail-title"
          className="fixed inset-0 z-50 bg-[#02060a]/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg cyber-glass-strong cyber-hairline-top rounded-2xl shadow-2xl overflow-hidden text-[#f2fbff]">
            <div className="px-6 py-4 border-b border-[#8cffd4]/14 flex items-center justify-between">
              <h2 id="user-detail-title" className="text-base font-bold text-[#f2fbff]">
                ইউজারের পূর্ণ বিবরণ
              </h2>
              <button
                type="button"
                onClick={() => setViewingUser(null)}
                aria-label="বন্ধ করুন"
                className="p-1.5 text-[#7d97a1] hover:text-[#f2fbff] rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full border border-[#2bf2b6]/40 bg-[#020a0e] overflow-hidden flex items-center justify-center shrink-0">
                  {viewingUser.photoUrl ? (
                    <img
                      src={viewingUser.photoUrl}
                      alt={viewingUser.fullName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-bold text-lg text-[#2bf2b6]">
                      {viewingUser.fullName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </div>
                <div>
                  <div className="text-base font-bold text-[#f2fbff]">{viewingUser.fullName}</div>
                  <div className="text-xs font-semibold text-[#34e7ff]">{viewingUser.shopName}</div>
                  <div className={`text-xs font-semibold mt-0.5 ${STATUS_META[viewingUser.status].textClass}`}>
                    {STATUS_META[viewingUser.status].label}
                  </div>
                </div>
              </div>

              <div className="divide-y divide-[#8cffd4]/10 text-xs border-t border-b border-[#8cffd4]/14">
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-[#7d97a1]">ইমেইল</span>
                  <span className="font-mono-num font-medium text-[#f2fbff]">{viewingUser.email}</span>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-[#7d97a1]">মোবাইল নম্বর</span>
                  <span className="font-mono-num font-medium text-[#f2fbff]">{viewingUser.mobile}</span>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-[#7d97a1]">ঠিকানা</span>
                  <span className="font-medium text-[#f2fbff] text-right">{viewingUser.address}</span>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-[#7d97a1]">ইউজার আইডি (UID)</span>
                  <span className="font-mono-num text-[#9cb6c0]">{viewingUser.uid}</span>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-[#7d97a1]">সংরক্ষিত ভাউচার / সিভি</span>
                  <span className="font-mono-num font-semibold text-[#34e7ff]">
                    {viewingUser.voucherCount} টি ভাউচার · {viewingUser.cvCount} টি সিভি
                  </span>
                </div>
                {viewingUser.adminNote && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-[#7d97a1]">অ্যাডমিন নোট</span>
                    <span className="text-[#d3e6ec] text-right">{viewingUser.adminNote}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingUser;
                    setViewingUser(null);
                    setChatTargetUserId(target.uid);
                    setAdminSection('chat');
                  }}
                  className="px-3.5 py-2 rounded-xl border border-[#34e7ff]/35 text-[#34e7ff] hover:bg-[#34e7ff]/12 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  সরাসরি মেসেজ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingUser;
                    setViewingUser(null);
                    openEditModal(target);
                  }}
                  className="cyber-ghost px-3.5 py-2 rounded-xl text-xs font-semibold"
                >
                  তথ্য সম্পাদনা
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingUser;
                    setViewingUser(null);
                    onInspectUserStudio(target);
                  }}
                  className="cyber-cta px-4 py-2 rounded-xl text-xs font-bold"
                >
                  স্টুডিও খুলুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit User Modal */}
      {(isCreatingNew || editingUser) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-user-form-title"
          className="fixed inset-0 z-50 bg-[#02060a]/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg cyber-glass-strong cyber-hairline-top rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col text-[#f2fbff]">
            <div className="px-6 py-4 border-b border-[#8cffd4]/14 flex items-center justify-between shrink-0">
              <h2 id="admin-user-form-title" className="text-base font-bold text-[#f2fbff]">
                {isCreatingNew ? 'নতুন ইউজার যুক্ত করুন' : 'ইউজারের তথ্য সম্পাদনা'}
              </h2>
              <button
                type="button"
                onClick={closeFormModal}
                aria-label="বন্ধ করুন"
                className="p-1.5 text-[#7d97a1] hover:text-[#f2fbff] rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUserForm} className="p-6 space-y-4 overflow-y-auto">
              {modalError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-rose-500/12 border border-rose-400/35 text-rose-200 text-xs font-medium"
                >
                  {modalError}
                </div>
              )}

              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-full border border-[#8cffd4]/25 bg-[#020a0e] overflow-hidden flex items-center justify-center shrink-0">
                  {formPhotoUrl ? (
                    <img
                      src={formPhotoUrl}
                      alt="প্রিভিউ"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Camera className="w-4 h-4 text-[#2bf2b6]/60" />
                  )}
                </div>
                <label
                  htmlFor="admin-user-photo"
                  className="cyber-ghost cursor-pointer px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5 text-[#2bf2b6]" />
                  ছবি নির্বাচন
                </label>
                <input
                  id="admin-user-photo"
                  type="file"
                  accept="image/*"
                  onChange={handleModalPhotoChange}
                  className="sr-only"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="adm-full-name" className="block text-xs font-medium text-[#9cb6c0] mb-1">
                    পূর্ণ নাম *
                  </label>
                  <input
                    id="adm-full-name"
                    type="text"
                    value={formFullName}
                    onChange={(e) => setFormFullName(e.target.value)}
                    className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
                  />
                </div>
                <div>
                  <label htmlFor="adm-shop-name" className="block text-xs font-medium text-[#9cb6c0] mb-1">
                    দোকানের নাম *
                  </label>
                  <input
                    id="adm-shop-name"
                    type="text"
                    value={formShopName}
                    onChange={(e) => setFormShopName(e.target.value)}
                    className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="adm-mobile" className="block text-xs font-medium text-[#9cb6c0] mb-1">
                    মোবাইল *
                  </label>
                  <input
                    id="adm-mobile"
                    type="text"
                    value={formMobile}
                    onChange={(e) => setFormMobile(e.target.value)}
                    className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs font-mono-num text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
                  />
                </div>
                <div>
                  <label htmlFor="adm-email" className="block text-xs font-medium text-[#9cb6c0] mb-1">
                    ইমেইল *
                  </label>
                  <input
                    id="adm-email"
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="adm-address" className="block text-xs font-medium text-[#9cb6c0] mb-1">
                  পূর্ণ ঠিকানা *
                </label>
                <input
                  id="adm-address"
                  type="text"
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="adm-status" className="block text-xs font-medium text-[#9cb6c0] mb-1">
                    অ্যাকাউন্ট স্ট্যাটাস
                  </label>
                  <select
                    id="adm-status"
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as UserAccountStatus)}
                    className="w-full bg-[#020a0e] border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] focus:outline-none focus:border-[#2bf2b6]"
                  >
                    <option value="active">সক্রিয় (Active)</option>
                    <option value="suspended">স্থগিত (Suspended)</option>
                    <option value="pending">অপেক্ষমাণ (Pending)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="adm-note" className="block text-xs font-medium text-[#9cb6c0] mb-1">
                    অ্যাডমিন নোট
                  </label>
                  <input
                    id="adm-note"
                    type="text"
                    value={formAdminNote}
                    onChange={(e) => setFormAdminNote(e.target.value)}
                    placeholder="ঐচ্ছিক মন্তব্য"
                    className="w-full bg-[#020a0e]/85 border border-[#8cffd4]/20 rounded-lg px-3 py-2 text-xs text-[#f2fbff] placeholder:text-[#55707a] focus:outline-none focus:border-[#2bf2b6]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#8cffd4]/14">
                <button
                  type="button"
                  onClick={closeFormModal}
                  className="cyber-ghost px-4 py-2 rounded-xl text-xs font-semibold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={savingUser}
                  className="cyber-cta px-4 py-2 rounded-xl disabled:opacity-60 text-xs font-bold"
                >
                  {savingUser ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
          className="fixed inset-0 z-50 bg-[#02060a]/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm cyber-glass-strong cyber-hairline-top rounded-2xl shadow-2xl p-6 space-y-4 text-[#f2fbff]">
            <h2 id="delete-confirm-title" className="text-base font-bold text-[#f2fbff]">
              ইউজার মুছে ফেলবেন?
            </h2>
            <p className="text-xs text-[#9cb6c0] leading-relaxed">
              আপনি কি নিশ্চিতভাবে <span className="font-bold text-[#f2fbff]">{deleteTarget.shopName}</span> ({deleteTarget.email}) এর রেকর্ড ডেটাবেস থেকে মুছে ফেলতে চান?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="cyber-ghost px-3.5 py-2 rounded-xl text-xs font-semibold"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
              >
                মুছে ফেলুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Date Maker Print Helper Modal */}
      {dateMakerPrintHelperOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dm-print-helper-title"
          className="fixed inset-0 z-50 bg-[#02060a]/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md cyber-glass-strong cyber-hairline-top rounded-2xl shadow-2xl p-6 space-y-4 text-[#f2fbff]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="dm-print-helper-title" className="text-base font-bold text-[#f2fbff]">
                  প্রিন্ট ডায়ালগ ব্লক হয়েছে
                </h2>
                <p className="text-xs text-[#9cb6c0] mt-1 leading-relaxed">
                  নিচের বাটনে ক্লিক করে A4 প্রিন্ট-রেডি ফাইলটি ডাউনলোড করে খুললেই সাথে সাথে প্রিন্ট হবে।
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDateMakerPrintHelperOpen(false)}
                aria-label="বন্ধ করুন"
                className="p-1.5 text-[#7d97a1] hover:text-[#f2fbff] rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDateMakerPrintHelperOpen(false);
                  window.print();
                }}
                className="cyber-ghost px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5 text-[#2bf2b6]" />
                আবার চেষ্টা করুন
              </button>
              <button
                type="button"
                onClick={() => {
                  handleDownloadDateMakerPrintFile();
                  setDateMakerPrintHelperOpen(false);
                }}
                className="cyber-cta px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                প্রিন্ট-রেডি A4 ফাইল ডাউনলোড
              </button>
            </div>
          </div>
        </div>
      )}
    </div>

    {/* Admin-only Print Root for Date Maker */}
    <div id="admin-date-maker-print-root" className="hidden print:block print-only-container">
      {adminSection === 'date-maker' && (
        <AdminDateMakerSheet config={dateMakerConfig} isPrintMode />
      )}
    </div>
    </>
  );
};
