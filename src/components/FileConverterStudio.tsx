import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Download,
  FileArchive,
  FileImage,
  FileText,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  convertAnyImageToJpg,
  convertImagesToPdfBytes,
  createZipFromDataUrls,
  isPdfPasswordError,
  RenderedPdfPageJpg,
  renderPdfPagesToJpg,
} from '../utils/fileConverterEngine';
import {
  formatFileSizeKb,
  PdfImageFitMode,
  PdfPageMode,
  sanitizeOutputBaseName,
} from '../utils/fileConverterLogic';
import { triggerBinaryDownload } from '../utils/pdfTools';

interface FileConverterStudioProps {
  onStatusToast: (msg: string) => void;
  onError: (msg: string) => void;
}

type ConverterMode = 'img-to-pdf' | 'pdf-to-jpg' | 'any-to-jpg';

interface QueuedImgForPdf {
  id: string;
  name: string;
  sizeBytes: number;
  dataUrl: string;
}

interface QueuedAnyImage {
  id: string;
  name: string;
  origType: string;
  origBytes: number;
  srcDataUrl: string;
  jpgDataUrl: string;
  jpgBytes: number;
  width: number;
  height: number;
}

function downloadDataUrl(dataUrl: string, fileName: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}

export const FileConverterStudio: React.FC<FileConverterStudioProps> = ({
  onStatusToast,
  onError,
}) => {
  const [mode, setMode] = useState<ConverterMode>('img-to-pdf');

  /* --- 1. JPG / Image -> PDF State --- */
  const [pdfImgQueue, setPdfImgQueue] = useState<QueuedImgForPdf[]>([]);
  const [pdfPageMode, setPdfPageMode] = useState<PdfPageMode>('a4-portrait');
  const [pdfMarginMm, setPdfMarginMm] = useState(8);
  const [pdfFitMode, setPdfFitMode] = useState<PdfImageFitMode>('contain');
  const [pdfImgQuality, setPdfImgQuality] = useState(90);
  const [pdfBuildBusy, setPdfBuildBusy] = useState(false);

  /* --- 2. PDF -> JPG State --- */
  const [pdfSrcName, setPdfSrcName] = useState('');
  const [pdfSrcBuffer, setPdfSrcBuffer] = useState<ArrayBuffer | null>(null);
  const [pdfDpi, setPdfDpi] = useState(180);
  const [pdfJpgQuality, setPdfJpgQuality] = useState(90);
  const [pdfPagesOut, setPdfPagesOut] = useState<RenderedPdfPageJpg[]>([]);
  const [pdfRenderBusy, setPdfRenderBusy] = useState(false);
  const [pdfProgress, setPdfProgress] = useState({ current: 0, total: 0 });

  /* --- 3. Any Image Format -> JPG State --- */
  const [anyQueue, setAnyQueue] = useState<QueuedAnyImage[]>([]);
  const [anyQuality, setAnyQuality] = useState(90);
  const [anyBgHex, setAnyBgHex] = useState('#FFFFFF');
  const [anyMaxDim, setAnyMaxDim] = useState(0);
  const [anyBusy, setAnyBusy] = useState(false);

  /* ---------- Handlers: Image -> PDF ---------- */
  const handleAddImagesForPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    onError('');
    try {
      const loaded: QueuedImgForPdf[] = [];
      for (const file of files) {
        const dataUrl = await readFileAsDataUrl(file);
        if (!dataUrl) continue;
        loaded.push({
          id: `pimg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          sizeBytes: file.size,
          dataUrl,
        });
      }
      setPdfImgQueue((prev) => [...prev, ...loaded]);
      onStatusToast(`${loaded.length} টি ছবি PDF তালিকায় যোগ হয়েছে।`);
    } catch {
      onError('ছবি পড়তে সমস্যা হয়েছে। সঠিক ছবি নির্বাচন করুন।');
    }
  };

  const movePdfImg = (idx: number, delta: -1 | 1) => {
    setPdfImgQueue((prev) => {
      const next = [...prev];
      const target = idx + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleBuildPdf = async () => {
    if (pdfImgQueue.length === 0) {
      onError('PDF তৈরি করতে অন্তত একটি ছবি আপলোড করুন।');
      return;
    }
    setPdfBuildBusy(true);
    onError('');
    try {
      const bytes = await convertImagesToPdfBytes(pdfImgQueue, {
        pageMode: pdfPageMode,
        marginMm: pdfMarginMm,
        fitMode: pdfFitMode,
        quality: pdfImgQuality,
      });
      const baseName =
        pdfImgQueue.length === 1 ? sanitizeOutputBaseName(pdfImgQueue[0].name) : 'Images_to_PDF';
      triggerBinaryDownload(bytes, `${baseName}.pdf`, 'application/pdf');
      onStatusToast(`${pdfImgQueue.length} টি ছবি থেকে PDF সফলভাবে ডাউনলোড হয়েছে।`);
    } catch {
      onError('ছবি থেকে PDF তৈরি করতে সমস্যা হয়েছে।');
    } finally {
      setPdfBuildBusy(false);
    }
  };

  /* ---------- Handlers: PDF -> JPG ---------- */
  const handleSelectPdfForJpg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    onError('');
    setPdfPagesOut([]);
    setPdfProgress({ current: 0, total: 0 });
    try {
      const buf = await file.arrayBuffer();
      setPdfSrcName(sanitizeOutputBaseName(file.name, 'pdf_page'));
      setPdfSrcBuffer(buf);
      await runPdfToJpg(buf, pdfDpi, pdfJpgQuality);
    } catch {
      onError('PDF ফাইলটি পড়তে সমস্যা হয়েছে। সঠিক PDF ফাইল দিন।');
    }
  };

  const runPdfToJpg = async (buf: ArrayBuffer, dpi: number, quality: number) => {
    setPdfRenderBusy(true);
    onError('');
    try {
      const pages = await renderPdfPagesToJpg(buf, {
        dpi,
        quality,
        onProgress: (current, total) => setPdfProgress({ current, total }),
      });
      setPdfPagesOut(pages);
      onStatusToast(`PDF-এর ${pages.length} টি পাতা JPG ছবিতে রূপান্তরিত হয়েছে।`);
    } catch (err) {
      if (isPdfPasswordError(err)) {
        onError('এই PDF-টি পাসওয়ার্ড দিয়ে লক করা — আগে পাসওয়ার্ড খুলে আপলোড করুন।');
      } else {
        onError('PDF পাতা JPG তে রূপান্তর করতে সমস্যা হয়েছে।');
      }
    } finally {
      setPdfRenderBusy(false);
    }
  };

  const handleDownloadAllPdfJpgZip = async () => {
    if (pdfPagesOut.length === 0) return;
    try {
      const zipBytes = await createZipFromDataUrls(
        pdfPagesOut.map((p) => ({
          fileName: `${pdfSrcName || 'page'}_page_${p.pageNumber}.jpg`,
          dataUrl: p.dataUrl,
        }))
      );
      triggerBinaryDownload(zipBytes, `${pdfSrcName || 'pdf'}_JPG_Pages.zip`, 'application/zip');
      onStatusToast('সবগুলো পাতা ZIP আকারে ডাউনলোড হয়েছে।');
    } catch {
      onError('ZIP তৈরি করতে সমস্যা হয়েছে।');
    }
  };

  /* ---------- Handlers: Any Image Format -> JPG ---------- */
  const handleAddAnyImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    onError('');
    setAnyBusy(true);
    try {
      const converted: QueuedAnyImage[] = [];
      for (const file of files) {
        const srcDataUrl = await readFileAsDataUrl(file);
        if (!srcDataUrl) continue;
        const res = await convertAnyImageToJpg(srcDataUrl, {
          quality: anyQuality,
          bgHex: anyBgHex,
          maxDim: anyMaxDim,
        });
        converted.push({
          id: `any_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          origType: (file.type.replace('image/', '') || file.name.split('.').pop() || 'IMG').toUpperCase(),
          origBytes: file.size,
          srcDataUrl,
          jpgDataUrl: res.dataUrl,
          jpgBytes: res.bytes,
          width: res.width,
          height: res.height,
        });
      }
      setAnyQueue((prev) => [...prev, ...converted]);
      onStatusToast(`${converted.length} টি ছবি JPG ফরম্যাটে রূপান্তরিত হয়েছে।`);
    } catch {
      onError('এক বা একাধিক ছবি JPG তে রূপান্তর করা যায়নি।');
    } finally {
      setAnyBusy(false);
    }
  };

  // Re-convert queued items when quality / bgHex / maxDim changes
  useEffect(() => {
    if (anyQueue.length === 0) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const updated = await Promise.all(
          anyQueue.map(async (item) => {
            const res = await convertAnyImageToJpg(item.srcDataUrl, {
              quality: anyQuality,
              bgHex: anyBgHex,
              maxDim: anyMaxDim,
            });
            return {
              ...item,
              jpgDataUrl: res.dataUrl,
              jpgBytes: res.bytes,
              width: res.width,
              height: res.height,
            };
          })
        );
        if (!cancelled) setAnyQueue(updated);
      } catch {
        // ignore transient error
      }
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anyQuality, anyBgHex, anyMaxDim]);

  const handleDownloadAllAnyZip = async () => {
    if (anyQueue.length === 0) return;
    try {
      const zipBytes = await createZipFromDataUrls(
        anyQueue.map((item, idx) => ({
          fileName: `${sanitizeOutputBaseName(item.name, `image_${idx + 1}`)}.jpg`,
          dataUrl: item.jpgDataUrl,
        }))
      );
      triggerBinaryDownload(zipBytes, `Converted_JPG_Images_${Date.now()}.zip`, 'application/zip');
      onStatusToast('সবগুলো JPG ছবি ZIP আকারে ডাউনলোড হয়েছে।');
    } catch {
      onError('ZIP তৈরি করতে সমস্যা হয়েছে।');
    }
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Mode Switcher Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-[#0B162C] dark:text-white flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
            ফাইল কনভার্টার (JPG ⇄ PDF ও যেকোনো ছবি → JPG)
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            সার্ভারে আপলোড ছাড়াই ব্রাউজারে নিরাপদ ও দ্রুত ফাইল কনভার্ট করুন।
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(
            [
              { id: 'img-to-pdf', label: 'JPG / ছবি → PDF', icon: FileText },
              { id: 'pdf-to-jpg', label: 'PDF → JPG', icon: FileImage },
              { id: 'any-to-jpg', label: 'যেকোনো ছবি → JPG', icon: ImageIcon },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  onError('');
                }}
                className={`py-2.5 px-3 rounded-lg border font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-[#1E3A8A] dark:bg-blue-600 text-white border-[#1E3A8A]'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#1E3A8A]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* MODE 1: JPG / IMAGE -> PDF */}
      {mode === 'img-to-pdf' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#1E3A8A] cursor-pointer text-center">
              <Upload className="w-6 h-6 text-[#1E3A8A] dark:text-blue-400" />
              <span className="font-bold text-slate-800 dark:text-white">
                এক বা একাধিক ছবি নির্বাচন করুন
              </span>
              <span className="text-[11px] text-slate-500">
                JPG, PNG, WEBP, GIF, BMP, SVG, AVIF সাপোর্ট করে
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => void handleAddImagesForPdf(e)}
                className="sr-only"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  পাতার সাইজ
                </label>
                <select
                  value={pdfPageMode}
                  onChange={(e) => setPdfPageMode(e.target.value as PdfPageMode)}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2"
                >
                  <option value="a4-portrait">A4 লম্বা (Portrait)</option>
                  <option value="a4-landscape">A4 আড়াআড়ি (Landscape)</option>
                  <option value="fit-image">ছবির আসল সাইজ</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  মার্জিন (mm)
                </label>
                <select
                  value={pdfMarginMm}
                  onChange={(e) => setPdfMarginMm(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2"
                >
                  <option value={0}>0 mm (ফাঁকা নেই)</option>
                  <option value={5}>5 mm</option>
                  <option value={8}>8 mm (আদর্শ)</option>
                  <option value={15}>15 mm</option>
                </select>
              </div>
            </div>

            {pdfPageMode !== 'fit-image' && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPdfFitMode('contain')}
                  className={`py-2 rounded-lg border font-semibold text-[11px] ${
                    pdfFitMode === 'contain'
                      ? 'bg-blue-50 dark:bg-blue-950/50 border-[#1E3A8A] text-[#1E3A8A] dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  সম্পূর্ণ ছবি (Fit)
                </button>
                <button
                  type="button"
                  onClick={() => setPdfFitMode('cover')}
                  className={`py-2 rounded-lg border font-semibold text-[11px] ${
                    pdfFitMode === 'cover'
                      ? 'bg-blue-50 dark:bg-blue-950/50 border-[#1E3A8A] text-[#1E3A8A] dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  পাতা পূর্ণ (Fill)
                </button>
              </div>
            )}

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  ইমেজ কোয়ালিটি
                </span>
                <span className="font-mono-num">{pdfImgQuality}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={100}
                value={pdfImgQuality}
                onChange={(e) => setPdfImgQuality(Number(e.target.value))}
                className="w-full accent-[#1E3A8A]"
              />
            </div>

            <button
              type="button"
              disabled={pdfBuildBusy || pdfImgQueue.length === 0}
              onClick={() => void handleBuildPdf()}
              className="w-full py-2.5 rounded-lg bg-[#1E3A8A] hover:bg-blue-900 disabled:opacity-50 text-white font-semibold flex items-center justify-center gap-1.5"
            >
              {pdfBuildBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              PDF তৈরি ও ডাউনলোড ({pdfImgQueue.length} পাতা)
            </button>
          </div>

          <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-[#0B162C] dark:text-white">
                সাজানো ছবির তালিকা ({pdfImgQueue.length})
              </h4>
              {pdfImgQueue.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPdfImgQueue([])}
                  className="text-rose-600 font-semibold hover:underline"
                >
                  সব মুছুন
                </button>
              )}
            </div>

            {pdfImgQueue.length === 0 ? (
              <div className="p-10 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                বাম পাশ থেকে JPG বা যেকোনো ছবি যোগ করলে এখানে ক্রম সাজানো যাবে।
              </div>
            ) : (
              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {pdfImgQueue.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex items-center gap-3"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#1E3A8A] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <img
                      src={item.dataUrl}
                      alt={item.name}
                      className="w-12 h-12 object-cover rounded border border-slate-200 bg-white shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white truncate">{item.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono-num">
                        {formatFileSizeKb(item.sizeBytes)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => movePdfImg(idx, -1)}
                        className="p-1.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 disabled:opacity-35"
                        title="উপরে নিন"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === pdfImgQueue.length - 1}
                        onClick={() => movePdfImg(idx, 1)}
                        className="p-1.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 disabled:opacity-35"
                        title="নিচে নিন"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPdfImgQueue((p) => p.filter((x) => x.id !== item.id))}
                        className="p-1.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-rose-600"
                        title="বাদ দিন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 2: PDF -> JPG */}
      {mode === 'pdf-to-jpg' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-5">
              <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#1E3A8A] cursor-pointer text-center">
                <Upload className="w-6 h-6 text-[#1E3A8A] dark:text-blue-400" />
                <span className="font-bold text-slate-800 dark:text-white">
                  {pdfSrcName ? `ফাইল: ${pdfSrcName}.pdf (পরিবর্তন করুন)` : 'PDF ফাইল আপলোড করুন'}
                </span>
                <span className="text-[11px] text-slate-500">
                  সবগুলো পাতা স্বয়ংক্রিয়ভাবে JPG ছবিতে পরিণত হবে
                </span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => void handleSelectPdfForJpg(e)}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="lg:col-span-4 space-y-3">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  রেজোলিউশন (DPI)
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { dpi: 150, label: '150 DPI' },
                    { dpi: 180, label: '180 DPI' },
                    { dpi: 260, label: '260 HD' },
                  ].map((d) => (
                    <button
                      key={d.dpi}
                      type="button"
                      onClick={() => setPdfDpi(d.dpi)}
                      className={`py-1.5 rounded-lg border font-semibold text-[11px] ${
                        pdfDpi === d.dpi
                          ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    JPG কোয়ালিটি
                  </span>
                  <span className="font-mono-num">{pdfJpgQuality}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={100}
                  value={pdfJpgQuality}
                  onChange={(e) => setPdfJpgQuality(Number(e.target.value))}
                  className="w-full accent-[#1E3A8A]"
                />
              </div>
            </div>

            <div className="lg:col-span-3 flex flex-col gap-2">
              <button
                type="button"
                disabled={!pdfSrcBuffer || pdfRenderBusy}
                onClick={() => pdfSrcBuffer && void runPdfToJpg(pdfSrcBuffer, pdfDpi, pdfJpgQuality)}
                className="w-full py-2.5 rounded-lg bg-[#0B162C] dark:bg-slate-700 disabled:opacity-45 text-white font-semibold flex items-center justify-center gap-1.5"
              >
                {pdfRenderBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowLeftRight className="w-4 h-4" />}
                {pdfRenderBusy
                  ? `রূপান্তর চলছে (${pdfProgress.current}/${pdfProgress.total})`
                  : 'আবার কনভার্ট করুন'}
              </button>
              <button
                type="button"
                disabled={pdfPagesOut.length === 0 || pdfRenderBusy}
                onClick={() => void handleDownloadAllPdfJpgZip()}
                className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white font-semibold flex items-center justify-center gap-1.5"
              >
                <FileArchive className="w-4 h-4" />
                সবগুলো JPG (ZIP)
              </button>
            </div>
          </div>

          {pdfPagesOut.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="font-bold text-[#0B162C] dark:text-white">
                তৈরিকৃত JPG পাতা ({pdfPagesOut.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {pdfPagesOut.map((page) => (
                  <div
                    key={page.pageNumber}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 space-y-2.5"
                  >
                    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden aspect-[3/4] flex items-center justify-center">
                      <img
                        src={page.dataUrl}
                        alt={`Page ${page.pageNumber}`}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-900 dark:text-white">
                        পাতা {page.pageNumber}
                      </span>
                      <span className="font-mono-num text-slate-500">
                        {formatFileSizeKb(page.bytes)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadDataUrl(
                          page.dataUrl,
                          `${pdfSrcName || 'pdf'}_page_${page.pageNumber}.jpg`
                        )
                      }
                      className="w-full py-1.5 rounded-lg bg-[#1E3A8A] hover:bg-blue-900 text-white font-semibold flex items-center justify-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      JPG ডাউনলোড
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 3: ANY IMAGE FORMAT -> JPG */}
      {mode === 'any-to-jpg' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-5">
              <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#1E3A8A] cursor-pointer text-center">
                <Upload className="w-6 h-6 text-[#1E3A8A] dark:text-blue-400" />
                <span className="font-bold text-slate-800 dark:text-white">
                  যেকোনো ফরম্যাটের ছবি আপলোড করুন
                </span>
                <span className="text-[11px] text-slate-500">
                  PNG, WEBP, BMP, GIF, SVG, AVIF, TIFF/JPEG (একাধিক ছবি একসাথে)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => void handleAddAnyImages(e)}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="lg:col-span-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    স্বচ্ছ অংশের রং
                  </label>
                  <div className="flex items-center gap-1.5">
                    {['#FFFFFF', '#000000'].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setAnyBgHex(hex)}
                        className={`px-2 py-1.5 rounded border text-[11px] font-semibold flex items-center gap-1 ${
                          anyBgHex.toUpperCase() === hex
                            ? 'border-[#1E3A8A] bg-blue-50 dark:bg-blue-950/40'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-sm border border-slate-400"
                          style={{ backgroundColor: hex }}
                        />
                        {hex === '#FFFFFF' ? 'সাদা' : 'কালো'}
                      </button>
                    ))}
                    <input
                      type="color"
                      value={anyBgHex}
                      onChange={(e) => setAnyBgHex(e.target.value)}
                      className="w-7 h-7 rounded cursor-pointer border border-slate-300"
                      title="কাস্টম রং"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    সর্বোচ্চ সাইজ (ঐচ্ছিক)
                  </label>
                  <select
                    value={anyMaxDim}
                    onChange={(e) => setAnyMaxDim(Number(e.target.value))}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5"
                  >
                    <option value={0}>আসল সাইজ</option>
                    <option value={1920}>1920 px</option>
                    <option value={1600}>1600 px</option>
                    <option value={1200}>1200 px</option>
                    <option value={800}>800 px</option>
                  </select>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    JPG কোয়ালিটি
                  </span>
                  <span className="font-mono-num">{anyQuality}%</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={100}
                  value={anyQuality}
                  onChange={(e) => setAnyQuality(Number(e.target.value))}
                  className="w-full accent-[#1E3A8A]"
                />
              </div>
            </div>

            <div className="lg:col-span-3 flex flex-col gap-2">
              <button
                type="button"
                disabled={anyQueue.length === 0 || anyBusy}
                onClick={() => void handleDownloadAllAnyZip()}
                className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white font-semibold flex items-center justify-center gap-1.5"
              >
                <FileArchive className="w-4 h-4" />
                সবগুলো JPG (ZIP)
              </button>
              {anyQueue.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAnyQueue([])}
                  className="w-full py-2 rounded-lg border border-rose-200 dark:border-rose-900/50 text-rose-600 font-semibold"
                >
                  তালিকা মুছুন
                </button>
              )}
            </div>
          </div>

          {anyQueue.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="font-bold text-[#0B162C] dark:text-white">
                রূপান্তরিত JPG ফাইলসমূহ ({anyQueue.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {anyQueue.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 space-y-2.5"
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={item.jpgDataUrl}
                        alt={item.name}
                        className="w-16 h-16 object-contain rounded border border-slate-200 bg-white shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="font-bold text-slate-900 dark:text-white truncate">
                          {sanitizeOutputBaseName(item.name)}.jpg
                        </div>
                        <div className="text-[10px] font-semibold text-[#1E3A8A] dark:text-blue-400">
                          {item.origType} → JPG · {item.width}×{item.height}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono-num">
                          {formatFileSizeKb(item.origBytes)} →{' '}
                          <strong className="text-emerald-700 dark:text-emerald-400">
                            {formatFileSizeKb(item.jpgBytes)}
                          </strong>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAnyQueue((p) => p.filter((x) => x.id !== item.id))}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadDataUrl(item.jpgDataUrl, `${sanitizeOutputBaseName(item.name)}.jpg`)
                      }
                      className="w-full py-1.5 rounded-lg bg-[#1E3A8A] hover:bg-blue-900 text-white font-semibold flex items-center justify-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      JPG ডাউনলোড
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
