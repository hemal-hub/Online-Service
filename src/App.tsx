import React, { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence } from 'motion/react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, IS_FIREBASE_CONFIGURED } from './firebase';
import {
  ActiveWorkspace,
  AdmissionFormData,
  AdminProfileConfig,
  CustomerRecord,
  CvData,
  CvPageMode,
  DailyLedgerEntry,
  DueLedgerEntry,
  ExamRoutineData,
  ExpenseRecord,
  FeeReceiptData,
  InstitutionalTab,
  InstVoucherData,
  InventoryItem,
  NoticeItem,
  OmrSheetConfig,
  PosInvoice,
  PremiumVoucher,
  PrintScanOrder,
  ServicePreset,
  ShopProfile,
  SystemSettingsConfig,
  ThemeMode,
  UserAccountProfile,
} from './types';
import {
  DEFAULT_CV_DATA,
  DEFAULT_SERVICE_PRESETS,
  DEFAULT_SHOP_PROFILE,
  generateVoucherNumber,
  getLocalIsoDate,
} from './utils/documentLogic';
import {
  createDefaultAdmissionForm,
  createDefaultExamRoutine,
  createDefaultFeeReceipt,
  createDefaultInstVoucher,
} from './utils/institutionalLogic';
import { createDefaultOmrConfig } from './utils/omrLogic';
import { createDefaultAdminProfile } from './utils/communityLogic';
import {
  createDefaultDateMakerConfig,
  DateMakerConfig,
  loadUserDateMakerConfig,
  persistUserDateMakerConfig,
} from './utils/dateMakerLogic';
import {
  applyPrintOrientation,
  downloadPrintableHtml,
  PrintOrientation,
  PrintPaperSize,
  triggerNativePrint,
} from './utils/printDocument';
import {
  clearLegacyMaBabaStorage,
  loadSavedAdmissions,
  loadSavedCvs,
  loadSavedExamRoutines,
  loadSavedInstVouchers,
  loadSavedOmrSheets,
  loadSavedReceipts,
  loadSavedVouchers,
  loadServicePresets,
  loadShopProfile,
  persistSavedAdmissions,
  persistSavedCvs,
  persistSavedExamRoutines,
  persistSavedInstVouchers,
  persistSavedOmrSheets,
  persistSavedReceipts,
  persistSavedVouchers,
  persistServicePresets,
  persistShopProfile,
} from './utils/storage';
import { buildShopProfileFromUser, isAdminRoutePath } from './utils/userAuthLogic';
import {
  fetchUserProfile,
  signOutFirebaseAuth,
  updateOwnUserProfileInFirestore,
} from './utils/userDirectoryService';
import { SplashIntro } from './components/SplashIntro';
import { HomePage } from './components/HomePage';
import { AdminPanel } from './components/AdminPanel';
import { WorkspaceSidebar, WorkspaceTopBar } from './components/WorkspaceSidebar';
import { BusinessDashboard } from './components/BusinessDashboard';
import { DailyIncomeWorkspace } from './components/DailyIncomeWorkspace';
import { DueLedgerWorkspace } from './components/DueLedgerWorkspace';
import { PosInvoiceManager, createFreshPosInvoice } from './components/PosInvoiceManager';
import { PosInvoiceSheet } from './components/PosInvoiceSheet';
import { CustomerManager } from './components/CustomerManager';
import { InventoryManager } from './components/InventoryManager';
import { DigitalServiceTools } from './components/DigitalServiceTools';
import {
  IdCardPhotocopySheet,
  IdCardPhotocopySheetData,
} from './components/IdCardPhotocopyStudio';
import { PhotoPrintSheet, PhotoPrintSheetData } from './components/PhotoPrintSheet';
import { BusinessReportsView } from './components/BusinessReportsView';
import { PremiumVoucherStudio } from './components/PremiumVoucherStudio';
import { PremiumVoucherSheet } from './components/PremiumVoucherSheet';
import { CvStudio } from './components/CvStudio';
import { CvDocumentSheet } from './components/CvDocumentSheet';
import { InstitutionalWorkspace } from './components/InstitutionalWorkspace';
import { MadrasaWorkSection, MadrasaWorkStudio } from './components/MadrasaWorkStudio';
import { MadrasaWeeklyListSheet } from './components/MadrasaWeeklyListSheet';
import { MadrasaAccountSheet } from './components/MadrasaAccountSheet';
import {
  loadDraftMadrasaAccount,
  loadSavedMadrasaAccounts,
  MadrasaAccountConfig,
  persistDraftMadrasaAccount,
  persistSavedMadrasaAccounts,
} from './utils/madrasaAccountLogic';
import {
  loadDraftWeeklyList,
  loadSavedWeeklyLists,
  MadrasaWeeklyListConfig,
  persistDraftWeeklyList,
  persistSavedWeeklyLists,
} from './utils/madrasaWeeklyLogic';
import { AdmissionDocumentSheet } from './components/AdmissionDocumentSheet';
import { ExamRoutineDocumentSheet } from './components/ExamRoutineDocumentSheet';
import { FeeReceiptDocumentSheet } from './components/FeeReceiptDocumentSheet';
import { InstVoucherDocumentSheet } from './components/InstVoucherDocumentSheet';
import { OmrDocumentSheet } from './components/OmrDocumentSheet';
import { PromptsView } from './components/PromptsView';
import { ChatWithAdminView } from './components/ChatWithAdminView';
import { SavedArchive } from './components/SavedArchive';
import { AdminDateMaker } from './components/AdminDateMaker';
import { AdminDateMakerSheet } from './components/AdminDateMakerSheet';
import { PosterMakerStudio } from './components/PosterMakerStudio';
import { PosterDocumentSheet } from './components/PosterDocumentSheet';
import {
  createDefaultPosterConfig,
  loadSavedPosterConfig,
  persistPosterConfig,
  PosterConfig,
} from './utils/posterMakerLogic';
import { ResultSheetStudio } from './components/ResultSheetStudio';
import { ResultSheetDocument } from './components/ResultSheetDocument';
import {
  createDefaultResultSheetConfig,
  loadSavedResultSheetConfig,
  persistResultSheetConfig,
  ResultSheetConfig,
} from './utils/resultSheetLogic';
import { UserNoticeAndAdminBar } from './components/UserNoticeAndAdminBar';
import {
  subscribeAdminProfile,
  subscribePublishedNotices,
  subscribeUserChatThread,
} from './utils/communityService';
import {
  applyInventorySaleDeductions,
  createDefaultSystemSettings,
} from './utils/businessLogic';
import {
  applyThemeMode,
  deleteCustomerForUser,
  deleteDailyLedgerEntryForUser,
  deleteDueLedgerEntryForUser,
  deleteExpenseForUser,
  deleteInventoryItemForUser,
  deletePosInvoiceForUser,
  deletePrintOrderForUser,
  fetchSystemSettings,
  loadLocalFeatureVisibility,
  loadThemeMode,
  loadUserBusinessBundle,
  recordActivityLog,
  saveCustomerForUser,
  saveDailyLedgerEntryForUser,
  saveDueLedgerEntryForUser,
  saveExpenseForUser,
  saveInventoryItemForUser,
  savePosInvoiceForUser,
  savePrintOrderForUser,
  subscribeFeatureVisibility,
} from './utils/businessService';
import { upsertDailyLedgerEntry } from './utils/dailyIncomeLogic';
import { upsertDueLedgerEntry } from './utils/dueLedgerLogic';
import {
  isWorkspaceVisible,
  resolveSafeWorkspace,
} from './utils/featureVisibilityLogic';
import { ArrowLeft, Download, Printer, ShieldCheck, X } from 'lucide-react';

function createFreshVoucher(): PremiumVoucher {
  return {
    id: `pv-${Date.now()}`,
    voucherNo: generateVoucherNumber(),
    date: getLocalIsoDate(),
    customerName: 'মো: জহিরুল ইসলাম',
    customerPhone: '01603371498',
    customerAddress: 'সুখারী, আটপাড়া, নেত্রকোনা',
    paymentMethod: 'নগদ (Cash)',
    items: [
      { id: 'i1', name: 'প্রফেশনাল সিভি তৈরি ও প্রিন্ট (২ পাতা)', qty: 1, unitPrice: 80, total: 80 },
      { id: 'i2', name: 'পাসপোর্ট সাইজ ছবি প্রিন্ট (৪ কপি)', qty: 1, unitPrice: 50, total: 50 },
    ],
    subtotal: 130,
    discount: 0,
    grandTotal: 130,
    paidAmount: 130,
    dueAmount: 0,
    note: '',
    layoutMode: 'dual',
    theme: 'executive',
    createdAt: new Date().toISOString(),
  };
}

function shouldSkipSplash(): boolean {
  if (typeof window === 'undefined') return true;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

export default function App() {
  const [showSplash, setShowSplash] = useState<boolean>(() => !shouldSkipSplash());
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? isAdminRoutePath(window.location.pathname, window.location.hash)
      : false
  );

  // Authenticated registered user (allows ?autostart=1 preview strictly on localhost or when Firebase is unconfigured)
  const [currentUser, setCurrentUser] = useState<UserAccountProfile | null>(() => {
    if (typeof window === 'undefined') return null;
    const isLocalPreviewHost =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (
      (!IS_FIREBASE_CONFIGURED || isLocalPreviewHost) &&
      new URLSearchParams(window.location.search).get('autostart') === '1' &&
      !isAdminRoutePath(window.location.pathname, window.location.hash)
    ) {
      return {
        uid: 'demo-local-studio',
        fullName: 'হিমেল আহমেদ',
        shopName: 'Hemal Online Service',
        photoUrl: '',
        mobile: '01700-000000',
        address: 'চট্টগ্রাম, বাংলাদেশ',
        email: 'demo@hemalservice.local',
        role: 'user',
        status: 'active',
        voucherCount: 0,
        cvCount: 0,
        adminNote: '',
        authSource: 'local',
      };
    }
    return null;
  });
  const [adminInspectingMode, setAdminInspectingMode] = useState<boolean>(false);
  const [suspendedNotice, setSuspendedNotice] = useState<string>('');
  const [unreadAdminChatCount, setUnreadAdminChatCount] = useState<number>(0);
  const [adminProfile, setAdminProfile] = useState<AdminProfileConfig>(() =>
    createDefaultAdminProfile()
  );
  const [publishedNotices, setPublishedNotices] = useState<NoticeItem[]>([]);

  // Theme & Shell State
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadThemeMode());
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [systemSettings, setSystemSettings] = useState<SystemSettingsConfig>(() =>
    createDefaultSystemSettings()
  );
  const [hiddenWorkspaces, setHiddenWorkspaces] = useState<ActiveWorkspace[]>(
    () => loadLocalFeatureVisibility().hiddenWorkspaces
  );

  // Per-user studio state
  const activeUid = currentUser?.uid || '';
  const [activeWorkspace, setActiveWorkspace] = useState<ActiveWorkspace>('dashboard');
  const [institutionalTab, setInstitutionalTab] = useState<InstitutionalTab>('admission');
  const [shop, setShop] = useState<ShopProfile>(() => ({ ...DEFAULT_SHOP_PROFILE }));
  const [presets, setPresets] = useState<ServicePreset[]>(() => [...DEFAULT_SERVICE_PRESETS]);
  const [savedVouchers, setSavedVouchers] = useState<PremiumVoucher[]>([]);
  const [savedCvs, setSavedCvs] = useState<CvData[]>([]);
  const [savedAdmissions, setSavedAdmissions] = useState<AdmissionFormData[]>([]);
  const [savedReceipts, setSavedReceipts] = useState<FeeReceiptData[]>([]);
  const [savedInstVouchers, setSavedInstVouchers] = useState<InstVoucherData[]>([]);
  const [savedOmrSheets, setSavedOmrSheets] = useState<OmrSheetConfig[]>([]);
  const [savedExamRoutines, setSavedExamRoutines] = useState<ExamRoutineData[]>([]);
  const [draftVoucher, setDraftVoucher] = useState<PremiumVoucher>(() => createFreshVoucher());
  const [draftCv, setDraftCv] = useState<CvData>(() => ({ ...DEFAULT_CV_DATA }));
  const [draftAdmission, setDraftAdmission] = useState<AdmissionFormData>(() =>
    createDefaultAdmissionForm()
  );
  const [draftReceipt, setDraftReceipt] = useState<FeeReceiptData>(() => createDefaultFeeReceipt());
  const [draftInstVoucher, setDraftInstVoucher] = useState<InstVoucherData>(() =>
    createDefaultInstVoucher()
  );
  const [draftOmr, setDraftOmr] = useState<OmrSheetConfig>(() => createDefaultOmrConfig());
  const [draftExamRoutine, setDraftExamRoutine] = useState<ExamRoutineData>(() =>
    createDefaultExamRoutine()
  );
  const [draftDateMaker, setDraftDateMaker] = useState<DateMakerConfig>(() =>
    loadUserDateMakerConfig(activeUid)
  );
  const [draftPoster, setDraftPoster] = useState<PosterConfig>(() =>
    loadSavedPosterConfig()
  );
  const [draftResultSheet, setDraftResultSheet] = useState<ResultSheetConfig>(() =>
    loadSavedResultSheetConfig()
  );
  const [madrasaSection, setMadrasaSection] = useState<MadrasaWorkSection>('weekly');
  const [savedWeeklyLists, setSavedWeeklyLists] = useState<MadrasaWeeklyListConfig[]>(() =>
    loadSavedWeeklyLists(activeUid)
  );
  const [draftWeeklyList, setDraftWeeklyList] = useState<MadrasaWeeklyListConfig>(() =>
    loadDraftWeeklyList(activeUid)
  );
  const [savedMadrasaAccounts, setSavedMadrasaAccounts] = useState<MadrasaAccountConfig[]>(() =>
    loadSavedMadrasaAccounts(activeUid)
  );
  const [draftMadrasaAccount, setDraftMadrasaAccount] = useState<MadrasaAccountConfig>(() =>
    loadDraftMadrasaAccount(activeUid)
  );

  // Business Suite State (POS, Customers, Inventory, Expenses, Print Orders)
  const [businessLoading, setBusinessLoading] = useState<boolean>(false);
  const [posInvoices, setPosInvoices] = useState<PosInvoice[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [printOrders, setPrintOrders] = useState<PrintScanOrder[]>([]);
  const [dailyLedger, setDailyLedger] = useState<DailyLedgerEntry[]>([]);
  const [dueLedger, setDueLedger] = useState<DueLedgerEntry[]>([]);
  const [draftPosInvoice, setDraftPosInvoice] = useState<PosInvoice>(() =>
    createFreshPosInvoice('guest', [])
  );
  const [draftFormattedDoc, setDraftFormattedDoc] = useState<{ title: string; body: string }>({
    title: 'দাপ্তরিক ডকুমেন্ট',
    body: '',
  });
  const [draftIdCardSheet, setDraftIdCardSheet] = useState<IdCardPhotocopySheetData>({
    frontWarpedUrl: '',
    backWarpedUrl: '',
    layout: 'side-by-side',
    copiesPerPage: 1,
    showBorder: true,
    showLabels: false,
    titleText: '',
  });
  const [draftPhotoSheet, setDraftPhotoSheet] = useState<PhotoPrintSheetData>({
    items: [],
    settings: {
      marginMm: 8,
      gapMm: 3,
      showBorder: true,
      showCutGuides: true,
      titleText: '',
    },
  });

  const [printTarget, setPrintTarget] = useState<
    | 'voucher'
    | 'cv'
    | 'admission'
    | 'receipt'
    | 'inst-voucher'
    | 'omr'
    | 'exam-routine'
    | 'date-maker'
    | 'pos-invoice'
    | 'formatted-doc'
    | 'id-card'
    | 'photo-sheet'
    | 'poster'
    | 'result-sheet'
    | 'madrasa-weekly'
    | 'madrasa-accounts'
  >('voucher');
  const [printHelperOpen, setPrintHelperOpen] = useState<boolean>(false);

  const handleToggleTheme = useCallback(() => {
    setThemeMode((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      applyThemeMode(next);
      return next;
    });
  }, []);

  useEffect(() => {
    applyThemeMode(themeMode);
  }, [themeMode]);

  useEffect(() => {
    fetchSystemSettings()
      .then((cfg) => setSystemSettings(cfg))
      .catch(() => {});
  }, [isAdminRoute]);

  useEffect(() => {
    return subscribeFeatureVisibility((cfg) => {
      setHiddenWorkspaces(cfg.hiddenWorkspaces);
    });
  }, [isAdminRoute, activeUid]);

  useEffect(() => {
    if (!isWorkspaceVisible(activeWorkspace, hiddenWorkspaces)) {
      setActiveWorkspace(resolveSafeWorkspace(activeWorkspace, hiddenWorkspaces));
    }
  }, [activeWorkspace, hiddenWorkspaces]);

  const handleCompleteSplash = useCallback(() => {
    setShowSplash(false);
  }, []);

  // Clear any legacy localStorage cache and sync browser back/forward URL changes between / and /admin
  useEffect(() => {
    clearLegacyMaBabaStorage();
    const onPopState = () => {
      setIsAdminRoute(isAdminRoutePath(window.location.pathname, window.location.hash));
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  const navigateToRoute = useCallback((path: '/' | '/admin') => {
    if (typeof window !== 'undefined' && window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setIsAdminRoute(path === '/admin');
    if (path === '/admin') {
      setAdminInspectingMode(false);
    }
  }, []);

  // Hydrate studio data whenever the active tenant user changes
  const activateUserStudio = useCallback(
    (user: UserAccountProfile, fromAdminInspect = false) => {
      setCurrentUser(user);
      setAdminInspectingMode(fromAdminInspect);
      setSuspendedNotice('');
      const fallbackShop = buildShopProfileFromUser(user);
      setShop(loadShopProfile(user.uid, fallbackShop));
      setPresets(loadServicePresets(user.uid));
      setSavedVouchers(loadSavedVouchers(user.uid));
      setSavedCvs(loadSavedCvs(user.uid));
      setSavedAdmissions(loadSavedAdmissions(user.uid));
      setSavedReceipts(loadSavedReceipts(user.uid));
      setSavedInstVouchers(loadSavedInstVouchers(user.uid));
      setSavedOmrSheets(loadSavedOmrSheets(user.uid));
      setSavedExamRoutines(loadSavedExamRoutines(user.uid));
      setSavedWeeklyLists(loadSavedWeeklyLists(user.uid));
      setDraftVoucher(createFreshVoucher());
      setDraftCv({ ...DEFAULT_CV_DATA });
      setDraftAdmission(createDefaultAdmissionForm());
      setDraftReceipt(createDefaultFeeReceipt());
      setDraftInstVoucher(createDefaultInstVoucher());
      setDraftOmr(createDefaultOmrConfig());
      setDraftExamRoutine(createDefaultExamRoutine());
      setDraftWeeklyList(loadDraftWeeklyList(user.uid));
      setSavedMadrasaAccounts(loadSavedMadrasaAccounts(user.uid));
      setDraftMadrasaAccount(loadDraftMadrasaAccount(user.uid));
      setDraftDateMaker(loadUserDateMakerConfig(user.uid) || createDefaultDateMakerConfig());
      setActiveWorkspace('dashboard');
      setInstitutionalTab('admission');
      setPrintTarget('voucher');
      if (fromAdminInspect) {
        navigateToRoute('/');
      }
    },
    [navigateToRoute]
  );

  // Load user-scoped business bundle (POS invoices, customers, inventory, expenses, print orders)
  useEffect(() => {
    if (!activeUid) {
      setPosInvoices([]);
      setCustomers([]);
      setInventory([]);
      setExpenses([]);
      setPrintOrders([]);
      setDailyLedger([]);
      setDueLedger([]);
      return;
    }
    let alive = true;
    setBusinessLoading(true);
    loadUserBusinessBundle(activeUid)
      .then((bundle) => {
        if (!alive) return;
        setPosInvoices(bundle.invoices);
        setCustomers(bundle.customers);
        setInventory(bundle.inventory);
        setExpenses(bundle.expenses);
        setPrintOrders(bundle.printOrders);
        setDailyLedger(bundle.dailyLedger);
        setDueLedger(bundle.dueLedger);
        setDraftPosInvoice(
          createFreshPosInvoice(
            activeUid,
            bundle.invoices,
            systemSettings.invoicePrefix,
            systemSettings.defaultTaxPercent
          )
        );
      })
      .finally(() => {
        if (alive) setBusinessLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [activeUid, systemSettings.invoicePrefix, systemSettings.defaultTaxPercent]);

  // Restore Firebase-signed-in regular user on non-admin routes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser || isAdminRoutePath(window.location.pathname, window.location.hash)) return;
      if (!fbUser.emailVerified) return;
      try {
        const profile = await fetchUserProfile(fbUser.uid);
        if (!profile) return;
        if (profile.status === 'suspended') {
          await signOutFirebaseAuth();
          setCurrentUser(null);
          setSuspendedNotice(
            'আপনার অ্যাকাউন্টটি Hemal Online Service অ্যাডমিন কর্তৃক স্থগিত (Suspended) করা হয়েছে।'
          );
          return;
        }
        setCurrentUser((prev) => {
          if (prev?.uid === profile.uid) return prev;
          const fallbackShop = buildShopProfileFromUser(profile);
          setShop(loadShopProfile(profile.uid, fallbackShop));
          setPresets(loadServicePresets(profile.uid));
          setSavedVouchers(loadSavedVouchers(profile.uid));
          setSavedCvs(loadSavedCvs(profile.uid));
          setSavedAdmissions(loadSavedAdmissions(profile.uid));
          setSavedReceipts(loadSavedReceipts(profile.uid));
          setSavedInstVouchers(loadSavedInstVouchers(profile.uid));
          setSavedOmrSheets(loadSavedOmrSheets(profile.uid));
          setSavedExamRoutines(loadSavedExamRoutines(profile.uid));
          setSavedWeeklyLists(loadSavedWeeklyLists(profile.uid));
          setDraftWeeklyList(loadDraftWeeklyList(profile.uid));
          setSavedMadrasaAccounts(loadSavedMadrasaAccounts(profile.uid));
          setDraftMadrasaAccount(loadDraftMadrasaAccount(profile.uid));
          setDraftDateMaker(loadUserDateMakerConfig(profile.uid));
          return profile;
        });
      } catch {
        // Ignore silent restore errors (user can still sign in manually from Homepage)
      }
    });
    return unsubscribe;
  }, []);

  // Track unread replies from Admin, dynamic Admin Identity, and published Global Notices
  useEffect(() => {
    if (!activeUid) {
      setUnreadAdminChatCount(0);
      setPublishedNotices([]);
      return;
    }
    const unsubChat = subscribeUserChatThread(
      activeUid,
      (thread) => {
        setUnreadAdminChatCount(thread?.unreadByUser || 0);
      },
      () => {}
    );
    const unsubAdminProf = subscribeAdminProfile(
      (prof) => setAdminProfile(prof),
      () => {}
    );
    const unsubNotices = subscribePublishedNotices(
      (list) => setPublishedNotices(list),
      () => {}
    );
    return () => {
      unsubChat();
      unsubAdminProf();
      unsubNotices();
    };
  }, [activeUid]);

  // Persist user-scoped studio data
  useEffect(() => {
    if (!currentUser) return;
    persistShopProfile(shop, activeUid);
  }, [shop, activeUid, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    persistServicePresets(presets, activeUid);
  }, [presets, activeUid, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    persistSavedVouchers(savedVouchers, activeUid);
  }, [savedVouchers, activeUid, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    persistSavedCvs(savedCvs, activeUid);
  }, [savedCvs, activeUid, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    persistSavedAdmissions(savedAdmissions, activeUid);
  }, [savedAdmissions, activeUid, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    persistSavedReceipts(savedReceipts, activeUid);
  }, [savedReceipts, activeUid, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    persistSavedInstVouchers(savedInstVouchers, activeUid);
  }, [savedInstVouchers, activeUid, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    persistSavedOmrSheets(savedOmrSheets, activeUid);
  }, [savedOmrSheets, activeUid, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    persistSavedExamRoutines(savedExamRoutines, activeUid);
  }, [savedExamRoutines, activeUid, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    persistUserDateMakerConfig(draftDateMaker, activeUid);
  }, [draftDateMaker, activeUid, currentUser]);

  useEffect(() => {
    persistPosterConfig(draftPoster);
  }, [draftPoster]);

  useEffect(() => {
    persistResultSheetConfig(draftResultSheet);
  }, [draftResultSheet]);

  useEffect(() => {
    if (!currentUser) return;
    persistSavedWeeklyLists(savedWeeklyLists, activeUid);
  }, [savedWeeklyLists, activeUid, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    persistDraftWeeklyList(draftWeeklyList, activeUid);
  }, [draftWeeklyList, activeUid, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    persistSavedMadrasaAccounts(savedMadrasaAccounts, activeUid);
  }, [savedMadrasaAccounts, activeUid, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    persistDraftMadrasaAccount(draftMadrasaAccount, activeUid);
  }, [draftMadrasaAccount, activeUid, currentUser]);

  // Keep @page orientation synced with active printable document
  const currentOrientation: PrintOrientation =
    (printTarget === 'voucher' && draftVoucher.layoutMode === 'dual') ||
    (printTarget === 'photo-sheet' && draftPhotoSheet.settings.sheetOrientation === 'landscape') ||
    (printTarget === 'result-sheet' && draftResultSheet.layoutMode !== 'single-portrait')
      ? 'landscape'
      : 'portrait';

  const currentPaperSize: PrintPaperSize =
    printTarget === 'madrasa-weekly' && draftWeeklyList.pageSize === 'legal'
      ? 'legal'
      : printTarget === 'madrasa-accounts' && draftMadrasaAccount.pageSize === 'legal'
        ? 'legal'
        : printTarget === 'exam-routine' && draftExamRoutine.pageSize === 'legal'
          ? 'legal'
          : 'a4';

  useEffect(() => {
    applyPrintOrientation(currentOrientation, currentPaperSize);
  }, [currentOrientation, currentPaperSize]);

  const handleSaveVoucher = (voucher: PremiumVoucher) => {
    setSavedVouchers((prev) => {
      const idx = prev.findIndex((item) => item.id === voucher.id);
      const nextList =
        idx !== -1
          ? prev.map((item, i) => (i === idx ? voucher : item))
          : [voucher, ...prev];

      // Sync lightweight document count to Firestore for real Firebase users
      if (
        currentUser?.authSource === 'firebase' &&
        auth.currentUser?.uid === currentUser.uid &&
        auth.currentUser?.emailVerified
      ) {
        updateOwnUserProfileInFirestore(currentUser.uid, {
          voucherCount: nextList.length,
        }).catch(() => {});
      }
      return nextList;
    });
  };

  const handleSaveCv = (cv: CvData) => {
    setSavedCvs((prev) => {
      const idx = prev.findIndex((item) => item.id === cv.id);
      const nextList =
        idx !== -1 ? prev.map((item, i) => (i === idx ? cv : item)) : [cv, ...prev];

      if (
        currentUser?.authSource === 'firebase' &&
        auth.currentUser?.uid === currentUser.uid &&
        auth.currentUser?.emailVerified
      ) {
        updateOwnUserProfileInFirestore(currentUser.uid, {
          cvCount: nextList.length,
        }).catch(() => {});
      }
      return nextList;
    });
  };

  const handleSaveOmr = (omr: OmrSheetConfig) => {
    setSavedOmrSheets((prev) => {
      const idx = prev.findIndex((item) => item.id === omr.id);
      if (idx !== -1) {
        return prev.map((item, i) => (i === idx ? omr : item));
      }
      return [omr, ...prev];
    });
  };

  const handleSaveAdmission = (adm: AdmissionFormData) => {
    setSavedAdmissions((prev) => {
      const idx = prev.findIndex((item) => item.id === adm.id);
      if (idx !== -1) return prev.map((item, i) => (i === idx ? adm : item));
      return [adm, ...prev];
    });
  };

  const handleSaveReceipt = (rec: FeeReceiptData) => {
    setSavedReceipts((prev) => {
      const idx = prev.findIndex((item) => item.id === rec.id);
      if (idx !== -1) return prev.map((item, i) => (i === idx ? rec : item));
      return [rec, ...prev];
    });
  };

  const handleSaveInstVoucher = (iv: InstVoucherData) => {
    setSavedInstVouchers((prev) => {
      const idx = prev.findIndex((item) => item.id === iv.id);
      if (idx !== -1) return prev.map((item, i) => (i === idx ? iv : item));
      return [iv, ...prev];
    });
  };

  const handleSaveExamRoutine = (er: ExamRoutineData) => {
    setSavedExamRoutines((prev) => {
      const idx = prev.findIndex((item) => item.id === er.id);
      if (idx !== -1) return prev.map((item, i) => (i === idx ? er : item));
      return [er, ...prev];
    });
  };

  const handleSaveWeeklyList = (wl: MadrasaWeeklyListConfig) => {
    setSavedWeeklyLists((prev) => {
      const idx = prev.findIndex((item) => item.id === wl.id);
      if (idx !== -1) return prev.map((item, i) => (i === idx ? wl : item));
      return [wl, ...prev];
    });
  };

  const handleSaveMadrasaAccount = (acc: MadrasaAccountConfig) => {
    setSavedMadrasaAccounts((prev) => {
      const idx = prev.findIndex((item) => item.id === acc.id);
      if (idx !== -1) return prev.map((item, i) => (i === idx ? acc : item));
      return [acc, ...prev];
    });
  };

  /* ---------- Business Suite CRUD Handlers ---------- */

  const handleSavePosInvoice = async (invoice: PosInvoice) => {
    const isNewInvoice = !posInvoices.some((i) => i.id === invoice.id);
    setPosInvoices((prev) => {
      const idx = prev.findIndex((i) => i.id === invoice.id);
      return idx !== -1 ? prev.map((i, k) => (k === idx ? invoice : i)) : [invoice, ...prev];
    });
    await savePosInvoiceForUser(activeUid, invoice);

    if (isNewInvoice) {
      const updatedInventory = applyInventorySaleDeductions(
        inventory,
        invoice.items,
        invoice.invoiceNo,
        invoice.date
      );
      for (let idx = 0; idx < updatedInventory.length; idx++) {
        if (updatedInventory[idx] !== inventory[idx]) {
          await saveInventoryItemForUser(activeUid, updatedInventory[idx]);
        }
      }
      setInventory(updatedInventory);
    }

    await recordActivityLog({
      actorUid: activeUid,
      actorName: currentUser?.fullName || shop.name,
      actorRole: 'user',
      action: isNewInvoice ? 'POS ইনভয়েস তৈরি' : 'POS ইনভয়েস আপডেট',
      target: invoice.invoiceNo,
      details: `${invoice.customerName} — বিল ${invoice.grandTotal}৳`,
    });
  };

  const handleDeletePosInvoice = async (invoiceId: string) => {
    setPosInvoices((prev) => prev.filter((i) => i.id !== invoiceId));
    await deletePosInvoiceForUser(activeUid, invoiceId);
  };

  const handleSaveCustomer = async (customer: CustomerRecord) => {
    setCustomers((prev) => {
      const idx = prev.findIndex((c) => c.id === customer.id);
      return idx !== -1 ? prev.map((c, k) => (k === idx ? customer : c)) : [customer, ...prev];
    });
    return await saveCustomerForUser(activeUid, customer);
  };

  const handleDeleteCustomer = async (customerId: string) => {
    setCustomers((prev) => prev.filter((c) => c.id !== customerId));
    await deleteCustomerForUser(activeUid, customerId);
  };

  const handleSaveInventoryItem = async (item: InventoryItem) => {
    setInventory((prev) => {
      const idx = prev.findIndex((x) => x.id === item.id);
      return idx !== -1 ? prev.map((x, k) => (k === idx ? item : x)) : [item, ...prev];
    });
    await saveInventoryItemForUser(activeUid, item);
  };

  const handleDeleteInventoryItem = async (itemId: string) => {
    setInventory((prev) => prev.filter((x) => x.id !== itemId));
    await deleteInventoryItemForUser(activeUid, itemId);
  };

  const handleSaveExpense = async (expense: ExpenseRecord) => {
    setExpenses((prev) => {
      const idx = prev.findIndex((x) => x.id === expense.id);
      return idx !== -1 ? prev.map((x, k) => (k === idx ? expense : x)) : [expense, ...prev];
    });
    await saveExpenseForUser(activeUid, expense);
  };

  const handleDeleteExpense = async (expenseId: string) => {
    setExpenses((prev) => prev.filter((x) => x.id !== expenseId));
    await deleteExpenseForUser(activeUid, expenseId);
  };

  const handleSavePrintOrder = async (order: PrintScanOrder) => {
    setPrintOrders((prev) => {
      const idx = prev.findIndex((x) => x.id === order.id);
      return idx !== -1 ? prev.map((x, k) => (k === idx ? order : x)) : [order, ...prev];
    });
    await savePrintOrderForUser(activeUid, order);
  };

  const handleDeletePrintOrder = async (orderId: string) => {
    setPrintOrders((prev) => prev.filter((x) => x.id !== orderId));
    await deletePrintOrderForUser(activeUid, orderId);
  };

  const handleSaveDailyLedgerEntry = async (entry: DailyLedgerEntry) => {
    setDailyLedger((prev) => upsertDailyLedgerEntry(prev, entry));
    await saveDailyLedgerEntryForUser(activeUid, entry);
  };

  const handleDeleteDailyLedgerEntry = async (entryId: string) => {
    setDailyLedger((prev) => prev.filter((x) => x.id !== entryId));
    await deleteDailyLedgerEntryForUser(activeUid, entryId);
  };

  const handleSaveDueLedgerEntry = async (entry: DueLedgerEntry) => {
    setDueLedger((prev) => upsertDueLedgerEntry(prev, entry));
    await saveDueLedgerEntryForUser(activeUid, entry);
  };

  const handleDeleteDueLedgerEntry = async (entryId: string) => {
    setDueLedger((prev) => prev.filter((x) => x.id !== entryId));
    await deleteDueLedgerEntryForUser(activeUid, entryId);
  };

  const handleCollectCustomerDue = async (
    source: 'voucher' | 'invoice' | 'print-order',
    recordId: string,
    amountToAdd: number
  ) => {
    if (source === 'invoice') {
      const found = posInvoices.find((i) => i.id === recordId);
      if (!found) return;
      const nextPaid = Math.min(found.grandTotal, found.paidAmount + amountToAdd);
      const nextDue = Math.max(0, found.grandTotal - nextPaid);
      await handleSavePosInvoice({
        ...found,
        paidAmount: nextPaid,
        dueAmount: nextDue,
        paymentStatus: nextDue === 0 ? 'paid' : 'partial',
        updatedAt: new Date().toISOString(),
      });
    } else if (source === 'voucher') {
      const found = savedVouchers.find((v) => v.id === recordId);
      if (!found) return;
      const currentPaid = typeof found.paidAmount === 'number' ? found.paidAmount : found.grandTotal;
      const nextPaid = Math.min(found.grandTotal, currentPaid + amountToAdd);
      handleSaveVoucher({
        ...found,
        paidAmount: nextPaid,
        dueAmount: Math.max(0, found.grandTotal - nextPaid),
      });
    } else if (source === 'print-order') {
      const found = printOrders.find((o) => o.id === recordId);
      if (!found) return;
      const nextPaid = Math.min(found.totalFee, found.paidAmount + amountToAdd);
      await handleSavePrintOrder({
        ...found,
        paidAmount: nextPaid,
        dueAmount: Math.max(0, found.totalFee - nextPaid),
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const handleSignOut = async () => {
    if (adminInspectingMode) {
      setCurrentUser(null);
      setAdminInspectingMode(false);
      navigateToRoute('/admin');
      return;
    }
    if (currentUser?.authSource === 'firebase') {
      try {
        await signOutFirebaseAuth();
      } catch {
        // ignore
      }
    }
    setCurrentUser(null);
  };

  const executePrint = (orientation: PrintOrientation, paperSize: PrintPaperSize = 'a4') => {
    triggerNativePrint(orientation, paperSize).then((opened) => {
      if (!opened) {
        setPrintHelperOpen(true);
      }
    });
  };

  const handlePrintVoucher = (targetVoucher: PremiumVoucher = draftVoucher) => {
    const orientation: PrintOrientation =
      targetVoucher.layoutMode === 'dual' ? 'landscape' : 'portrait';
    flushSync(() => {
      if (targetVoucher !== draftVoucher) {
        setDraftVoucher(targetVoucher);
      }
      setPrintTarget('voucher');
    });
    executePrint(orientation);
  };

  const handlePrintCv = (mode: CvPageMode, targetCv: CvData = draftCv) => {
    flushSync(() => {
      setDraftCv({ ...targetCv, pageMode: mode });
      setPrintTarget('cv');
    });
    executePrint('portrait');
  };

  const handleDownloadVoucherPrintFile = () => {
    const orientation: PrintOrientation =
      draftVoucher.layoutMode === 'dual' ? 'landscape' : 'portrait';
    flushSync(() => {
      setPrintTarget('voucher');
    });
    applyPrintOrientation(orientation);
    downloadPrintableHtml(
      '#mbc-print-sheet-root',
      `Voucher_${draftVoucher.voucherNo}`,
      `${shop.name} — ভাউচার ${draftVoucher.voucherNo}`,
      orientation
    );
  };

  const handleDownloadCvPrintFile = (mode: CvPageMode) => {
    flushSync(() => {
      setDraftCv((prev) => ({ ...prev, pageMode: mode }));
      setPrintTarget('cv');
    });
    applyPrintOrientation('portrait');
    const safeCandidate = (draftCv.fullName || 'Candidate').trim().replace(/\s+/g, '_');
    downloadPrintableHtml(
      '#mbc-print-sheet-root',
      `CV_${safeCandidate}_${mode}`,
      `Curriculum Vitae — ${draftCv.fullName || 'Candidate'}`,
      'portrait'
    );
  };

  const handlePrintAdmission = (targetAdm: AdmissionFormData = draftAdmission) => {
    flushSync(() => {
      if (targetAdm !== draftAdmission) setDraftAdmission(targetAdm);
      setPrintTarget('admission');
    });
    executePrint('portrait');
  };

  const handleDownloadAdmissionPrintFile = () => {
    flushSync(() => setPrintTarget('admission'));
    applyPrintOrientation('portrait');
    const safeInst = (draftAdmission.institutionName || 'Admission').trim().replace(/\s+/g, '_');
    downloadPrintableHtml(
      '#mbc-print-sheet-root',
      `Admission_${safeInst}`,
      `Admission Form — ${draftAdmission.institutionName}`,
      'portrait'
    );
  };

  const handlePrintReceipt = (targetRec: FeeReceiptData = draftReceipt) => {
    flushSync(() => {
      if (targetRec !== draftReceipt) setDraftReceipt(targetRec);
      setPrintTarget('receipt');
    });
    executePrint('portrait');
  };

  const handleDownloadReceiptPrintFile = () => {
    flushSync(() => setPrintTarget('receipt'));
    applyPrintOrientation('portrait');
    downloadPrintableHtml(
      '#mbc-print-sheet-root',
      `FeeReceipt_${draftReceipt.receiptNo}`,
      `Fee Receipt — ${draftReceipt.institutionName}`,
      'portrait'
    );
  };

  const handlePrintInstVoucher = (targetIv: InstVoucherData = draftInstVoucher) => {
    flushSync(() => {
      if (targetIv !== draftInstVoucher) setDraftInstVoucher(targetIv);
      setPrintTarget('inst-voucher');
    });
    executePrint('portrait');
  };

  const handleDownloadInstVoucherPrintFile = () => {
    flushSync(() => setPrintTarget('inst-voucher'));
    applyPrintOrientation('portrait');
    downloadPrintableHtml(
      '#mbc-print-sheet-root',
      `InstVoucher_${draftInstVoucher.voucherNo}`,
      `Voucher — ${draftInstVoucher.institutionName}`,
      'portrait'
    );
  };

  const handlePrintOmr = (targetOmr: OmrSheetConfig = draftOmr) => {
    flushSync(() => {
      if (targetOmr !== draftOmr) {
        setDraftOmr(targetOmr);
      }
      setPrintTarget('omr');
    });
    executePrint('portrait');
  };

  const handleDownloadOmrPrintFile = () => {
    flushSync(() => {
      setPrintTarget('omr');
    });
    applyPrintOrientation('portrait');
    const safeInst = (draftOmr.institutionName || 'School').trim().replace(/\s+/g, '_');
    downloadPrintableHtml(
      '#mbc-print-sheet-root',
      `OMR_${safeInst}_${draftOmr.questionCount}Q`,
      `OMR Sheet — ${draftOmr.institutionName}`,
      'portrait'
    );
  };

  const handlePrintExamRoutine = (targetEr: ExamRoutineData = draftExamRoutine) => {
    const paperSize: PrintPaperSize = targetEr.pageSize === 'legal' ? 'legal' : 'a4';
    flushSync(() => {
      if (targetEr !== draftExamRoutine) {
        setDraftExamRoutine(targetEr);
      }
      setPrintTarget('exam-routine');
    });
    executePrint('portrait', paperSize);
  };

  const handleDownloadExamRoutinePrintFile = () => {
    const paperSize: PrintPaperSize = draftExamRoutine.pageSize === 'legal' ? 'legal' : 'a4';
    flushSync(() => {
      setPrintTarget('exam-routine');
    });
    applyPrintOrientation('portrait', paperSize);
    const safeTitle = (draftExamRoutine.examTitle || 'ExamRoutine').trim().replace(/\s+/g, '_');
    downloadPrintableHtml(
      '#mbc-print-sheet-root',
      `ExamRoutine_${safeTitle}`,
      `Exam Routine — ${draftExamRoutine.institutionNameBn || draftExamRoutine.institutionNameEn}`,
      'portrait',
      paperSize
    );
  };

  const handlePrintWeeklyList = (targetWl: MadrasaWeeklyListConfig = draftWeeklyList) => {
    const paperSize: PrintPaperSize = targetWl.pageSize === 'legal' ? 'legal' : 'a4';
    flushSync(() => {
      if (targetWl !== draftWeeklyList) {
        setDraftWeeklyList(targetWl);
      }
      setPrintTarget('madrasa-weekly');
    });
    executePrint('portrait', paperSize);
  };

  const handleDownloadWeeklyListPrintFile = () => {
    const paperSize: PrintPaperSize = draftWeeklyList.pageSize === 'legal' ? 'legal' : 'a4';
    flushSync(() => {
      setPrintTarget('madrasa-weekly');
    });
    applyPrintOrientation('portrait', paperSize);
    const safeTitle = (draftWeeklyList.sheetNoLabel || draftWeeklyList.listTitle || 'WeeklyList')
      .trim()
      .replace(/[^a-zA-Z0-9\u0980-\u09FF_-]+/g, '_');
    downloadPrintableHtml(
      '#mbc-print-sheet-root',
      `MadrasaWeeklyList_${safeTitle}`,
      `${draftWeeklyList.institutionName} — ${draftWeeklyList.listTitle}`,
      'portrait',
      paperSize
    );
  };

  const handlePrintMadrasaAccount = (target: MadrasaAccountConfig = draftMadrasaAccount) => {
    const paperSize: PrintPaperSize = target.pageSize === 'legal' ? 'legal' : 'a4';
    flushSync(() => {
      if (target !== draftMadrasaAccount) {
        setDraftMadrasaAccount(target);
      }
      setPrintTarget('madrasa-accounts');
    });
    executePrint('portrait', paperSize);
  };

  const handleDownloadMadrasaAccountPrintFile = () => {
    const paperSize: PrintPaperSize = draftMadrasaAccount.pageSize === 'legal' ? 'legal' : 'a4';
    flushSync(() => {
      setPrintTarget('madrasa-accounts');
    });
    applyPrintOrientation('portrait', paperSize);
    const safeTitle = (draftMadrasaAccount.reportTitle || 'Madrasa_Accounts')
      .trim()
      .replace(/[^a-zA-Z0-9\u0980-\u09FF_-]+/g, '_');
    downloadPrintableHtml(
      '#mbc-print-sheet-root',
      `MadrasaAccounts_${safeTitle}`,
      `${draftMadrasaAccount.institutionNameBn} — ${draftMadrasaAccount.reportTitle}`,
      'portrait',
      paperSize
    );
  };

  const handlePrintDateMaker = () => {
    flushSync(() => {
      setPrintTarget('date-maker');
    });
    executePrint('portrait');
  };

  const handleDownloadDateMakerPrintFile = () => {
    flushSync(() => {
      setPrintTarget('date-maker');
    });
    applyPrintOrientation('portrait');
    const safeLabel = `${draftDateMaker.label1 || 'MFG'}_${draftDateMaker.date1 || 'Sheet'}`
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_');
    downloadPrintableHtml(
      '#mbc-print-sheet-root',
      `DateMaker_${safeLabel}`,
      `Date Maker — ${draftDateMaker.label1} ${draftDateMaker.date1} / ${draftDateMaker.label2} ${draftDateMaker.date2}`,
      'portrait'
    );
  };

  const handlePrintPosInvoice = (targetInv: PosInvoice = draftPosInvoice) => {
    flushSync(() => {
      if (targetInv !== draftPosInvoice) setDraftPosInvoice(targetInv);
      setPrintTarget('pos-invoice');
    });
    executePrint('portrait');
  };

  const handlePrintFormattedDocument = (title: string, body: string) => {
    flushSync(() => {
      setDraftFormattedDoc({ title, body });
      setPrintTarget('formatted-doc');
    });
    executePrint('portrait');
  };

  const handlePrintIdCardSheet = (sheetData: IdCardPhotocopySheetData) => {
    flushSync(() => {
      setDraftIdCardSheet(sheetData);
      setPrintTarget('id-card');
    });
    executePrint('portrait');
  };

  const handlePrintPhotoSheet = (sheetData: PhotoPrintSheetData) => {
    flushSync(() => {
      setDraftPhotoSheet(sheetData);
      setPrintTarget('photo-sheet');
    });
    executePrint(sheetData.settings.sheetOrientation === 'landscape' ? 'landscape' : 'portrait');
  };

  const handlePrintPoster = () => {
    flushSync(() => {
      setPrintTarget('poster');
    });
    executePrint('portrait');
  };

  const handlePrintResultSheet = () => {
    flushSync(() => {
      setPrintTarget('result-sheet');
    });
    executePrint(draftResultSheet.layoutMode === 'single-portrait' ? 'portrait' : 'landscape');
  };

  const handleLoadVoucherFromArchive = (voucher: PremiumVoucher, triggerPrint = false) => {
    if (triggerPrint) {
      flushSync(() => {
        setDraftVoucher(voucher);
        setActiveWorkspace('voucher');
        setPrintTarget('voucher');
      });
      executePrint(voucher.layoutMode === 'dual' ? 'landscape' : 'portrait');
      return;
    }
    setDraftVoucher(voucher);
    setActiveWorkspace('voucher');
    setPrintTarget('voucher');
  };

  const handleLoadCvFromArchive = (cv: CvData, triggerPrint = false) => {
    if (triggerPrint) {
      flushSync(() => {
        setDraftCv(cv);
        setActiveWorkspace(cv.pageMode === '1-page' ? 'cv-1page' : 'cv-2page');
        setPrintTarget('cv');
      });
      executePrint('portrait');
      return;
    }
    setDraftCv(cv);
    setActiveWorkspace(cv.pageMode === '1-page' ? 'cv-1page' : 'cv-2page');
    setPrintTarget('cv');
  };

  const handleLoadAdmissionFromArchive = (adm: AdmissionFormData, triggerPrint = false) => {
    if (triggerPrint) {
      flushSync(() => {
        setDraftAdmission(adm);
        setActiveWorkspace('institutional');
        setInstitutionalTab('admission');
        setPrintTarget('admission');
      });
      executePrint('portrait');
      return;
    }
    setDraftAdmission(adm);
    setActiveWorkspace('institutional');
    setInstitutionalTab('admission');
    setPrintTarget('admission');
  };

  const handleLoadReceiptFromArchive = (rec: FeeReceiptData, triggerPrint = false) => {
    if (triggerPrint) {
      flushSync(() => {
        setDraftReceipt(rec);
        setActiveWorkspace('institutional');
        setInstitutionalTab('receipt');
        setPrintTarget('receipt');
      });
      executePrint('portrait');
      return;
    }
    setDraftReceipt(rec);
    setActiveWorkspace('institutional');
    setInstitutionalTab('receipt');
    setPrintTarget('receipt');
  };

  const handleLoadInstVoucherFromArchive = (iv: InstVoucherData, triggerPrint = false) => {
    if (triggerPrint) {
      flushSync(() => {
        setDraftInstVoucher(iv);
        setActiveWorkspace('institutional');
        setInstitutionalTab('inst-voucher');
        setPrintTarget('inst-voucher');
      });
      executePrint('portrait');
      return;
    }
    setDraftInstVoucher(iv);
    setActiveWorkspace('institutional');
    setInstitutionalTab('inst-voucher');
    setPrintTarget('inst-voucher');
  };

  const handleLoadOmrFromArchive = (omr: OmrSheetConfig, triggerPrint = false) => {
    if (triggerPrint) {
      flushSync(() => {
        setDraftOmr(omr);
        setActiveWorkspace('institutional');
        setInstitutionalTab('omr');
        setPrintTarget('omr');
      });
      executePrint('portrait');
      return;
    }
    setDraftOmr(omr);
    setActiveWorkspace('institutional');
    setInstitutionalTab('omr');
    setPrintTarget('omr');
  };

  const handleLoadExamRoutineFromArchive = (er: ExamRoutineData, triggerPrint = false) => {
    if (triggerPrint) {
      flushSync(() => {
        setDraftExamRoutine(er);
        setActiveWorkspace('institutional');
        setInstitutionalTab('exam-routine');
        setPrintTarget('exam-routine');
      });
      executePrint('portrait');
      return;
    }
    setDraftExamRoutine(er);
    setActiveWorkspace('institutional');
    setInstitutionalTab('exam-routine');
    setPrintTarget('exam-routine');
  };

  const handleSelectInstitutionalTab = (tab: InstitutionalTab) => {
    setInstitutionalTab(tab);
    setPrintTarget(tab);
  };

  const handleSelectWorkspace = (ws: ActiveWorkspace) => {
    const safeWs = resolveSafeWorkspace(ws, hiddenWorkspaces);
    setActiveWorkspace(safeWs);
    if (safeWs === 'cv-1page') {
      setDraftCv((prev) => ({ ...prev, pageMode: '1-page' }));
      setPrintTarget('cv');
    } else if (safeWs === 'cv-2page') {
      setDraftCv((prev) => ({ ...prev, pageMode: '2-page' }));
      setPrintTarget('cv');
    } else if (safeWs === 'institutional') {
      setPrintTarget(institutionalTab);
    } else if (safeWs === 'madrasa-work') {
      setPrintTarget(
        madrasaSection === 'weekly'
          ? 'madrasa-weekly'
          : madrasaSection === 'accounts'
            ? 'madrasa-accounts'
            : 'exam-routine'
      );
    } else if (safeWs === 'date-maker') {
      setPrintTarget('date-maker');
    } else if (safeWs === 'poster-maker') {
      setPrintTarget('poster');
    } else if (safeWs === 'result-sheet') {
      setPrintTarget('result-sheet');
    } else if (safeWs === 'voucher') {
      setPrintTarget('voucher');
    } else if (safeWs === 'pos') {
      setPrintTarget('pos-invoice');
    }
  };

  const currentCvPageMode: CvPageMode = activeWorkspace === 'cv-2page' ? '2-page' : '1-page';

  return (
    <>
      <AnimatePresence>
        {showSplash && <SplashIntro onComplete={handleCompleteSplash} />}
      </AnimatePresence>

      {/* Separate URL Route: /admin -> Hemal Online Service Admin Control Center */}
      {isAdminRoute ? (
        <AdminPanel
          onNavigateHome={() => navigateToRoute('/')}
          onInspectUserStudio={(user) => activateUserStudio(user, true)}
        />
      ) : !currentUser ? (
        /* Public Homepage (/) -> Registration & Login */
        <HomePage
          onAuthenticatedUser={(user) => activateUserStudio(user, false)}
          suspendedNotice={suspendedNotice}
          themeMode={themeMode}
          onToggleTheme={handleToggleTheme}
        />
      ) : (
        /* Authenticated Tenant User Studio Workspace with Collapsible Sidebar */
        <div className="min-h-screen bg-[#eef5f4] dark:bg-[#02060a] text-[#06181a] dark:text-[#f2fbff] transition-colors duration-200">
          <div className="no-print min-h-screen flex">
            <WorkspaceSidebar
              brandName={shop.name || currentUser.shopName}
              userName={currentUser.fullName}
              userPhotoUrl={currentUser.photoUrl}
              activeWorkspace={activeWorkspace}
              hiddenWorkspaces={hiddenWorkspaces}
              unreadAdminChatCount={unreadAdminChatCount}
              themeMode={themeMode}
              mobileOpen={mobileSidebarOpen}
              onCloseMobile={() => setMobileSidebarOpen(false)}
              onSelectWorkspace={handleSelectWorkspace}
              onToggleTheme={handleToggleTheme}
              onSignOut={handleSignOut}
            />

            <div className="flex-1 min-w-0 flex flex-col">
              {adminInspectingMode && (
                <div className="bg-[#051418] border-b border-[#8cffd4]/20 text-[#f2fbff] px-4 sm:px-6 py-2 flex items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#8dff5e]" />
                    <span>
                      অ্যাডমিন প্রিভিউ মোড:{' '}
                      <strong className="text-[#8dff5e]">{currentUser.shopName}</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="text-xs font-semibold text-[#8ff7c8] hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    অ্যাডমিন প্যানেলে ফিরুন
                  </button>
                </div>
              )}

              <WorkspaceTopBar
                activeWorkspace={activeWorkspace}
                brandName={shop.name || currentUser.shopName}
                themeMode={themeMode}
                enableDarkModeToggle={systemSettings.enableDarkModeToggle}
                showQuickInvoice={isWorkspaceVisible('pos', hiddenWorkspaces)}
                onOpenMobileMenu={() => setMobileSidebarOpen(true)}
                onToggleTheme={handleToggleTheme}
                onQuickCreateInvoice={() => {
                  setDraftPosInvoice(
                    createFreshPosInvoice(
                      activeUid,
                      posInvoices,
                      systemSettings.invoicePrefix,
                      systemSettings.defaultTaxPercent
                    )
                  );
                  handleSelectWorkspace('pos');
                }}
              />

              {systemSettings.maintenanceBanner && (
                <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 px-4 sm:px-6 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
                  {systemSettings.maintenanceBanner}
                </div>
              )}

              <main className="flex-1">
                <UserNoticeAndAdminBar
                  adminProfile={adminProfile}
                  notices={publishedNotices}
                  onOpenChatWithAdmin={() => handleSelectWorkspace('chat-admin')}
                />

                {activeWorkspace === 'dashboard' && (
                  <BusinessDashboard
                    shopName={shop.name || currentUser.shopName}
                    currencySymbol={systemSettings.currencySymbol}
                    loading={businessLoading}
                    vouchers={savedVouchers}
                    invoices={posInvoices}
                    customers={customers}
                    inventory={inventory}
                    expenses={expenses}
                    printOrders={printOrders}
                    dailyLedger={dailyLedger}
                    dueLedger={dueLedger}
                    hiddenWorkspaces={hiddenWorkspaces}
                    onNavigateWorkspace={handleSelectWorkspace}
                  />
                )}

                {activeWorkspace === 'daily-income' && (
                  <DailyIncomeWorkspace
                    ownerId={activeUid}
                    entries={dailyLedger}
                    onSaveEntry={handleSaveDailyLedgerEntry}
                    onDeleteEntry={handleDeleteDailyLedgerEntry}
                  />
                )}

                {activeWorkspace === 'due-ledger' && (
                  <DueLedgerWorkspace
                    ownerId={activeUid}
                    entries={dueLedger}
                    customers={customers}
                    onSaveEntry={handleSaveDueLedgerEntry}
                    onDeleteEntry={handleDeleteDueLedgerEntry}
                    onSaveCustomer={handleSaveCustomer}
                  />
                )}

                {activeWorkspace === 'pos' && (
                  <PosInvoiceManager
                    ownerId={activeUid}
                    shop={shop}
                    presets={presets}
                    customers={customers}
                    inventory={inventory}
                    invoices={posInvoices}
                    draftInvoice={draftPosInvoice}
                    defaultTaxPercent={systemSettings.defaultTaxPercent}
                    invoicePrefix={systemSettings.invoicePrefix}
                    onChangeDraftInvoice={setDraftPosInvoice}
                    onSaveInvoice={handleSavePosInvoice}
                    onDeleteInvoice={handleDeletePosInvoice}
                    onPrintInvoice={handlePrintPosInvoice}
                  />
                )}

                {activeWorkspace === 'customers' && (
                  <CustomerManager
                    ownerId={activeUid}
                    customers={customers}
                    vouchers={savedVouchers}
                    invoices={posInvoices}
                    printOrders={printOrders}
                    onSaveCustomer={handleSaveCustomer}
                    onDeleteCustomer={handleDeleteCustomer}
                    onCollectDuePayment={handleCollectCustomerDue}
                  />
                )}

                {activeWorkspace === 'inventory' && (
                  <InventoryManager
                    ownerId={activeUid}
                    inventory={inventory}
                    defaultLowStockAlert={systemSettings.defaultLowStockAlert}
                    onSaveItem={handleSaveInventoryItem}
                    onDeleteItem={handleDeleteInventoryItem}
                  />
                )}

                {activeWorkspace === 'digital-tools' && (
                  <DigitalServiceTools
                    ownerId={activeUid}
                    savedCvCount={savedCvs.length}
                    printOrders={printOrders}
                    onNavigateWorkspace={handleSelectWorkspace}
                    onSavePrintOrder={handleSavePrintOrder}
                    onDeletePrintOrder={handleDeletePrintOrder}
                    onPrintFormattedText={handlePrintFormattedDocument}
                    onPrintIdCardSheet={handlePrintIdCardSheet}
                    onPrintPhotoSheet={handlePrintPhotoSheet}
                  />
                )}

                {activeWorkspace === 'reports' && (
                  <BusinessReportsView
                    ownerId={activeUid}
                    shopName={shop.name || currentUser.shopName}
                    vouchers={savedVouchers}
                    invoices={posInvoices}
                    expenses={expenses}
                    printOrders={printOrders}
                    onSaveExpense={handleSaveExpense}
                    onDeleteExpense={handleDeleteExpense}
                  />
                )}

                {['voucher', 'cv-1page', 'cv-2page', 'institutional', 'madrasa-work', 'date-maker', 'poster-maker', 'result-sheet', 'prompts', 'chat-admin', 'archive'].includes(activeWorkspace) && (
                  <div className="text-[#0F172A]">
                {activeWorkspace === 'voucher' && (
                  <PremiumVoucherStudio
                    voucher={draftVoucher}
                    shop={shop}
                    presets={presets}
                    onChangeVoucher={setDraftVoucher}
                    onChangeShop={setShop}
                    onChangePresets={setPresets}
                    onSaveVoucher={handleSaveVoucher}
                    onPrint={() => handlePrintVoucher(draftVoucher)}
                    onDownloadPrintFile={handleDownloadVoucherPrintFile}
                  />
                )}

                {(activeWorkspace === 'cv-1page' || activeWorkspace === 'cv-2page') && (
                  <CvStudio
                    cv={draftCv}
                    pageMode={currentCvPageMode}
                    onChangePageMode={(mode) =>
                      handleSelectWorkspace(mode === '1-page' ? 'cv-1page' : 'cv-2page')
                    }
                    onChangeCv={setDraftCv}
                    onSaveCv={handleSaveCv}
                    onPrint={() => handlePrintCv(currentCvPageMode, draftCv)}
                    onDownloadPrintFile={() => handleDownloadCvPrintFile(currentCvPageMode)}
                  />
                )}

                {activeWorkspace === 'institutional' && (
                  <InstitutionalWorkspace
                    activeTab={institutionalTab}
                    onSelectTab={handleSelectInstitutionalTab}
                    admission={draftAdmission}
                    onChangeAdmission={setDraftAdmission}
                    onSaveAdmission={handleSaveAdmission}
                    onPrintAdmission={() => handlePrintAdmission(draftAdmission)}
                    onDownloadAdmission={handleDownloadAdmissionPrintFile}
                    receipt={draftReceipt}
                    onChangeReceipt={setDraftReceipt}
                    onSaveReceipt={handleSaveReceipt}
                    onPrintReceipt={() => handlePrintReceipt(draftReceipt)}
                    onDownloadReceipt={handleDownloadReceiptPrintFile}
                    instVoucher={draftInstVoucher}
                    onChangeInstVoucher={setDraftInstVoucher}
                    onSaveInstVoucher={handleSaveInstVoucher}
                    onPrintInstVoucher={() => handlePrintInstVoucher(draftInstVoucher)}
                    onDownloadInstVoucher={handleDownloadInstVoucherPrintFile}
                    omrConfig={draftOmr}
                    onChangeOmrConfig={setDraftOmr}
                    onSaveOmr={handleSaveOmr}
                    onPrintOmr={() => handlePrintOmr(draftOmr)}
                    onDownloadOmr={handleDownloadOmrPrintFile}
                    examRoutine={draftExamRoutine}
                    onChangeExamRoutine={setDraftExamRoutine}
                    onSaveExamRoutine={handleSaveExamRoutine}
                    onPrintExamRoutine={() => handlePrintExamRoutine(draftExamRoutine)}
                    onDownloadExamRoutine={handleDownloadExamRoutinePrintFile}
                  />
                )}

                {activeWorkspace === 'madrasa-work' && (
                  <MadrasaWorkStudio
                    activeSection={madrasaSection}
                    onSelectSection={(sec) => {
                      setMadrasaSection(sec);
                      setPrintTarget(
                        sec === 'weekly'
                          ? 'madrasa-weekly'
                          : sec === 'accounts'
                            ? 'madrasa-accounts'
                            : 'exam-routine'
                      );
                    }}
                    weeklyList={draftWeeklyList}
                    savedWeeklyLists={savedWeeklyLists}
                    onChangeWeeklyList={setDraftWeeklyList}
                    onSaveWeeklyList={handleSaveWeeklyList}
                    onLoadWeeklyList={(wl) => {
                      setDraftWeeklyList(wl);
                      setPrintTarget('madrasa-weekly');
                    }}
                    onDeleteWeeklyList={(id) =>
                      setSavedWeeklyLists((prev) => prev.filter((item) => item.id !== id))
                    }
                    onPrintWeeklyList={() => handlePrintWeeklyList(draftWeeklyList)}
                    onDownloadWeeklyList={handleDownloadWeeklyListPrintFile}
                    examRoutine={draftExamRoutine}
                    savedExamRoutines={savedExamRoutines}
                    onChangeExamRoutine={setDraftExamRoutine}
                    onSaveExamRoutine={handleSaveExamRoutine}
                    onLoadExamRoutine={(er) => {
                      setDraftExamRoutine(er);
                      setPrintTarget('exam-routine');
                    }}
                    onDeleteExamRoutine={(id) =>
                      setSavedExamRoutines((prev) => prev.filter((item) => item.id !== id))
                    }
                    onPrintExamRoutine={() => handlePrintExamRoutine(draftExamRoutine)}
                    onDownloadExamRoutine={handleDownloadExamRoutinePrintFile}
                    madrasaAccount={draftMadrasaAccount}
                    savedMadrasaAccounts={savedMadrasaAccounts}
                    onChangeMadrasaAccount={setDraftMadrasaAccount}
                    onSaveMadrasaAccount={handleSaveMadrasaAccount}
                    onLoadMadrasaAccount={(acc) => {
                      setDraftMadrasaAccount(acc);
                      setPrintTarget('madrasa-accounts');
                    }}
                    onDeleteMadrasaAccount={(id) =>
                      setSavedMadrasaAccounts((prev) => prev.filter((item) => item.id !== id))
                    }
                    onPrintMadrasaAccount={() => handlePrintMadrasaAccount(draftMadrasaAccount)}
                    onDownloadMadrasaAccount={handleDownloadMadrasaAccountPrintFile}
                  />
                )}

                {activeWorkspace === 'date-maker' && (
                  <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
                    <AdminDateMaker
                      title="Date Maker (MFG / Exp)"
                      config={draftDateMaker}
                      onChangeConfig={setDraftDateMaker}
                      onPrint={handlePrintDateMaker}
                      onDownloadPrintFile={handleDownloadDateMakerPrintFile}
                    />
                  </div>
                )}

                {activeWorkspace === 'poster-maker' && (
                  <PosterMakerStudio
                    config={draftPoster}
                    onChangeConfig={setDraftPoster}
                    onPrint={handlePrintPoster}
                    onResetDefault={() => setDraftPoster(createDefaultPosterConfig())}
                  />
                )}

                {activeWorkspace === 'result-sheet' && (
                  <ResultSheetStudio
                    config={draftResultSheet}
                    onChangeConfig={setDraftResultSheet}
                    onPrint={handlePrintResultSheet}
                    onResetDefault={() => setDraftResultSheet(createDefaultResultSheetConfig())}
                  />
                )}

                {activeWorkspace === 'prompts' && <PromptsView />}

                {activeWorkspace === 'chat-admin' && (
                  <ChatWithAdminView currentUser={currentUser} adminProfile={adminProfile} />
                )}

                {activeWorkspace === 'archive' && (
                  <SavedArchive
                    vouchers={savedVouchers}
                    cvs={savedCvs}
                    admissions={savedAdmissions}
                    receipts={savedReceipts}
                    instVouchers={savedInstVouchers}
                    omrSheets={savedOmrSheets}
                    examRoutines={savedExamRoutines}
                    onLoadVoucher={handleLoadVoucherFromArchive}
                    onDeleteVoucher={(id) =>
                      setSavedVouchers((prev) => prev.filter((item) => item.id !== id))
                    }
                    onLoadCv={handleLoadCvFromArchive}
                    onDeleteCv={(id) =>
                      setSavedCvs((prev) => prev.filter((item) => item.id !== id))
                    }
                    onLoadAdmission={handleLoadAdmissionFromArchive}
                    onDeleteAdmission={(id) =>
                      setSavedAdmissions((prev) => prev.filter((item) => item.id !== id))
                    }
                    onLoadReceipt={handleLoadReceiptFromArchive}
                    onDeleteReceipt={(id) =>
                      setSavedReceipts((prev) => prev.filter((item) => item.id !== id))
                    }
                    onLoadInstVoucher={handleLoadInstVoucherFromArchive}
                    onDeleteInstVoucher={(id) =>
                      setSavedInstVouchers((prev) => prev.filter((item) => item.id !== id))
                    }
                    onLoadOmr={handleLoadOmrFromArchive}
                    onDeleteOmr={(id) =>
                      setSavedOmrSheets((prev) => prev.filter((item) => item.id !== id))
                    }
                    onLoadExamRoutine={handleLoadExamRoutineFromArchive}
                    onDeleteExamRoutine={(id) =>
                      setSavedExamRoutines((prev) => prev.filter((item) => item.id !== id))
                    }
                  />
                )}
                  </div>
                )}
              </main>
            </div>
          </div>

          {/* Print Helper Modal */}
          {printHelperOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="print-helper-title"
              className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
            >
              <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-2xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 id="print-helper-title" className="text-base font-bold text-slate-900">
                      প্রিন্ট ডায়ালগ ব্লক হয়েছে
                    </h2>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      এই প্রিভিউ ফ্রেমটি ব্রাউজারের সরাসরি প্রিন্ট ডায়ালগ ব্লক করে রেখেছে। নিচের বাটনে
                      ক্লিক করে A4 প্রিন্ট-রেডি ফাইলটি ডাউনলোড করে খুললেই সাথে সাথে প্রিন্ট হবে।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPrintHelperOpen(false)}
                    aria-label="বন্ধ করুন"
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                  <div className="font-semibold text-slate-800">সঠিক প্রিন্ট সেটিংস:</div>
                  <div>
                    পেপার সাইজ:{' '}
                    <span className="font-semibold text-slate-900">
                      {currentPaperSize === 'legal' ? 'Legal' : 'A4'}{' '}
                      {currentOrientation === 'landscape'
                        ? 'Landscape (আড়াআড়ি)'
                        : 'Portrait (লম্বালম্বি)'}
                    </span>
                  </div>
                  <div>মার্জিন: None · Background Graphics: চালু (On)</div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPrintHelperOpen(false);
                      window.print();
                    }}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    আবার চেষ্টা করুন
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (printTarget === 'voucher') {
                        handleDownloadVoucherPrintFile();
                      } else if (printTarget === 'admission') {
                        handleDownloadAdmissionPrintFile();
                      } else if (printTarget === 'receipt') {
                        handleDownloadReceiptPrintFile();
                      } else if (printTarget === 'inst-voucher') {
                        handleDownloadInstVoucherPrintFile();
                      } else if (printTarget === 'omr') {
                        handleDownloadOmrPrintFile();
                      } else if (printTarget === 'exam-routine') {
                        handleDownloadExamRoutinePrintFile();
                      } else if (printTarget === 'madrasa-weekly') {
                        handleDownloadWeeklyListPrintFile();
                      } else if (printTarget === 'madrasa-accounts') {
                        handleDownloadMadrasaAccountPrintFile();
                      } else if (printTarget === 'date-maker') {
                        handleDownloadDateMakerPrintFile();
                      } else if (printTarget === 'poster') {
                        const safePoster = `${draftPoster.brandLine1 || 'Poster'}_${draftPoster.brandLine2 || ''}`
                          .trim()
                          .replace(/[^a-zA-Z0-9\u0980-\u09FF_-]+/g, '_');
                        downloadPrintableHtml(
                          '#mbc-print-sheet-root',
                          `Poster_${safePoster || 'A4'}`,
                          `${draftPoster.brandLine1} ${draftPoster.brandLine2}`.trim(),
                          'portrait'
                        );
                      } else if (printTarget === 'result-sheet') {
                        const safeTitle = `${draftResultSheet.institutionName || 'ResultSheet'}`
                          .trim()
                          .replace(/[^a-zA-Z0-9\u0980-\u09FF_-]+/g, '_');
                        downloadPrintableHtml(
                          '#mbc-print-sheet-root',
                          `ResultSheet_${safeTitle || 'A4'}`,
                          draftResultSheet.institutionName || 'Result Sheet',
                          draftResultSheet.layoutMode === 'single-portrait' ? 'portrait' : 'landscape'
                        );
                      } else {
                        handleDownloadCvPrintFile(currentCvPageMode);
                      }
                      setPrintHelperOpen(false);
                    }}
                    className="px-4 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    প্রিন্ট-রেডি {currentPaperSize === 'legal' ? 'Legal' : 'A4'} ফাইল ডাউনলোড
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Dedicated Top-Level Print Container */}
          <div id="mbc-print-sheet-root" className="hidden print:block print-only-container">
            {printTarget === 'voucher' ? (
              <PremiumVoucherSheet voucher={draftVoucher} shop={shop} isPrintMode />
            ) : printTarget === 'pos-invoice' ? (
              <PosInvoiceSheet invoice={draftPosInvoice} shop={shop} isPrintMode />
            ) : printTarget === 'formatted-doc' ? (
              <div className="a4-sheet bg-white text-slate-900 p-[18mm] print-page">
                <div className="border-b-2 border-[#0B162C] pb-3 mb-5">
                  <h2 className="text-xl font-extrabold text-[#0B162C]">
                    {draftFormattedDoc.title || 'ডকুমেন্ট'}
                  </h2>
                  <p className="text-xs text-slate-500">{shop.name}</p>
                </div>
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-900">
                  {draftFormattedDoc.body}
                </div>
              </div>
            ) : printTarget === 'admission' ? (
              <AdmissionDocumentSheet data={draftAdmission} isPrintMode />
            ) : printTarget === 'receipt' ? (
              <FeeReceiptDocumentSheet data={draftReceipt} isPrintMode />
            ) : printTarget === 'inst-voucher' ? (
              <InstVoucherDocumentSheet data={draftInstVoucher} isPrintMode />
            ) : printTarget === 'omr' ? (
              <OmrDocumentSheet config={draftOmr} isPrintMode />
            ) : printTarget === 'exam-routine' ? (
              <ExamRoutineDocumentSheet data={draftExamRoutine} isPrintMode />
            ) : printTarget === 'madrasa-weekly' ? (
              <MadrasaWeeklyListSheet data={draftWeeklyList} isPrintMode />
            ) : printTarget === 'madrasa-accounts' ? (
              <MadrasaAccountSheet data={draftMadrasaAccount} isPrintMode />
            ) : printTarget === 'date-maker' ? (
              <AdminDateMakerSheet config={draftDateMaker} isPrintMode />
            ) : printTarget === 'id-card' ? (
              <IdCardPhotocopySheet data={draftIdCardSheet} isPrintMode />
            ) : printTarget === 'photo-sheet' ? (
              <PhotoPrintSheet data={draftPhotoSheet} isPrintMode />
            ) : printTarget === 'poster' ? (
              <PosterDocumentSheet config={draftPoster} isPrintMode />
            ) : printTarget === 'result-sheet' ? (
              <ResultSheetDocument config={draftResultSheet} isPrintMode />
            ) : (
              <CvDocumentSheet cv={{ ...draftCv, pageMode: draftCv.pageMode }} isPrintMode />
            )}
          </div>
        </div>
      )}
    </>
  );
}
