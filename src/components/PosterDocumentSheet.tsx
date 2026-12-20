import React, { useEffect, useRef, useState } from 'react';
import {
  PosterColorKey,
  PosterConfig,
  PosterSubjectIcon,
} from '../utils/posterMakerLogic';

export const POSTER_WIDTH_PX = 794;
export const POSTER_HEIGHT_PX = 1123;

const TEACHER_STYLES: Record<PosterColorKey, { bg: string; badge: string; leaf: string }> = {
  pink: { bg: '#FCE7F3', badge: '#EC268F', leaf: '#2E7D32' },
  orange: { bg: '#FFEDD5', badge: '#F97316', leaf: '#15803D' },
  blue: { bg: '#E0F2FE', badge: '#0284C7', leaf: '#166534' },
  yellow: { bg: '#FEF9C3', badge: '#EAB308', leaf: '#15803D' },
  purple: { bg: '#F3E8FF', badge: '#9333EA', leaf: '#16A34A' },
  green: { bg: '#ECFCCB', badge: '#65A30D', leaf: '#15803D' },
};

const SUBJECT_STYLES: Record<PosterColorKey, { bg: string; badge: string }> = {
  pink: { bg: '#FCE7F3', badge: '#EC268F' },
  orange: { bg: '#FFEDD5', badge: '#F97316' },
  blue: { bg: '#E0F2FE', badge: '#0284C7' },
  yellow: { bg: '#FEF9C3', badge: '#CA8A04' },
  purple: { bg: '#F3E8FF', badge: '#9333EA' },
  green: { bg: '#DCFCE7', badge: '#16A34A' },
};

/* ---------- Decorative Vector SVGs matching the reference flyer ---------- */

const LeafSprig: React.FC<{ className?: string; style?: React.CSSProperties; flip?: boolean }> = ({
  className,
  style,
  flip,
}) => (
  <svg
    viewBox="0 0 180 150"
    className={className}
    style={{ ...style, transform: flip ? `${style?.transform || ''} scaleX(-1)` : style?.transform }}
    fill="none"
    aria-hidden="true"
  >
    <path d="M5 10 C 45 35, 95 75, 145 125" stroke="#16A34A" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M18 18 C 10 45, 20 68, 42 54 C 52 46, 40 22, 18 18Z" fill="#22C55E" />
    <path d="M44 10 C 32 32, 46 56, 68 40 C 78 32, 62 12, 44 10Z" fill="#4ADE80" />
    <path d="M48 48 C 28 72, 42 96, 66 80 C 78 70, 65 48, 48 48Z" fill="#16A34A" />
    <path d="M78 38 C 66 64, 82 88, 104 68 C 114 58, 96 36, 78 38Z" fill="#65A30D" />
    <path d="M84 82 C 62 104, 78 128, 102 110 C 112 102, 98 80, 84 82Z" fill="#22C55E" />
    <path d="M114 70 C 100 94, 118 118, 140 98 C 148 88, 130 68, 114 70Z" fill="#4ADE80" />
    <path d="M128 110 C 116 128, 134 146, 152 128 C 160 118, 142 104, 128 110Z" fill="#15803D" />
  </svg>
);

const MiniLeafAccent: React.FC<{ color: string }> = ({ color }) => (
  <svg viewBox="0 0 28 42" className="w-5 h-7 shrink-0 opacity-85" fill="none" aria-hidden="true">
    <path d="M14 40 C14 28, 14 14, 16 4" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <path d="M14 30 C4 26, 4 16, 14 20Z" fill={color} />
    <path d="M15 22 C24 18, 25 9, 15 13Z" fill="#65A30D" />
    <path d="M15 14 C7 10, 8 2, 16 6Z" fill={color} />
  </svg>
);

const ButterflyEmblem: React.FC<{ size?: number }> = ({ size = 120 }) => (
  <svg viewBox="0 0 260 155" width={size * 1.65} height={size} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="bfWingL" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#EC268F" />
        <stop offset="55%" stopColor="#7C3AED" />
        <stop offset="100%" stopColor="#2563EB" />
      </linearGradient>
      <linearGradient id="bfWingLow" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="55%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#EC268F" />
      </linearGradient>
      <linearGradient id="bfBook" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#DBEAFE" />
      </linearGradient>
    </defs>
    {/* Tiny sparkles & leaves behind */}
    <path d="M35 128 C 20 112, 22 92, 40 96 C 48 100, 44 122, 35 128Z" fill="#22C55E" />
    <path d="M52 122 C 42 104, 48 84, 62 92 C 68 98, 60 118, 52 122Z" fill="#4ADE80" />
    <path d="M225 128 C 240 112, 238 92, 220 96 C 212 100, 216 122, 225 128Z" fill="#22C55E" />
    <path d="M208 122 C 218 104, 212 84, 198 92 C 192 98, 200 118, 208 122Z" fill="#4ADE80" />
    {/* Open Book */}
    <path d="M38 134 Q 88 106 130 128 Q 172 106 222 134 L 222 146 Q 172 120 130 144 Q 88 120 38 146 Z" fill="#1E3A8A" />
    <path d="M44 128 Q 90 100 130 124 Q 170 100 216 128 L 216 136 Q 170 110 130 134 Q 90 110 44 136 Z" fill="url(#bfBook)" stroke="#93C5FD" strokeWidth="1.5" />
    <line x1="130" y1="124" x2="130" y2="144" stroke="#1E3A8A" strokeWidth="2.5" />
    {/* Butterfly Left Upper & Lower */}
    <path d="M128 72 C 92 22, 34 18, 48 64 C 54 84, 96 90, 128 80Z" fill="url(#bfWingL)" stroke="#0F172A" strokeWidth="3.2" strokeLinejoin="round" />
    <path d="M128 82 C 92 84, 58 100, 74 118 C 88 130, 118 112, 128 90Z" fill="url(#bfWingLow)" stroke="#0F172A" strokeWidth="3" strokeLinejoin="round" />
    {/* Butterfly Right Upper & Lower */}
    <path d="M132 72 C 168 22, 226 18, 212 64 C 206 84, 164 90, 132 80Z" fill="url(#bfWingL)" stroke="#0F172A" strokeWidth="3.2" strokeLinejoin="round" />
    <path d="M132 82 C 168 84, 202 100, 186 118 C 172 130, 142 112, 132 90Z" fill="url(#bfWingLow)" stroke="#0F172A" strokeWidth="3" strokeLinejoin="round" />
    {/* Inner glowing dots */}
    <circle cx="80" cy="54" r="6" fill="#FDE047" opacity="0.9" />
    <circle cx="180" cy="54" r="6" fill="#FDE047" opacity="0.9" />
    <circle cx="96" cy="100" r="4.5" fill="#FFFFFF" opacity="0.85" />
    <circle cx="164" cy="100" r="4.5" fill="#FFFFFF" opacity="0.85" />
    {/* Body & Antennae */}
    <ellipse cx="130" cy="78" rx="6.5" ry="26" fill="#0F172A" />
    <path d="M127 54 C 122 38, 112 32, 108 35" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M133 54 C 138 38, 148 32, 152 35" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
    {/* Graduation Cap above butterfly */}
    <g transform="translate(130 22)">
      <polygon points="0,-16 26,-6 0,4 -26,-6" fill="#1E3A8A" stroke="#FFFFFF" strokeWidth="1.5" />
      <path d="M-13,-1 L-13,8 Q0,13 13,8 L13,-1" fill="#0F172A" />
      <line x1="22" y1="-5" x2="24" y2="10" stroke="#FACC15" strokeWidth="2.2" />
      <circle cx="24" cy="11" r="2.8" fill="#FACC15" />
    </g>
    {/* Sparkles */}
    <path d="M22 48 L25 56 L33 59 L25 62 L22 70 L19 62 L11 59 L19 56 Z" fill="#38BDF8" />
    <path d="M236 44 L238 50 L244 52 L238 54 L236 60 L234 54 L228 52 L234 50 Z" fill="#EC268F" />
  </svg>
);

const CornerButterfly: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 80 70" className={className} fill="none" aria-hidden="true">
    <path d="M40 36 C 18 4, 2 18, 12 40 C 16 48, 32 48, 40 42Z" fill="#EC268F" stroke="#1E293B" strokeWidth="2" />
    <path d="M40 38 C 22 44, 14 58, 28 62 C 36 64, 40 50, 40 44Z" fill="#FACC15" stroke="#1E293B" strokeWidth="2" />
    <path d="M40 36 C 62 4, 78 18, 68 40 C 64 48, 48 48, 40 42Z" fill="#2563EB" stroke="#1E293B" strokeWidth="2" />
    <path d="M40 38 C 58 44, 66 58, 52 62 C 44 64, 40 50, 40 44Z" fill="#38BDF8" stroke="#1E293B" strokeWidth="2" />
    <ellipse cx="40" cy="39" rx="3" ry="14" fill="#0F172A" />
  </svg>
);

const BookStackGraphic: React.FC<{ spines: [string, string, string, string] }> = ({ spines }) => (
  <svg viewBox="0 0 215 170" className="w-[172px] h-[136px]" fill="none" aria-hidden="true">
    {/* Green foliage backdrop */}
    <path d="M22 145 C -2 115, 6 70, 32 84 C 42 92, 34 126, 22 145Z" fill="#22C55E" />
    <path d="M12 120 C -6 92, 8 54, 28 68 C 36 74, 26 104, 12 120Z" fill="#4ADE80" />
    <path d="M190 140 C 214 114, 210 68, 184 82 C 176 90, 182 120, 190 140Z" fill="#16A34A" />
    {/* Pencils in blue cup */}
    <g transform="translate(154 78)">
      <rect x="6" y="0" width="8" height="44" rx="2" fill="#FACC15" transform="rotate(-14 10 22)" />
      <rect x="18" y="-4" width="8" height="48" rx="2" fill="#EF4444" transform="rotate(6 22 22)" />
      <rect x="28" y="4" width="8" height="40" rx="2" fill="#38BDF8" transform="rotate(18 32 24)" />
      <path d="M2 30 L44 30 L40 76 L6 76 Z" fill="#0284C7" stroke="#0369A1" strokeWidth="2" />
      <ellipse cx="23" cy="30" rx="21" ry="4" fill="#38BDF8" />
    </g>
    {/* 4 Colorful Stacked Books */}
    {/* Book 4 (bottom - Purple/Magenta) */}
    <rect x="28" y="128" width="136" height="24" rx="6" fill="#A21CAF" stroke="#701A75" strokeWidth="2" />
    <text x="96" y="145" textAnchor="middle" fill="#FFFFFF" fontWeight="800" fontSize="13" fontFamily="Plus Jakarta Sans, sans-serif">
      {spines[3] || 'Succeed'}
    </text>
    {/* Book 3 (Pink/Red) */}
    <rect x="20" y="106" width="138" height="23" rx="6" fill="#E11D48" stroke="#9F1239" strokeWidth="2" />
    <text x="89" y="122" textAnchor="middle" fill="#FFFFFF" fontWeight="800" fontSize="13" fontFamily="Plus Jakarta Sans, sans-serif">
      {spines[2] || 'Grow'}
    </text>
    {/* Book 2 (Blue) */}
    <rect x="30" y="84" width="130" height="23" rx="6" fill="#2563EB" stroke="#1E3A8A" strokeWidth="2" />
    <text x="95" y="100" textAnchor="middle" fill="#FFFFFF" fontWeight="800" fontSize="13" fontFamily="Plus Jakarta Sans, sans-serif">
      {spines[1] || 'Study'}
    </text>
    {/* Book 1 (Top - Green) */}
    <rect x="22" y="61" width="132" height="24" rx="6" fill="#16A34A" stroke="#14532D" strokeWidth="2" />
    <text x="88" y="77" textAnchor="middle" fill="#FFFFFF" fontWeight="800" fontSize="13" fontFamily="Plus Jakarta Sans, sans-serif">
      {spines[0] || 'Dream'}
    </text>
    {/* Graduation Cap */}
    <g transform="translate(88 38)">
      <path d="M-26 6 L-24 22 Q0 30 24 22 L26 6 Z" fill="#1E293B" />
      <polygon points="0,-16 58,0 0,16 -58,0" fill="#0F172A" stroke="#475569" strokeWidth="1.8" />
      <line x1="48" y1="3" x2="54" y2="28" stroke="#FACC15" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="54" cy="30" r="4.5" fill="#FACC15" />
    </g>
  </svg>
);

const SubjectIconSvg: React.FC<{ icon: PosterSubjectIcon }> = ({ icon }) => {
  if (icon === 'math') {
    return (
      <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none">
        <line x1="14" y1="3" x2="14" y2="25" stroke="#FFF" strokeWidth="1.4" opacity="0.65" />
        <line x1="3" y1="14" x2="25" y2="14" stroke="#FFF" strokeWidth="1.4" opacity="0.65" />
        <path d="M5 8.5 H11 M8 5.5 V11.5" stroke="#FFF" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M17 8.5 H23" stroke="#FFF" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M6 17.5 L10 21.5 M10 17.5 L6 21.5" stroke="#FFF" strokeWidth="2" strokeLinecap="round" />
        <circle cx="20" cy="17.2" r="1.2" fill="#FFF" />
        <path d="M17 19.8 H23" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="20" cy="22.4" r="1.2" fill="#FFF" />
      </svg>
    );
  }
  if (icon === 'science') {
    return (
      <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none">
        <path d="M10 4 H18 M11 4 V11 L5.5 21.5 C5 22.8 5.9 24 7.3 24 H20.7 C22.1 24 23 22.8 22.5 21.5 L17 11 V4" stroke="#FFF" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M8.5 18 H19.5 L21 21.8 H7 L8.5 18Z" fill="#FFF" opacity="0.9" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none">
      <path d="M4 6.5 Q9 4.5 14 7.5 Q19 4.5 24 6.5 V21 Q19 19 14 22 Q9 19 4 21 Z" fill="#FFF" opacity="0.95" />
      <line x1="14" y1="7.5" x2="14" y2="22" stroke="#1E3A8A" strokeWidth="1.8" />
      {icon === 'grid' && (
        <>
          <line x1="7" y1="11" x2="11.5" y2="11" stroke="#9333EA" strokeWidth="1.3" />
          <line x1="7" y1="14.5" x2="11.5" y2="14.5" stroke="#9333EA" strokeWidth="1.3" />
          <line x1="16.5" y1="11" x2="21" y2="11" stroke="#9333EA" strokeWidth="1.3" />
          <line x1="16.5" y1="14.5" x2="21" y2="14.5" stroke="#9333EA" strokeWidth="1.3" />
        </>
      )}
    </svg>
  );
};

interface PosterDocumentSheetProps {
  config: PosterConfig;
  isPrintMode?: boolean;
  fluidPreview?: boolean;
  sheetRef?: React.RefObject<HTMLDivElement | null>;
}

/**
 * Exact A4 Education Flyer matching the uploaded Butterfly Study Point design.
 * Fixed 794×1123 px composition scaled cleanly inside preview or printed full-bleed at 210×297 mm.
 */
export const PosterDocumentSheet: React.FC<PosterDocumentSheetProps> = ({
  config,
  isPrintMode = false,
  fluidPreview = false,
  sheetRef,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (!fluidPreview || !containerRef.current) return;
    const el = containerRef.current;
    const update = () => {
      const cw = el.clientWidth;
      if (cw > 0) setScale(cw / POSTER_WIDTH_PX);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fluidPreview]);

  const logoRadiusClass =
    config.logoShape === 'circle'
      ? 'rounded-full object-cover border-2 border-white shadow-md'
      : config.logoShape === 'rounded'
        ? 'rounded-2xl object-contain bg-white/80 p-1 shadow-sm'
        : 'object-contain';

  const posterContent = (
    <div
      ref={sheetRef}
      data-testid="poster-document-canvas"
      className="relative overflow-hidden bg-white text-slate-900 select-none"
      style={{
        width: `${POSTER_WIDTH_PX}px`,
        height: `${POSTER_HEIGHT_PX}px`,
        background:
          'radial-gradient(circle at 50% 10%, #FFFFFF 0%, #FFFFFF 55%, #F0FDF4 100%)',
        fontFamily: "'Hind Siliguri', 'Noto Sans Bengali', 'Plus Jakarta Sans', sans-serif",
      }}
    >
      {/* Top Left & Right Botanical Leaf Corners */}
      <LeafSprig className="absolute -top-4 -left-5 w-[108px] h-[90px] opacity-95 pointer-events-none" />
      <LeafSprig className="absolute -top-4 -right-5 w-[108px] h-[90px] opacity-95 pointer-events-none" flip />
      {/* Decorative fluttering butterflies */}
      <CornerButterfly className="absolute top-[198px] left-[22px] w-[58px] h-[50px] -rotate-12 pointer-events-none" />
      <CornerButterfly className="absolute bottom-[146px] right-[18px] w-[46px] h-[40px] rotate-12 pointer-events-none" />
      {/* Faint green bottom glow behind wave */}
      <div
        className="absolute bottom-0 inset-x-0 h-[155px] pointer-events-none"
        style={{
          background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, #DCFCE7 60%, #86EFAC 100%)',
        }}
      />

      {/* TOP HEADER ROW */}
      <div className="relative z-10 flex items-start justify-between px-[30px] pt-[14px]">
        {/* Left Hand-Lettered Slogan */}
        <div
          className="w-[152px] pt-[36px] pl-[18px] text-center font-extrabold text-[#1E3A8A] leading-[1.15] -rotate-6"
          style={{ fontSize: '20px' }}
        >
          {config.leftSlogan.split('\n').map((line, i) => (
            <div key={i}>{line}</div>
          ))}
          <div className="text-[#0284C7] text-[17px] leading-none mt-1">♡</div>
        </div>

        {/* Center Crest / Custom Logo + Brand Name */}
        <div className="flex flex-col items-center -mt-[4px]">
          <div className="flex items-center justify-center" style={{ minHeight: '108px' }}>
            {config.logoDataUrl ? (
              <img
                src={config.logoDataUrl}
                alt="Poster Logo"
                className={logoRadiusClass}
                style={{
                  width: `${config.logoSizePx}px`,
                  height: `${config.logoSizePx}px`,
                }}
              />
            ) : config.showDefaultEmblem ? (
              <ButterflyEmblem size={config.logoSizePx} />
            ) : null}
          </div>

          <div
            className="font-black tracking-tight text-center leading-[0.88] -mt-[6px]"
            style={{
              fontFamily: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif",
              fontSize: '56px',
              color: '#1E3A8A',
              textShadow: '2px 2px 0px #FFFFFF, 3px 4px 0px rgba(30,58,138,0.16)',
              transform: 'skewX(-6deg)',
            }}
          >
            {config.brandLine1}
          </div>
          <div
            className="font-black tracking-tight text-center leading-[0.95] mt-[2px]"
            style={{
              fontFamily: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif",
              fontSize: '46px',
              color: '#EC268F',
              textShadow: '2px 2px 0px #FFFFFF, 3px 4px 0px rgba(236,38,143,0.18)',
              transform: 'skewX(-5deg)',
            }}
          >
            {config.brandLine2}
          </div>

          {/* Yellow Brush Highlight Banner */}
          <div className="relative mt-[8px] px-[26px] py-[4px]">
            <div
              className="absolute inset-0 -rotate-1 rounded-[18px]"
              style={{
                background:
                  'linear-gradient(90deg, #FDE047 0%, #FACC15 50%, #FDE047 100%)',
                boxShadow: '0 3px 0 rgba(202,138,4,0.22)',
              }}
            />
            <span className="absolute -left-[18px] top-1/2 -translate-y-1/2 text-[#EC268F] font-black text-[22px] leading-none">
              &#10023;
            </span>
            <span className="absolute -right-[18px] top-1/2 -translate-y-1/2 text-[#EC268F] font-black text-[22px] leading-none">
              &#10023;
            </span>
            <div className="relative font-extrabold text-[#0B162C] text-[24px] tracking-tight whitespace-nowrap">
              {config.highlightBanner}
            </div>
          </div>
        </div>

        {/* Right Brush Slogan + Stacked Books Graphic */}
        <div className="w-[186px] flex flex-col items-end pt-[14px]">
          <div className="relative px-[14px] py-[10px] -rotate-3 text-center">
            <div
              className="absolute inset-0 rounded-[14px]"
              style={{ background: 'linear-gradient(135deg, #FEF08A 0%, #FACC15 100%)' }}
            />
            <div className="relative font-extrabold text-[#0B162C] text-[16px] leading-[1.25]">
              {config.rightSlogan.split('\n').map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>
          <div className="-mt-[6px] -mr-[6px]">
            <BookStackGraphic spines={config.bookSpines} />
          </div>
        </div>
      </div>

      {/* FULL-WIDTH PINK PILL TAGLINE */}
      <div className="relative z-10 px-[58px] -mt-[4px]">
        <div
          className="relative rounded-full px-[26px] py-[7px] text-center border-2 border-[#EC268F]/70 shadow-xs"
          style={{
            background: 'linear-gradient(90deg, #FDF2F8 0%, #FCE7F3 50%, #FDF2F8 100%)',
          }}
        >
          <div className="text-[16px] font-bold text-[#0F172A] leading-[1.3]">
            {config.taglineLine1}
          </div>
          <div className="text-[16.5px] font-extrabold leading-[1.25]">
            <span className="text-[#BE185D]">{config.taglineBrand}</span>
            <span className="text-[#0F172A]">{config.taglineLine2}</span>
          </div>
        </div>
      </div>

      {/* MAIN TWO-COLUMN BODY */}
      <div className="relative z-10 grid grid-cols-12 gap-[16px] px-[24px] mt-[10px] items-start">
        {/* LEFT COLUMN (6 cols) */}
        <div className="col-span-6 space-y-[8px]">
          {/* Section 1: বিশেষ গুরুত্ব দিয়ে পড়ানো হবে */}
          <div>
            <div className="inline-flex items-center gap-[8px] px-[14px] py-[5px] rounded-full bg-[#1E3A8A] text-white font-extrabold text-[17px] shadow-sm relative z-10">
              <span className="text-[15px] leading-none">📣</span>
              <span>{config.subjectsHeading}</span>
            </div>
            <div className="bg-white/95 border-[1.5px] border-[#93C5FD] rounded-[18px] -mt-[11px] pt-[16px] pb-[8px] px-[9px] space-y-[5.5px] shadow-xs">
              {config.subjects.map((sub) => {
                const st = SUBJECT_STYLES[sub.colorKey] || SUBJECT_STYLES.blue;
                return (
                  <div
                    key={sub.id}
                    className="flex items-center gap-[9px] rounded-full px-[7px] py-[4.5px]"
                    style={{ backgroundColor: st.bg }}
                  >
                    <div
                      className="w-[38px] h-[38px] rounded-full flex items-center justify-center shrink-0 shadow-xs"
                      style={{ backgroundColor: st.badge }}
                    >
                      <SubjectIconSvg icon={sub.iconType} />
                    </div>
                    <div className="flex items-center gap-[6px] min-w-0 leading-[1.18]">
                      <span className="font-black text-[#0B162C] text-[17px] shrink-0">
                        {sub.name}
                      </span>
                      <span className="text-slate-600 font-bold text-[12px] shrink-0">—</span>
                      <span className="text-[12px] font-semibold text-[#1E293B] leading-[1.18]">
                        {sub.description}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: আমাদের বিশেষ সুবিধাসমূহ */}
          <div>
            <div
              className="inline-flex items-center gap-[8px] px-[14px] py-[5px] rounded-full text-white font-extrabold text-[16.5px] shadow-sm relative z-10"
              style={{ background: 'linear-gradient(90deg, #EC268F 0%, #DB2777 100%)' }}
            >
              <span className="text-[#FDE047] text-[15px] leading-none">★</span>
              <span>{config.facilitiesHeading}</span>
            </div>
            <div className="bg-[#FFFDF5] border-[1.5px] border-[#F9A8D4] rounded-[18px] -mt-[11px] pt-[16px] pb-[8px] px-[13px] space-y-[3.5px] shadow-xs">
              {config.facilities.map((line, i) => (
                <div key={i} className="flex items-start gap-[7px] text-[13px] font-bold text-[#0F172A] leading-[1.22]">
                  <span className="w-[17px] h-[17px] rounded-full bg-[#15803D] text-white text-[10.5px] flex items-center justify-center shrink-0 mt-[1px]">
                    ✓
                  </span>
                  <span>{line}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: গ্রামবাসীর জন্য আমাদের বিশেষ উদ্যোগ */}
          <div>
            <div
              className="inline-flex items-center gap-[8px] px-[13px] py-[5px] rounded-full text-white font-extrabold text-[15px] shadow-sm relative z-10"
              style={{ background: 'linear-gradient(90deg, #16A34A 0%, #15803D 100%)' }}
            >
              <span className="text-[14px] leading-none">👥</span>
              <span>{config.initiativeHeading}</span>
            </div>
            <div className="bg-white/95 border-[1.5px] border-[#86EFAC] rounded-[16px] -mt-[11px] pt-[15px] pb-[9px] px-[12px] text-center text-[12.6px] font-bold text-[#0F172A] leading-[1.3] shadow-xs">
              {config.initiativeBody}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (6 cols) */}
        <div className="col-span-6 space-y-[12px]">
          {/* Section 1: বিশেষ ব্যাচ */}
          <div className="space-y-[8px]">
            <div className="inline-flex items-center gap-[8px] px-[18px] py-[6px] rounded-full bg-[#1E3A8A] text-white font-extrabold text-[18px] shadow-sm">
              <span className="text-[16px] leading-none">📣</span>
              <span>{config.batchesHeading}</span>
            </div>
            <div className="space-y-[7px] pl-[10px]">
              {config.batches.map((b, i) => (
                <div
                  key={i}
                  className="relative flex items-center justify-center gap-[8px] px-[16px] py-[7px] rounded-[24px] text-white font-extrabold text-[18.5px] shadow-sm -rotate-1"
                  style={{
                    background:
                      i % 2 === 0
                        ? 'linear-gradient(90deg, #6D28D9 0%, #9333EA 50%, #7E22CE 100%)'
                        : 'linear-gradient(90deg, #A21CAF 0%, #C026D3 50%, #9333EA 100%)',
                  }}
                >
                  <span className="text-[#FDE047] text-[18px] leading-none">★</span>
                  <span>{b}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: দক্ষ ও যোগ্য শিক্ষকমণ্ডলী */}
          <div>
            <div className="inline-flex items-center gap-[8px] px-[16px] py-[6px] rounded-full bg-[#1E3A8A] text-white font-extrabold text-[17.5px] shadow-sm relative z-10">
              <span className="text-[17px] leading-none">🎓</span>
              <span>{config.teachersHeading}</span>
            </div>
            <div className="bg-white/95 border-[1.5px] border-[#93C5FD] rounded-[18px] -mt-[12px] pt-[18px] pb-[10px] px-[10px] space-y-[6px] shadow-xs">
              {config.teachers.map((t, idx) => {
                const st = TEACHER_STYLES[t.colorKey] || TEACHER_STYLES.pink;
                return (
                  <div
                    key={t.id}
                    className="flex items-center gap-[10px] rounded-[14px] px-[8px] py-[5.5px]"
                    style={{ backgroundColor: st.bg }}
                  >
                    <div
                      className="w-[34px] h-[34px] rounded-full flex items-center justify-center text-white font-black text-[18px] shrink-0 shadow-xs"
                      style={{ backgroundColor: st.badge }}
                    >
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0 leading-[1.18]">
                      <div className="font-extrabold text-[#0B162C] text-[14.5px] truncate">
                        {t.name}
                      </div>
                      <div className="text-[10.8px] font-semibold text-[#1E293B] truncate">
                        {t.degree}
                      </div>
                      <div className="text-[10.4px] font-bold text-[#334155] truncate">
                        {t.institution}
                      </div>
                    </div>
                    <MiniLeafAccent color={st.leaf} />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Class Start Banner */}
          <div className="flex items-center justify-center pt-[2px]">
            <div className="relative flex items-center gap-[10px] px-[18px] py-[6px] -rotate-1">
              <div
                className="w-[40px] h-[40px] rounded-[12px] flex items-center justify-center text-white text-[20px] shadow-sm shrink-0"
                style={{ background: 'linear-gradient(135deg, #EC268F 0%, #DB2777 100%)' }}
              >
                📅
              </div>
              <div className="leading-[1.1]">
                <div className="text-[16px] font-extrabold text-[#BE185D]">
                  {config.classStartLabel}
                </div>
                <div
                  className="text-[19px] font-black text-[#0B162C] px-[10px] py-[2px] rounded-[8px]"
                  style={{ background: '#FDE047' }}
                >
                  {config.classStartDate}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM DEEP NAVY WAVE FOOTER */}
      <div className="absolute bottom-0 inset-x-0 z-10 h-[136px]">
        <svg
          viewBox="0 0 794 136"
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 24 Q 185 0, 397 16 T 794 6 L 794 136 L 0 136 Z" fill="#16A34A" />
          <path d="M0 31 Q 220 7, 430 22 T 794 14 L 794 136 L 0 136 Z" fill="#0F2A5E" />
        </svg>

        {/* Bottom-left mini books decoration */}
        <svg viewBox="0 0 120 90" className="absolute left-[10px] top-[12px] w-[104px] h-[78px]" fill="none" aria-hidden="true">
          <rect x="10" y="54" width="70" height="14" rx="4" fill="#16A34A" transform="rotate(-10 45 61)" />
          <rect x="14" y="40" width="66" height="14" rx="4" fill="#E11D48" transform="rotate(-10 47 47)" />
          <rect x="18" y="26" width="62" height="14" rx="4" fill="#0284C7" transform="rotate(-10 49 33)" />
          <circle cx="84" cy="56" r="10" fill="#F472B6" />
          <circle cx="84" cy="56" r="4" fill="#FDE047" />
          <circle cx="62" cy="70" r="8" fill="#FBCFE8" />
          <circle cx="62" cy="70" r="3" fill="#FACC15" />
        </svg>

        {/* Contact Info Columns */}
        <div className="relative z-10 flex items-center justify-between pl-[122px] pr-[24px] pt-[24px] text-white">
          <div className="flex items-center gap-[10px] max-w-[270px]">
            <div className="w-[34px] h-[34px] rounded-full bg-[#EC268F] flex items-center justify-center text-[17px] shrink-0 shadow-sm">
              📍
            </div>
            <div className="leading-[1.2]">
              <div className="font-extrabold text-[14.5px] text-white">{config.addressLabel}</div>
              <div className="font-bold text-[13px] text-slate-100">{config.addressText}</div>
            </div>
          </div>

          <div className="w-[2px] h-[40px] bg-white/40 rounded-full" />

          <div className="flex items-center gap-[10px]">
            <div className="w-[34px] h-[34px] rounded-full bg-[#22C55E] flex items-center justify-center text-[18px] shrink-0 shadow-sm">
              📞
            </div>
            <div className="leading-[1.12]">
              <div className="font-bold text-[13.5px] text-white">{config.contactLabel}</div>
              <div
                className="font-black text-[#FDE047] tracking-tight"
                style={{ fontSize: '24px', fontFamily: "'Hind Siliguri', 'Plus Jakarta Sans', sans-serif" }}
              >
                {config.contactPhone}
              </div>
            </div>
          </div>

          <div className="text-right font-extrabold text-[12.5px] leading-[1.15] text-white/95 -rotate-6">
            {config.footerRightSlogan.split('\n').map((line, i) => (
              <div key={i}>{line}</div>
            ))}
            <span className="text-[#FDE047]">♡</span>
          </div>
        </div>

        {/* Bottom Red Memorial Ribbon */}
        {config.showMemorialRibbon && config.memorialText.trim() && (
          <div className="relative z-10 flex justify-center mt-[6px]">
            <div
              className="inline-flex items-center gap-[14px] px-[34px] py-[3px] rounded-full text-[#FDE047] font-black text-[20px] shadow-md"
              style={{
                background: 'linear-gradient(90deg, #B91C1C 0%, #DC2626 50%, #B91C1C 100%)',
                border: '1.5px solid #FCA5A5',
              }}
            >
              <span className="text-[15px] tracking-widest">★★★</span>
              <span>{config.memorialText}</span>
              <span className="text-[15px] tracking-widest">★★★</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (isPrintMode) {
    return (
      <div
        className="print-page overflow-hidden bg-white mx-auto"
        style={{ width: '210mm', height: '297mm' }}
      >
        <div
          style={{
            transform: `scale(${210 / (POSTER_WIDTH_PX * (25.4 / 96))})`,
            transformOrigin: 'top left',
            width: `${POSTER_WIDTH_PX}px`,
            height: `${POSTER_HEIGHT_PX}px`,
          }}
        >
          {posterContent}
        </div>
      </div>
    );
  }

  if (fluidPreview) {
    return (
      <div
        ref={containerRef}
        className="w-full mx-auto relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg bg-white"
        style={{
          maxWidth: '640px',
          aspectRatio: `${POSTER_WIDTH_PX} / ${POSTER_HEIGHT_PX}`,
        }}
      >
        <div
          style={{
            width: `${POSTER_WIDTH_PX}px`,
            height: `${POSTER_HEIGHT_PX}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          {posterContent}
        </div>
      </div>
    );
  }

  return posterContent;
};
