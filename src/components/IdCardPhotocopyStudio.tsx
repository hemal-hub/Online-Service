import React, { useEffect, useRef, useState } from 'react';
import {
  autoDetectCardQuad,
  getDefaultCardQuad,
  ID_CARD_HEIGHT_MM,
  ID_CARD_WIDTH_MM,
  PhotocopyFilterMode,
  QuadCorners,
} from '../utils/imageGeometry';
import {
  generateIdCardPhotocopyPdfBytes,
  loadImageElement,
  rotateImageDataUrl,
  warpIdCardSideToDataUrl,
} from '../utils/bgRemovalEngine';
import { triggerBinaryDownload } from '../utils/pdfTools';
import {
  CreditCard,
  Download,
  Image as ImageIcon,
  Printer,
  RotateCcw,
  RotateCw,
  ScanLine,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';

export interface IdCardPhotocopySheetData {
  frontWarpedUrl: string;
  backWarpedUrl: string;
  layout: 'side-by-side' | 'stacked';
  copiesPerPage: number;
  showBorder: boolean;
  showLabels: boolean;
  titleText: string;
}

interface IdCardPhotocopySheetProps {
  data: IdCardPhotocopySheetData;
  isPrintMode?: boolean;
  fluidPreview?: boolean;
}

/**
 * Exact ISO/IEC 7810 ID-1 (85.6mm × 53.98mm) A4 Photocopy Print Sheet.
 * Used for both live preview and #mbc-print-sheet-root direct printing.
 */
export const IdCardPhotocopySheet: React.FC<IdCardPhotocopySheetProps> = ({
  data,
  isPrintMode = false,
  fluidPreview = false,
}) => {
  const maxCopies = data.layout === 'stacked' ? 2 : 4;
  const copies = Math.max(1, Math.min(maxCopies, data.copiesPerPage));
  const hasFront = Boolean(data.frontWarpedUrl);
  const hasBack = Boolean(data.backWarpedUrl);

  return (
    <div
      className={
        fluidPreview
          ? 'w-full bg-white text-slate-900 rounded-lg border border-slate-200 shadow-md mx-auto flex flex-col items-center justify-center p-4 sm:p-6'
          : `a4-sheet-exact bg-white text-slate-900 mx-auto flex flex-col items-center justify-center ${
              isPrintMode ? 'print-page' : 'shadow-lg border border-slate-200'
            }`
      }
      style={
        fluidPreview
          ? { aspectRatio: '210 / 297', maxWidth: '560px' }
          : { width: '210mm', height: '297mm', padding: '12mm' }
      }
    >
      {data.titleText.trim() && (
        <div
          className={`text-center font-bold text-slate-800 tracking-tight ${
            fluidPreview ? 'text-[11px] mb-3' : 'text-xs mb-6'
          }`}
        >
          {data.titleText}
        </div>
      )}

      {!hasFront && !hasBack ? (
        <div className="text-center text-xs text-slate-400 p-8 border border-dashed border-slate-300 rounded-lg">
          সামনের বা পিছনের আইডি কার্ডের ছবি আপলোড করে পারস্পেক্টিভ ঠিক করুন।
        </div>
      ) : (
        <div
          className="flex flex-col items-center justify-center w-full"
          style={{ gap: fluidPreview ? '14px' : '12mm' }}
        >
          {Array.from({ length: copies }).map((_, idx) => (
            <div
              key={idx}
              className={`flex items-center justify-center ${
                data.layout === 'stacked' ? 'flex-col' : 'flex-row'
              }`}
              style={{ gap: fluidPreview ? '10px' : data.layout === 'stacked' ? '8mm' : '12mm' }}
            >
              {hasFront && (
                <div className="flex flex-col items-center gap-1">
                  {data.showLabels && (
                    <span
                      className={`font-semibold text-slate-500 ${
                        fluidPreview ? 'text-[9px]' : 'text-[9pt]'
                      }`}
                    >
                      সামনের অংশ (Front)
                    </span>
                  )}
                  <div
                    className={`bg-white overflow-hidden ${
                      data.showBorder ? 'border border-slate-500' : ''
                    }`}
                    style={
                      fluidPreview
                        ? {
                            width: data.layout === 'stacked' ? '40.76%' : '40.76%',
                            minWidth: '130px',
                            aspectRatio: `${ID_CARD_WIDTH_MM} / ${ID_CARD_HEIGHT_MM}`,
                          }
                        : {
                            width: `${ID_CARD_WIDTH_MM}mm`,
                            height: `${ID_CARD_HEIGHT_MM}mm`,
                          }
                    }
                  >
                    <img
                      src={data.frontWarpedUrl}
                      alt="ID Card Front"
                      className="w-full h-full object-fill block"
                    />
                  </div>
                </div>
              )}

              {hasBack && (
                <div className="flex flex-col items-center gap-1">
                  {data.showLabels && (
                    <span
                      className={`font-semibold text-slate-500 ${
                        fluidPreview ? 'text-[9px]' : 'text-[9pt]'
                      }`}
                    >
                      পিছনের অংশ (Back)
                    </span>
                  )}
                  <div
                    className={`bg-white overflow-hidden ${
                      data.showBorder ? 'border border-slate-500' : ''
                    }`}
                    style={
                      fluidPreview
                        ? {
                            width: '40.76%',
                            minWidth: '130px',
                            aspectRatio: `${ID_CARD_WIDTH_MM} / ${ID_CARD_HEIGHT_MM}`,
                          }
                        : {
                            width: `${ID_CARD_WIDTH_MM}mm`,
                            height: `${ID_CARD_HEIGHT_MM}mm`,
                          }
                    }
                  >
                    <img
                      src={data.backWarpedUrl}
                      alt="ID Card Back"
                      className="w-full h-full object-fill block"
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface PerspectiveQuadEditorProps {
  src: string;
  quad: QuadCorners;
  onChangeQuad: (next: QuadCorners) => void;
  label: string;
}

const CORNER_LABELS = ['TL', 'TR', 'BR', 'BL'];

/**
 * Interactive 4-corner SVG overlay with draggable perspective handles and a zoomed loupe.
 */
const PerspectiveQuadEditor: React.FC<PerspectiveQuadEditorProps> = ({
  src,
  quad,
  onChangeQuad,
  label,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [imgRatio, setImgRatio] = useState(4 / 3);

  useEffect(() => {
    let active = true;
    loadImageElement(src)
      .then((img) => {
        if (active && img.height > 0) setImgRatio(img.width / img.height);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [src]);

  const updateCorner = (idx: number, clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
    const next: QuadCorners = [
      { ...quad[0] },
      { ...quad[1] },
      { ...quad[2] },
      { ...quad[3] },
    ];
    next[idx] = { x: nx, y: ny };
    onChangeQuad(next);
  };

  const pointsAttr = quad.map((p) => `${p.x * 100},${p.y * 100}`).join(' ');
  const activePoint = draggingIdx !== null ? quad[draggingIdx] : null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span>{label} — ৪টি নীল কোণা টেনে কার্ডের ৪ কোণায় বসান</span>
      </div>

      <div
        ref={containerRef}
        onPointerMove={(e) => {
          if (draggingIdx !== null) {
            updateCorner(draggingIdx, e.clientX, e.clientY);
          }
        }}
        onPointerUp={() => setDraggingIdx(null)}
        onPointerCancel={() => setDraggingIdx(null)}
        className="relative w-full mx-auto bg-slate-900 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 select-none touch-none"
        style={{ aspectRatio: `${imgRatio}`, maxHeight: '360px' }}
      >
        <img
          src={src}
          alt={label}
          draggable={false}
          className="w-full h-full object-fill pointer-events-none block"
        />

        {/* Darkened outer mask + glowing blue quadrilateral */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <mask id={`card-hole-${label.replace(/\s+/g, '')}`}>
              <rect x="0" y="0" width="100" height="100" fill="white" />
              <polygon points={pointsAttr} fill="black" />
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width="100"
            height="100"
            fill="rgba(11, 22, 44, 0.52)"
            mask={`url(#card-hole-${label.replace(/\s+/g, '')})`}
          />
          <polygon
            points={pointsAttr}
            fill="rgba(37, 99, 235, 0.08)"
            stroke="#3B82F6"
            strokeWidth="0.8"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* Draggable 4 corner handles */}
        {quad.map((pt, idx) => (
          <button
            key={CORNER_LABELS[idx]}
            type="button"
            aria-label={`${label} কোণা ${CORNER_LABELS[idx]}`}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              setDraggingIdx(idx);
            }}
            onPointerMove={(e) => {
              if (draggingIdx === idx) {
                e.stopPropagation();
                updateCorner(idx, e.clientX, e.clientY);
              }
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              setDraggingIdx(null);
            }}
            style={{ left: `${pt.x * 100}%`, top: `${pt.y * 100}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full border-2 border-white shadow-lg flex items-center justify-center text-[9px] font-extrabold text-white cursor-grab active:cursor-grabbing transition-transform ${
              draggingIdx === idx
                ? 'bg-amber-500 scale-125 z-20'
                : 'bg-[#1E3A8A] hover:scale-110 z-10'
            }`}
          >
            {CORNER_LABELS[idx]}
          </button>
        ))}

        {/* Zoomed corner loupe while dragging for pixel-accurate snapping */}
        {activePoint && (
          <div
            className="pointer-events-none absolute top-2.5 right-2.5 w-24 h-24 rounded-xl border-2 border-white shadow-2xl overflow-hidden bg-slate-950 z-30"
          >
            <div
              className="w-full h-full"
              style={{
                backgroundImage: `url(${src})`,
                backgroundSize: '420% 420%',
                backgroundPosition: `${activePoint.x * 100}% ${activePoint.y * 100}%`,
                backgroundRepeat: 'no-repeat',
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-5 h-px bg-amber-400" />
              <div className="h-5 w-px bg-amber-400 -ml-2.5" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface IdCardPhotocopyStudioProps {
  onStatusToast: (msg: string) => void;
  onError: (msg: string) => void;
  onPrintSheet?: (sheetData: IdCardPhotocopySheetData) => void;
}

export const IdCardPhotocopyStudio: React.FC<IdCardPhotocopyStudioProps> = ({
  onStatusToast,
  onError,
  onPrintSheet,
}) => {
  const [editingSide, setEditingSide] = useState<'front' | 'back'>('front');

  const [frontSrc, setFrontSrc] = useState('');
  const [frontQuad, setFrontQuad] = useState<QuadCorners>(getDefaultCardQuad(0.08));
  const [frontWarped, setFrontWarped] = useState('');

  const [backSrc, setBackSrc] = useState('');
  const [backQuad, setBackQuad] = useState<QuadCorners>(getDefaultCardQuad(0.08));
  const [backWarped, setBackWarped] = useState('');

  const [filterMode, setFilterMode] = useState<PhotocopyFilterMode>('enhanced');
  const [brightness, setBrightness] = useState(6);
  const [contrast, setContrast] = useState(8);

  const [layout, setLayout] = useState<'side-by-side' | 'stacked'>('side-by-side');
  const [copiesPerPage, setCopiesPerPage] = useState(1);
  const [showBorder, setShowBorder] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [titleText, setTitleText] = useState('');
  const [busy, setBusy] = useState(false);

  const detectInitialQuad = async (dataUrl: string): Promise<QuadCorners> => {
    try {
      const img = await loadImageElement(dataUrl);
      const scale = Math.min(1, 420 / Math.max(img.width, img.height));
      const w = Math.max(32, Math.round(img.width * scale));
      const h = Math.max(32, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return getDefaultCardQuad(0.08);
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      return autoDetectCardQuad(data, w, h);
    } catch {
      return getDefaultCardQuad(0.08);
    }
  };

  const handleUploadSide = (side: 'front' | 'back', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    onError('');
    const reader = new FileReader();
    reader.onload = async () => {
      const url = typeof reader.result === 'string' ? reader.result : '';
      if (!url) return;
      const detected = await detectInitialQuad(url);
      if (side === 'front') {
        setFrontSrc(url);
        setFrontQuad(detected);
        setEditingSide('front');
      } else {
        setBackSrc(url);
        setBackQuad(detected);
        setEditingSide('back');
      }
      onStatusToast(
        `${side === 'front' ? 'সামনের' : 'পিছনের'} ছবি লোড হয়েছে — ৪টি কোণা মিলিয়ে নিন।`
      );
    };
    reader.readAsDataURL(file);
  };

  const handleRotate = async (side: 'front' | 'back', delta: 1 | -1) => {
    const src = side === 'front' ? frontSrc : backSrc;
    if (!src) return;
    try {
      const rotated = await rotateImageDataUrl(src, delta);
      const detected = await detectInitialQuad(rotated);
      if (side === 'front') {
        setFrontSrc(rotated);
        setFrontQuad(detected);
      } else {
        setBackSrc(rotated);
        setBackQuad(detected);
      }
    } catch {
      onError('ছবি ঘোরাতে সমস্যা হয়েছে।');
    }
  };

  const handleAutoDetect = async (side: 'front' | 'back') => {
    const src = side === 'front' ? frontSrc : backSrc;
    if (!src) return;
    const detected = await detectInitialQuad(src);
    if (side === 'front') setFrontQuad(detected);
    else setBackQuad(detected);
    onStatusToast('অটো কর্নার ডিটেক্ট সম্পন্ন — প্রয়োজনে হাত দিয়ে সূক্ষ্মভাবে মিলিয়ে নিন।');
  };

  // Live perspective warp debounce for front side
  useEffect(() => {
    if (!frontSrc) {
      setFrontWarped('');
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await warpIdCardSideToDataUrl(
          frontSrc,
          frontQuad,
          filterMode,
          brightness,
          contrast,
          856,
          540
        );
        if (!cancelled) setFrontWarped(res);
      } catch {
        // ignore transient errors
      }
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [frontSrc, frontQuad, filterMode, brightness, contrast]);

  // Live perspective warp debounce for back side
  useEffect(() => {
    if (!backSrc) {
      setBackWarped('');
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await warpIdCardSideToDataUrl(
          backSrc,
          backQuad,
          filterMode,
          brightness,
          contrast,
          856,
          540
        );
        if (!cancelled) setBackWarped(res);
      } catch {
        // ignore transient errors
      }
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [backSrc, backQuad, filterMode, brightness, contrast]);

  const sheetData: IdCardPhotocopySheetData = {
    frontWarpedUrl: frontWarped,
    backWarpedUrl: backWarped,
    layout,
    copiesPerPage,
    showBorder,
    showLabels,
    titleText,
  };

  const handleDownloadPdf = async () => {
    if (!frontWarped && !backWarped) {
      onError('প্রথমে আইডি কার্ডের অন্তত এক পাশের ছবি আপলোড করুন।');
      return;
    }
    setBusy(true);
    try {
      const hiFront = frontSrc
        ? await warpIdCardSideToDataUrl(frontSrc, frontQuad, filterMode, brightness, contrast, 1011, 638)
        : '';
      const hiBack = backSrc
        ? await warpIdCardSideToDataUrl(backSrc, backQuad, filterMode, brightness, contrast, 1011, 638)
        : '';
      const pdfBytes = await generateIdCardPhotocopyPdfBytes({
        frontDataUrl: hiFront,
        backDataUrl: hiBack,
        copiesPerPage,
        layout,
        showBorder,
        showLabels,
        titleText,
      });
      triggerBinaryDownload(pdfBytes, `ID_Card_Photocopy_A4_${Date.now()}.pdf`);
      onStatusToast('আসল সাইজের (85.6×53.98mm) A4 ID ফটোকপি PDF ডাউনলোড হয়েছে।');
    } catch {
      onError('PDF তৈরি করতে সমস্যা হয়েছে।');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPngSheet = async () => {
    if (!frontWarped && !backWarped) {
      onError('প্রথমে আইডি কার্ডের অন্তত এক পাশের ছবি আপলোড করুন।');
      return;
    }
    setBusy(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1654; // 200 DPI A4
      canvas.height = 2339;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const pxPerMm = 1654 / 210;
      const cardW = ID_CARD_WIDTH_MM * pxPerMm;
      const cardH = ID_CARD_HEIGHT_MM * pxPerMm;

      const fImg = frontSrc
        ? await loadImageElement(
            await warpIdCardSideToDataUrl(frontSrc, frontQuad, filterMode, brightness, contrast, 1011, 638)
          )
        : null;
      const bImg = backSrc
        ? await loadImageElement(
            await warpIdCardSideToDataUrl(backSrc, backQuad, filterMode, brightness, contrast, 1011, 638)
          )
        : null;

      const maxCopies = layout === 'stacked' ? 2 : 4;
      const cnt = Math.max(1, Math.min(maxCopies, copiesPerPage));

      const drawCard = (img: HTMLImageElement, x: number, y: number) => {
        ctx.drawImage(img, x, y, cardW, cardH);
        if (showBorder) {
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, cardW, cardH);
        }
      };

      if (layout === 'side-by-side') {
        const gapX = 12 * pxPerMm;
        const gapY = 10 * pxPerMm;
        const pairW = fImg && bImg ? cardW * 2 + gapX : cardW;
        const startX = (canvas.width - pairW) / 2;
        const startY = (canvas.height - (cnt * cardH + (cnt - 1) * gapY)) / 2;
        for (let r = 0; r < cnt; r++) {
          const y = startY + r * (cardH + gapY);
          if (fImg) drawCard(fImg, startX, y);
          if (bImg) drawCard(bImg, fImg ? startX + cardW + gapX : startX, y);
        }
      } else {
        const gapIn = 8 * pxPerMm;
        const gapSet = 16 * pxPerMm;
        const setH = fImg && bImg ? cardH * 2 + gapIn : cardH;
        const startX = (canvas.width - cardW) / 2;
        const startY = (canvas.height - (cnt * setH + (cnt - 1) * gapSet)) / 2;
        for (let s = 0; s < cnt; s++) {
          const y = startY + s * (setH + gapSet);
          if (fImg) drawCard(fImg, startX, y);
          if (bImg) drawCard(bImg, startX, fImg ? y + cardH + gapIn : y);
        }
      }

      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `ID_Card_Photocopy_A4_${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onStatusToast('A4 ID ফটোকপি PNG ইমেজ ডাউনলোড হয়েছে।');
    } catch {
      onError('PNG তৈরি করতে সমস্যা হয়েছে।');
    } finally {
      setBusy(false);
    }
  };

  const activeSrc = editingSide === 'front' ? frontSrc : backSrc;
  const activeQuad = editingSide === 'front' ? frontQuad : backQuad;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Upload + 4-Corner Perspective Editor + Enhancement Controls */}
      <div className="xl:col-span-7 space-y-5 text-xs">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#0B162C] dark:text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
                আইডি কার্ড ফটোকপি মেকার (Perspective Scanner)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                ফোনে তোলা বাঁকা বা আঁকাবাঁকা NID / Smart Card / ID কার্ডের ৪ কোণা সিলেক্ট করে একদম
                সোজা আসল সাইজের (85.6×53.98mm) A4 ফটোকপি প্রিন্ট ফাইল তৈরি করুন।
              </p>
            </div>
          </div>

          {/* Front & Back Side Selector Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(['front', 'back'] as const).map((side) => {
              const isSelected = editingSide === side;
              const src = side === 'front' ? frontSrc : backSrc;
              const lbl = side === 'front' ? 'সামনের অংশ (Front Side)' : 'পিছনের অংশ (Back Side)';
              return (
                <div
                  key={side}
                  onClick={() => setEditingSide(side)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#1E3A8A] ring-2 ring-[#1E3A8A]/15 bg-blue-50/70 dark:bg-blue-950/35'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <button
                      type="button"
                      onClick={() => setEditingSide(side)}
                      className="font-bold text-slate-900 dark:text-white text-left flex items-center gap-1.5"
                    >
                      <span>{lbl}</span>
                      {isSelected && src && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#1E3A8A] text-white shrink-0">
                          এডিট হচ্ছে
                        </span>
                      )}
                    </button>
                    {src && (
                      <button
                        type="button"
                        aria-label={`${lbl} মুছুন`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (side === 'front') {
                            setFrontSrc('');
                            setFrontWarped('');
                          } else {
                            setBackSrc('');
                            setBackWarped('');
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <label className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-[#1E3A8A] cursor-pointer font-semibold text-[11px]">
                    <Upload className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-blue-400" />
                    <span>{src ? 'ছবি পরিবর্তন করুন' : 'ছবি আপলোড করুন'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleUploadSide(side, e)}
                      className="sr-only"
                    />
                  </label>
                </div>
              );
            })}
          </div>

          {/* Interactive 4-Corner Perspective Workspace */}
          {activeSrc ? (
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold text-[#1E3A8A] dark:text-blue-400">
                  <ScanLine className="w-4 h-4" />
                  <span>
                    {editingSide === 'front' ? 'সামনের অংশ' : 'পিছনের অংশ'} — পারস্পেক্টিভ এডিটর
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleRotate(editingSide, -1)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#1E3A8A] font-semibold flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    বামে ৯০°
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRotate(editingSide, 1)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#1E3A8A] font-semibold flex items-center gap-1"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    ডানে ৯০°
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleAutoDetect(editingSide)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0B162C] dark:bg-blue-600 text-white font-semibold flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    অটো ডিটেক্ট
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const reset = getDefaultCardQuad(0.06);
                      if (editingSide === 'front') setFrontQuad(reset);
                      else setBackQuad(reset);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                  >
                    রিসেট
                  </button>
                </div>
              </div>

              <PerspectiveQuadEditor
                src={activeSrc}
                quad={activeQuad}
                label={editingSide === 'front' ? 'সামনের অংশ' : 'পিছনের অংশ'}
                onChangeQuad={(next) => {
                  if (editingSide === 'front') setFrontQuad(next);
                  else setBackQuad(next);
                }}
              />
            </div>
          ) : (
            <div className="p-10 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              উপরে <strong>সামনের অংশ</strong> বা <strong>পিছনের অংশ</strong> থেকে আইডি কার্ডের ছবি
              আপলোড করুন।
            </div>
          )}

          {/* Photocopy Scan Filter Controls */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="font-bold text-[#0B162C] dark:text-white">
              স্ক্যান / ফটোকপি ফিনিশিং:
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'enhanced', label: 'রঙিন Scan' },
                  { id: 'bw-photocopy', label: 'সাদা-কালো' },
                  { id: 'original', label: 'আসল রঙ' },
                ] as Array<{ id: PhotocopyFilterMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setFilterMode(m.id)}
                  className={`py-2 px-2 rounded-lg border font-semibold text-[11px] flex items-center justify-center text-center leading-tight transition-colors ${
                    filterMode === m.id
                      ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    উজ্জ্বলতা (Brightness)
                  </span>
                  <span className="font-mono-num">{brightness}</span>
                </div>
                <input
                  type="range"
                  min={-40}
                  max={50}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full accent-[#1E3A8A]"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    কনট্রাস্ট (Contrast)
                  </span>
                  <span className="font-mono-num">{contrast}</span>
                </div>
                <input
                  type="range"
                  min={-20}
                  max={60}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="w-full accent-[#1E3A8A]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right: A4 Photocopy Sheet Layout + Live Exact Preview + Print/PDF/PNG */}
      <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs">
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-[#0B162C] dark:text-white">
            A4 প্রিন্ট ফরম্যাট (85.6 × 53.98 mm আসল সাইজ)
          </h3>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setLayout('side-by-side')}
              className={`py-2 px-3 rounded-lg border font-semibold text-[11px] ${
                layout === 'side-by-side'
                  ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
              }`}
            >
              পাশাপাশি (Side-by-Side)
            </button>
            <button
              type="button"
              onClick={() => {
                setLayout('stacked');
                setCopiesPerPage((c) => Math.min(2, c));
              }}
              className={`py-2 px-3 rounded-lg border font-semibold text-[11px] ${
                layout === 'stacked'
                  ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
              }`}
            >
              উপরে-নিচে (NID স্টাইল)
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                প্রতি পাতায় কপি
              </label>
              <select
                value={copiesPerPage}
                onChange={(e) => setCopiesPerPage(Number(e.target.value))}
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2"
              >
                <option value={1}>১ সেট</option>
                <option value={2}>২ সেট</option>
                {layout === 'side-by-side' && <option value={3}>৩ সেট</option>}
                {layout === 'side-by-side' && <option value={4}>৪ সেট</option>}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                শীট শিরোনাম (ঐচ্ছিক)
              </label>
              <input
                type="text"
                value={titleText}
                onChange={(e) => setTitleText(e.target.value)}
                placeholder="যেমন: NID Copy"
                className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={showBorder}
                onChange={(e) => setShowBorder(e.target.checked)}
                className="accent-[#1E3A8A]"
              />
              কাটিং বর্ডার
            </label>
            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="accent-[#1E3A8A]"
              />
              Front / Back লেখা
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={busy || (!frontWarped && !backWarped)}
              onClick={() => onPrintSheet?.(sheetData)}
              className="py-2 px-2 rounded-lg bg-[#0B162C] hover:bg-[#162849] disabled:opacity-50 text-white font-semibold flex items-center justify-center gap-1"
            >
              <Printer className="w-3.5 h-3.5" />
              প্রিন্ট
            </button>
            <button
              type="button"
              disabled={busy || (!frontWarped && !backWarped)}
              onClick={() => void handleDownloadPdf()}
              className="py-2 px-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6B] disabled:opacity-50 text-white font-semibold flex items-center justify-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              A4 PDF
            </button>
            <button
              type="button"
              disabled={busy || (!frontWarped && !backWarped)}
              onClick={() => void handleDownloadPngSheet()}
              className="py-2 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold flex items-center justify-center gap-1"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              PNG শীট
            </button>
          </div>
        </div>

        {/* Live A4 Sheet Preview */}
        <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-semibold text-slate-500 mb-2 text-center">
            লাইভ A4 ফটোকপি প্রিভিউ
          </div>
          <IdCardPhotocopySheet data={sheetData} fluidPreview />
        </div>
      </div>
    </div>
  );
};
