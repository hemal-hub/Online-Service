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
      className={
        compactPreview
          ? 'rounded-xl overflow-hidden border border-rose-950/60 bg-gradient-to-br from-[#070508] via-[#17060A] to-[#2B0910] text-white'
          : 'px-6 lg:px-10 pt-6 pb-2'
      }
    >
      <div
        className={
          compactPreview
            ? ''
            : 'relative overflow-hidden max-w-[1400px] mx-auto rounded-2xl border border-rose-900/40 bg-gradient-to-br from-[#070508] via-[#1a070d] to-[#310a14] text-white shadow-2xl shadow-rose-950/20'
        }
      >
        <div
          className={`grid grid-cols-1 lg:grid-cols-12 items-center ${
            compactPreview ? 'gap-5 p-5' : 'gap-6 lg:gap-10 px-6 sm:px-10 py-6 lg:py-8'
          }`}
        >
          {/* Left Editorial Copy */}
          <div className="lg:col-span-7 space-y-4">
            {banner.badgeText && (
              <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-wider uppercase text-rose-300 border-l-2 border-rose-500 pl-3">
                {banner.badgeText}
              </div>
            )}

            <h2
              className={`font-extrabold tracking-tight leading-[1.18] text-white text-balance ${
                compactPreview
                  ? 'text-xl sm:text-2xl'
                  : 'text-2xl sm:text-3xl lg:text-[38px]'
              }`}
            >
              {banner.headline}
            </h2>

            {banner.subtitle && (
              <p
                className={`text-slate-200/90 leading-relaxed max-w-2xl ${
                  compactPreview ? 'text-xs' : 'text-sm sm:text-[15px]'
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
                  className="btn-anim btn-anim-rose group px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap"
                >
                  {banner.ctaLabel}
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
              </div>
            )}
          </div>

          {/* Right Framed Visual (hugs portrait aspect ratio cleanly without side letterbox gaps) */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div
              className={`relative overflow-hidden rounded-xl border border-rose-500/40 bg-black shadow-2xl inline-flex items-center justify-center ${
                compactPreview ? 'h-[280px]' : 'h-[370px] sm:h-[410px]'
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
