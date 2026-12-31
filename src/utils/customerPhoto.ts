export const MAX_CUSTOMER_PHOTO_CHARS = 180_000;
export const MAX_CUSTOMER_PHOTO_BYTES = 10 * 1024 * 1024;

const SAFE_PHOTO_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function sanitizeCustomerPhotoDataUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_CUSTOMER_PHOTO_CHARS) return '';
  if (!SAFE_PHOTO_DATA_URL_RE.test(trimmed)) return '';
  return trimmed;
}

export function getCustomerInitial(name?: string): string {
  const clean = (name || '').trim();
  if (!clean) return 'গ';
  return Array.from(clean)[0] || 'গ';
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('ছবি পড়া যায়নি।'));
      }
    };
    reader.onerror = () => reject(new Error('ছবি পড়া যায়নি।'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('ছবিটি সঠিক ফরম্যাটে নেই।'));
    img.src = src;
  });
}

function renderSquareAvatar(img: HTMLImageElement, size: number, quality: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('ক্যানভাস তৈরি করা যায়নি।');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, size, size);

  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const minSide = Math.min(srcW, srcH);
  const sx = Math.max(0, (srcW - minSide) / 2);
  const sy = Math.max(0, (srcH - minSide) / 2);

  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressCustomerPhotoFile(file: File): Promise<string> {
  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('অনুগ্রহ করে একটি ছবির ফাইল (JPG, PNG বা WebP) নির্বাচন করুন।');
  }
  if (file.size > MAX_CUSTOMER_PHOTO_BYTES) {
    throw new Error('ছবির সাইজ ১০ MB এর বেশি হতে পারবে না।');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  let dataUrl = renderSquareAvatar(img, 240, 0.82);
  if (dataUrl.length > MAX_CUSTOMER_PHOTO_CHARS) {
    dataUrl = renderSquareAvatar(img, 180, 0.7);
  }
  if (dataUrl.length > MAX_CUSTOMER_PHOTO_CHARS) {
    dataUrl = renderSquareAvatar(img, 128, 0.62);
  }

  const clean = sanitizeCustomerPhotoDataUrl(dataUrl);
  if (!clean) {
    throw new Error('ছবিটি প্রসেস করা যায়নি। অন্য একটি ছবি চেষ্টা করুন।');
  }
  return clean;
}
