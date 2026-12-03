import React, { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { ActiveWorkspace, CvData, CvPageMode, PremiumVoucher, ShopProfile } from './types';
import {
  DEFAULT_CV_DATA,
  generateVoucherNumber,
  getLocalIsoDate,
} from './utils/documentLogic';
import {
  applyPrintOrientation,
  downloadPrintableHtml,
  PrintOrientation,
  triggerNativePrint,
} from './utils/printDocument';
import {
  loadSavedCvs,
  loadSavedVouchers,
  loadServicePresets,
  loadShopProfile,
  persistSavedCvs,
  persistSavedVouchers,
  persistShopProfile,
} from './utils/storage';
import { Navbar } from './components/Navbar';
import { LockScreen } from './components/LockScreen';
import { PremiumVoucherStudio } from './components/PremiumVoucherStudio';
import { PremiumVoucherSheet } from './components/PremiumVoucherSheet';
import { CvStudio } from './components/CvStudio';
import { CvDocumentSheet } from './components/CvDocumentSheet';
import { SavedArchive } from './components/SavedArchive';
import { Download, Printer, X } from 'lucide-react';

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
    note: '',
    layoutMode: 'dual',
    theme: 'executive',
    createdAt: new Date().toISOString(),
  };
}

export default function App() {
  // Password asked on every fresh open/reload (no persistent bypass)
  const [isUnlocked, setIsUnlocked] = useState<boolean>(false);

  const [activeWorkspace, setActiveWorkspace] = useState<ActiveWorkspace>('voucher');
  const [shop, setShop] = useState<ShopProfile>(() => loadShopProfile());
  const [presets] = useState(() => loadServicePresets());

  const [savedVouchers, setSavedVouchers] = useState<PremiumVoucher[]>(() => loadSavedVouchers());
  const [savedCvs, setSavedCvs] = useState<CvData[]>(() => loadSavedCvs());

  const [draftVoucher, setDraftVoucher] = useState<PremiumVoucher>(() => createFreshVoucher());
  const [draftCv, setDraftCv] = useState<CvData>(() => ({ ...DEFAULT_CV_DATA }));

  // Which document renders inside the top-level print sheet
  const [printTarget, setPrintTarget] = useState<'voucher' | 'cv'>('voucher');

  // Shown only if the host iframe sandbox blocks window.print()
  const [printHelperOpen, setPrintHelperOpen] = useState<boolean>(false);

  useEffect(() => {
    persistShopProfile(shop);
  }, [shop]);

  useEffect(() => {
    persistSavedVouchers(savedVouchers);
  }, [savedVouchers]);

  useEffect(() => {
    persistSavedCvs(savedCvs);
  }, [savedCvs]);

  // Keep @page orientation always synced with the currently active printable document
  const currentOrientation: PrintOrientation =
    printTarget === 'voucher' && draftVoucher.layoutMode === 'dual' ? 'landscape' : 'portrait';

  useEffect(() => {
    applyPrintOrientation(currentOrientation);
  }, [currentOrientation]);

  const handleSaveVoucher = (voucher: PremiumVoucher) => {
    setSavedVouchers((prev) => {
      const idx = prev.findIndex((item) => item.id === voucher.id);
      if (idx !== -1) {
        const copy = [...prev];
        copy[idx] = voucher;
        return copy;
      }
      return [voucher, ...prev];
    });
  };

  const handleSaveCv = (cv: CvData) => {
    setSavedCvs((prev) => {
      const idx = prev.findIndex((item) => item.id === cv.id);
      if (idx !== -1) {
        const copy = [...prev];
        copy[idx] = cv;
        return copy;
      }
      return [cv, ...prev];
    });
  };

  const executePrint = (orientation: PrintOrientation) => {
    triggerNativePrint(orientation).then((opened) => {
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

  const handleSelectWorkspace = (ws: ActiveWorkspace) => {
    setActiveWorkspace(ws);
    if (ws === 'cv-1page') {
      setDraftCv((prev) => ({ ...prev, pageMode: '1-page' }));
      setPrintTarget('cv');
    } else if (ws === 'cv-2page') {
      setDraftCv((prev) => ({ ...prev, pageMode: '2-page' }));
      setPrintTarget('cv');
    } else if (ws === 'voucher') {
      setPrintTarget('voucher');
    }
  };

  if (!isUnlocked) {
    return <LockScreen shop={shop} onUnlock={() => setIsUnlocked(true)} />;
  }

  const currentCvPageMode: CvPageMode = activeWorkspace === 'cv-2page' ? '2-page' : '1-page';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Screen Application Shell */}
      <div className="no-print min-h-screen flex flex-col">
        <Navbar
          activeWorkspace={activeWorkspace}
          onSelectWorkspace={handleSelectWorkspace}
          onLock={() => setIsUnlocked(false)}
        />

        <main className="flex-1">
          {activeWorkspace === 'voucher' && (
            <PremiumVoucherStudio
              voucher={draftVoucher}
              shop={shop}
              presets={presets}
              onChangeVoucher={setDraftVoucher}
              onChangeShop={setShop}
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

          {activeWorkspace === 'archive' && (
            <SavedArchive
              vouchers={savedVouchers}
              cvs={savedCvs}
              onLoadVoucher={handleLoadVoucherFromArchive}
              onDeleteVoucher={(id) =>
                setSavedVouchers((prev) => prev.filter((item) => item.id !== id))
              }
              onLoadCv={handleLoadCvFromArchive}
              onDeleteCv={(id) => setSavedCvs((prev) => prev.filter((item) => item.id !== id))}
            />
          )}
        </main>
      </div>

      {/* Print Helper Modal (Appears automatically if embedded preview sandbox blocks window.print) */}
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
                  {currentOrientation === 'landscape' ? 'A4 Landscape (আড়াআড়ি)' : 'A4 Portrait (লম্বালম্বি)'}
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
                  } else {
                    handleDownloadCvPrintFile(currentCvPageMode);
                  }
                  setPrintHelperOpen(false);
                }}
                className="px-4 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                প্রিন্ট-রেডি A4 ফাইল ডাউনলোড
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Top-Level Print Container (Hidden on screen, crisp A4 on print) */}
      <div id="mbc-print-sheet-root" className="hidden print:block print-only-container">
        {printTarget === 'voucher' ? (
          <PremiumVoucherSheet voucher={draftVoucher} shop={shop} isPrintMode />
        ) : (
          <CvDocumentSheet cv={{ ...draftCv, pageMode: draftCv.pageMode }} isPrintMode />
        )}
      </div>
    </div>
  );
}
