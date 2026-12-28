import React, { useState } from 'react';
import { SiteBannerConfig } from '../types';
import { DEFAULT_BANNER_IMAGE_PATH } from '../utils/communityLogic';
import { ArrowRight } from 'lucide-react';

interface WebsiteBannerProps {
  banner: SiteBannerConfig;
  onPrimaryAction?: () => void;
  compactPreview?: boolean;
}

export const WebsiteBanner: React.FC<WebsiteBannerProps> = ({
  banner,
  onPrimaryAction,
  compactPreview = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (!banner.enabled && !compactPreview) {
    return null;
  }

  const activeImage = imgFailed
    ? DEFAULT_BANNER_IMAGE_PATH
    : banner.imageUrl || DEFAULT_BANNER_IMAGE_PATH;

  return (
    <section
      aria-label="Hemal Online Service Featured Banner"
      className={compactPreview ? 'rounded-2xl overflow-hidden cyber-glass-strong cyber-hairline-top text-[#f2fbff]' : ''}
    >
      <div
        className={
          compactPreview
            ? ''
            : 'relative overflow-hidden rounded-2xl cyber-glass-strong cyber-hairline-top text-[#f2fbff]'
        }
      >
        <div
          className={`relative grid grid-cols-1 lg:grid-cols-12 items-center ${
            compactPreview ? 'gap-5 p-5' : 'gap-6 lg:gap-8 px-6 sm:px-9 py-6 lg:py-8'
          }`}
          style={{
            background:
              'radial-gradient(480px 260px at 14% 50%, rgba(43,242,182,0.09), transparent 70%), radial-gradient(360px 260px at 88% 50%, rgba(52,231,255,0.08), transparent 72%)',
          }}
        >
          {/* Left Editorial Copy */}
          <div className="lg:col-span-8 space-y-4">
            {banner.badgeText && (
              <div className="inline-flex items-center gap-2 font-mono text-[10px] sm:text-[11px] font-semibold tracking-[0.16em] uppercase text-[#8ff7c8] px-3 py-1 rounded-full border border-[#8cffd4]/25 bg-[#0a1e1e]/75">
                <span className="cyber-dot-ping" aria-hidden="true">
                  <i />
                </span>
                {banner.badgeText}
              </div>
            )}

            <h2
              className={`font-extrabold tracking-tight leading-[1.18] text-[#f4fcff] text-balance ${
                compactPreview
                  ? 'text-xl sm:text-2xl'
                  : 'text-2xl sm:text-3xl lg:text-[38px]'
              }`}
            >
              {banner.headline}
            </h2>

            {banner.subtitle && (
              <p
                className={`text-[#d4e8ed]/82 leading-relaxed max-w-2xl ${
                  compactPreview ? 'text-xs' : 'text-sm sm:text-[15.5px]'
                }`}
              >
                {banner.subtitle}
              </p>
            )}

            {banner.ctaLabel && (
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onPrimaryAction}
                  className="cyber-cta group px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  {banner.ctaLabel}
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
              </div>
            )}
          </div>

          {/* Right Framed Visual */}
          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            <div
              className={`relative overflow-hidden rounded-xl border border-[#2bf2b6]/35 bg-[#02060a] shadow-[0_0_32px_-8px_rgba(43,242,182,0.35)] inline-flex items-center justify-center ${
                compactPreview ? 'h-[260px]' : 'h-[310px] sm:h-[340px]'
              }`}
            >
              <img
                src={activeImage}
                alt={banner.headline || 'Hemal Online Service Banner'}
                referrerPolicy="no-referrer"
                onError={() => {
                  if (!imgFailed) setImgFailed(true);
                }}
                className="h-full w-auto max-w-full object-contain block"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
