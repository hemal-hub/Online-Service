import React from 'react';
import { getCustomerInitial, sanitizeCustomerPhotoDataUrl } from '../utils/customerPhoto';

interface CustomerAvatarProps {
  name: string;
  photoDataUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CustomerAvatarProps['size']>, string> = {
  xs: 'w-5 h-5 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
};

export const CustomerAvatar: React.FC<CustomerAvatarProps> = ({
  name,
  photoDataUrl,
  size = 'md',
  className = '',
}) => {
  const safeSrc = sanitizeCustomerPhotoDataUrl(photoDataUrl);
  const sizeCls = SIZE_CLASSES[size];

  if (safeSrc) {
    return (
      <img
        src={safeSrc}
        alt={name || 'গ্রাহকের ছবি'}
        className={`${sizeCls} rounded-full object-cover border border-emerald-400/50 dark:border-[#2bf2b6]/45 shrink-0 bg-slate-900 ${className}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeCls} rounded-full bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 dark:from-[#2bf2b6]/20 dark:to-[#34e7ff]/20 border border-emerald-400/40 dark:border-[#8cffd4]/25 text-emerald-800 dark:text-[#8ff7c8] font-extrabold flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {getCustomerInitial(name)}
    </div>
  );
};
