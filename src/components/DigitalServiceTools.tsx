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
  extractPdfPages,
  getPdfPageCount,
  mergePdfBuffers,
  parsePageRangeExpression,
  triggerBinaryDownload,
} from '../utils/pdfTools';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ClipboardCopy,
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

interface DigitalServiceToolsProps {
  ownerId: string;
  savedCvCount: number;
  printOrders: PrintScanOrder[];
  onNavigateWorkspace: (ws: ActiveWorkspace) => void;
  onSavePrintOrder: (order: PrintScanOrder) => Promise<void> | void;
  onDeletePrintOrder: (id: string) => Promise<void> | void;
  onPrintFormattedText?: (title: string, body: string) => void;
}

type ToolTab = 'cv' | 'pdf' | 'image' | 'format' | 'orders';

interface QueuedPdfFile {
  id: string;
  name: string;
  pageCount: number;
  buffer: ArrayBuffer;
}

const IMAGE_PRESETS = [
  { id: 'passport', label: 'পাসপোর্ট / চাকরির আবেদন (300×300)', w: 300, h: 300 },
  { id: 'nid', label: 'সাইন / স্বাক্ষর (300×80)', w: 300, h: 80 },
  { id: 'square-hd', label: 'স্কয়ার HD (600×600)', w: 600, h: 600 },
  { id: 'doc-web', label: 'ওয়েব / আপলোড (1024×768)', w: 1024, h: 768 },
];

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
}) => {
  const [activeTab, setActiveTab] = useState<ToolTab>('pdf');
  const [toolError, setToolError] = useState('');
  const [toolStatus, setToolStatus] = useState('');

  /* --- PDF Merge & Split State --- */
  const [pdfQueue, setPdfQueue] = useState<QueuedPdfFile[]>([]);
  const [splitFile, setSplitFile] = useState<QueuedPdfFile | null>(null);
  const [splitRangeExpr, setSplitRangeExpr] = useState('1');
  const [pdfBusy, setPdfBusy] = useState(false);

  /* --- Image Resize & Compress State --- */
  const [imgSrc, setImgSrc] = useState('');
  const [imgOrigBytes, setImgOrigBytes] = useState(0);
  const [imgOrigDims, setImgOrigDims] = useState({ w: 0, h: 0 });
  const [targetW, setTargetW] = useState(300);
  const [targetH, setTargetH] = useState(300);
  const [imgQuality, setImgQuality] = useState(82);
  const [imgMime, setImgMime] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [compressedUrl, setCompressedUrl] = useState('');
  const [compressedBytes, setCompressedBytes] = useState(0);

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
        const buf = await f.arrayBuffer();
        const count = await getPdfPageCount(buf);
        added.push({
          id: `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: f.name,
          pageCount: count,
          buffer: buf,
        });
      }
      setPdfQueue((prev) => [...prev, ...added]);
      showToast(`${added.length}টি PDF ফাইল মার্জ তালিকায় যুক্ত হয়েছে।`);
    } catch {
      setToolError('PDF ফাইল পড়তে সমস্যা হয়েছে। পাসওয়ার্ড-লক ছাড়া সঠিক PDF দিন।');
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
    try {
      const bytes = await mergePdfBuffers(pdfQueue.map((p) => p.buffer));
      triggerBinaryDownload(bytes, `Merged_${Date.now()}.pdf`);
      showToast('PDF সফলভাবে মার্জ হয়ে ডাউনলোড হয়েছে।');
    } catch {
      setToolError('PDF মার্জ করতে সমস্যা হয়েছে।');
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
      const count = await getPdfPageCount(buf);
      setSplitFile({ id: 'split', name: file.name, pageCount: count, buffer: buf });
      setSplitRangeExpr(count > 1 ? `1-${Math.min(2, count)}` : '1');
    } catch {
      setToolError('PDF ফাইল লোড করতে সমস্যা হয়েছে।');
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
    try {
      const bytes = await extractPdfPages(splitFile.buffer, indices);
      triggerBinaryDownload(bytes, `Split_${splitFile.name.replace(/\.pdf$/i, '')}.pdf`);
      showToast(`${indices.length}টি পাতা আলাদা PDF হিসেবে ডাউনলোড হয়েছে।`);
    } catch {
      setToolError('PDF স্প্লিট করতে সমস্যা হয়েছে।');
    } finally {
      setPdfBusy(false);
    }
  };

  /* ---------- Image Resize & Compress Handlers ---------- */
  const handleSelectImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setToolError('');
    setImgOrigBytes(file.size);
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : '';
      if (!url) return;
      const img = new Image();
      img.onload = () => {
        setImgSrc(url);
        setImgOrigDims({ w: img.width, h: img.height });
        setCompressedUrl('');
        setCompressedBytes(0);
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
  };

  const handleProcessImage = () => {
    if (!imgSrc) {
      setToolError('প্রথমে একটি ছবি আপলোড করুন।');
      return;
    }
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(16, Math.min(4000, targetW));
      canvas.height = Math.max(16, Math.min(4000, targetH));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      if (imgMime === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL(imgMime, imgQuality / 100);
      const approxBytes = Math.round(((dataUrl.split(',')[1] || '').length * 3) / 4);
      setCompressedUrl(dataUrl);
      setCompressedBytes(approxBytes);
      showToast('ছবি সফলভাবে রিসাইজ ও কমপ্রেস হয়েছে।');
    };
    img.src = imgSrc;
  };

  const handleDownloadCompressedImage = () => {
    if (!compressedUrl) return;
    const ext = imgMime === 'image/png' ? 'png' : imgMime === 'image/webp' ? 'webp' : 'jpg';
    const a = document.createElement('a');
    a.href = compressedUrl;
    a.download = `resized_${targetW}x${targetH}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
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

  const TABS: Array<{ id: ToolTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'pdf', label: 'PDF মার্জ ও স্প্লিট', icon: Scissors },
    { id: 'image', label: 'ইমেজ রিসাইজ ও কমপ্রেস', icon: ImageIcon },
    { id: 'format', label: 'ডকুমেন্ট ফরম্যাটার', icon: Type },
    { id: 'orders', label: `প্রিন্ট ও স্ক্যান অর্ডার (${printOrders.length})`, icon: Printer },
    { id: 'cv', label: 'প্রফেশনাল সিভি মেকার', icon: FileCheck2 },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Segmented Tool Tab Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 flex flex-wrap gap-1.5">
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
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                active
                  ? 'bg-[#1E3A8A] dark:bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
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
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-white flex items-center gap-2">
                <FilePlus2 className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
                একাধিক PDF মার্জ (Merge PDF)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                একাধিক PDF ফাইল নির্বাচন করে ক্রমানুসারে একটি PDF ফাইলে যুক্ত করুন।
              </p>
            </div>

            <label className="flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#1E3A8A] cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Upload className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
              <span>PDF ফাইল যোগ করুন (একাধিক সিলেক্ট করা যাবে)</span>
              <input
                type="file"
                accept="application/pdf"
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
              className="w-full py-2.5 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              {pdfBusy ? 'প্রসেস হচ্ছে...' : 'মার্জ করে PDF ডাউনলোড করুন'}
            </button>
          </div>

          {/* Split Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-white flex items-center gap-2">
                <Scissors className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
                PDF স্প্লিট / পাতা আলাদা (Split PDF)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                যেকোনো PDF থেকে নির্দিষ্ট পাতা (যেমন: 1-3, 5) আলাদা করে নিন।
              </p>
            </div>

            <label className="flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#1E3A8A] cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Upload className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
              <span>স্প্লিট করার জন্য PDF ফাইল বাছুন</span>
              <input
                type="file"
                accept="application/pdf"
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
              className="w-full py-2.5 rounded-lg bg-[#0B162C] dark:bg-blue-600 hover:bg-[#162849] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              আলাদা পাতা ডাউনলোড করুন
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: IMAGE RESIZE & COMPRESS */}
      {activeTab === 'image' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs">
            <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">
              ইমেজ রিসাইজ ও সাইজ কমানো (KB Reducer)
            </h3>

            <label className="flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#1E3A8A] cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
              <Upload className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
              <span>ছবি আপলোড করুন (JPG / PNG / WEBP)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleSelectImage}
                className="sr-only"
              />
            </label>

            <div className="space-y-1.5">
              <div className="font-semibold text-slate-600 dark:text-slate-300">দ্রুত প্রিসেট:</div>
              <div className="flex flex-wrap gap-1.5">
                {IMAGE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setTargetW(p.w);
                      setTargetH(p.h);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-[#1E3A8A] font-semibold text-[11px]"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  প্রস্থ (Width px)
                </label>
                <input
                  type="number"
                  min={16}
                  max={4000}
                  value={targetW}
                  onChange={(e) => setTargetW(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  উচ্চতা (Height px)
                </label>
                <input
                  type="number"
                  min={16}
                  max={4000}
                  value={targetH}
                  onChange={(e) => setTargetH(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  ফরম্যাট
                </label>
                <select
                  value={imgMime}
                  onChange={(e) => setImgMime(e.target.value as typeof imgMime)}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2"
                >
                  <option value="image/jpeg">JPEG (সবচেয়ে কম KB)</option>
                  <option value="image/png">PNG</option>
                  <option value="image/webp">WEBP</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  কোয়ালিটি: <span className="font-mono-num">{imgQuality}%</span>
                </label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={imgQuality}
                  onChange={(e) => setImgQuality(Number(e.target.value))}
                  className="w-full mt-2 accent-[#1E3A8A]"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleProcessImage}
              className="w-full py-2.5 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] text-white font-semibold"
            >
              রিসাইজ ও কমপ্রেস করুন
            </button>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">প্রিভিউ ও সাইজ তুলনা</h3>
              {compressedUrl && (
                <button
                  type="button"
                  onClick={handleDownloadCompressedImage}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  ছবি ডাউনলোড
                </button>
              )}
            </div>

            {!imgSrc ? (
              <div className="p-12 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                বাম পাশ থেকে যেকোনো ছবি আপলোড করলে এখানে প্রিভিউ ও KB হিসাব দেখা যাবে।
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="font-bold">মূল ছবি ({imgOrigDims.w}×{imgOrigDims.h})</div>
                  <div className="font-mono-num text-slate-500">
                    সাইজ: {(imgOrigBytes / 1024).toFixed(1)} KB
                  </div>
                  <img src={imgSrc} alt="Original" className="max-h-48 mx-auto rounded object-contain" />
                </div>

                <div className="p-3 rounded-lg bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-2">
                  <div className="font-bold text-[#1E3A8A] dark:text-blue-400">
                    প্রসেসড ছবি ({targetW}×{targetH})
                  </div>
                  <div className="font-mono-num text-emerald-700 dark:text-emerald-400 font-bold">
                    {compressedBytes > 0
                      ? `নতুন সাইজ: ${(compressedBytes / 1024).toFixed(1)} KB`
                      : 'রিসাইজ বাটনে ক্লিক করুন'}
                  </div>
                  {compressedUrl && (
                    <img
                      src={compressedUrl}
                      alt="Compressed"
                      className="max-h-48 mx-auto rounded object-contain border border-slate-200 dark:border-slate-700"
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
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
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold"
              >
                ১-৯ বাংলা সংখ্যা
              </button>
              <button
                type="button"
                onClick={() => setDocText((t) => convertDigitsToEnglish(t))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold"
              >
                0-9 ইংরেজি সংখ্যা
              </button>
              <button
                type="button"
                onClick={() => setDocText((t) => normalizeDocumentWhitespace(t))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold"
              >
                ফাঁকা স্পেস ঠিক করুন
              </button>
              <button
                type="button"
                onClick={() => setDocText((t) => toTitleCaseEnglish(t))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold"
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
                className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold flex items-center gap-1.5"
              >
                <ClipboardCopy className="w-3.5 h-3.5" />
                কপি করুন
              </button>
              {onPrintFormattedText && (
                <button
                  type="button"
                  onClick={() => onPrintFormattedText(docTitle, docText)}
                  className="px-4 py-2 rounded-lg bg-[#1E3A8A] text-white font-semibold flex items-center gap-1.5"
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
