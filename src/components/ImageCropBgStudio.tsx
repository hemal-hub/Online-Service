import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  applyMagicEraseFloodFill,
  buildColorKeyBackgroundMask,
  buildSignatureAlphaMask,
  compositeForegroundWithBackground,
  computeCoverCropRect,
  hexToRgb,
  refineAiWithColorCleanup,
  removeSmallForegroundIslands,
  RgbColor,
  sampleBorderSeedColors,
} from '../utils/imageGeometry';
import {
  generatePhotoSheetPdfBytes,
  loadImageElement,
  renderPhotoSheetPageToPngDataUrl,
  runEnhancedAiPortraitSegmentation,
} from '../utils/bgRemovalEngine';
import {
  applyPhotoOrientation,
  clampPhotoCopies,
  clampPhotoMm,
  computePhotoSheetLayout,
  getPresetDimensions,
  getSheetDimensionsMm,
  PHOTO_PRINT_PRESETS,
  PhotoOrientation,
  PhotoSheetItem,
  PhotoSheetSettings,
} from '../utils/photoSheetLogic';
import {
  applyPhotoAdjustmentsRgba,
  createDefaultPhotoAdjustments,
  createZeroSelectiveColor,
  hasActivePhotoAdjustments,
  PHOTO_FILTER_PRESETS,
  PhotoAdjustments,
  SELECTIVE_COLOR_TARGETS,
  SelectiveColorTarget,
} from '../utils/photoAdjustments';
import { triggerBinaryDownload } from '../utils/pdfTools';
import { PhotoPrintSheet, PhotoPrintSheetData } from './PhotoPrintSheet';
import { SizeConverterModal } from './SizeConverterModal';
import {
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  Eraser,
  FilePlus2,
  Image as ImageIcon,
  Minus,
  Move,
  Pipette,
  Plus,
  Printer,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  Wand2,
  ZoomIn,
} from 'lucide-react';

interface ImageCropBgStudioProps {
  onStatusToast: (msg: string) => void;
  onError: (msg: string) => void;
  onPrintPhotoSheet?: (sheetData: PhotoPrintSheetData) => void;
}

type BgMode = 'keep' | 'ai-portrait' | 'color-key' | 'signature';
type FitMode = 'crop' | 'contain';
type BrushMode = 'off' | 'magic' | 'erase' | 'restore';

const BG_SWATCHES: Array<{ id: string; label: string; value: string; hex: string | null }> = [
  { id: 'white', label: 'সাদা', value: '#FFFFFF', hex: '#FFFFFF' },
  { id: 'sky', label: 'পাসপোর্ট নীল', value: '#4A90E2', hex: '#4A90E2' },
  { id: 'light-blue', label: 'হালকা নীল', value: '#BAE6FD', hex: '#BAE6FD' },
  { id: 'studio-blue', label: 'স্টুডিও নীল', value: '#1E3A8A', hex: '#1E3A8A' },
  { id: 'red', label: 'লাল', value: '#DC2626', hex: '#DC2626' },
  { id: 'transparent', label: 'স্বচ্ছ (PNG)', value: 'transparent', hex: null },
];

const WORK_MAX_DIM = 720;

export const ImageCropBgStudio: React.FC<ImageCropBgStudioProps> = ({
  onStatusToast,
  onError,
  onPrintPhotoSheet,
}) => {
  /* Source image */
  const [imgSrc, setImgSrc] = useState('');
  const [imgOrigBytes, setImgOrigBytes] = useState(0);
  const [imgOrigDims, setImgOrigDims] = useState({ w: 0, h: 0 });
  const [sourceFileName, setSourceFileName] = useState('');
  const sourceImgRef = useRef<HTMLImageElement | null>(null);

  /* Target dimensions & crop state (defaults to Passport 1.6×2 in = 480×600 px at 300 DPI) */
  const [photoOrientation, setPhotoOrientation] = useState<PhotoOrientation>('portrait');
  const [targetW, setTargetW] = useState(480);
  const [targetH, setTargetH] = useState(600);
  const [activePrintMm, setActivePrintMm] = useState<{ widthMm: number; heightMm: number }>({
    widthMm: 40.6,
    heightMm: 50.8,
  });
  const [activeSizeLabel, setActiveSizeLabel] = useState('পাসপোর্ট (1.6×2 ইঞ্চি)');
  const [sizeMenuOpen, setSizeMenuOpen] = useState(false);
  const [converterOpen, setConverterOpen] = useState(false);
  const [pendingCopies, setPendingCopies] = useState(8);
  const [fitMode, setFitMode] = useState<FitMode>('crop');
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);

  /* Photoshop-style Photo Adjustments */
  const [photoAdj, setPhotoAdj] = useState<PhotoAdjustments>(() => createDefaultPhotoAdjustments());
  const [editPanelOpen, setEditPanelOpen] = useState(true);
  const [selectiveTarget, setSelectiveTarget] = useState<SelectiveColorTarget>('skin');
  const sizeDropdownRef = useRef<HTMLDivElement | null>(null);
  const draggingCropRef = useRef<{
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  /* Background removal state */
  const [bgMode, setBgMode] = useState<BgMode>('keep');
  const [bgColorValue, setBgColorValue] = useState('#FFFFFF');
  const [customBgHex, setCustomBgHex] = useState('#3B82F6');
  const [aiCutoff, setAiCutoff] = useState(54); // 15..85
  const [cleanupStrength, setCleanupStrength] = useState(60); // 0..100 hybrid leftover patch stripping
  const [autoCleanIslands, setAutoCleanIslands] = useState(true);
  const [edgeShrink, setEdgeShrink] = useState(1); // 0..4 px
  const [colorTol, setColorTol] = useState(48); // 10..120
  const [colorFeather, setColorFeather] = useState(14); // 2..50
  const [removeIslands, setRemoveIslands] = useState(true);
  const [sigThreshold, setSigThreshold] = useState(185);
  const [defringe, setDefringe] = useState(true);
  const [extraSeeds, setExtraSeeds] = useState<RgbColor[]>([]);
  const [eyedropperActive, setEyedropperActive] = useState(false);

  /* Working-resolution cropped image & alpha matte (atomic buffer+dims to prevent stale ImageData mismatches) */
  const workBufRef = useRef<{ rgba: Uint8ClampedArray; w: number; h: number } | null>(null);
  const aiRawConfRef = useRef<{ data: Float32Array; w: number; h: number; modelUsed?: 'multiclass' | 'selfie' } | null>(null);
  const activeAlphaRef = useRef<{ data: Float32Array; w: number; h: number } | null>(null);
  const manualDeltaRef = useRef<{ data: Float32Array; w: number; h: number } | null>(null); // NaN = untouched, 0 = erased, 1 = restored
  const undoStackRef = useRef<Float32Array[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const [matteVersion, setMatteVersion] = useState(0);
  const [workVersion, setWorkVersion] = useState(0);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState('');

  /* Manual touch-up brush & one-click magic eraser */
  const [brushMode, setBrushMode] = useState<BrushMode>('off');
  const [brushSize, setBrushSize] = useState(18);
  const [magicTol, setMagicTol] = useState(38);
  const brushingRef = useRef(false);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  /* Output format & compression */
  const [imgQuality, setImgQuality] = useState(88);
  const [imgMime, setImgMime] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [outputUrl, setOutputUrl] = useState('');
  const [outputBytes, setOutputBytes] = useState(0);

  /* A4 Photo Print Sheet Queue */
  const [sheetItems, setSheetItems] = useState<PhotoSheetItem[]>([]);
  const [sheetSettings, setSheetSettings] = useState<PhotoSheetSettings>({
    marginMm: 8,
    gapMm: 3,
    showBorder: true,
    showCutGuides: true,
    titleText: '',
    sheetOrientation: 'portrait',
  });
  const [sheetBusy, setSheetBusy] = useState(false);

  const safeTargetW = Math.max(16, Math.min(4000, Math.round(targetW || 300)));
  const safeTargetH = Math.max(16, Math.min(4000, Math.round(targetH || 300)));
  const targetRatio = safeTargetW / safeTargetH;

  const activeBgRgb: RgbColor | null =
    bgColorValue === 'transparent'
      ? null
      : bgColorValue === 'custom'
        ? hexToRgb(customBgHex) || { r: 255, g: 255, b: 255 }
        : hexToRgb(bgColorValue) || { r: 255, g: 255, b: 255 };

  const effectiveMime =
    bgMode !== 'keep' && bgColorValue === 'transparent' && imgMime === 'image/jpeg'
      ? 'image/png'
      : imgMime;

  /* ---------- Load Source Image ---------- */
  const handleSelectImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    onError('');
    setAiNotice('');
    setImgOrigBytes(file.size);
    setSourceFileName(file.name.replace(/\.[^.]+$/, ''));
    const reader = new FileReader();
    reader.onload = async () => {
      const url = typeof reader.result === 'string' ? reader.result : '';
      if (!url) return;
      try {
        const img = await loadImageElement(url);
        sourceImgRef.current = img;
        setImgSrc(url);
        setImgOrigDims({ w: img.width, h: img.height });
        setZoom(1);
        setPanX(0);
        setPanY(0);
        setExtraSeeds([]);
        aiRawConfRef.current = null;
        manualDeltaRef.current = null;
        activeAlphaRef.current = null;
        workBufRef.current = null;
        setBrushMode('off');
        setOutputUrl('');
        setOutputBytes(0);
        setWorkVersion((v) => v + 1);
        setMatteVersion((v) => v + 1);
      } catch {
        onError('ছবিটি পড়তে সমস্যা হয়েছে। সঠিক JPG/PNG/WEBP ছবি দিন।');
      }
    };
    reader.readAsDataURL(file);
  };

  /* ---------- Build Cropped Working Buffer whenever crop/target changes ---------- */
  const buildCroppedWorkingBuffer = useCallback(() => {
    const img = sourceImgRef.current;
    if (!img) return;
    const scale = Math.min(1, WORK_MAX_DIM / Math.max(safeTargetW, safeTargetH));
    const ww = Math.max(48, Math.round(safeTargetW * scale));
    const wh = Math.max(48, Math.round(safeTargetH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = ww;
    canvas.height = wh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fillBg = activeBgRgb ? `rgb(${activeBgRgb.r},${activeBgRgb.g},${activeBgRgb.b})` : '#FFFFFF';
    ctx.fillStyle = fillBg;
    ctx.fillRect(0, 0, ww, wh);

    if (fitMode === 'crop') {
      const rect = computeCoverCropRect(img.width, img.height, safeTargetW, safeTargetH, zoom, panX, panY);
      ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, ww, wh);
    } else {
      const fitScale = Math.min(ww / img.width, wh / img.height);
      const dw = img.width * fitScale;
      const dh = img.height * fitScale;
      const dx = (ww - dw) / 2;
      const dy = (wh - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    }

    const data = ctx.getImageData(0, 0, ww, wh).data;
    const rgbaCopy = new Uint8ClampedArray(data);
    workBufRef.current = { rgba: rgbaCopy, w: ww, h: wh };

    // Reset cached AI & manual mask if cropped dimensions/content changed
    if (
      !manualDeltaRef.current ||
      manualDeltaRef.current.w !== ww ||
      manualDeltaRef.current.h !== wh ||
      manualDeltaRef.current.data.length !== ww * wh
    ) {
      const blank = new Float32Array(ww * wh);
      blank.fill(NaN);
      manualDeltaRef.current = { data: blank, w: ww, h: wh };
    } else {
      manualDeltaRef.current.data.fill(NaN);
    }
    aiRawConfRef.current = null;
    activeAlphaRef.current = null;
    undoStackRef.current = [];
    setUndoCount(0);
    setWorkVersion((v) => v + 1);
  }, [activeBgRgb?.r, activeBgRgb?.g, activeBgRgb?.b, fitMode, panX, panY, safeTargetH, safeTargetW, zoom]);

  // Rebuild working buffer on crop/source changes
  useEffect(() => {
    if (!imgSrc) return;
    buildCroppedWorkingBuffer();
    setMatteVersion((v) => v + 1);
  }, [imgSrc, safeTargetW, safeTargetH, fitMode, zoom, panX, panY, buildCroppedWorkingBuffer]);

  // Close Size dropdown when clicking outside
  useEffect(() => {
    if (!sizeMenuOpen) return;
    const handleOutside = (ev: MouseEvent) => {
      if (sizeDropdownRef.current && !sizeDropdownRef.current.contains(ev.target as Node)) {
        setSizeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [sizeMenuOpen]);

  /* ---------- Compute Active Alpha Matte ---------- */
  const recomputeMatte = useCallback(
    async (runFreshAi = false) => {
      const buf = workBufRef.current;
      if (!buf || buf.w <= 0 || buf.h <= 0 || buf.rgba.length !== buf.w * buf.h * 4) return;
      const { rgba, w, h } = buf;

      if (bgMode === 'keep') {
        const solid = new Float32Array(w * h);
        solid.fill(1);
        activeAlphaRef.current = { data: solid, w, h };
        setMatteVersion((v) => v + 1);
        return;
      }

      if (bgMode === 'signature') {
        const mask = buildSignatureAlphaMask(rgba, w, h, sigThreshold);
        activeAlphaRef.current = { data: mask, w, h };
        setMatteVersion((v) => v + 1);
        return;
      }

      if (bgMode === 'color-key') {
        const borderSeeds = sampleBorderSeedColors(rgba, w, h);
        const allSeeds = [...extraSeeds, ...borderSeeds];
        const rawMask = buildColorKeyBackgroundMask(
          rgba,
          w,
          h,
          allSeeds,
          colorTol,
          colorFeather,
          removeIslands,
          edgeShrink
        );
        const cleanedMask = removeIslands
          ? removeSmallForegroundIslands(rawMask, w, h, 0.008)
          : rawMask;
        activeAlphaRef.current = { data: cleanedMask, w, h };
        setMatteVersion((v) => v + 1);
        return;
      }

      // bgMode === 'ai-portrait' (Hybrid Multiclass AI + Color-Guided Cleanup)
      const rawConfEntry = aiRawConfRef.current;
      let rawConf =
        rawConfEntry &&
        rawConfEntry.w === w &&
        rawConfEntry.h === h &&
        rawConfEntry.data.length === w * h
          ? rawConfEntry.data
          : null;

      if (!rawConf || runFreshAi) {
        setAiLoading(true);
        setAiNotice('উন্নত AI Multiclass মডেল দিয়ে ব্যাকগ্রাউন্ড আলাদা করা হচ্ছে...');
        let modelUsed: 'multiclass' | 'selfie' = 'multiclass';
        try {
          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = w;
          tempCanvas.height = h;
          const tCtx = tempCanvas.getContext('2d');
          if (tCtx && rgba.length === w * h * 4) {
            tCtx.putImageData(new ImageData(new Uint8ClampedArray(rgba), w, h), 0, 0);
            const seg = await runEnhancedAiPortraitSegmentation(tempCanvas, w, h);
            if (seg) {
              rawConf = seg.confidence;
              modelUsed = seg.modelUsed;
            }
          }
        } catch {
          rawConf = null;
        } finally {
          setAiLoading(false);
        }

        // Discard stale async AI results if user resized/cropped/re-uploaded while waiting
        if (workBufRef.current !== buf) return;

        if (rawConf && rawConf.length === w * h) {
          aiRawConfRef.current = { data: rawConf, w, h, modelUsed };
          setAiNotice(
            modelUsed === 'multiclass'
              ? 'উন্নত AI Multiclass + স্মার্ট কালার ক্লিনআপ সম্পন্ন! কোনো অংশ বাকি থাকলে “ম্যাজিক মুছুন” দিয়ে এক ক্লিকেই পরিষ্কার করুন।'
              : 'AI পোর্ট্রেট + স্মার্ট কালার ক্লিনআপ সম্পন্ন! কোনো অংশ বাকি থাকলে “ম্যাজিক মুছুন” বা ব্রাশ ব্যবহার করুন।'
          );
        } else {
          // Seamless fallback to stronger perceptual color removal when offline / non-human
          const borderSeeds = sampleBorderSeedColors(rgba, w, h);
          const allSeeds = [...extraSeeds, ...borderSeeds];
          const rawFallback = buildColorKeyBackgroundMask(
            rgba,
            w,
            h,
            allSeeds,
            colorTol,
            colorFeather,
            removeIslands,
            edgeShrink
          );
          const fallback = removeIslands
            ? removeSmallForegroundIslands(rawFallback, w, h, 0.008)
            : rawFallback;
          activeAlphaRef.current = { data: fallback, w, h };
          setAiNotice(
            'AI মডেল লোড হয়নি (অফলাইন/অন্য ছবি) — স্মার্ট কালার ক্লিনআপে ব্যাকগ্রাউন্ড পরিষ্কার করা হয়েছে। বাকি দাগ “ম্যাজিক মুছুন” দিয়ে এক ক্লিকে মুছুন।'
          );
          setMatteVersion((v) => v + 1);
          return;
        }
      }

      const refined = refineAiWithColorCleanup(rawConf, rgba, w, h, {
        cutoff: aiCutoff / 100,
        softness: 0.11,
        shrinkPx: edgeShrink,
        cleanupStrength,
        removeIslands: autoCleanIslands,
      });
      activeAlphaRef.current = { data: refined, w, h };
      setMatteVersion((v) => v + 1);
    },
    [
      aiCutoff,
      autoCleanIslands,
      bgMode,
      cleanupStrength,
      colorFeather,
      colorTol,
      edgeShrink,
      extraSeeds,
      removeIslands,
      sigThreshold,
    ]
  );

  // Trigger matte recomputation when background controls or working buffer change
  useEffect(() => {
    const buf = workBufRef.current;
    if (!imgSrc || !buf || buf.w === 0) return;
    if (bgMode === 'ai-portrait' && (!aiRawConfRef.current || aiRawConfRef.current.w !== buf.w || aiRawConfRef.current.h !== buf.h)) {
      const timer = window.setTimeout(() => {
        void recomputeMatte(false);
      }, 150);
      return () => window.clearTimeout(timer);
    }
    void recomputeMatte(false);
  }, [
    imgSrc,
    workVersion,
    bgMode,
    aiCutoff,
    cleanupStrength,
    autoCleanIslands,
    edgeShrink,
    colorTol,
    colorFeather,
    removeIslands,
    sigThreshold,
    extraSeeds,
    recomputeMatte,
  ]);

  /* ---------- Render Composite Preview Canvas + Export Output ---------- */
  useEffect(() => {
    const buf = workBufRef.current;
    const canvas = previewCanvasRef.current;
    if (!buf || !canvas || buf.w <= 0 || buf.h <= 0 || buf.rgba.length !== buf.w * buf.h * 4) return;

    const { rgba, w, h } = buf;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const baseEntry = activeAlphaRef.current;
    const baseAlpha =
      baseEntry && baseEntry.w === w && baseEntry.h === h && baseEntry.data.length === w * h
        ? baseEntry.data
        : null;
    const manualEntry = manualDeltaRef.current;
    const manual =
      manualEntry && manualEntry.w === w && manualEntry.h === h && manualEntry.data.length === w * h
        ? manualEntry.data
        : null;

    const mergedAlpha = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      if (bgMode === 'keep') {
        mergedAlpha[i] = 1;
      } else if (manual && !Number.isNaN(manual[i])) {
        mergedAlpha[i] = manual[i];
      } else if (baseAlpha) {
        mergedAlpha[i] = baseAlpha[i];
      } else {
        mergedAlpha[i] = 1;
      }
    }

    const composited =
      bgMode === 'keep'
        ? rgba
        : compositeForegroundWithBackground(
            rgba,
            mergedAlpha,
            w,
            h,
            activeBgRgb,
            defringe && bgMode !== 'signature'
          );

    if (composited.length !== w * h * 4) return;

    const finalPixels = hasActivePhotoAdjustments(photoAdj)
      ? applyPhotoAdjustmentsRgba(composited, w, h, photoAdj)
      : composited;

    ctx.clearRect(0, 0, w, h);
    ctx.putImageData(new ImageData(new Uint8ClampedArray(finalPixels), w, h), 0, 0);

    // Update live final sized output URL & KB size
    const outCanvas = document.createElement('canvas');
    outCanvas.width = safeTargetW;
    outCanvas.height = safeTargetH;
    const oCtx = outCanvas.getContext('2d');
    if (oCtx) {
      if (effectiveMime === 'image/jpeg') {
        oCtx.fillStyle = activeBgRgb
          ? `rgb(${activeBgRgb.r},${activeBgRgb.g},${activeBgRgb.b})`
          : '#FFFFFF';
        oCtx.fillRect(0, 0, safeTargetW, safeTargetH);
      }
      oCtx.imageSmoothingEnabled = true;
      oCtx.imageSmoothingQuality = 'high';
      oCtx.drawImage(canvas, 0, 0, safeTargetW, safeTargetH);
      const dataUrl = outCanvas.toDataURL(effectiveMime, imgQuality / 100);
      const bytes = Math.round(((dataUrl.split(',')[1] || '').length * 3) / 4);
      setOutputUrl(dataUrl);
      setOutputBytes(bytes);
    }
  }, [
    matteVersion,
    workVersion,
    bgMode,
    activeBgRgb?.r,
    activeBgRgb?.g,
    activeBgRgb?.b,
    defringe,
    photoAdj,
    safeTargetW,
    safeTargetH,
    effectiveMime,
    imgQuality,
  ]);

  /* ---------- Interactive Crop Drag ---------- */
  const handleCropPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!imgSrc || fitMode !== 'crop') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingCropRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origPanX: panX,
      origPanY: panY,
    };
  };

  const handleCropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = draggingCropRef.current;
    if (!drag) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - drag.startX) / Math.max(1, rect.width);
    const dy = (e.clientY - drag.startY) / Math.max(1, rect.height);
    // Moving mouse right pulls image right → shifts crop window left
    setPanX(Math.max(-1, Math.min(1, drag.origPanX - dx * 2.2)));
    setPanY(Math.max(-1, Math.min(1, drag.origPanY - dy * 2.2)));
  };

  const handleCropPointerUp = () => {
    draggingCropRef.current = null;
  };

  /* ---------- Manual Touch-Up Brush, Magic Patch Eraser & Eyedropper ---------- */
  const pushUndoSnapshot = () => {
    const manual = manualDeltaRef.current?.data;
    if (!manual) return;
    undoStackRef.current.push(new Float32Array(manual));
    if (undoStackRef.current.length > 15) undoStackRef.current.shift();
    setUndoCount(undoStackRef.current.length);
  };

  const handleUndoManual = () => {
    const manualEntry = manualDeltaRef.current;
    const prev = undoStackRef.current.pop();
    if (!manualEntry || !prev || prev.length !== manualEntry.data.length) return;
    manualEntry.data.set(prev);
    setUndoCount(undoStackRef.current.length);
    setMatteVersion((v) => v + 1);
  };

  const paintBrushAt = (clientX: number, clientY: number, isStart = false) => {
    const canvas = previewCanvasRef.current;
    const buf = workBufRef.current;
    const manualEntry = manualDeltaRef.current;
    if (!canvas || !buf || !manualEntry || manualEntry.w !== buf.w || manualEntry.h !== buf.h) return;
    const { rgba, w, h } = buf;
    const manual = manualEntry.data;

    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * w;
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * h;

    if (eyedropperActive) {
      const ix = Math.max(0, Math.min(w - 1, Math.round(x)));
      const iy = Math.max(0, Math.min(h - 1, Math.round(y)));
      const p4 = (iy * w + ix) * 4;
      setExtraSeeds((prev) => [
        { r: rgba[p4], g: rgba[p4 + 1], b: rgba[p4 + 2] },
        ...prev.slice(0, 7),
      ]);
      setEyedropperActive(false);
      if (bgMode === 'keep' || bgMode === 'ai-portrait') {
        setBgMode('color-key');
      }
      onStatusToast('ব্যাকগ্রাউন্ডের রং সিলেক্ট হয়েছে ও পরিষ্কার করা হচ্ছে।');
      return;
    }

    if (brushMode === 'magic' && isStart) {
      pushUndoSnapshot();
      const erasedCount = applyMagicEraseFloodFill(manual, rgba, w, h, x, y, magicTol);
      setMatteVersion((v) => v + 1);
      if (erasedCount > 0) {
        onStatusToast('অবশিষ্ট ব্যাকগ্রাউন্ড অংশ পরিষ্কার করা হয়েছে। (আনডু করতে ↩ বাটনে ক্লিক করুন)');
      }
      return;
    }

    if (brushMode === 'off' || brushMode === 'magic') return;
    if (isStart) pushUndoSnapshot();
    const radius = Math.max(3, (brushSize / 2) * (w / Math.max(1, rect.width)));
    const val = brushMode === 'erase' ? 0 : 1;
    const r2 = radius * radius;
    const minX = Math.max(0, Math.floor(x - radius));
    const maxX = Math.min(w - 1, Math.ceil(x + radius));
    const minY = Math.max(0, Math.floor(y - radius));
    const maxY = Math.min(h - 1, Math.ceil(y + radius));

    for (let py = minY; py <= maxY; py++) {
      const dy = py - y;
      for (let px = minX; px <= maxX; px++) {
        const dx = px - x;
        if (dx * dx + dy * dy <= r2) {
          manual[py * w + px] = val;
        }
      }
    }
    setMatteVersion((v) => v + 1);
  };

  const handleDownload = () => {
    if (!outputUrl) {
      onError('প্রথমে একটি ছবি আপলোড করুন।');
      return;
    }
    const ext =
      effectiveMime === 'image/png' ? 'png' : effectiveMime === 'image/webp' ? 'webp' : 'jpg';
    const a = document.createElement('a');
    a.href = outputUrl;
    a.download = `hemal_${safeTargetW}x${safeTargetH}_${bgMode === 'keep' ? 'crop' : 'bg'}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onStatusToast(`ছবি (${safeTargetW}×${safeTargetH}) সফলভাবে ডাউনলোড হয়েছে।`);
  };

  /* ---------- Switch Photo Orientation (Portrait / Landscape) ---------- */
  const handleChangePhotoOrientation = (nextOrientation: PhotoOrientation) => {
    setPhotoOrientation(nextOrientation);
    const nextPx = applyPhotoOrientation(safeTargetW, safeTargetH, nextOrientation);
    const nextMm = applyPhotoOrientation(activePrintMm.widthMm, activePrintMm.heightMm, nextOrientation);
    setTargetW(nextPx.width);
    setTargetH(nextPx.height);
    setActivePrintMm({ widthMm: nextMm.width, heightMm: nextMm.height });
    setZoom(1);
    setPanX(0);
    setPanY(0);
  };

  /* ---------- Add Current Processed Image to A4 Photo Print Sheet ---------- */
  const handleAddToPage = () => {
    if (!outputUrl) {
      onError('প্রথমে একটি ছবি আপলোড করে ক্রপ বা প্রস্তুত করুন।');
      return;
    }
    const copies = clampPhotoCopies(pendingCopies);
    const isFullA4 =
      (Math.round(activePrintMm.widthMm) === 210 && Math.round(activePrintMm.heightMm) === 297) ||
      (Math.round(activePrintMm.widthMm) === 297 && Math.round(activePrintMm.heightMm) === 210);
    const targetSheetOrientation: PhotoOrientation = isFullA4
      ? activePrintMm.widthMm > activePrintMm.heightMm
        ? 'landscape'
        : 'portrait'
      : sheetSettings.sheetOrientation === 'landscape'
        ? 'landscape'
        : 'portrait';

    const { pageWidthMm, pageHeightMm } = getSheetDimensionsMm({
      sheetOrientation: targetSheetOrientation,
    });
    if (isFullA4) {
      setSheetSettings((prev) => ({
        ...prev,
        marginMm: 0,
        gapMm: 0,
        sheetOrientation: targetSheetOrientation,
      }));
    }

    const widthMm = clampPhotoMm(activePrintMm.widthMm, 45, pageWidthMm);
    const heightMm = clampPhotoMm(activePrintMm.heightMm, 55, pageHeightMm);
    const newItem: PhotoSheetItem = {
      id: `ph_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      dataUrl: outputUrl,
      label: sourceFileName || `ছবি ${sheetItems.length + 1}`,
      widthMm,
      heightMm,
      copies,
    };
    setSheetItems((prev) => [...prev, newItem]);
    onStatusToast(
      `“${newItem.label}” (${widthMm}×${heightMm} মিমি) × ${copies} কপি A4 পাতায় যোগ হয়েছে।`
    );
  };

  const handleUpdateSheetItem = (id: string, patch: Partial<PhotoSheetItem>) => {
    setSheetItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleDuplicateSheetItem = (item: PhotoSheetItem) => {
    setSheetItems((prev) => [
      ...prev,
      { ...item, id: `ph_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, label: `${item.label} (কপি)` },
    ]);
  };

  const handleRemoveSheetItem = (id: string) => {
    setSheetItems((prev) => prev.filter((item) => item.id !== id));
  };

  const sheetData: PhotoPrintSheetData = {
    items: sheetItems,
    settings: sheetSettings,
  };
  const sheetLayout = computePhotoSheetLayout(sheetItems, sheetSettings);

  const handlePrintSheet = () => {
    if (sheetLayout.totalPhotos === 0) {
      onError('প্রিন্ট করার আগে “Add to Page” দিয়ে অন্তত একটি ছবি যোগ করুন।');
      return;
    }
    onPrintPhotoSheet?.(sheetData);
  };

  const handleDownloadSheetPdf = async () => {
    if (sheetLayout.totalPhotos === 0) {
      onError('PDF তৈরির আগে “Add to Page” দিয়ে অন্তত একটি ছবি যোগ করুন।');
      return;
    }
    setSheetBusy(true);
    try {
      const pdfBytes = await generatePhotoSheetPdfBytes(sheetItems, sheetSettings);
      triggerBinaryDownload(pdfBytes, `A4_Photo_Sheet_${Date.now()}.pdf`, 'application/pdf');
      onStatusToast(`A4 ফটো শীট PDF (${sheetLayout.pageCount} পাতা) ডাউনলোড হয়েছে।`);
    } catch {
      onError('A4 PDF তৈরি করতে সমস্যা হয়েছে।');
    } finally {
      setSheetBusy(false);
    }
  };

  const handleDownloadSheetPng = async () => {
    if (sheetLayout.pages.length === 0) {
      onError('PNG তৈরির আগে “Add to Page” দিয়ে অন্তত একটি ছবি যোগ করুন।');
      return;
    }
    setSheetBusy(true);
    try {
      for (let i = 0; i < sheetLayout.pages.length; i++) {
        const pngUrl = await renderPhotoSheetPageToPngDataUrl(sheetLayout.pages[i], sheetSettings, 250);
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `A4_Photo_Sheet_Page_${i + 1}_${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
      onStatusToast(`A4 ফটো শীট PNG (${sheetLayout.pageCount} পাতা) ডাউনলোড হয়েছে।`);
    } catch {
      onError('PNG তৈরি করতে সমস্যা হয়েছে।');
    } finally {
      setSheetBusy(false);
    }
  };

  // Compute CSS preview object position & size inside the interactive crop box
  const cropRect =
    imgSrc && imgOrigDims.w > 0
      ? computeCoverCropRect(imgOrigDims.w, imgOrigDims.h, safeTargetW, safeTargetH, zoom, panX, panY)
      : null;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Column: Controls */}
      <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5 text-xs">
        {/* Compact sticky live preview strip for mobile/tablet stacked view */}
        {imgSrc && outputUrl && (
          <div className="xl:hidden sticky top-14 sm:top-16 z-20 -mx-5 -mt-5 mb-2 px-4 py-2.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 rounded-t-xl flex items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-11 h-14 rounded-md border border-slate-300 dark:border-slate-600 overflow-hidden shrink-0 flex items-center justify-center"
                style={{
                  backgroundImage:
                    'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
                  backgroundSize: '10px 10px',
                  backgroundPosition: '0 0, 0 5px, 5px -5px, -5px 0',
                }}
              >
                <img
                  src={outputUrl}
                  alt="লাইভ প্রিভিউ"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-[#0B162C] dark:text-white text-[11px] flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  লাইভ প্রিভিউ ({safeTargetW}×{safeTargetH})
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono-num">
                  {outputBytes > 0 ? `${(outputBytes / 1024).toFixed(1)} KB` : 'প্রসেস হচ্ছে...'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                document.getElementById('photo-live-preview-panel')?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[#1E3A8A] text-white text-[10px] font-semibold shrink-0 hover:bg-blue-900 transition-colors"
            >
              বড় প্রিভিউ
            </button>
          </div>
        )}

        <div>
          <h3 className="text-sm font-bold text-[#0B162C] dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
            ছবি এডিট ও প্রিন্ট স্টুডিও
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            ডিফল্ট পাসপোর্ট সাইজ (1.6×2 ইঞ্চি) — ক্রপ, ব্যাকগ্রাউন্ড চেঞ্জ, সাইজ কনভার্টার এবং ফটোশপ কালার এডিটিং এক জায়গায়।
          </p>
        </div>

        {/* Upload */}
        <label className="flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#1E3A8A] cursor-pointer font-semibold text-slate-700 dark:text-slate-200 transition-colors">
          <Upload className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
          <span>{imgSrc ? 'অন্য ছবি আপলোড করুন' : 'ছবি আপলোড করুন (JPG / PNG / WEBP)'}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleSelectImage}
            className="sr-only"
          />
        </label>

        {/* Compact Action Buttons: Size Dropdown + Size Converter */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Size Button (Dropdown holding ALL presets + Portrait/Landscape) */}
            <div ref={sizeDropdownRef} className="relative flex-1 min-w-[165px]">
              <button
                type="button"
                onClick={() => setSizeMenuOpen((o) => !o)}
                aria-expanded={sizeMenuOpen}
                className="w-full px-3 py-2.5 rounded-lg border border-[#1E3A8A] bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100/80 text-[#1E3A8A] dark:text-blue-200 font-bold text-xs flex items-center justify-between gap-2 transition-colors"
              >
                <span className="truncate">
                  Size: <span className="font-semibold">{activeSizeLabel}</span>
                </span>
                <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${sizeMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {sizeMenuOpen && (
                <div className="absolute left-0 right-0 mt-1.5 z-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      সকল সাইজ অপশন
                    </span>
                    <div
                      className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-800"
                      role="group"
                      aria-label="ছবির দিক (Portrait বা Landscape)"
                    >
                      <button
                        type="button"
                        onClick={() => handleChangePhotoOrientation('portrait')}
                        className={`px-2 py-1 text-[10px] font-semibold flex items-center gap-1 transition-colors ${
                          photoOrientation === 'portrait'
                            ? 'bg-[#1E3A8A] text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        <RectangleVertical className="w-3 h-3" />
                        পোর্ট্রেট
                      </button>
                      <button
                        type="button"
                        onClick={() => handleChangePhotoOrientation('landscape')}
                        className={`px-2 py-1 text-[10px] font-semibold flex items-center gap-1 border-l border-slate-300 dark:border-slate-700 transition-colors ${
                          photoOrientation === 'landscape'
                            ? 'bg-[#1E3A8A] text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        <RectangleHorizontal className="w-3 h-3" />
                        ল্যান্ডস্কেপ
                      </button>
                    </div>
                  </div>

                  <div className="max-h-[430px] overflow-y-auto space-y-1 pr-0.5">
                    {PHOTO_PRINT_PRESETS.map((p) => {
                      const oriented = getPresetDimensions(p, photoOrientation);
                      const active = safeTargetW === oriented.w && safeTargetH === oriented.h;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            const useNaturalWide = p.id === 'signature';
                            const targetOrient: PhotoOrientation = useNaturalWide
                              ? photoOrientation === 'portrait'
                                ? 'landscape'
                                : photoOrientation
                              : photoOrientation;
                            const dims = getPresetDimensions(p, targetOrient);
                            if (useNaturalWide) setPhotoOrientation(targetOrient);
                            setTargetW(dims.w);
                            setTargetH(dims.h);
                            setActivePrintMm({ widthMm: dims.widthMm, heightMm: dims.heightMm });
                            setActiveSizeLabel(p.label);
                            setPendingCopies(p.defaultCopies);
                            setZoom(1);
                            setPanX(0);
                            setPanY(0);
                            if (p.id === 'signature') {
                              setBgMode('signature');
                              setBgColorValue('#FFFFFF');
                            }
                            setSizeMenuOpen(false);
                          }}
                          className={`w-full px-2.5 py-2 rounded-lg text-left text-[11px] font-semibold flex items-center justify-between gap-2 transition-colors ${
                            active
                              ? 'bg-[#1E3A8A] text-white'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <span className="truncate">{p.label}</span>
                          <span className={`font-mono-num text-[10px] shrink-0 ${active ? 'text-blue-100' : 'text-slate-400'}`}>
                            {oriented.w}×{oriented.h}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Size Converter Button */}
            <button
              type="button"
              onClick={() => setConverterOpen(true)}
              className="px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#1E3A8A] hover:text-[#1E3A8A] text-slate-800 dark:text-slate-100 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Ruler className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-blue-400" />
              Size Converter
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-slate-500 dark:text-slate-400 font-mono-num">
            <span>
              বর্তমান সাইজ: {safeTargetW}×{safeTargetH} px · {activePrintMm.widthMm}×{activePrintMm.heightMm} মিমি
            </span>
            <span>{photoOrientation === 'landscape' ? 'Landscape' : 'Portrait'}</span>
          </div>
        </div>

        {/* Custom Size + Fit Mode */}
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
              onChange={(e) => {
                const nw = Number(e.target.value);
                setTargetW(nw);
                if (nw > 0 && targetH > 0) {
                  setPhotoOrientation(nw > targetH ? 'landscape' : 'portrait');
                  setActivePrintMm((prev) => ({
                    widthMm: Math.max(10, Math.min(297, Math.round((prev.heightMm * (nw / targetH)) * 10) / 10)),
                    heightMm: prev.heightMm,
                  }));
                }
              }}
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
              onChange={(e) => {
                const nh = Number(e.target.value);
                setTargetH(nh);
                if (targetW > 0 && nh > 0) {
                  setPhotoOrientation(targetW > nh ? 'landscape' : 'portrait');
                  setActivePrintMm((prev) => ({
                    widthMm: prev.widthMm,
                    heightMm: Math.max(10, Math.min(297, Math.round((prev.widthMm * (nh / targetW)) * 10) / 10)),
                  }));
                }
              }}
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 font-mono-num"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setFitMode('crop')}
            className={`py-2 px-3 rounded-lg border font-semibold text-[11px] transition-colors ${
              fitMode === 'crop'
                ? 'bg-blue-50 dark:bg-blue-950/60 border-[#1E3A8A] text-[#1E3A8A] dark:text-blue-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            ক্রপ করে বসান (No Stretch)
          </button>
          <button
            type="button"
            onClick={() => setFitMode('contain')}
            className={`py-2 px-3 rounded-lg border font-semibold text-[11px] transition-colors ${
              fitMode === 'contain'
                ? 'bg-blue-50 dark:bg-blue-950/60 border-[#1E3A8A] text-[#1E3A8A] dark:text-blue-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            সম্পূর্ণ ছবি ফিট (With BG)
          </button>
        </div>

        {/* Background Change Controls */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#0B162C] dark:text-white flex items-center gap-1.5">
              <Wand2 className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
              ব্যাকগ্রাউন্ড পরিবর্তন (BG Remover)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'keep', label: 'আসল রাখুন' },
                { id: 'ai-portrait', label: 'AI পোর্ট্রেট (মানুষ)' },
                { id: 'color-key', label: 'রং ভিত্তিক (যেকোনো)' },
                { id: 'signature', label: 'স্বাক্ষর ক্লিনার' },
              ] as Array<{ id: BgMode; label: string }>
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setBgMode(m.id);
                  if (m.id === 'ai-portrait') {
                    aiRawConfRef.current = null;
                  }
                }}
                className={`py-2 px-2.5 rounded-lg border font-semibold text-[11px] transition-colors ${
                  bgMode === m.id
                    ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#1E3A8A]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {bgMode !== 'keep' && (
            <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              {/* Background Color Swatches */}
              <div className="space-y-1.5">
                <div className="font-semibold text-slate-700 dark:text-slate-200">
                  নতুন ব্যাকগ্রাউন্ড রং:
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {BG_SWATCHES.map((sw) => {
                    const selected = bgColorValue === sw.value;
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => setBgColorValue(sw.value)}
                        title={sw.label}
                        className={`px-2 py-1 rounded-md border text-[11px] font-semibold flex items-center gap-1.5 transition-all ${
                          selected
                            ? 'border-[#1E3A8A] ring-2 ring-[#1E3A8A]/25 bg-white dark:bg-slate-900'
                            : 'border-slate-300 dark:border-slate-600 bg-white/70 dark:bg-slate-900/50'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-sm border border-slate-300 inline-block"
                          style={
                            sw.hex
                              ? { backgroundColor: sw.hex }
                              : {
                                  backgroundImage:
                                    'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)',
                                  backgroundSize: '8px 8px',
                                  backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
                                }
                          }
                        />
                        <span>{sw.label}</span>
                      </button>
                    );
                  })}

                  <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 cursor-pointer text-[11px] font-semibold">
                    <input
                      type="color"
                      value={customBgHex}
                      onChange={(e) => {
                        setCustomBgHex(e.target.value);
                        setBgColorValue('custom');
                      }}
                      className="w-4 h-4 p-0 border-0 rounded cursor-pointer"
                    />
                    কাস্টম
                  </label>
                </div>
              </div>

              {/* Hybrid AI Portrait Fine-Tune */}
              {bgMode === 'ai-portrait' && (
                <div className="space-y-2.5">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="font-semibold text-slate-600 dark:text-slate-300">
                        বাকি ব্যাকগ্রাউন্ড ক্লিনআপ (শক্তি)
                      </span>
                      <span className="font-mono-num font-bold text-[#1E3A8A] dark:text-blue-400">
                        {cleanupStrength}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={cleanupStrength}
                      onChange={(e) => setCleanupStrength(Number(e.target.value))}
                      className="w-full accent-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="font-semibold text-slate-600 dark:text-slate-300">
                        মাস্ক সংবেদনশীলতা (Cutoff)
                      </span>
                      <span className="font-mono-num">{aiCutoff}%</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={85}
                      value={aiCutoff}
                      onChange={(e) => setAiCutoff(Number(e.target.value))}
                      className="w-full accent-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="font-semibold text-slate-600 dark:text-slate-300">
                        এজ ট্রিম (Halo মুছে ফেলা)
                      </span>
                      <span className="font-mono-num">{edgeShrink} px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={4}
                      value={edgeShrink}
                      onChange={(e) => setEdgeShrink(Number(e.target.value))}
                      className="w-full accent-[#1E3A8A]"
                    />
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoCleanIslands}
                      onChange={(e) => setAutoCleanIslands(e.target.checked)}
                      className="accent-[#1E3A8A]"
                    />
                    বিচ্ছিন্ন ছোট দাগ/প্যাচ অটো মুছুন
                  </label>
                  <button
                    type="button"
                    disabled={aiLoading || !imgSrc}
                    onClick={() => void recomputeMatte(true)}
                    className="w-full py-1.5 rounded-lg bg-[#0B162C] dark:bg-blue-600 text-white font-semibold disabled:opacity-50"
                  >
                    {aiLoading ? 'AI প্রসেস চলছে...' : 'পুনরায় AI ব্যাকগ্রাউন্ড ডিটেক্ট করুন'}
                  </button>
                </div>
              )}

              {/* Color Key Fine-Tune */}
              {bgMode === 'color-key' && (
                <div className="space-y-2.5">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="font-semibold text-slate-600 dark:text-slate-300">
                        টলারেন্স (যত বেশি তত পরিষ্কার)
                      </span>
                      <span className="font-mono-num">{colorTol}</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={120}
                      value={colorTol}
                      onChange={(e) => setColorTol(Number(e.target.value))}
                      className="w-full accent-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="font-semibold text-slate-600 dark:text-slate-300">
                        এজ সফটনেস (Feather)
                      </span>
                      <span className="font-mono-num">{colorFeather}</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={45}
                      value={colorFeather}
                      onChange={(e) => setColorFeather(Number(e.target.value))}
                      className="w-full accent-[#1E3A8A]"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={removeIslands}
                        onChange={(e) => setRemoveIslands(e.target.checked)}
                        className="accent-[#1E3A8A]"
                      />
                      ভেতরের ফাঁকা অংশও মুছুন
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setEyedropperActive((a) => !a);
                        setBrushMode('off');
                      }}
                      className={`px-2.5 py-1 rounded border font-semibold text-[11px] flex items-center gap-1 ${
                        eyedropperActive
                          ? 'bg-amber-100 border-amber-500 text-amber-900'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      <Pipette className="w-3 h-3" />
                      রং বাছুন
                    </button>
                  </div>
                  {extraSeeds.length > 0 && (
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>অতিরিক্ত সিলেক্টেড রং: {extraSeeds.length}টি</span>
                      <button
                        type="button"
                        onClick={() => setExtraSeeds([])}
                        className="text-rose-600 hover:underline font-semibold"
                      >
                        রিসেট
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Signature Mode */}
              {bgMode === 'signature' && (
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      কাগজের সাদা সীমা (Threshold)
                    </span>
                    <span className="font-mono-num">{sigThreshold}</span>
                  </div>
                  <input
                    type="range"
                    min={90}
                    max={240}
                    value={sigThreshold}
                    onChange={(e) => setSigThreshold(Number(e.target.value))}
                    className="w-full accent-[#1E3A8A]"
                  />
                </div>
              )}

              {bgMode !== 'signature' && (
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={defringe}
                    onChange={(e) => setDefringe(e.target.checked)}
                    className="accent-[#1E3A8A]"
                  />
                  চুল ও কাঁধের ধারের পুরনো রঙ মুছে ফেলুন (De-fringe)
                </label>
              )}

              {aiNotice && (
                <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-[11px] text-blue-900 dark:text-blue-200 leading-relaxed">
                  {aiNotice}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Photoshop-Style Photo Color & Tone Editor */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setEditPanelOpen((o) => !o)}
              className="font-bold text-[#0B162C] dark:text-white flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
              <span>ফটো এডিটিং (Brightness, Contrast, Selective Color)</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                  editPanelOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {hasActivePhotoAdjustments(photoAdj) && (
              <button
                type="button"
                onClick={() => setPhotoAdj(createDefaultPhotoAdjustments())}
                className="text-[11px] font-semibold text-rose-600 hover:underline flex items-center gap-1 shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                রিসেট
              </button>
            )}
          </div>

          {editPanelOpen && (
            <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              {/* Quick Studio Filter Presets */}
              <div className="flex flex-wrap gap-1.5">
                {PHOTO_FILTER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setPhotoAdj(preset.apply())}
                    className="px-2 py-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-[#1E3A8A] hover:text-[#1E3A8A] text-[10px] font-bold transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Core Tone Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-2">
                {(
                  [
                    { key: 'brightness', label: 'Brightness', min: -100, max: 100 },
                    { key: 'contrast', label: 'Contrast', min: -100, max: 100 },
                    { key: 'exposure', label: 'Exposure', min: -50, max: 50 },
                    { key: 'saturation', label: 'Saturation', min: -100, max: 100 },
                    { key: 'highlights', label: 'Highlights', min: -50, max: 50 },
                    { key: 'shadows', label: 'Shadows', min: -50, max: 50 },
                    { key: 'temperature', label: 'Warmth / Temp', min: -50, max: 50 },
                    { key: 'tint', label: 'Tint (Green/Pink)', min: -50, max: 50 },
                    { key: 'sharpness', label: 'Sharpness', min: 0, max: 100 },
                  ] as Array<{ key: keyof Omit<PhotoAdjustments, 'selectiveColors'>; label: string; min: number; max: number }>
                ).map((ctrl) => (
                  <div key={ctrl.key}>
                    <div className="flex items-center justify-between text-[10px] mb-0.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {ctrl.label}
                      </span>
                      <span className="font-mono-num text-slate-500">
                        {photoAdj[ctrl.key] > 0 ? `+${photoAdj[ctrl.key]}` : photoAdj[ctrl.key]}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      value={photoAdj[ctrl.key]}
                      onChange={(e) =>
                        setPhotoAdj((prev) => ({ ...prev, [ctrl.key]: Number(e.target.value) }))
                      }
                      className="w-full h-1.5 accent-[#1E3A8A] cursor-pointer"
                    />
                  </div>
                ))}
              </div>

              {/* Selective Color Controls */}
              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#1E3A8A] dark:text-blue-300">
                    Selective Color (নির্দিষ্ট রঙ এডিট)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPhotoAdj((prev) => ({
                        ...prev,
                        selectiveColors: {
                          ...prev.selectiveColors,
                          [selectiveTarget]: createZeroSelectiveColor(),
                        },
                      }))
                    }
                    className="text-[10px] font-semibold text-slate-500 hover:text-rose-600"
                  >
                    এই রঙ রিসেট
                  </button>
                </div>

                <div className="flex flex-wrap gap-1">
                  {SELECTIVE_COLOR_TARGETS.map((t) => {
                    const active = selectiveTarget === t.id;
                    const vals = photoAdj.selectiveColors[t.id];
                    const modified =
                      vals.cyanRed !== 0 || vals.saturation !== 0 || vals.lightness !== 0;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectiveTarget(t.id)}
                        className={`px-2 py-1 rounded border text-[10px] font-semibold flex items-center gap-1 transition-colors ${
                          active
                            ? 'border-[#1E3A8A] bg-white dark:bg-slate-900 text-[#1E3A8A] dark:text-blue-300 ring-1 ring-[#1E3A8A]/30'
                            : modified
                              ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/50 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0"
                          style={{ backgroundColor: t.swatch }}
                        />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-2 pt-1">
                  {(
                    [
                      { key: 'cyanRed', label: 'Cyan ↔ Red (টোন শিফট)' },
                      { key: 'saturation', label: 'Saturation (রঙের গাঢ়ত্ব)' },
                      { key: 'lightness', label: 'Lightness (উজ্জ্বলতা)' },
                    ] as const
                  ).map((sc) => {
                    const val = photoAdj.selectiveColors[selectiveTarget][sc.key];
                    return (
                      <div key={sc.key}>
                        <div className="flex items-center justify-between text-[10px] mb-0.5">
                          <span className="font-semibold text-slate-600 dark:text-slate-300">
                            {sc.label}
                          </span>
                          <span className="font-mono-num text-slate-500">
                            {val > 0 ? `+${val}` : val}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-100}
                          max={100}
                          value={val}
                          onChange={(e) =>
                            setPhotoAdj((prev) => ({
                              ...prev,
                              selectiveColors: {
                                ...prev.selectiveColors,
                                [selectiveTarget]: {
                                  ...prev.selectiveColors[selectiveTarget],
                                  [sc.key]: Number(e.target.value),
                                },
                              },
                            }))
                          }
                          className="w-full h-1.5 accent-[#1E3A8A] cursor-pointer"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Compression Settings */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              ফরম্যাট
            </label>
            <select
              value={effectiveMime}
              onChange={(e) => setImgMime(e.target.value as typeof imgMime)}
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2"
            >
              <option value="image/jpeg">JPEG (সবচেয়ে কম KB)</option>
              <option value="image/png">PNG (স্বচ্ছ / সর্বোচ্চ মান)</option>
              <option value="image/webp">WEBP</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              কোয়ালিটি: <span className="font-mono-num">{imgQuality}%</span>
            </label>
            <input
              type="range"
              min={15}
              max={100}
              value={imgQuality}
              onChange={(e) => setImgQuality(Number(e.target.value))}
              className="w-full mt-2 accent-[#1E3A8A]"
            />
          </div>
        </div>

        {/* Add to A4 Page Bar */}
        <div className="p-3 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-[#1E3A8A] dark:text-blue-300">
              A4 প্রিন্ট সাইজ: {activePrintMm.widthMm}×{activePrintMm.heightMm} মিমি
            </span>
            <div className="flex items-center gap-1">
              <span className="text-slate-600 dark:text-slate-300 font-semibold">কপি:</span>
              <button
                type="button"
                aria-label="কপি কমান"
                onClick={() => setPendingCopies((c) => clampPhotoCopies(c - 1))}
                className="w-6 h-6 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 flex items-center justify-center hover:border-[#1E3A8A]"
              >
                <Minus className="w-3 h-3" />
              </button>
              <input
                type="number"
                min={1}
                max={100}
                value={pendingCopies}
                onChange={(e) => setPendingCopies(clampPhotoCopies(Number(e.target.value)))}
                className="w-11 text-center font-mono-num font-bold py-0.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              />
              <button
                type="button"
                aria-label="কপি বাড়ান"
                onClick={() => setPendingCopies((c) => clampPhotoCopies(c + 1))}
                className="w-6 h-6 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 flex items-center justify-center hover:border-[#1E3A8A]"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
          <button
            type="button"
            disabled={!outputUrl}
            onClick={handleAddToPage}
            className="w-full py-2.5 rounded-lg bg-[#1E3A8A] hover:bg-blue-900 disabled:opacity-50 text-white font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <FilePlus2 className="w-4 h-4" />
            Add to Page (A4 পাতায় যোগ করুন)
          </button>
        </div>

        <button
          type="button"
          disabled={!outputUrl}
          onClick={handleDownload}
          className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold flex items-center justify-center gap-1.5 transition-colors"
        >
          <Download className="w-4 h-4" />
          ফাইনাল ছবি ডাউনলোড ({safeTargetW}×{safeTargetH})
        </button>
      </div>

      {/* Right Column: Interactive Cropper + Live Result Preview + Touch-Up Brush */}
      <div
        id="photo-live-preview-panel"
        className="xl:col-span-7 xl:sticky xl:top-[80px] xl:self-start xl:max-h-[calc(100vh-96px)] xl:overflow-y-auto xl:pr-1 space-y-5 text-xs scroll-mt-[80px]"
      >
        {!imgSrc ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-14 text-center text-slate-400">
            বাম পাশ থেকে একটি ছবি আপলোড করলে এখানে <strong>ড্র্যাগ করে ক্রপ</strong>,{' '}
            <strong>AI ব্যাকগ্রাউন্ড পরিবর্তন</strong> ও <strong>টাচ-আপ ব্রাশ</strong> দেখা যাবে।
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Interactive Crop Frame */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-[#0B162C] dark:text-white flex items-center gap-1.5">
                  <Move className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-blue-400" />
                  ক্রপ ফ্রেম ({safeTargetW}×{safeTargetH})
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setPanX(0);
                    setPanY(0);
                  }}
                  className="text-[11px] font-semibold text-slate-500 hover:text-[#1E3A8A] flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  রিসেট
                </button>
              </div>

              <div
                onPointerDown={handleCropPointerDown}
                onPointerMove={handleCropPointerMove}
                onPointerUp={handleCropPointerUp}
                onPointerCancel={handleCropPointerUp}
                className={`relative w-full mx-auto overflow-hidden rounded-lg border-2 border-[#1E3A8A] bg-slate-100 dark:bg-slate-800 select-none ${
                  fitMode === 'crop' ? 'cursor-grab active:cursor-grabbing' : ''
                }`}
                style={{
                  aspectRatio: `${targetRatio}`,
                  maxHeight: '320px',
                }}
              >
                {fitMode === 'crop' && cropRect ? (
                  <img
                    src={imgSrc}
                    alt="Crop preview"
                    draggable={false}
                    className="absolute max-w-none pointer-events-none"
                    style={{
                      width: `${(imgOrigDims.w / cropRect.sw) * 100}%`,
                      height: `${(imgOrigDims.h / cropRect.sh) * 100}%`,
                      left: `${-(cropRect.sx / cropRect.sw) * 100}%`,
                      top: `${-(cropRect.sy / cropRect.sh) * 100}%`,
                    }}
                  />
                ) : (
                  <img
                    src={imgSrc}
                    alt="Fit preview"
                    draggable={false}
                    className="w-full h-full object-contain pointer-events-none"
                  />
                )}
                {/* Subtle rule-of-thirds guide grid */}
                {fitMode === 'crop' && (
                  <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35">
                    {Array.from({ length: 9 }).map((_, idx) => (
                      <div key={idx} className="border border-white/60" />
                    ))}
                  </div>
                )}
              </div>

              {fitMode === 'crop' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                      <ZoomIn className="w-3.5 h-3.5" />
                      জুম (ড্র্যাগ করে মুখ/অবস্থান ঠিক করুন)
                    </span>
                    <span className="font-mono-num">{zoom.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={3.5}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full accent-[#1E3A8A]"
                  />
                </div>
              )}

              <div className="font-mono-num text-[11px] text-slate-500">
                মূল ছবি: {imgOrigDims.w}×{imgOrigDims.h} px · {(imgOrigBytes / 1024).toFixed(1)} KB
              </div>
            </div>

            {/* Live Processed Result + Touch-Up Brush */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-[#1E3A8A] dark:text-blue-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  চূড়ান্ত ফলাফল ({safeTargetW}×{safeTargetH})
                </div>
                <span className="font-mono-num text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                  {outputBytes > 0 ? `${(outputBytes / 1024).toFixed(1)} KB` : '—'}
                </span>
              </div>

              <div
                className="relative w-full mx-auto rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center"
                style={{
                  aspectRatio: `${targetRatio}`,
                  maxHeight: '320px',
                  backgroundImage:
                    'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
                  backgroundSize: '14px 14px',
                  backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0',
                }}
              >
                <canvas
                  ref={previewCanvasRef}
                  onPointerDown={(e) => {
                    if (brushMode !== 'off' || eyedropperActive) {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      brushingRef.current = brushMode !== 'magic' && !eyedropperActive;
                      paintBrushAt(e.clientX, e.clientY, true);
                    }
                  }}
                  onPointerMove={(e) => {
                    if (brushingRef.current && (brushMode === 'erase' || brushMode === 'restore')) {
                      paintBrushAt(e.clientX, e.clientY, false);
                    }
                  }}
                  onPointerUp={() => {
                    brushingRef.current = false;
                  }}
                  onPointerCancel={() => {
                    brushingRef.current = false;
                  }}
                  className={`w-full h-full object-contain touch-none ${
                    eyedropperActive || brushMode === 'magic'
                      ? 'cursor-crosshair'
                      : brushMode !== 'off'
                        ? 'cursor-cell'
                        : ''
                  }`}
                />
                {aiLoading && (
                  <div className="absolute inset-0 bg-slate-900/45 text-white flex items-center justify-center font-semibold text-xs">
                    AI ব্যাকগ্রাউন্ড প্রসেস চলছে...
                  </div>
                )}
              </div>

              {/* Manual Touch-Up Brush & One-Click Magic Patch Eraser Toolbar */}
              {bgMode !== 'keep' && (
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                      <Eraser className="w-3.5 h-3.5" />
                      টাচ-আপ ও প্যাচ ক্লিনার:
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      {(
                        [
                          { id: 'off', label: 'বন্ধ' },
                          { id: 'magic', label: 'ম্যাজিক মুছুন' },
                          { id: 'erase', label: 'ব্রাশ মুছুন' },
                          { id: 'restore', label: 'ফেরান' },
                        ] as Array<{ id: BrushMode; label: string }>
                      ).map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setBrushMode(b.id);
                            setEyedropperActive(false);
                          }}
                          className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors ${
                            brushMode === b.id
                              ? b.id === 'magic'
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                              : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 hover:border-[#1E3A8A]'
                          }`}
                        >
                          {b.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={undoCount === 0}
                        title="শেষ ধাপ আনডু"
                        onClick={handleUndoManual}
                        className="px-1.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:text-[#1E3A8A] disabled:opacity-40 text-[10px] font-semibold flex items-center gap-0.5"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        আনডু
                      </button>
                      <button
                        type="button"
                        title="সব ব্রাশ দাগ রিসেট"
                        onClick={() => {
                          if (manualDeltaRef.current) {
                            pushUndoSnapshot();
                            manualDeltaRef.current.data.fill(NaN);
                            setMatteVersion((v) => v + 1);
                          }
                        }}
                        className="px-1.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:text-rose-600 text-[10px] font-semibold"
                      >
                        রিসেট
                      </button>
                    </div>
                  </div>
                  {brushMode === 'magic' && (
                    <div className="space-y-1 text-[11px]">
                      <div className="text-amber-700 dark:text-amber-300 font-medium">
                        যে জায়গায় ব্যাকগ্রাউন্ড থেকে গেছে সেখানে সরাসরি ক্লিক করুন—এক ক্লিকেই ওই অংশ মুছে যাবে।
                      </div>
                      <div className="flex items-center gap-2">
                        <span>ম্যাজিক টলারেন্স:</span>
                        <input
                          type="range"
                          min={12}
                          max={95}
                          value={magicTol}
                          onChange={(e) => setMagicTol(Number(e.target.value))}
                          className="flex-1 accent-amber-600"
                        />
                        <span className="font-mono-num w-7 text-right">{magicTol}</span>
                      </div>
                    </div>
                  )}
                  {(brushMode === 'erase' || brushMode === 'restore') && (
                    <div className="flex items-center gap-2 text-[11px]">
                      <span>ব্রাশ সাইজ:</span>
                      <input
                        type="range"
                        min={6}
                        max={60}
                        value={brushSize}
                        onChange={(e) => setBrushSize(Number(e.target.value))}
                        className="flex-1 accent-[#1E3A8A]"
                      />
                      <span className="font-mono-num w-8 text-right">{brushSize}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Full-Width Bottom Section: A4 Photo Print Sheet Builder */}
      <div className="xl:col-span-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h3 className="text-sm font-bold text-[#0B162C] dark:text-white flex items-center gap-2">
              <Printer className="w-4 h-4 text-[#1E3A8A] dark:text-blue-400" />
              A4 ফটো প্রিন্ট শীট (একাধিক ছবি ও আলাদা কপি সংখ্যা)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              পাসপোর্ট (55×45 মিমি / 5.5×4.5), 4R, A4, স্ট্যাম্প বা যেকোনো ছবি Add to Page করে এক পাতায় সাজিয়ে প্রিন্ট বা PDF ডাউনলোড করুন।
              {sheetLayout.totalPhotos > 0 && (
                <span className="ml-2 font-bold text-[#1E3A8A] dark:text-blue-400 font-mono-num">
                  মোট {sheetLayout.totalPhotos} টি ছবি · {sheetLayout.pageCount} টি A4 পাতা ({sheetLayout.pageWidthMm}×{sheetLayout.pageHeightMm} মিমি)
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {sheetItems.length > 0 && (
              <button
                type="button"
                onClick={() => setSheetItems([])}
                className="px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-900/50 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-semibold flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                সব মুছুন
              </button>
            )}
            <button
              type="button"
              disabled={sheetLayout.totalPhotos === 0}
              onClick={handlePrintSheet}
              className="px-3.5 py-2 rounded-lg bg-[#0B162C] dark:bg-slate-700 hover:bg-[#162849] disabled:opacity-45 text-white font-semibold flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              প্রিন্ট (A4)
            </button>
            <button
              type="button"
              disabled={sheetBusy || sheetLayout.totalPhotos === 0}
              onClick={() => void handleDownloadSheetPdf()}
              className="px-3.5 py-2 rounded-lg bg-[#1E3A8A] hover:bg-blue-900 disabled:opacity-45 text-white font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              A4 PDF
            </button>
            <button
              type="button"
              disabled={sheetBusy || sheetLayout.totalPhotos === 0}
              onClick={() => void handleDownloadSheetPng()}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white font-semibold flex items-center gap-1.5"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              PNG শীট
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Queue List & Sheet Settings */}
          <div className="xl:col-span-5 space-y-4">
            <div className="space-y-2.5">
              <div className="font-bold text-[#0B162C] dark:text-white">
                পাতায় যুক্ত ছবিগুলো ({sheetItems.length})
              </div>
              {sheetItems.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-slate-400">
                  এখনো কোনো ছবি যোগ করা হয়নি। উপরে ছবি প্রস্তুত করে <strong>“Add to Page”</strong> বাটনে ক্লিক করুন।
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {sheetItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex items-center gap-3"
                    >
                      <img
                        src={item.dataUrl}
                        alt={item.label}
                        className="w-12 h-14 object-contain bg-white rounded border border-slate-200 shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <input
                            type="text"
                            value={item.label}
                            onChange={(e) => handleUpdateSheetItem(item.id, { label: e.target.value })}
                            className="font-bold text-[11px] bg-transparent border-b border-transparent focus:border-[#1E3A8A] outline-none w-full truncate text-slate-900 dark:text-white"
                          />
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              title="ডুপ্লিকেট"
                              onClick={() => handleDuplicateSheetItem(item)}
                              className="p-1 text-slate-500 hover:text-[#1E3A8A]"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="বাদ দিন"
                              onClick={() => handleRemoveSheetItem(item.id)}
                              className="p-1 text-slate-500 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {/* Exact mm size */}
                          <div className="flex items-center gap-1 text-[10px] text-slate-600 dark:text-slate-300">
                            <input
                              type="number"
                              min={10}
                              max={190}
                              step={0.5}
                              value={item.widthMm}
                              onChange={(e) =>
                                handleUpdateSheetItem(item.id, {
                                  widthMm: clampPhotoMm(Number(e.target.value), item.widthMm, 190),
                                })
                              }
                              aria-label="প্রস্থ মিমি"
                              className="w-12 px-1 py-0.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono-num text-center"
                            />
                            <span>×</span>
                            <input
                              type="number"
                              min={10}
                              max={275}
                              step={0.5}
                              value={item.heightMm}
                              onChange={(e) =>
                                handleUpdateSheetItem(item.id, {
                                  heightMm: clampPhotoMm(Number(e.target.value), item.heightMm, 275),
                                })
                              }
                              aria-label="উচ্চতা মিমি"
                              className="w-12 px-1 py-0.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono-num text-center"
                            />
                            <span>মিমি</span>
                          </div>

                          {/* Individual copy count stepper */}
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label="এই ছবির কপি কমান"
                              onClick={() =>
                                handleUpdateSheetItem(item.id, { copies: clampPhotoCopies(item.copies - 1) })
                              }
                              className="w-6 h-6 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 flex items-center justify-center hover:border-[#1E3A8A]"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={item.copies}
                              onChange={(e) =>
                                handleUpdateSheetItem(item.id, { copies: clampPhotoCopies(Number(e.target.value)) })
                              }
                              aria-label="কপি সংখ্যা"
                              className="w-10 text-center font-mono-num font-bold py-0.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[#1E3A8A] dark:text-blue-400"
                            />
                            <button
                              type="button"
                              aria-label="এই ছবির কপি বাড়ান"
                              onClick={() =>
                                handleUpdateSheetItem(item.id, { copies: clampPhotoCopies(item.copies + 1) })
                              }
                              className="w-6 h-6 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 flex items-center justify-center hover:border-[#1E3A8A]"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sheet Orientation, Margin, Gap & Border Controls */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  A4 পেজের দিক:
                </span>
                <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setSheetSettings((s) => ({ ...s, sheetOrientation: 'portrait' }))}
                    className={`px-2.5 py-1 text-[11px] font-semibold flex items-center gap-1 ${
                      sheetSettings.sheetOrientation !== 'landscape'
                        ? 'bg-[#1E3A8A] text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <RectangleVertical className="w-3 h-3" />
                    পোর্ট্রেট
                  </button>
                  <button
                    type="button"
                    onClick={() => setSheetSettings((s) => ({ ...s, sheetOrientation: 'landscape' }))}
                    className={`px-2.5 py-1 text-[11px] font-semibold flex items-center gap-1 border-l border-slate-300 dark:border-slate-700 ${
                      sheetSettings.sheetOrientation === 'landscape'
                        ? 'bg-[#1E3A8A] text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <RectangleHorizontal className="w-3 h-3" />
                    ল্যান্ডস্কেপ
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    মার্জিন (mm)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={sheetSettings.marginMm}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setSheetSettings((s) => ({
                        ...s,
                        marginMm: Number.isFinite(v) ? Math.max(0, Math.min(25, v)) : 0,
                      }));
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    ফাঁকা জায়গা (Gap mm)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={sheetSettings.gapMm}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setSheetSettings((s) => ({
                        ...s,
                        gapMm: Number.isFinite(v) ? Math.max(0, Math.min(15, v)) : 0,
                      }));
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-mono-num"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-[11px]">
                <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sheetSettings.showBorder}
                    onChange={(e) => setSheetSettings((s) => ({ ...s, showBorder: e.target.checked }))}
                    className="accent-[#1E3A8A]"
                  />
                  ছবির বর্ডার
                </label>
                <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sheetSettings.showCutGuides}
                    onChange={(e) => setSheetSettings((s) => ({ ...s, showCutGuides: e.target.checked }))}
                    className="accent-[#1E3A8A]"
                  />
                  কাটিং গাইড
                </label>
              </div>

              <input
                type="text"
                placeholder="ঐচ্ছিক শিরোনাম (যেমন: Passport Photo Print)"
                value={sheetSettings.titleText}
                onChange={(e) => setSheetSettings((s) => ({ ...s, titleText: e.target.value }))}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px]"
              />
            </div>
          </div>

          {/* Live A4 Sheet Preview */}
          <div className="xl:col-span-7 bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 text-center mb-3">
              লাইভ A4 প্রিভিউ ({sheetLayout.pageWidthMm} × {sheetLayout.pageHeightMm} মিমি আসল স্কেল)
            </div>
            <PhotoPrintSheet data={sheetData} fluidPreview />
          </div>
        </div>
      </div>

      {/* Size Converter Modal */}
      <SizeConverterModal
        open={converterOpen}
        initialWidthMm={activePrintMm.widthMm}
        initialHeightMm={activePrintMm.heightMm}
        onClose={() => setConverterOpen(false)}
        onApply={({ w, h, widthMm, heightMm, label }) => {
          setTargetW(w);
          setTargetH(h);
          setActivePrintMm({ widthMm, heightMm });
          setPhotoOrientation(w > h ? 'landscape' : 'portrait');
          if (label) setActiveSizeLabel(label);
          setZoom(1);
          setPanX(0);
          setPanY(0);
          onStatusToast(`কনভার্ট করা সাইজ (${w}×${h} px / ${widthMm}×${heightMm} মিমি) প্রয়োগ হয়েছে।`);
        }}
      />
    </div>
  );
};
