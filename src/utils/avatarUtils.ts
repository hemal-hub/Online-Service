import { USER_SCHEMA_LIMITS } from './userAuthLogic';

const MAX_AVATAR_FILE_BYTES = 5 * 1024 * 1024;

export function validateAvatarFile(file: { type: string; size: number }): string | null {
  if (!file.type || !file.type.startsWith('image/')) {
    return 'অনুগ্রহ করে একটি সঠিক ছবি (JPG, PNG বা WebP) নির্বাচন করুন।';
  }
  if (file.size > MAX_AVATAR_FILE_BYTES) {
    return 'প্রোফাইল ছবির সাইজ ৫ মেগাবাইটের কম হতে হবে।';
  }
  return null;
}

/**
 * Compresses an uploaded user profile image into a crisp square 180x180 JPEG data URI
 * safely below Firestore's 65KB blueprint limit.
 */
export function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ছবি পড়তে সমস্যা হয়েছে।'));
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) {
        reject(new Error('ছবি লোড করা যায়নি।'));
        return;
      }

      const img = new Image();
      img.onload = () => {
        const size = 180;
        try {
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl.slice(0, USER_SCHEMA_LIMITS.PHOTO_URL_MAX));
            return;
          }

          // Center-crop square
          const minSide = Math.min(img.naturalWidth, img.naturalHeight);
          const sx = (img.naturalWidth - minSide) / 2;
          const sy = (img.naturalHeight - minSide) / 2;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, size, size);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

          const compressed = canvas.toDataURL('image/jpeg', 0.78);
          resolve(compressed.slice(0, USER_SCHEMA_LIMITS.PHOTO_URL_MAX));
        } catch {
          resolve(rawUrl.slice(0, USER_SCHEMA_LIMITS.PHOTO_URL_MAX));
        }
      };
      img.onerror = () => reject(new Error('ছবি প্রসেস করা যায়নি।'));
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}
