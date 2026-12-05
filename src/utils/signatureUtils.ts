export const SIGNATURE_MIN_SCALE = 0.6;
export const SIGNATURE_MAX_SCALE = 1.4;
export const SIGNATURE_MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface SignatureBoxMetrics {
  boxWidthPx: number;
  boxHeightPx: number;
  imgMaxWidthPx: number;
  imgMaxHeightPx: number;
  scalePercent: number;
}

/**
 * Clamps signature scale cleanly between 0.6 and 1.4 (default 1.0).
 */
export function clampSignatureScale(rawScale?: number): number {
  const num = Number(rawScale);
  if (!Number.isFinite(num) || num <= 0) return 1;
  const clamped = Math.min(SIGNATURE_MAX_SCALE, Math.max(SIGNATURE_MIN_SCALE, num));
  return Math.round(clamped * 100) / 100;
}

/**
 * Computes exact pixel dimensions for the print-ready CV footer signature area.
 * Ensures the rendered image scales proportionally and NEVER overflows the designated box.
 */
export function computeSignatureBoxMetrics(
  compact: boolean,
  rawScale?: number,
  narrowColumn = false
): SignatureBoxMetrics {
  const scale = clampSignatureScale(rawScale);

  // Designated bounding box directly above the dotted Signature line
  const boxWidthPx = narrowColumn ? 156 : 172;
  const boxHeightPx = compact ? 32 : 48;

  // Base target size at scale = 1.0 leaves subtle horizontal breathing room
  const baseWidth = narrowColumn ? 128 : 142;
  const baseHeight = compact ? 24 : 36;

  // Never exceed the designated signature container bounds
  const imgMaxWidthPx = Math.min(boxWidthPx - 4, Math.round(baseWidth * scale));
  const imgMaxHeightPx = Math.min(boxHeightPx - 2, Math.round(baseHeight * scale));

  return {
    boxWidthPx,
    boxHeightPx,
    imgMaxWidthPx,
    imgMaxHeightPx,
    scalePercent: Math.round(scale * 100),
  };
}

/**
 * Validates selected device file before reading as a signature image.
 */
export function validateSignatureFile(file: { type: string; size: number }): string | null {
  if (!file.type || !file.type.startsWith('image/')) {
    return 'অনুগ্রহ করে একটি সঠিক ছবি (PNG, JPG বা SVG) নির্বাচন করুন।';
  }
  if (file.size > SIGNATURE_MAX_FILE_BYTES) {
    return 'স্বাক্ষরের ছবির সাইজ ৫ মেগাবাইটের কম হতে হবে।';
  }
  return null;
}

/**
 * Reads an uploaded signature image from the user's device and normalizes large
 * raster photos to a crisp print-ready PNG (max 640x260) preserving aspect ratio
 * and transparency so storage and A4 printing remain fast and sharp.
 */
export function readAndNormalizeSignatureFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ফাইল পড়তে সমস্যা হয়েছে।'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('ছবি লোড করা যায়নি।'));
        return;
      }

      // Preserve crisp vector SVGs as-is
      if (file.type === 'image/svg+xml') {
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onload = () => {
        const maxW = 640;
        const maxH = 260;
        if (img.naturalWidth <= maxW && img.naturalHeight <= maxH) {
          resolve(dataUrl);
          return;
        }
        const ratio = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
        const targetW = Math.max(1, Math.round(img.naturalWidth * ratio));
        const targetH = Math.max(1, Math.round(img.naturalHeight * ratio));

        try {
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, targetW, targetH);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
