import React, { useMemo, useState } from 'react';
import {
  ActiveWorkspace,
  PrintOrderServiceType,
  PrintOrderStatus,
  PrintScanOrder,
} from '../types';
import {
  convertDigitsToBengali,
  convertDigitsToEnglish,
  generateNextOrderNumber,
  normalizeDocumentWhitespace,
  toTitleCaseEnglish,
} from '../utils/businessLogic';
import { formatDisplayDate, formatTaka, getLocalIsoDate } from '../utils/documentLogic';
import {
  parsePageRangeExpression,
  triggerBinaryDownload,
} from '../utils/pdfTools';
import {
  extractPdfPagesSmart,
  getPdfPageCountSmart,
  isPdfPasswordError,
  mergePdfBuffersSmart,
} from '../utils/fileConverterEngine';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  CheckCircle2,
  ClipboardCopy,
  CreditCard,
  Download,
  FileCheck2,
  FilePlus2,
  FileText,
  Image as ImageIcon,
  Printer,
  Scissors,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { ImageCropBgStudio } from './ImageCropBgStudio';
import { IdCardPhotocopySheetData, IdCardPhotocopyStudio } from './IdCardPhotocopyStudio';
import { PhotoPrintSheetData } from './PhotoPrintSheet';
import { FileConverterStudio } from './FileConverterStudio';

interface DigitalServiceToolsProps {
  ownerId: string;
  savedCvCount: number;
  printOrders: PrintScanOrder[];
  onNavigateWorkspace: (ws: ActiveWorkspace) => void;
  onSavePrintOrder: (order: PrintScanOrder) => Promise<void> | void;
  onDeletePrintOrder: (id: string) => Promise<void> | void;
  onPrintFormattedText?: (title: string, body: string) => void;
  onPrintIdCardSheet?: (sheetData: IdCardPhotocopySheetData) => void;
  onPrintPhotoSheet?: (sheetData: PhotoPrintSheetData) => void;
}

type ToolTab = 'cv' | 'pdf' | 'converter' | 'image' | 'id-card' | 'format' | 'orders';

interface QueuedPdfFile {
  id: string;
  name: string;
  pageCount: number;
  buffer: ArrayBuffer;
}

const PRINT_SERVICE_TYPES: PrintOrderServiceType[] = [
  'প্রিন্ট',
  'ফটোকপি',
  'স্ক্যান',
  'লেমিনেটিং',
  'সিভি টাইপিং',
  'অন্যান্য',
];

const ORDER_STATUS_LABELS: Record<PrintOrderStatus, string> = {
  pending: 'অপেক্ষমাণ',
  processing: 'কাজ চলছে',
  ready: 'ডেলিভারির জন্য প্রস্তুত',
  delivered: 'ডেলিভারি সম্পন্ন',
};

export const DigitalServiceTools: React.FC<DigitalServiceToolsProps> = ({
  ownerId,
  savedCvCount,
  printOrders,
  onNavigateWorkspace,
  onSavePrintOrder,
  onDeletePrintOrder,
  onPrintFormattedText,
  onPrintIdCardSheet,
  onPrintPhotoSheet,
}) => {
  const [activeTab, setActiveTab] = useState<ToolTab>('pdf');
  const [toolError, setToolError] = useState('');
  const [toolStatus, setToolStatus] = useState('');

  /* --- PDF Merge & Split State --- */
  const [pdfQueue, setPdfQueue] = useState<QueuedPdfFile[]>([]);
  const [splitFile, setSplitFile] = useState<QueuedPdfFile | null>(null);
  const [splitRangeExpr, setSplitRangeExpr] = useState('1');
  const [pdfBusy, setPdfBusy] = useState(false);

  /* --- Document Formatter State --- */
  const [docTitle, setDocTitle] = useState('দাপ্তরিক / ব্যক্তিগত ডকুমেন্ট');
  const [docText, setDocText] = useState('');

  /* --- Print & Scan Order Queue State --- */
  const [ordCustomer, setOrdCustomer] = useState('');
  const [ordPhone, setOrdPhone] = useState('');
  const [ordService, setOrdService] = useState<PrintOrderServiceType>('প্রিন্ট');
  const [ordPages, setOrdPages] = useState(1);
  const [ordColor, setOrdColor] = useState<'B&W' | 'Color'>('B&W');
  const [ordFee, setOrdFee] = useState(20);
  const [ordPaid, setOrdPaid] = useState(20);
  const [ordNotes, setOrdNotes] = useState('');

  const showToast = (msg: string) => {
    setToolError('');
    setToolStatus(msg);
    window.setTimeout(() => setToolStatus(''), 3500);
  };

  /* ---------- PDF Handlers ---------- */
  const handleAddMergePdfs = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setPdfBusy(true);
    setToolError('');
    try {
      const added: QueuedPdfFile[] = [];
      for (const f of files) {
        try {
          const buf = await f.arrayBuffer();
          const count = await getPdfPageCountSmart(buf);
          added.push({
            id: `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: f.name,
            pageCount: count,
            buffer: buf,
          });
        } catch (fileErr) {
          if (isPdfPasswordError(fileErr)) {
            setToolError(
              `“${f.name}” ফাইলটি পাসওয়ার্ড দিয়ে লক করা — আগে পাসওয়ার্ড খুলে আপলোড করুন।`
            );
          } else {
            setToolError(
              `“${f.name}” ফাইলটি পড়া যায়নি। এটি নষ্ট বা সঠিক PDF ফরম্যাট নয়।`
            );
          }
          return;
        }
      }
      setPdfQueue((prev) => [...prev, ...added]);
      showToast(`${added.length}টি PDF ফাইল মার্জ তালিকায় যুক্ত হয়েছে।`);
    } finally {
      setPdfBusy(false);
    }
  };

  const handleMovePdf = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= pdfQueue.length) return;
    const copy = [...pdfQueue];
    const [picked] = copy.splice(idx, 1);
    copy.splice(target, 0, picked);
    setPdfQueue(copy);
  };

  const handleMergeAndDownload = async () => {
    if (pdfQueue.length < 2) {
      setToolError('মার্জ করতে কমপক্ষে ২টি PDF ফাইল যোগ করুন।');
      return;
    }
    setPdfBusy(true);
    setToolError('');
    try {
      const bytes = await mergePdfBuffersSmart(pdfQueue.map((p) => p.buffer));
      triggerBinaryDownload(bytes, `Merged_${Date.now()}.pdf`);
      showToast('PDF সফলভাবে মার্জ হয়ে ডাউনলোড হয়েছে।');
    } catch (err) {
      if (isPdfPasswordError(err)) {
        setToolError('এক বা একাধিক PDF পাসওয়ার্ড দিয়ে লক করা — আগে পাসওয়ার্ড খুলে চেষ্টা করুন।');
      } else {
        setToolError('PDF মার্জ করতে সমস্যা হয়েছে। অনুগ্রহ করে ফাইলগুলো যাচাই করে আবার চেষ্টা করুন।');
      }
    } finally {
      setPdfBusy(false);
    }
  };

  const handlePickSplitPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPdfBusy(true);
    setToolError('');
    try {
      const buf = await file.arrayBuffer();
      const count = await getPdfPageCountSmart(buf);
      setSplitFile({ id: 'split', name: file.name, pageCount: count, buffer: buf });
      setSplitRangeExpr(count > 1 ? `1-${Math.min(2, count)}` : '1');
      showToast(`“${file.name}” লোড হয়েছে (মোট ${count} পাতা)।`);
    } catch (err) {
      if (isPdfPasswordError(err)) {
        setToolError(`“${file.name}” ফাইলটি পাসওয়ার্ড দিয়ে লক করা — আগে পাসওয়ার্ড খুলে আপলোড করুন।`);
      } else {
        setToolError(`“${file.name}” ফাইলটি পড়া যায়নি। এটি নষ্ট বা সঠিক PDF ফরম্যাট নয়।`);
      }
    } finally {
      setPdfBusy(false);
    }
  };

  const handleSplitAndDownload = async () => {
    if (!splitFile) return;
    const indices = parsePageRangeExpression(splitRangeExpr, splitFile.pageCount);
    if (indices.length === 0) {
      setToolError(`সঠিক পাতা নম্বর লিখুন (১ থেকে ${splitFile.pageCount}-এর মধ্যে)।`);
      return;
    }
    setPdfBusy(true);
    setToolError('');
    try {
      const bytes = await extractPdfPagesSmart(splitFile.buffer, indices);
      triggerBinaryDownload(bytes, `Split_${splitFile.name.replace(/\.pdf$/i, '')}.pdf`);
      showToast(`${indices.length}টি পাতা আলাদা PDF হিসেবে ডাউনলোড হয়েছে।`);
    } catch (err) {
      if (isPdfPasswordError(err)) {
        setToolError('PDF-টি পাসওয়ার্ড দিয়ে লক করা — আগে পাসওয়ার্ড খুলে চেষ্টা করুন।');
      } else {
        setToolError('PDF স্প্লিট করতে সমস্যা হয়েছে।');
      }
    } finally {
      setPdfBusy(false);
    }
  };

  /* ---------- Formatter Stats ---------- */
  const docStats = useMemo(() => {
    const trimmed = docText.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = docText.length;
    const lines = trimmed ? trimmed.split('\n').length : 0;
    return { words, chars, lines };
  }, [docText]);

  /* ---------- Print Order Handler ---------- */
  const handleCreatePrintOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ordCustomer.trim().length < 2) {
      setToolError('গ্রাহকের নাম লিখুন।');
      return;
    }
    const fee = Math.max(0, Number(ordFee) || 0);
    const paid = Math.min(fee, Math.max(0, Number(ordPaid) || 0));
    const due = Math.max(0, fee - paid);
    const today = getLocalIsoDate();
    const newOrder: PrintScanOrder = {
      id: `ord-${Date.now()}`,
      ownerId,
      orderNo: generateNextOrderNumber(printOrders, today),
      date: today,
      customerName: ordCustomer.trim(),
      customerPhone: ordPhone.trim(),
      serviceType: ordService,
      pageCount: Math.max(1, Math.round(Number(ordPages) || 1)),
      colorMode: ordColor,
      totalFee: fee,
      paidAmount: paid,
      dueAmount: due,
      status: 'pending',
      notes: ordNotes.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await onSavePrintOrder(newOrder);
    setOrdCustomer('');
    setOrdPhone('');
    setOrdNotes('');
    showToast(`অর্ডার #${newOrder.orderNo} যুক্ত হয়েছে।`);
  };

  const TABS: Array<{
    id: ToolTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    activeCls: string;
    idleCls: string;
  }> = [
    {
      id: 'pdf',
      label: 'PDF মার্জ ও স্প্লিট',
      icon: Scissors,
      activeCls: 'bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/30',
      idleCls: 'text-rose-700 dark:text-rose-300 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100/90 dark:hover:bg-rose-950/60',
    },
    {
      id: 'converter',
      label: 'কনভার্টার (JPG ⇄ PDF)',
      icon: ArrowLeftRight,
      activeCls: 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/30',
      idleCls: 'text-indigo-700 dark:text-indigo-300 bg-indigo-50/70 dark:bg-indigo-950/30 hover:bg-indigo-100/90 dark:hover:bg-indigo-950/60',
    },
    {
      id: 'image',
      label: 'ছবি এডিট ও প্রিন্ট',
      icon: ImageIcon,
      activeCls: 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-500/30',
      idleCls: 'text-blue-700 dark:text-blue-300 bg-blue-50/70 dark:bg-blue-950/30 hover:bg-blue-100/90 dark:hover:bg-blue-950/60',
    },
    {
      id: 'id-card',
      label: 'আইডি কার্ড ফটোকপি (Perspective)',
      icon: CreditCard,
      activeCls: 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-md shadow-emerald-500/30',
      idleCls: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/90 dark:hover:bg-emerald-950/60',
    },
    {
      id: 'format',
      label: 'ডকুমেন্ট ফরম্যাটার',
      icon: Type,
      activeCls: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/30',
      idleCls: 'text-amber-700 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/30 hover:bg-amber-100/90 dark:hover:bg-amber-950/60',
    },
    {
      id: 'orders',
      label: `প্রিন্ট ও স্ক্যান অর্ডার (${printOrders.length})`,
      icon: Printer,
      activeCls: 'bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow-md shadow-sky-500/30',
      idleCls: 'text-sky-700 dark:text-sky-300 bg-sky-50/70 dark:bg-sky-950/30 hover:bg-sky-100/90 dark:hover:bg-sky-950/60',
    },
    {
      id: 'cv',
      label: 'প্রফেশনাল সিভি মেকার',
      icon: FileCheck2,
      activeCls: 'bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white shadow-md shadow-purple-500/30',
      idleCls: 'text-purple-700 dark:text-purple-300 bg-purple-50/70 dark:bg-purple-950/30 hover:bg-purple-100/90 dark:hover:bg-purple-950/60',
    },
  ];

  return (
    <div className="panel-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Segmented Tool Tab Bar */}
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200/80 dark:border-slate-800 rounded-2xl p-2.5 flex flex-wrap gap-2 shadow-xs">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                setToolError('');
              }}
              className={`btn-anim-soft group px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap ${
                active ? `${t.activeCls} btn-anim` : t.idleCls
              }`}
            >
              <Icon className="w-3.5 h-3.5 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {toolError && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300"
        >
          {toolError}
        </div>
      )}
      {toolStatus && (
        <div
          role="status"
          className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-4 h-4" />
          {toolStatus}
        </div>
      )}

      {/* TAB 1: PDF MERGE & SPLIT */}
      {activeTab === 'pdf' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Merge Card */}
          <div className="card-interactive relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-500" />
            <div>
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-white flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-sm shadow-blue-500/30">
                  <FilePlus2 className="w-4 h-4" />
                </span>
                একাধিক PDF মার্জ (Merge PDF)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                একাধিক PDF ফাইল নির্বাচন করে ক্রমানুসারে একটি PDF ফাইলে যুক্ত করুন।
              </p>
            </div>

            <label className="group flex items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed border-blue-200 dark:border-blue-800/80 bg-blue-50/40 dark:bg-blue-950/20 hover:border-indigo-500 hover:bg-blue-50/80 dark:hover:bg-blue-950/40 cursor-pointer text-xs font-bold text-indigo-700 dark:text-blue-200 transition-colors">
              <Upload className="w-4 h-4 text-indigo-600 dark:text-blue-400 transition-transform duration-200 group-hover:-translate-y-0.5" />
              <span>PDF ফাইল যোগ করুন (একাধিক সিলেক্ট করা যাবে)</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                multiple
                onChange={handleAddMergePdfs}
                className="sr-only"
              />
            </label>

            {pdfQueue.length > 0 && (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {pdfQueue.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">
                        {idx + 1}. {item.name}
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-500">
                        মোট পাতা: {item.pageCount}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMovePdf(idx, -1)}
                        className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMovePdf(idx, 1)}
                        className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPdfQueue((q) => q.filter((x) => x.id !== item.id))}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={pdfBusy || pdfQueue.length < 2}
              onClick={handleMergeAndDownload}
              className="btn-anim btn-anim-primary w-full py-2.5 rounded-xl disabled:opacity-45 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              {pdfBusy ? 'প্রসেস হচ্ছে...' : 'মার্জ করে PDF ডাউনলোড করুন'}
            </button>
          </div>

          {/* Split Card */}
          <div className="card-interactive relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 via-pink-500 to-orange-400" />
            <div>
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-white flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shadow-sm shadow-rose-500/30">
                  <Scissors className="w-4 h-4" />
                </span>
                PDF স্প্লিট / পাতা আলাদা (Split PDF)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                যেকোনো PDF থেকে নির্দিষ্ট পাতা (যেমন: 1-3, 5) আলাদা করে নিন।
              </p>
            </div>

            <label className="group flex items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed border-rose-200 dark:border-rose-800/80 bg-rose-50/40 dark:bg-rose-950/20 hover:border-rose-500 hover:bg-rose-50/80 dark:hover:bg-rose-950/40 cursor-pointer text-xs font-bold text-rose-700 dark:text-rose-200 transition-colors">
              <Upload className="w-4 h-4 text-rose-600 dark:text-rose-400 transition-transform duration-200 group-hover:-translate-y-0.5" />
              <span>স্প্লিট করার জন্য PDF ফাইল বাছুন</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handlePickSplitPdf}
                className="sr-only"
              />
            </label>

            {splitFile && (
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3 text-xs">
                <div className="flex justify-between font-semibold">
                  <span className="truncate">{splitFile.name}</span>
                  <span className="font-mono-num text-[#1E3A8A] dark:text-blue-400">
                    মোট {splitFile.pageCount} পাতা
                  </span>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    কোন পাতাগুলো নিতে চান? (যেমন: 1-2, 4)
                  </label>
                  <input
                    type="text"
                    value={splitRangeExpr}
                    onChange={(e) => setSplitRangeExpr(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={pdfBusy || !splitFile}
              onClick={handleSplitAndDownload}
              className="btn-anim btn-anim-rose w-full py-2.5 rounded-xl disabled:opacity-45 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              আলাদা পাতা ডাউনলোড করুন
            </button>
          </div>
        </div>
      )}

      {/* TAB 1B: FILE CONVERTER (JPG <-> PDF & ANY IMAGE -> JPG) */}
      {activeTab === 'converter' && (
        <FileConverterStudio onStatusToast={showToast} onError={setToolError} />
      )}

      {/* TAB 2: SMART IMAGE CROP, RESIZE & BACKGROUND CHANGER */}
      {activeTab === 'image' && (
        <ImageCropBgStudio
          onStatusToast={showToast}
          onError={setToolError}
          onPrintPhotoSheet={onPrintPhotoSheet}
        />
      )}

      {/* TAB 2B: ID CARD PHOTOCOPY MAKER WITH PERSPECTIVE */}
      {activeTab === 'id-card' && (
        <IdCardPhotocopyStudio
          onStatusToast={showToast}
          onError={setToolError}
          onPrintSheet={onPrintIdCardSheet}
        />
      )}

      {/* TAB 3: DOCUMENT FORMATTING */}
      {activeTab === 'format' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">
                ডকুমেন্ট ও টেক্সট ফরম্যাটিং স্টুডিও
              </h3>
              <p className="text-slate-500 dark:text-slate-400">
                বাংলা↔ইংরেজি সংখ্যা রূপান্তর, বাড়তি স্পেস/লাইন পরিষ্কার এবং সরাসরি প্রিন্ট বা কপি করুন।
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDocText((t) => convertDigitsToBengali(t))}
                className="btn-anim-soft px-3 py-1.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 hover:bg-amber-100 font-bold"
              >
                ১-৯ বাংলা সংখ্যা
              </button>
              <button
                type="button"
                onClick={() => setDocText((t) => convertDigitsToEnglish(t))}
                className="btn-anim-soft px-3 py-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 hover:bg-blue-100 font-bold"
              >
                0-9 ইংরেজি সংখ্যা
              </button>
              <button
                type="button"
                onClick={() => setDocText((t) => normalizeDocumentWhitespace(t))}
                className="btn-anim-soft px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 font-bold"
              >
                ফাঁকা স্পেস ঠিক করুন
              </button>
              <button
                type="button"
                onClick={() => setDocText((t) => toTitleCaseEnglish(t))}
                className="btn-anim-soft px-3 py-1.5 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/40 text-violet-800 dark:text-violet-200 hover:bg-violet-100 font-bold"
              >
                Title Case
              </button>
            </div>
          </div>

          <input
            type="text"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            placeholder="ডকুমেন্টের শিরোনাম"
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 font-bold text-slate-900 dark:text-white"
          />

          <textarea
            rows={10}
            value={docText}
            onChange={(e) => setDocText(e.target.value)}
            placeholder="এখানে আপনার দরখাস্ত, চিঠি বা যেকোনো ডকুমেন্টের লেখা পেস্ট করুন বা লিখুন..."
            className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg p-3.5 text-sm leading-relaxed text-slate-900 dark:text-white"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="font-mono-num text-slate-500 dark:text-slate-400">
              শব্দ: <strong>{docStats.words}</strong> · অক্ষর: <strong>{docStats.chars}</strong> ·
              লাইন: <strong>{docStats.lines}</strong>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard?.writeText(docText);
                  showToast('ফরম্যাট করা লেখা ক্লিপবোর্ডে কপি হয়েছে।');
                }}
                className="btn-anim-soft px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold flex items-center gap-1.5"
              >
                <ClipboardCopy className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                কপি করুন
              </button>
              {onPrintFormattedText && (
                <button
                  type="button"
                  onClick={() => onPrintFormattedText(docTitle, docText)}
                  className="btn-anim btn-anim-sunset px-4 py-2 rounded-xl font-bold flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  A4 প্রিন্ট করুন
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PRINT & SCAN ORDER MANAGEMENT */}
      {activeTab === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreatePrintOrder}
            className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">
              নতুন প্রিন্ট / স্ক্যান অর্ডার
            </h3>

            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                গ্রাহকের নাম *
              </label>
              <input
                type="text"
                value={ordCustomer}
                onChange={(e) => setOrdCustomer(e.target.value)}
                placeholder="গ্রাহকের নাম"
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                মোবাইল নম্বর
              </label>
              <input
                type="text"
                value={ordPhone}
                onChange={(e) => setOrdPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  সেবার ধরন
                </label>
                <select
                  value={ordService}
                  onChange={(e) => setOrdService(e.target.value as PrintOrderServiceType)}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2"
                >
                  {PRINT_SERVICE_TYPES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  রঙের ধরন
                </label>
                <select
                  value={ordColor}
                  onChange={(e) => setOrdColor(e.target.value as 'B&W' | 'Color')}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2"
                >
                  <option value="B&W">সাদাকালো (B&W)</option>
                  <option value="Color">রঙিন (Color)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  পাতা
                </label>
                <input
                  type="number"
                  min={1}
                  value={ordPages}
                  onChange={(e) => setOrdPages(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  মোট বিল (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  value={ordFee}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setOrdFee(val);
                    setOrdPaid(val);
                  }}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  জমা (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  value={ordPaid}
                  onChange={(e) => setOrdPaid(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                নোট
              </label>
              <input
                type="text"
                value={ordNotes}
                onChange={(e) => setOrdNotes(e.target.value)}
                placeholder="ডেলিভারি সময় বা নির্দেশনা"
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#1E3A8A] text-white font-semibold"
            >
              অর্ডার তালিকাভুক্ত করুন
            </button>
          </form>

          <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">
                চলমান প্রিন্ট ও স্ক্যান অর্ডার ({printOrders.length})
              </h3>
            </div>

            {printOrders.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                এখনো কোনো প্রিন্ট বা স্ক্যান অর্ডার যোগ করা হয়নি।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <th className="py-3 px-4 font-semibold">অর্ডার নং</th>
                      <th className="py-3 px-4 font-semibold">গ্রাহক ও সেবা</th>
                      <th className="py-3 px-4 font-semibold text-right">ফি / বকেয়া</th>
                      <th className="py-3 px-4 font-semibold">অবস্থা</th>
                      <th className="py-3 px-4 font-semibold text-right">মুছুন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {printOrders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="py-3 px-4 font-mono-num font-bold text-[#1E3A8A] dark:text-blue-400">
                          <div>{ord.orderNo}</div>
                          <div className="text-[10px] font-normal text-slate-400">
                            {formatDisplayDate(ord.date)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {ord.customerName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {ord.serviceType} · {ord.pageCount} পাতা ({ord.colorMode})
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num">
                          <div className="font-bold">{formatTaka(ord.totalFee)}</div>
                          {ord.dueAmount > 0 && (
                            <div className="text-[11px] text-rose-600 font-semibold">
                              বকেয়া: {formatTaka(ord.dueAmount)}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            aria-label="অর্ডার অবস্থা"
                            value={ord.status}
                            onChange={(e) =>
                              onSavePrintOrder({
                                ...ord,
                                status: e.target.value as PrintOrderStatus,
                                updatedAt: new Date().toISOString(),
                              })
                            }
                            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-[11px] font-semibold"
                          >
                            {Object.entries(ORDER_STATUS_LABELS).map(([k, lbl]) => (
                              <option key={k} value={k}>
                                {lbl}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onDeletePrintOrder(ord.id)}
                            aria-label="মুছুন"
                            className="p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: CV MAKER HUB */}
      {activeTab === 'cv' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#1E3A8A] dark:text-blue-400 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-[#0B162C] dark:text-white">
                এক পাতার প্রফেশনাল সিভি স্টুডিও
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                চাকরির আবেদন ও দ্রুত প্রিন্টের জন্য ৬টি প্রিমিয়াম ডিজাইনের ১ পাতার A4 সিভি, ৬৪ জেলার
                ঠিকানা সিলেক্টর এবং ডিজিটাল স্বাক্ষর।
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateWorkspace('cv-1page')}
              className="px-4 py-2.5 rounded-lg bg-[#1E3A8A] text-white text-xs font-semibold"
            >
              ১ পাতার সিভি স্টুডিও খুলুন
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 flex items-center justify-center">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-[#0B162C] dark:text-white">
                দুই পাতার প্রফেশনাল সিভি স্টুডিও
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                অভিজ্ঞতা, শিক্ষাগত যোগ্যতা, কম্পিউটার দক্ষতা ও রেফারেন্সসহ বিস্তারিত ২ পাতার A4 সিভি।
                বর্তমানে সংরক্ষিত সিভি: <strong className="font-mono-num">{savedCvCount}</strong>টি।
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateWorkspace('cv-2page')}
              className="px-4 py-2.5 rounded-lg bg-[#0B162C] dark:bg-blue-600 text-white text-xs font-semibold"
            >
              ২ পাতার সিভি স্টুডিও খুলুন
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
