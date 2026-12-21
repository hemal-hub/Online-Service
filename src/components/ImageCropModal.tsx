import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crop,
  RotateCcw,
  RotateCw,
  Sparkles,
  X,
} from 'lucide-react';

export type CropModalMode = 'photo' | 'signature';

interface ImageCropModalProps {
  open: boolean;
  mode: CropModalMode;
  sourceUrl: string;
  title: string;
  onCancel: () => void;
  onApply: (croppedDataUrl: string) => void;
}

interface NormalizedRect {
  x: number; // 0..1
  y: number; // 0..1
  w: number; // 0..1
  h: number; // 0..1
}

type HandleType = 'move' | 'tl' | 'tr' | 'bl' | 'br';

interface AspectPreset {
  id: string;
  label: string;
  ratio: number | null; // null = free
}

const PHOTO_ASPECTS: AspectPreset[] = [
  { id: 'cv-4x5', label: 'CV পাসপোর্ট (4:5)', ratio: 32 / 40 },
  { id: 'p-45x55', label: 'পাসপোর্ট (45×55)', ratio: 45 / 55 },
  { id: 'p-35x45', label: 'পাসপোর্ট (35×45)', ratio: 35 / 45 },
  { id: 'sq', label: 'স্কয়ার (1:1)', ratio: 1 },
];

const SIGNATURE_ASPECTS: AspectPreset[] = [
  { id: 'free', label: 'ফ্রি ক্রপ', ratio: null },
  { id: 'sig-std', label: 'আদর্শ সাইন (3:1)', ratio: 3 },
  { id: 'sig-wide', label: 'প্রশস্ত (3.75:1)', ratio: 300 / 80 },
  { id: 'sig-med', label: 'মাঝারি (2.2:1)', ratio: 2.2 },
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function buildInitialRect(
  imgW: number,
  imgH: number,
  ratio: number | null,
  mode: CropModalMode
): NormalizedRect {
  if (!ratio) {
    return mode === 'signature'
      ? { x: 0.06, y: 0.14, w: 0.88, h: 0.72 }
      : { x: 0.08, y: 0.08, w: 0.84, h: 0.84 };
  }
  const imgRatio = imgW / Math.max(1, imgH);
  let w = 0.86;
  let h = (w * imgRatio) / ratio;
  if (h > 0.88) {
    h = 0.88;
    w = (h * ratio) / imgRatio;
  }
  w = clamp(w, 0.12, 1);
  h = clamp(h, 0.12, 1);
  return {
    x: (1 - w) / 2,
    y: (1 - h) / 2,
    w,
    h,
  };
}

export const ImageCropModal: React.FC<ImageCropModalProps> = ({
  open,
  mode,
  sourceUrl,
  title,
  onCancel,
  onApply,
}) => {
  const aspects = useMemo(
    () => (mode === 'photo' ? PHOTO_ASPECTS : SIGNATURE_ASPECTS),
    [mode]
  );

  const [rotationSteps, setRotationSteps] = useState(0); // 0,1,2,3 (90° CW steps)
  const [rotatedDataUrl, setRotatedDataUrl] = useState('');
  const [imgDims, setImgDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [activeAspectId, setActiveAspectId] = useState<string>(aspects[0].id);
  const [cropRect, setCropRect] = useState<NormalizedRect>({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });
  const [cleanPaperBg, setCleanPaperBg] = useState<boolean>(mode === 'signature');
  const [paperThreshold, setPaperThreshold] = useState<number>(198);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const boxRef = useRef<HTMLDivElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    handle: HandleType;
    startX: number;
    startY: number;
    orig: NormalizedRect;
    boxW: number;
    boxH: number;
  } | null>(null);

  const activeRatio = useMemo(
    () => aspects.find((a) => a.id === activeAspectId)?.ratio ?? null,
    [aspects, activeAspectId]
  );

  // Reset modal state whenever opened or source changes
  useEffect(() => {
    if (!open) return;
    setRotationSteps(0);
    setActiveAspectId(mode === 'photo' ? PHOTO_ASPECTS[0].id : SIGNATURE_ASPECTS[0].id);
    setCleanPaperBg(mode === 'signature');
    setPaperThreshold(198);
    setPreviewUrl('');
  }, [open, mode, sourceUrl]);

  // Build rotated working image whenever sourceUrl or rotationSteps changes
  useEffect(() => {
    if (!open || !sourceUrl) return;
    let cancelled = false;
    setLoading(true);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const steps = ((rotationSteps % 4) + 4) % 4;
      const swap = steps === 1 || steps === 3;
      const cw = swap ? img.naturalHeight || img.height : img.naturalWidth || img.width;
      const ch = swap ? img.naturalWidth || img.width : img.naturalHeight || img.height;

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, cw);
      canvas.height = Math.max(1, ch);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, cw, ch);
      ctx.save();
      ctx.translate(cw / 2, ch / 2);
      ctx.rotate((steps * Math.PI) / 2);
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
      ctx.restore();

      const url = canvas.toDataURL('image/png');
      const rImg = new Image();
      rImg.onload = () => {
        if (cancelled) return;
        loadedImgRef.current = rImg;
        setRotatedDataUrl(url);
        setImgDims({ w: cw, h: ch });
        setCropRect(buildInitialRect(cw, ch, activeRatio, mode));
        setLoading(false);
      };
      rImg.src = url;
    };
    img.onerror = () => {
      if (!cancelled) setLoading(false);
    };
    img.src = sourceUrl;
    return () => {
      cancelled = true;
    };
  }, [open, sourceUrl, rotationSteps]); // eslint-disable-line react-hooks/exhaustive-deps

  const renderCroppedDataUrl = useCallback(
    (forPreview: boolean): string => {
      const img = loadedImgRef.current;
      if (!img || imgDims.w <= 0 || imgDims.h <= 0) return '';
      const sx = Math.round(cropRect.x * imgDims.w);
      const sy = Math.round(cropRect.y * imgDims.h);
      const sw = Math.max(8, Math.round(cropRect.w * imgDims.w));
      const sh = Math.max(8, Math.round(cropRect.h * imgDims.h));

      // Output resolution scaled sensibly for crisp print without bloating localStorage/Firestore
      const maxOutSide = forPreview ? 360 : mode === 'photo' ? 720 : 900;
      const scale = Math.min(1, maxOutSide / Math.max(sw, sh));
      const outW = Math.max(16, Math.round(sw * (mode === 'photo' && !forPreview && sw < 420 ? 480 / sw : scale)));
      const outH = Math.max(16, Math.round((outW * sh) / sw));

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return '';

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

      if (mode === 'signature' && cleanPaperBg) {
        const imgData = ctx.getImageData(0, 0, outW, outH);
        const d = imgData.data;
        const t = clamp(paperThreshold, 120, 248);
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (lum >= t) {
            d[i] = 255;
            d[i + 1] = 255;
            d[i + 2] = 255;
          } else {
            // Subtle ink darkening so cropped signature looks crisp on CV footer
            const factor = Math.max(0.55, lum / t);
            d[i] = Math.round(d[i] * factor);
            d[i + 1] = Math.round(d[i + 1] * factor);
            d[i + 2] = Math.round(d[i + 2] * factor);
          }
          d[i + 3] = 255;
        }
        ctx.putImageData(imgData, 0, 0);
      }

      return mode === 'photo'
        ? canvas.toDataURL('image/jpeg', 0.92)
        : canvas.toDataURL('image/png');
    },
    [cleanPaperBg, cropRect, imgDims.h, imgDims.w, mode, paperThreshold]
  );

  // Update preview thumbnail
  useEffect(() => {
    if (!open || !rotatedDataUrl || imgDims.w <= 0) return;
    setPreviewUrl(renderCroppedDataUrl(true));
  }, [open, rotatedDataUrl, imgDims.w, renderCroppedDataUrl]);

  const handleAspectSelect = (preset: AspectPreset) => {
    setActiveAspectId(preset.id);
    if (imgDims.w > 0 && imgDims.h > 0) {
      setCropRect(buildInitialRect(imgDims.w, imgDims.h, preset.ratio, mode));
    }
  };

  const handlePointerDown = (e: React.PointerEvent, handle: HandleType) => {
    e.stopPropagation();
    const box = boxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...cropRect },
      boxW: Math.max(1, rect.width),
      boxH: Math.max(1, rect.height),
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || imgDims.w <= 0 || imgDims.h <= 0) return;
    const dx = (e.clientX - drag.startX) / drag.boxW;
    const dy = (e.clientY - drag.startY) / drag.boxH;
    const orig = drag.orig;
    const minSize = 0.08;
    const imgRatio = imgDims.w / Math.max(1, imgDims.h);

    if (drag.handle === 'move') {
      const x = clamp(orig.x + dx, 0, 1 - orig.w);
      const y = clamp(orig.y + dy, 0, 1 - orig.h);
      setCropRect({ ...orig, x, y });
      return;
    }

    let left = orig.x;
    let top = orig.y;
    let right = orig.x + orig.w;
    let bottom = orig.y + orig.h;

    if (drag.handle === 'tl' || drag.handle === 'bl') {
      left = clamp(orig.x + dx, 0, right - minSize);
    }
    if (drag.handle === 'tr' || drag.handle === 'br') {
      right = clamp(orig.x + orig.w + dx, left + minSize, 1);
    }
    if (drag.handle === 'tl' || drag.handle === 'tr') {
      top = clamp(orig.y + dy, 0, bottom - minSize);
    }
    if (drag.handle === 'bl' || drag.handle === 'br') {
      bottom = clamp(orig.y + orig.h + dy, top + minSize, 1);
    }

    if (activeRatio) {
      let w = right - left;
      let h = (w * imgRatio) / activeRatio;
      const maxH = drag.handle === 'tl' || drag.handle === 'tr' ? bottom : 1 - top;
      if (h > maxH) {
        h = maxH;
        w = (h * activeRatio) / imgRatio;
      }
      const maxW = drag.handle === 'tl' || drag.handle === 'bl' ? right : 1 - left;
      if (w > maxW) {
        w = maxW;
        h = (w * imgRatio) / activeRatio;
      }
      if (w < minSize) {
        w = minSize;
        h = (w * imgRatio) / activeRatio;
      }
      if (h < minSize) {
        h = minSize;
        w = (h * activeRatio) / imgRatio;
      }

      if (drag.handle === 'tl' || drag.handle === 'bl') left = clamp(right - w, 0, 1 - w);
      else right = clamp(left + w, w, 1);

      if (drag.handle === 'tl' || drag.handle === 'tr') top = clamp(bottom - h, 0, 1 - h);
      else bottom = clamp(top + h, h, 1);

      setCropRect({ x: left, y: top, w: right - left, h: bottom - top });
    } else {
      setCropRect({ x: left, y: top, w: right - left, h: bottom - top });
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleApply = () => {
    const out = renderCroppedDataUrl(false);
    if (out) onApply(out);
  };

  if (!open) return null;

  const cropPxW = Math.round(cropRect.w * imgDims.w);
  const cropPxH = Math.round(cropRect.h * imgDims.h);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden text-slate-900">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div className="flex items-center gap-2 min-w-0">
            <Crop className="w-4 h-4 text-[#1E3A8A] shrink-0" />
            <h3 className="text-sm font-bold text-[#0B162C] truncate">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="বন্ধ করুন"
            className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Aspect Ratio + Rotate Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {aspects.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleAspectSelect(preset)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                    activeAspectId === preset.id
                      ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-[#1E3A8A]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRotationSteps((s) => s - 1)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold flex items-center gap-1"
                title="বামে ঘোরান"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                বামে
              </button>
              <button
                type="button"
                onClick={() => setRotationSteps((s) => s + 1)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold flex items-center gap-1"
                title="ডানে ঘোরান"
              >
                <RotateCw className="w-3.5 h-3.5" />
                ডানে
              </button>
            </div>
          </div>

          {/* Interactive Crop Canvas */}
          <div className="bg-slate-900/95 rounded-xl p-3 sm:p-4 flex items-center justify-center min-h-[260px] max-h-[44vh] overflow-hidden select-none">
            {loading || !rotatedDataUrl ? (
              <div className="text-xs text-slate-300">ছবি লোড হচ্ছে...</div>
            ) : (
              <div
                ref={boxRef}
                className="relative inline-block touch-none max-w-full max-h-[40vh]"
                style={{
                  aspectRatio: `${imgDims.w} / ${imgDims.h}`,
                  height: imgDims.h >= imgDims.w ? '38vh' : 'auto',
                  width: imgDims.w > imgDims.h ? 'min(100%, 560px)' : 'auto',
                }}
              >
                <img
                  src={rotatedDataUrl}
                  alt="Crop source"
                  draggable={false}
                  className="w-full h-full object-fill block rounded-sm pointer-events-none"
                />

                {/* Dimmed overlay outside crop box */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: 'rgba(15, 23, 42, 0.52)',
                    clipPath: `polygon(
                      0% 0%, 100% 0%, 100% 100%, 0% 100%,
                      0% ${cropRect.y * 100}%,
                      ${cropRect.x * 100}% ${cropRect.y * 100}%,
                      ${cropRect.x * 100}% ${(cropRect.y + cropRect.h) * 100}%,
                      ${(cropRect.x + cropRect.w) * 100}% ${(cropRect.y + cropRect.h) * 100}%,
                      ${(cropRect.x + cropRect.w) * 100}% ${cropRect.y * 100}%,
                      0% ${cropRect.y * 100}%
                    )`,
                  }}
                />

                {/* Active Draggable Crop Box */}
                <div
                  onPointerDown={(e) => handlePointerDown(e, 'move')}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className="absolute border-2 border-white shadow-[0_0_0_1px_rgba(30,58,138,0.8)] cursor-move"
                  style={{
                    left: `${cropRect.x * 100}%`,
                    top: `${cropRect.y * 100}%`,
                    width: `${cropRect.w * 100}%`,
                    height: `${cropRect.h * 100}%`,
                  }}
                >
                  {/* Subtle rule-of-thirds grid */}
                  <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 opacity-40">
                    {Array.from({ length: 9 }).map((_, i) => (
                      <div key={i} className="border border-white/50" />
                    ))}
                  </div>

                  {/* Corner resize handles */}
                  {(
                    [
                      ['tl', '-top-2 -left-2 cursor-nwse-resize'],
                      ['tr', '-top-2 -right-2 cursor-nesw-resize'],
                      ['bl', '-bottom-2 -left-2 cursor-nesw-resize'],
                      ['br', '-bottom-2 -right-2 cursor-nwse-resize'],
                    ] as Array<[HandleType, string]>
                  ).map(([hType, posClass]) => (
                    <div
                      key={hType}
                      onPointerDown={(e) => handlePointerDown(e, hType)}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                      className={`absolute ${posClass} w-4 h-4 rounded-full bg-[#1E3A8A] border-2 border-white shadow-md`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
            <span>বক্সটি ড্র্যাগ করে সরান এবং ৪ কোণার নীল বিন্দু টেনে সাইজ ছোট-বড় করুন।</span>
            <span className="font-mono-num font-semibold text-slate-700">
              ক্রপ এরিয়া: {cropPxW} × {cropPxH} px
            </span>
          </div>

          {/* Signature paper clean-up + Preview */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div className="flex-1 min-w-[200px] space-y-2">
              {mode === 'signature' && (
                <>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cleanPaperBg}
                      onChange={(e) => setCleanPaperBg(e.target.checked)}
                      className="rounded border-slate-300 accent-[#1E3A8A]"
                    />
                    <Sparkles className="w-3.5 h-3.5 text-[#1E3A8A]" />
                    সাদা কাগজ পরিষ্কার করুন (স্বাক্ষর গাঢ় দেখাবে)
                  </label>
                  {cleanPaperBg && (
                    <div className="flex items-center gap-2.5 pl-6">
                      <span className="text-[11px] text-slate-600 whitespace-nowrap">পরিষ্কারের মাত্রা</span>
                      <input
                        type="range"
                        min={130}
                        max={240}
                        value={paperThreshold}
                        onChange={(e) => setPaperThreshold(Number(e.target.value))}
                        className="flex-1 accent-[#1E3A8A]"
                      />
                      <span className="text-[11px] font-mono-num font-semibold w-8 text-right">
                        {paperThreshold}
                      </span>
                    </div>
                  )}
                </>
              )}
              {mode === 'photo' && (
                <p className="text-[11px] text-slate-600">
                  টিপস: মুখের দুপাশে ও মাথার উপরে সামান্য ফাঁকা রেখে ক্রপ করলে সিভিতে সুন্দর বসবে।
                </p>
              )}
            </div>

            {previewUrl && (
              <div className="flex items-center gap-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <span className="text-[11px] font-semibold text-slate-600">প্রিভিউ:</span>
                <div
                  className={`bg-white border border-slate-300 rounded overflow-hidden flex items-center justify-center ${
                    mode === 'photo' ? 'w-12 h-15' : 'w-32 h-11 p-1'
                  }`}
                >
                  <img
                    src={previewUrl}
                    alt="Cropped preview"
                    className={`w-full h-full ${mode === 'photo' ? 'object-cover' : 'object-contain'}`}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700"
          >
            বাতিল
          </button>
          <button
            type="button"
            disabled={loading || !rotatedDataUrl}
            onClick={handleApply}
            className="px-4 py-2 rounded-lg bg-[#1E3A8A] hover:bg-blue-900 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" />
            ক্রপ সেভ করুন
          </button>
        </div>
      </div>
    </div>
  );
};
