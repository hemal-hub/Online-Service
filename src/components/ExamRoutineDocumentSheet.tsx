import React, { useId } from 'react';
import { ExamRoutineData, ExamRoutineDesignId } from '../types';
import { MADRASA_PAGE_DIMENSIONS, resolvePageSize } from '../utils/madrasaWeeklyLogic';
import {
  resolveDocumentFontFamily,
  resolveDocumentFontScale,
} from '../utils/documentFontLogic';

const ROUTINE_TEXT_PX_SIZES = [
  8, 8.1, 8.5, 8.6, 8.8, 9, 9.5, 9.8, 10.5, 10.8, 11, 11.5, 11.6, 11.8, 12,
  12.5, 13, 13.2, 13.5, 14, 14.8, 15, 15.5, 17, 18, 18.5, 19, 20, 22, 24, 26,
] as const;

interface ExamRoutineDocumentSheetProps {
  data: ExamRoutineData;
  isPrintMode?: boolean;
}

const EightPointStar: React.FC<{ color?: string; className?: string }> = ({
  color = '#111827',
  className = 'w-3 h-3 shrink-0 mt-[3px]',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" fill={color} />
    <rect x="4" y="4" width="16" height="16" fill={color} transform="rotate(45 12 12)" />
    <circle cx="12" cy="12" r="2.2" fill="#FFFFFF" />
  </svg>
);

const NooraniCrestEmblem: React.FC<{ color?: string; className?: string }> = ({
  color = '#1E293B',
  className = 'w-14 h-14',
}) => (
  <svg viewBox="0 0 140 120" className={className} aria-hidden="true">
    {/* Radiating Sunburst Rays */}
    <g stroke={color} strokeWidth="1.2" opacity="0.75">
      <line x1="70" y1="14" x2="70" y2="30" />
      <line x1="48" y1="18" x2="55" y2="32" />
      <line x1="92" y1="18" x2="85" y2="32" />
      <line x1="30" y1="28" x2="43" y2="38" />
      <line x1="110" y1="28" x2="97" y2="38" />
    </g>
    {/* Half Sun & Pen Nib / Minaret Crest */}
    <path
      d="M44 54 A26 26 0 0 1 96 54"
      fill="none"
      stroke={color}
      strokeWidth="2.5"
    />
    <path
      d="M52 54 A18 18 0 0 1 88 54"
      fill="none"
      stroke={color}
      strokeWidth="1.4"
      strokeDasharray="3 2"
    />
    <polygon points="70,22 75,38 70,48 65,38" fill={color} />
    {/* Open Book / Quran on Rahal */}
    <path
      d="M28 58 Q49 50 70 62 Q91 50 112 58 L106 82 Q88 74 70 84 Q52 74 34 82 Z"
      fill="#FFFFFF"
      stroke={color}
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    <line x1="70" y1="62" x2="70" y2="84" stroke={color} strokeWidth="2" />
    <path d="M40 64 Q54 59 64 66 M42 71 Q54 67 64 73" fill="none" stroke={color} strokeWidth="1.2" />
    <path d="M100 64 Q86 59 76 66 M98 71 Q86 67 76 73" fill="none" stroke={color} strokeWidth="1.2" />
    {/* Bottom Curved Banner */}
    <path
      d="M18 90 Q70 105 122 90 L116 105 Q70 118 24 105 Z"
      fill="#FFFFFF"
      stroke={color}
      strokeWidth="2"
    />
    <text
      x="70"
      y="102"
      textAnchor="middle"
      fontSize="8.5"
      fontWeight="700"
      fill={color}
    >
      তা&apos;লীমুল কুরআন
    </text>
  </svg>
);

const ControllerBanglaSignature: React.FC<{ color?: string; className?: string }> = ({
  color = '#111827',
  className = 'w-28 h-9',
}) => (
  <svg viewBox="0 0 180 54" className={className} aria-hidden="true">
    <path
      d="M16 32 C22 14, 34 14, 34 28 C34 38, 22 40, 26 24 C32 22, 42 26, 48 16 L48 36 M48 24 C56 18, 66 22, 66 32 C66 38, 56 38, 60 28 C66 20, 76 18, 82 28 C86 36, 94 22, 102 18 L100 35 M12 18 L108 18"
      fill="none"
      stroke={color}
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M118 20 C128 14, 136 24, 128 32 C122 36, 118 26, 128 24 C138 22, 148 18, 154 28 L154 36 M115 18 L166 17 C160 28, 158 38, 168 33"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const RoutineWatermark: React.FC<{
  logoDataUrl?: string;
  showWatermark: boolean;
  institutionNameBn: string;
  color?: string;
}> = ({ logoDataUrl, showWatermark, institutionNameBn, color = '#1E293B' }) => {
  if (!showWatermark) return null;
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none opacity-[0.08] select-none"
    >
      {logoDataUrl ? (
        <img src={logoDataUrl} alt="" className="w-[310px] h-[310px] object-contain" />
      ) : (
        <div className="flex flex-col items-center">
          <NooraniCrestEmblem color={color} className="w-[320px] h-[275px]" />
          {institutionNameBn && (
            <div
              className="text-[19px] font-extrabold tracking-tight text-center max-w-[440px] -mt-2"
              style={{ color }}
            >
              {institutionNameBn}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const ExamRoutineDocumentSheet: React.FC<ExamRoutineDocumentSheetProps> = ({
  data,
  isPrintMode = false,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const scopeAttr = `er-${uid}`;
  const design: ExamRoutineDesignId = data.design || 'noorani-board';
  const pageSize = resolvePageSize(data.pageSize);
  const pageDim = MADRASA_PAGE_DIMENSIONS[pageSize];
  const fontScale = resolveDocumentFontScale(data.fontSizeScale);
  const resolvedFont = resolveDocumentFontFamily(data.fontFamily, 'hind-siliguri');
  const hasCustomFont = Boolean(data.fontFamily);
  const sheetSizeStyle: React.CSSProperties = {
    width: `${pageDim.widthMm}mm`,
    height: `${pageDim.heightMm}mm`,
    fontFamily: resolvedFont,
  };
  const scopedFontCss =
    fontScale === 1 && !hasCustomFont
      ? ''
      : [
          hasCustomFont
            ? `[data-routine-scope="${scopeAttr}"], [data-routine-scope="${scopeAttr}"] .font-cv-serif { font-family: ${resolvedFont} !important; }`
            : '',
          fontScale !== 1
            ? ROUTINE_TEXT_PX_SIZES.map((px) => {
                const esc = String(px).replace('.', '\\.');
                return `[data-routine-scope="${scopeAttr}"] .text-\\[${esc}px\\] { font-size: ${(px * fontScale).toFixed(2)}px !important; }`;
              }).join('\n')
            : '',
        ]
          .filter(Boolean)
          .join('\n');
  const renderScopedFontStyle = () =>
    scopedFontCss ? <style>{scopedFontCss}</style> : null;
  const showAfternoon = data.showAfternoonColumn !== false;
  const extraCols = (data.extraColumns || []).filter((c) => c && c.id);
  const hasExtraCols = extraCols.length > 0;
  const isDenseRows = data.rows.length > 6 || data.instructions.length > 9 || hasExtraCols;
  const hasSecondarySig = Boolean(
    (data.secondaryControllerName && data.secondaryControllerName.trim()) ||
      (data.secondaryControllerTitle && data.secondaryControllerTitle.trim()) ||
      data.secondarySignatureDataUrl
  );

  const renderSignatureGraphic = (strokeColor = '#111827', url?: string, name?: string) =>
    url ? (
      <img
        src={url}
        alt={name || 'স্বাক্ষর'}
        className="h-9 max-w-[140px] object-contain mx-auto"
      />
    ) : (
      <ControllerBanglaSignature color={strokeColor} className="w-32 h-9 mx-auto" />
    );

  const renderSecondarySignatureGraphic = (strokeColor = '#111827') =>
    data.secondarySignatureDataUrl ? (
      <img
        src={data.secondarySignatureDataUrl}
        alt={data.secondaryControllerName || 'স্বাক্ষর'}
        className="h-9 max-w-[140px] object-contain mx-auto"
      />
    ) : (
      <div className="h-9 w-28 mx-auto" aria-hidden="true" />
    );

  const renderSignatoryFooter = (
    titleColorClass: string,
    nameColorClass: string,
    strokeHex: string,
    borderClass = '',
    leftMeta?: React.ReactNode
  ) => (
    <footer className="relative z-10 flex flex-col gap-1.5 mt-auto pt-2">
      {data.footerNote && data.footerNote.trim() && (
        <div className="text-center text-[10.8px] font-bold text-slate-800 border-t border-dashed border-slate-400/70 pt-1">
          {data.footerNote}
        </div>
      )}
      <div
        className={`flex items-end gap-4 ${
          hasSecondarySig || leftMeta ? 'justify-between' : 'justify-end'
        }`}
      >
        {hasSecondarySig ? (
          <div className="text-center min-w-[165px] space-y-0.5">
            <div className={`text-[11.5px] font-bold ${titleColorClass}`}>
              {data.secondaryControllerTitle || ''}
            </div>
            {renderSecondarySignatureGraphic(strokeHex)}
            <div
              className={`${borderClass} text-[12px] font-extrabold ${nameColorClass}`}
            >
              {data.secondaryControllerName || ''}
            </div>
          </div>
        ) : leftMeta ? (
          leftMeta
        ) : null}

        <div className="text-center min-w-[165px] space-y-0.5">
          <div className={`text-[12px] font-bold ${titleColorClass}`}>
            {data.controllerTitle}
          </div>
          {renderSignatureGraphic(strokeHex, data.signatureDataUrl, data.controllerName)}
          <div className={`${borderClass} text-[12.5px] font-extrabold ${nameColorClass}`}>
            {data.controllerName}
          </div>
        </div>
      </div>
    </footer>
  );

  /* ========================================================================= */
  /* DESIGN 1: NOORANI BOARD (Faithful Geometric Lattice Match to User PDF)    */
  /* ========================================================================= */
  if (design === 'noorani-board') {
    const patternId = `noorani-tile-${uid}`;
    return (
      <div
        data-testid="exam-routine-sheet"
        data-design="noorani-board"
        data-page-size={pageSize}
        data-routine-scope={scopeAttr}
        data-font-scale={fontScale}
        className={`a4-sheet-exact print-page relative bg-white text-slate-950 select-none ${
          isPrintMode ? '' : 'shadow-xl border border-slate-300'
        }`}
        style={{ ...sheetSizeStyle, padding: '4.5mm' }}
      >
        {renderScopedFontStyle()}
        {/* Full-Page Ornate Geometric Lattice Frame */}
        <svg
          className="absolute inset-[4.5mm] w-[calc(100%-9mm)] h-[calc(100%-9mm)] pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <pattern id={patternId} width="24" height="24" patternUnits="userSpaceOnUse">
              <rect width="24" height="24" fill="#FFFFFF" />
              <rect x="0.6" y="0.6" width="22.8" height="22.8" fill="none" stroke="#111827" strokeWidth="1" />
              {/* Outer Black Diamond */}
              <polygon points="12,1.5 22.5,12 12,22.5 1.5,12" fill="#111827" />
              {/* Inner White Diamond */}
              <polygon points="12,5 19,12 12,19 5,12" fill="#FFFFFF" />
              {/* Center Black 4-Point Star / Diamond */}
              <polygon points="12,7.8 16.2,12 12,16.2 7.8,12" fill="#111827" />
              <circle cx="12" cy="12" r="1.4" fill="#FFFFFF" />
              {/* Corner Dots */}
              <circle cx="3.2" cy="3.2" r="1.1" fill="#111827" />
              <circle cx="20.8" cy="3.2" r="1.1" fill="#111827" />
              <circle cx="3.2" cy="20.8" r="1.1" fill="#111827" />
              <circle cx="20.8" cy="20.8" r="1.1" fill="#111827" />
            </pattern>
          </defs>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill={`url(#${patternId})`}
            stroke="#111827"
            strokeWidth="2.5"
          />
          <rect
            x="24"
            y="24"
            width="calc(100% - 48px)"
            height="calc(100% - 48px)"
            fill="#FFFFFF"
            stroke="#111827"
            strokeWidth="2.2"
          />
          <rect
            x="27"
            y="27"
            width="calc(100% - 54px)"
            height="calc(100% - 54px)"
            fill="none"
            stroke="#111827"
            strokeWidth="0.9"
          />
        </svg>

        {/* Inner Content Sheet */}
        <div
          className="relative z-10 w-full h-full flex flex-col justify-between"
          style={{ padding: '10.5mm 11mm 9mm' }}
        >
          {/* Top Arabic + Bilingual Header */}
          <header className="space-y-0.5">
            {data.arabicHeader && (
              <div
                dir="rtl"
                className="font-arabic-naskh text-[26px] font-bold text-center text-[#111827] leading-[1.15] tracking-normal"
              >
                {data.arabicHeader}
              </div>
            )}

            <div className="grid grid-cols-[1fr_66px_1.12fr] items-center gap-1 pt-0.5">
              {/* Left Bangla Name & Office */}
              <div className="text-center leading-tight">
                <div className="text-[13.5px] font-extrabold text-slate-950 leading-[1.2]">
                  {data.institutionNameBn}
                </div>
                {data.addressBn && (
                  <div className="text-[8.6px] font-semibold text-slate-800 mt-0.5 leading-[1.24]">
                    {data.addressBn}
                  </div>
                )}
              </div>

              {/* Center Crest / Custom Logo */}
              <div className="flex items-center justify-center">
                {data.logoDataUrl ? (
                  <img
                    src={data.logoDataUrl}
                    alt={data.institutionNameBn}
                    className="w-[54px] h-[54px] object-contain"
                  />
                ) : (
                  <NooraniCrestEmblem color="#1E293B" className="w-[62px] h-[52px]" />
                )}
              </div>

              {/* Right English Name & Office */}
              <div className="text-center leading-tight">
                <div className="font-cv-serif text-[8.8px] font-extrabold text-slate-950 leading-[1.2] tracking-[-0.03em] uppercase">
                  {data.institutionNameEn}
                </div>
                {data.addressEn && (
                  <div className="font-cv-serif text-[8.1px] font-semibold text-slate-800 mt-0.5 leading-[1.22]">
                    {data.addressEn}
                  </div>
                )}
              </div>
            </div>

            {/* Website / Contact Divider Line */}
            {data.websiteOrPhone ? (
              <div className="flex items-center gap-2 pt-0.5">
                <div className="flex-1 h-[1.5px] bg-slate-900" />
                <span className="font-cv-serif text-[11px] font-bold text-slate-950 tracking-wide px-1">
                  {data.websiteOrPhone}
                </span>
                <div className="flex-1 h-[1.5px] bg-slate-900" />
              </div>
            ) : (
              <div className="h-[1.5px] bg-slate-900 my-1" />
            )}

            {/* Exam Title & Capsule Badge */}
            <div className="text-center pt-1 pb-1.5 space-y-1.5">
              <h1 className="text-[18.5px] font-extrabold text-slate-950 tracking-tight leading-tight">
                {data.examTitle}
              </h1>
              {data.routineBadgeText && (
                <div className="flex justify-center">
                  <div className="inline-block px-10 py-[3px] rounded-[16px] bg-[#222222] text-white text-[17px] font-extrabold tracking-wide border-[2px] border-white outline outline-[2px] outline-[#222222]">
                    {data.routineBadgeText}
                  </div>
                </div>
              )}
            </div>
          </header>

          {/* Center Canvas with Watermark + Routine Table + Instructions */}
          <div className="relative flex-1 flex flex-col pt-1 gap-5">
            <RoutineWatermark
              logoDataUrl={data.logoDataUrl}
              showWatermark={data.showWatermark}
              institutionNameBn={data.institutionNameBn}
              color="#334155"
            />

            {/* Main Schedule Table inside Rounded Double Frame */}
            <div className="relative z-10 rounded-[14px] border-[2px] border-slate-900 p-[3px] bg-white/65">
              <div className="rounded-[10px] border-[1.2px] border-slate-900 overflow-hidden">
                <table className="w-full border-collapse text-center">
                  <thead>
                    <tr className={`bg-[#545454] text-white font-bold ${hasExtraCols ? 'text-[13px]' : 'text-[15px]'}`}>
                      <th className={`py-2 px-2 border-r border-slate-300/70 ${hasExtraCols ? '' : 'w-[19%]'}`}>
                        {data.colDateLabel}
                      </th>
                      <th className={`py-2 px-2 border-r border-slate-300/70 ${hasExtraCols ? '' : 'w-[16%]'}`}>
                        {data.colDayLabel}
                      </th>
                      <th
                        className={`py-2 px-2 ${
                          showAfternoon || hasExtraCols ? 'border-r border-slate-300/70' : ''
                        } ${hasExtraCols ? '' : showAfternoon ? 'w-[30%]' : 'w-[65%]'}`}
                      >
                        {data.colMorningLabel}
                      </th>
                      {showAfternoon && (
                        <th
                          className={`py-2 px-2 ${
                            hasExtraCols ? 'border-r border-slate-300/70' : 'w-[35%]'
                          }`}
                        >
                          {data.colAfternoonLabel}
                        </th>
                      )}
                      {extraCols.map((col, cIdx) => (
                        <th
                          key={col.id}
                          className={`py-2 px-2 ${
                            cIdx < extraCols.length - 1 ? 'border-r border-slate-300/70' : ''
                          }`}
                        >
                          {col.label || 'কলাম'}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="text-slate-950">
                    {data.rows.map((row) => (
                      <tr key={row.id} className="border-t-[2px] border-slate-800">
                        <td
                          className={`border-r-[1.8px] border-slate-800 px-2 font-bold font-mono-num ${
                            isDenseRows ? 'py-1.5 text-[12.5px]' : 'py-2.5 text-[15.5px]'
                          }`}
                        >
                          {row.dateText || ''}
                        </td>
                        <td
                          className={`border-r-[1.8px] border-slate-800 px-2 font-bold ${
                            isDenseRows ? 'py-1.5 text-[12.5px]' : 'py-2.5 text-[15.5px]'
                          }`}
                        >
                          {row.dayName || ''}
                        </td>
                        <td
                          className={`${
                            showAfternoon || hasExtraCols ? 'border-r-[1.8px] border-slate-800' : ''
                          } px-2.5 font-bold leading-tight ${
                            isDenseRows ? 'py-1.5 text-[12.5px]' : 'py-2.5 text-[15.5px]'
                          }`}
                        >
                          <span>{row.morningSubject || ''}</span>
                          {row.morningTag && (
                            <span className="inline-block ml-1 text-[10.5px] font-semibold">
                              {row.morningTag}
                            </span>
                          )}
                        </td>
                        {showAfternoon && (
                          <td
                            className={`${
                              hasExtraCols ? 'border-r-[1.8px] border-slate-800' : ''
                            } px-2.5 font-bold leading-[1.22] ${
                              isDenseRows ? 'py-1.5 text-[12px]' : 'py-2 text-[14.8px]'
                            }`}
                          >
                            <span>{row.afternoonSubject || ''}</span>
                            {row.afternoonTag && (
                              <span className="inline-block ml-1 text-[11px] font-semibold">
                                {row.afternoonTag}
                              </span>
                            )}
                          </td>
                        )}
                        {extraCols.map((col, cIdx) => (
                          <td
                            key={col.id}
                            className={`${
                              cIdx < extraCols.length - 1 ? 'border-r-[1.8px] border-slate-800' : ''
                            } px-2 font-semibold ${
                              isDenseRows ? 'py-1.5 text-[12px]' : 'py-2 text-[13.5px]'
                            }`}
                          >
                            {row.extraValues?.[col.id] || ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Special Instructions Section */}
            <section className="relative z-10 space-y-2 mt-1">
              {data.instructionsHeading && (
                <div>
                  <span className="inline-block bg-[#2D2D2D] text-white px-2.5 py-[2.5px] text-[13.2px] font-bold">
                    {data.instructionsHeading}
                  </span>
                </div>
              )}
              <ul className={isDenseRows ? 'space-y-1' : 'space-y-[5px]'}>
                {data.instructions
                  .filter((line) => line.trim())
                  .map((line, idx) => (
                    <li
                      key={idx}
                      className={`flex items-start gap-2 font-semibold text-slate-950 ${
                        isDenseRows ? 'text-[10.8px] leading-[1.34]' : 'text-[12px] leading-[1.42]'
                      }`}
                    >
                      <EightPointStar color="#111827" className="w-[11px] h-[11px] shrink-0 mt-[3.5px]" />
                      <span className="flex-1">{line}</span>
                    </li>
                  ))}
              </ul>
            </section>
          </div>

          {/* Controller Signature Block */}
          {renderSignatoryFooter('text-slate-900', 'text-slate-950', '#111827')}
        </div>
      </div>
    );
  }

  /* ========================================================================= */
  /* DESIGN 2: ROYAL ACADEMY (Navy & Gold Academic Board Design)               */
  /* ========================================================================= */
  if (design === 'royal-academy') {
    const gradId = `royal-grad-${uid}`;
    return (
      <div
        data-testid="exam-routine-sheet"
        data-design="royal-academy"
        data-page-size={pageSize}
        data-routine-scope={scopeAttr}
        data-font-scale={fontScale}
        className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none flex flex-col justify-between p-7 ${
          isPrintMode ? '' : 'shadow-xl border border-slate-300'
        }`}
        style={sheetSizeStyle}
      >
        {renderScopedFontStyle()}
        <div className="w-full h-full border-[3px] border-[#1E3A8A] rounded-md p-5 flex flex-col gap-4 relative overflow-hidden">
          <RoutineWatermark
            logoDataUrl={data.logoDataUrl}
            showWatermark={data.showWatermark}
            institutionNameBn={data.institutionNameBn}
            color="#1E3A8A"
          />

          {/* Top Diagonal Navy-Gold Banner */}
          <header className="relative z-10 rounded-md overflow-hidden border border-[#1E3A8A]/20 shrink-0">
            <svg viewBox="0 0 700 140" preserveAspectRatio="none" className="w-full h-[132px] block" aria-hidden="true">
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#0B162C" />
                  <stop offset="100%" stopColor="#1E3A8A" />
                </linearGradient>
              </defs>
              <rect width="700" height="140" fill={`url(#${gradId})`} />
              <polygon points="0,126 700,110 700,140 0,140" fill="#D97706" />
              <polygon points="0,132 700,118 700,140 0,140" fill="#FDE68A" opacity="0.4" />
            </svg>
            <div className="absolute inset-0 px-6 pt-1 pb-6 flex items-center gap-4 text-white">
              <div className="w-[66px] h-[66px] rounded-full bg-white p-1.5 shrink-0 flex items-center justify-center shadow-md overflow-hidden">
                {data.logoDataUrl ? (
                  <img src={data.logoDataUrl} alt={data.institutionNameBn} className="w-full h-full object-contain" />
                ) : (
                  <NooraniCrestEmblem color="#1E3A8A" className="w-13 h-12" />
                )}
              </div>
              <div className="flex-1 text-center min-w-0">
                {data.arabicHeader && (
                  <div dir="rtl" className="font-arabic-naskh text-[18px] text-[#FDE68A] leading-tight">
                    {data.arabicHeader}
                  </div>
                )}
                <h1 className="text-[20px] font-extrabold tracking-tight leading-tight truncate">
                  {data.institutionNameBn || data.institutionNameEn}
                </h1>
                {data.institutionNameEn && data.institutionNameBn && (
                  <div className="font-cv-serif text-[9.5px] font-bold text-blue-100 uppercase tracking-wider truncate mt-0.5">
                    {data.institutionNameEn}
                  </div>
                )}
                <div className="text-[9.8px] text-slate-200 truncate mt-0.5">
                  {data.addressBn || data.addressEn}
                </div>
              </div>
            </div>
          </header>

          {/* Exam Title Strip */}
          <div className="relative z-10 text-center space-y-1.5 pt-1">
            <div className="text-[19px] font-extrabold text-[#0B162C]">{data.examTitle}</div>
            {data.routineBadgeText && (
              <span className="inline-block px-7 py-1 rounded-md bg-[#1E3A8A] text-[#FDE68A] text-[14px] font-extrabold tracking-wider">
                {data.routineBadgeText}
              </span>
            )}
          </div>

          {/* Schedule Table */}
          <div className="relative z-10 rounded-lg border-2 border-[#1E3A8A] overflow-hidden bg-white/85">
            <table className="w-full border-collapse text-center">
              <thead>
                <tr className={`bg-[#0B162C] text-white ${hasExtraCols ? 'text-[12.5px]' : 'text-[14px]'} font-bold`}>
                  <th className={`py-2.5 px-2 border-r border-slate-700 ${hasExtraCols ? '' : 'w-[19%]'}`}>{data.colDateLabel}</th>
                  <th className={`py-2.5 px-2 border-r border-slate-700 ${hasExtraCols ? '' : 'w-[16%]'}`}>{data.colDayLabel}</th>
                  <th className={`py-2.5 px-2 ${showAfternoon || hasExtraCols ? 'border-r border-slate-700' : ''} ${hasExtraCols ? '' : showAfternoon ? 'w-[30%]' : 'w-[65%]'}`}>
                    {data.colMorningLabel}
                  </th>
                  {showAfternoon && (
                    <th className={`py-2.5 px-2 ${hasExtraCols ? 'border-r border-slate-700' : 'w-[35%]'}`}>
                      {data.colAfternoonLabel}
                    </th>
                  )}
                  {extraCols.map((col, cIdx) => (
                    <th key={col.id} className={`py-2.5 px-2 ${cIdx < extraCols.length - 1 ? 'border-r border-slate-700' : ''}`}>
                      {col.label || 'কলাম'}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={`border-t border-slate-300 ${idx % 2 === 1 ? 'bg-blue-50/55' : 'bg-white'}`}
                  >
                    <td className="py-2.5 px-2 border-r border-slate-300 font-mono-num font-bold text-[13.5px] text-[#0B162C]">
                      {row.dateText || ''}
                    </td>
                    <td className="py-2.5 px-2 border-r border-slate-300 font-bold text-[13.5px]">
                      {row.dayName || ''}
                    </td>
                    <td className={`py-2.5 px-2 ${showAfternoon || hasExtraCols ? 'border-r border-slate-300' : ''} font-bold text-[14px]`}>
                      <span>{row.morningSubject || ''}</span>
                      {row.morningTag && (
                        <span className="inline-block ml-1 text-[10.5px] font-semibold text-[#1E3A8A]">
                          {row.morningTag}
                        </span>
                      )}
                    </td>
                    {showAfternoon && (
                      <td className={`py-2.5 px-2 ${hasExtraCols ? 'border-r border-slate-300' : ''} font-bold text-[13.5px]`}>
                        <span>{row.afternoonSubject || ''}</span>
                        {row.afternoonTag && (
                          <span className="inline-block ml-1 text-[11px] font-semibold text-[#1E3A8A]">
                            {row.afternoonTag}
                          </span>
                        )}
                      </td>
                    )}
                    {extraCols.map((col, cIdx) => (
                      <td key={col.id} className={`py-2.5 px-2 ${cIdx < extraCols.length - 1 ? 'border-r border-slate-300' : ''} font-semibold text-[12.5px]`}>
                        {row.extraValues?.[col.id] || ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Instructions Card */}
          <div className="relative z-10 rounded-md border border-[#1E3A8A]/30 bg-slate-50/90 p-4 space-y-2 mt-1">
            {data.instructionsHeading && (
              <div className="text-[13.5px] font-extrabold text-[#1E3A8A] border-b border-[#1E3A8A]/20 pb-1">
                {data.instructionsHeading}
              </div>
            )}
            <ul className="space-y-1.5">
              {data.instructions
                .filter((line) => line.trim())
                .map((line, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-[11.6px] leading-[1.42] font-medium text-slate-800">
                    <span className="font-mono-num font-bold text-[#1E3A8A] shrink-0">{idx + 1}.</span>
                    <span>{line}</span>
                  </li>
                ))}
            </ul>
          </div>

          {/* Footer Signature */}
          {renderSignatoryFooter(
            'text-slate-600',
            'text-[#0B162C]',
            '#1E3A8A',
            'border-t border-[#1E3A8A] pt-0.5',
            <div className="text-[10.5px] font-medium text-slate-500">{data.websiteOrPhone}</div>
          )}
        </div>
      </div>
    );
  }

  /* ========================================================================= */
  /* DESIGN 3: MADRASAH EMERALD (Islamic Emerald Filigree & Gold Frame)        */
  /* ========================================================================= */
  if (design === 'madrasah-emerald') {
    return (
      <div
        data-testid="exam-routine-sheet"
        data-design="madrasah-emerald"
        data-page-size={pageSize}
        data-routine-scope={scopeAttr}
        data-font-scale={fontScale}
        className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none ${
          isPrintMode ? '' : 'shadow-xl border border-slate-300'
        }`}
        style={{ ...sheetSizeStyle, padding: '7mm' }}
      >
        {renderScopedFontStyle()}
        <div className="w-full h-full border-[4px] border-double border-[#065F46] p-5 flex flex-col gap-4 relative">
          {/* Ornate Emerald Corners */}
          {[
            'top-1.5 left-1.5',
            'top-1.5 right-1.5 scale-x-[-1]',
            'bottom-1.5 left-1.5 scale-y-[-1]',
            'bottom-1.5 right-1.5 scale-[-1]',
          ].map((pos, idx) => (
            <svg
              key={idx}
              viewBox="0 0 40 40"
              className={`w-8 h-8 absolute ${pos} text-[#065F46]`}
              aria-hidden="true"
            >
              <path d="M2 38 V6 C2 3 3 2 6 2 H38 M8 26 V10 H26" fill="none" stroke="currentColor" strokeWidth="2.5" />
            </svg>
          ))}

          <RoutineWatermark
            logoDataUrl={data.logoDataUrl}
            showWatermark={data.showWatermark}
            institutionNameBn={data.institutionNameBn}
            color="#065F46"
          />

          <header className="relative z-10 text-center space-y-1 border-b-2 border-[#065F46] pb-2">
            {data.arabicHeader && (
              <div dir="rtl" className="font-arabic-naskh text-[24px] font-bold text-[#064E3B] leading-tight">
                {data.arabicHeader}
              </div>
            )}
            <div className="grid grid-cols-[1fr_64px_1.08fr] items-center gap-2">
              <div className="text-center">
                <div className="text-[13.5px] font-extrabold text-[#064E3B] leading-tight">
                  {data.institutionNameBn}
                </div>
                <div className="text-[8.5px] text-slate-700 mt-0.5">{data.addressBn}</div>
              </div>
              <div className="flex justify-center">
                <div className="w-14 h-14 rounded-full border-2 border-[#065F46] bg-[#ECFDF5] p-1 flex items-center justify-center overflow-hidden">
                  {data.logoDataUrl ? (
                    <img src={data.logoDataUrl} alt={data.institutionNameBn} className="w-full h-full object-contain" />
                  ) : (
                    <NooraniCrestEmblem color="#065F46" className="w-12 h-11" />
                  )}
                </div>
              </div>
              <div className="text-center">
                <div className="font-cv-serif text-[8.8px] tracking-[-0.02em] font-extrabold text-[#064E3B] uppercase leading-tight">
                  {data.institutionNameEn}
                </div>
                <div className="font-cv-serif text-[8px] text-slate-700 mt-0.5">{data.addressEn}</div>
              </div>
            </div>
            {data.websiteOrPhone && (
              <div className="text-[10.5px] font-bold text-[#065F46] pt-0.5">{data.websiteOrPhone}</div>
            )}
          </header>

          <div className="relative z-10 text-center space-y-1.5 py-0.5">
            <h1 className="text-[18.5px] font-extrabold text-[#064E3B]">{data.examTitle}</h1>
            {data.routineBadgeText && (
              <div className="inline-block px-9 py-1 rounded-full bg-[#065F46] text-[#FEF3C7] text-[15px] font-extrabold border-2 border-[#D97706]">
                {data.routineBadgeText}
              </div>
            )}
          </div>

          <div className="relative z-10 rounded-lg border-2 border-[#065F46] overflow-hidden bg-white/85">
            <table className="w-full border-collapse text-center">
              <thead>
                <tr className={`bg-[#065F46] text-white ${hasExtraCols ? 'text-[12.5px]' : 'text-[14px]'} font-bold`}>
                  <th className={`py-2 px-2 border-r border-emerald-700 ${hasExtraCols ? '' : 'w-[19%]'}`}>{data.colDateLabel}</th>
                  <th className={`py-2 px-2 border-r border-emerald-700 ${hasExtraCols ? '' : 'w-[16%]'}`}>{data.colDayLabel}</th>
                  <th className={`py-2 px-2 ${showAfternoon || hasExtraCols ? 'border-r border-emerald-700' : ''} ${hasExtraCols ? '' : showAfternoon ? 'w-[30%]' : 'w-[65%]'}`}>
                    {data.colMorningLabel}
                  </th>
                  {showAfternoon && (
                    <th className={`py-2 px-2 ${hasExtraCols ? 'border-r border-emerald-700' : 'w-[35%]'}`}>
                      {data.colAfternoonLabel}
                    </th>
                  )}
                  {extraCols.map((col, cIdx) => (
                    <th key={col.id} className={`py-2 px-2 ${cIdx < extraCols.length - 1 ? 'border-r border-emerald-700' : ''}`}>
                      {col.label || 'কলাম'}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={`border-t border-[#065F46]/45 ${idx % 2 === 1 ? 'bg-[#ECFDF5]/60' : 'bg-white'}`}
                  >
                    <td className="py-2.5 px-2 border-r border-[#065F46]/45 font-mono-num font-bold text-[13.5px]">
                      {row.dateText || ''}
                    </td>
                    <td className="py-2.5 px-2 border-r border-[#065F46]/45 font-bold text-[13.5px]">
                      {row.dayName || ''}
                    </td>
                    <td className={`py-2.5 px-2 ${showAfternoon || hasExtraCols ? 'border-r border-[#065F46]/45' : ''} font-bold text-[14px]`}>
                      <span>{row.morningSubject || ''}</span>
                      {row.morningTag && (
                        <span className="inline-block ml-1 text-[10.5px] font-semibold text-[#065F46]">
                          {row.morningTag}
                        </span>
                      )}
                    </td>
                    {showAfternoon && (
                      <td className={`py-2.5 px-2 ${hasExtraCols ? 'border-r border-[#065F46]/45' : ''} font-bold text-[13.5px]`}>
                        <span>{row.afternoonSubject || ''}</span>
                        {row.afternoonTag && (
                          <span className="inline-block ml-1 text-[11px] font-semibold text-[#065F46]">
                            {row.afternoonTag}
                          </span>
                        )}
                      </td>
                    )}
                    {extraCols.map((col, cIdx) => (
                      <td key={col.id} className={`py-2.5 px-2 ${cIdx < extraCols.length - 1 ? 'border-r border-[#065F46]/45' : ''} font-semibold text-[12.5px]`}>
                        {row.extraValues?.[col.id] || ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className="relative z-10 pt-1 space-y-2">
            {data.instructionsHeading && (
              <div className="inline-block px-3 py-0.5 bg-[#064E3B] text-[#FEF3C7] text-[13px] font-bold rounded-xs">
                {data.instructionsHeading}
              </div>
            )}
            <ul className="space-y-1.5">
              {data.instructions
                .filter((line) => line.trim())
                .map((line, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-[11.8px] leading-[1.4] font-semibold text-slate-900">
                    <EightPointStar color="#065F46" className="w-3 h-3 shrink-0 mt-[3.5px]" />
                    <span>{line}</span>
                  </li>
                ))}
            </ul>
          </section>

          {renderSignatoryFooter('text-[#064E3B]', 'text-[#064E3B]', '#064E3B')}
        </div>
      </div>
    );
  }

  /* ========================================================================= */
  /* DESIGN 4: MODERN TEAL (Layered Wave Header for Schools & Coaching)        */
  /* ========================================================================= */
  if (design === 'modern-teal') {
    const tealId = `teal-wave-${uid}`;
    return (
      <div
        data-testid="exam-routine-sheet"
        data-design="modern-teal"
        data-page-size={pageSize}
        data-routine-scope={scopeAttr}
        data-font-scale={fontScale}
        className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none flex flex-col justify-between ${
          isPrintMode ? '' : 'shadow-xl border border-slate-300'
        }`}
        style={sheetSizeStyle}
      >
        {renderScopedFontStyle()}
        <div className="relative overflow-hidden px-9 pt-6 pb-7">
          <svg viewBox="0 0 800 150" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
            <defs>
              <linearGradient id={tealId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0F766E" />
                <stop offset="100%" stopColor="#0891B2" />
              </linearGradient>
            </defs>
            <path d="M0,0 L800,0 L800,115 C640,145 480,95 260,130 C130,148 45,120 0,128 Z" fill={`url(#${tealId})`} />
            <circle cx="725" cy="30" r="56" fill="#FFFFFF" opacity="0.1" />
          </svg>
          <div className="relative z-10 flex items-center gap-4 text-white">
            <div className="w-[68px] h-[68px] rounded-full bg-white p-1.5 shadow-md shrink-0 flex items-center justify-center overflow-hidden">
              {data.logoDataUrl ? (
                <img src={data.logoDataUrl} alt={data.institutionNameBn} className="w-full h-full object-contain" />
              ) : (
                <NooraniCrestEmblem color="#0F766E" className="w-12 h-11" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              {data.arabicHeader && (
                <div dir="rtl" className="font-arabic-naskh text-[17px] text-teal-100">
                  {data.arabicHeader}
                </div>
              )}
              <h1 className="text-[22px] font-extrabold tracking-tight truncate">
                {data.institutionNameBn || data.institutionNameEn}
              </h1>
              <p className="text-[11px] text-teal-50 truncate">
                {data.addressBn || data.addressEn}
                {data.websiteOrPhone ? ` · ${data.websiteOrPhone}` : ''}
              </p>
            </div>
          </div>
        </div>

        <div className="relative flex-1 px-9 pb-7 pt-2 flex flex-col gap-5">
          <RoutineWatermark
            logoDataUrl={data.logoDataUrl}
            showWatermark={data.showWatermark}
            institutionNameBn={data.institutionNameBn}
            color="#0F766E"
          />

          <div className="relative z-10 text-center space-y-1.5">
            <div className="text-[19px] font-extrabold text-slate-900">{data.examTitle}</div>
            {data.routineBadgeText && (
              <span className="inline-block px-7 py-1 rounded-full bg-[#0F766E] text-white text-[13.5px] font-bold">
                {data.routineBadgeText}
              </span>
            )}
          </div>

          <div className="relative z-10 rounded-xl border border-teal-300 overflow-hidden bg-white/90 shadow-xs">
            <table className="w-full border-collapse text-center">
              <thead>
                <tr className={`bg-[#0F766E] text-white ${hasExtraCols ? 'text-[12.5px]' : 'text-[14px]'} font-bold`}>
                  <th className={`py-2.5 px-2 border-r border-teal-500/40 ${hasExtraCols ? '' : 'w-[19%]'}`}>{data.colDateLabel}</th>
                  <th className={`py-2.5 px-2 border-r border-teal-500/40 ${hasExtraCols ? '' : 'w-[16%]'}`}>{data.colDayLabel}</th>
                  <th className={`py-2.5 px-2 ${showAfternoon || hasExtraCols ? 'border-r border-teal-500/40' : ''} ${hasExtraCols ? '' : showAfternoon ? 'w-[30%]' : 'w-[65%]'}`}>
                    {data.colMorningLabel}
                  </th>
                  {showAfternoon && (
                    <th className={`py-2.5 px-2 ${hasExtraCols ? 'border-r border-teal-500/40' : 'w-[35%]'}`}>
                      {data.colAfternoonLabel}
                    </th>
                  )}
                  {extraCols.map((col, cIdx) => (
                    <th key={col.id} className={`py-2.5 px-2 ${cIdx < extraCols.length - 1 ? 'border-r border-teal-500/40' : ''}`}>
                      {col.label || 'কলাম'}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={`border-t border-teal-200 ${idx % 2 === 1 ? 'bg-teal-50/45' : 'bg-white'}`}
                  >
                    <td className="py-2.5 px-2 border-r border-teal-200 font-mono-num font-bold text-[13.5px]">
                      {row.dateText || ''}
                    </td>
                    <td className="py-2.5 px-2 border-r border-teal-200 font-bold text-[13.5px]">
                      {row.dayName || ''}
                    </td>
                    <td className={`py-2.5 px-2 ${showAfternoon || hasExtraCols ? 'border-r border-teal-200' : ''} font-bold text-[14px]`}>
                      <span>{row.morningSubject || ''}</span>
                      {row.morningTag && (
                        <span className="inline-block ml-1 text-[10.5px] font-semibold text-[#0F766E]">
                          {row.morningTag}
                        </span>
                      )}
                    </td>
                    {showAfternoon && (
                      <td className={`py-2.5 px-2 ${hasExtraCols ? 'border-r border-teal-200' : ''} font-bold text-[13.5px]`}>
                        <span>{row.afternoonSubject || ''}</span>
                        {row.afternoonTag && (
                          <span className="inline-block ml-1 text-[11px] font-semibold text-[#0F766E]">
                            {row.afternoonTag}
                          </span>
                        )}
                      </td>
                    )}
                    {extraCols.map((col, cIdx) => (
                      <td key={col.id} className={`py-2.5 px-2 ${cIdx < extraCols.length - 1 ? 'border-r border-teal-200' : ''} font-semibold text-[12.5px]`}>
                        {row.extraValues?.[col.id] || ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className="relative z-10 rounded-xl border border-teal-200 bg-teal-50/40 p-4 space-y-2">
            {data.instructionsHeading && (
              <div className="text-[13.5px] font-extrabold text-[#0F766E]">{data.instructionsHeading}</div>
            )}
            <ul className="space-y-1.5">
              {data.instructions
                .filter((line) => line.trim())
                .map((line, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-[11.6px] leading-[1.42] font-medium text-slate-800">
                    <span className="w-4 h-4 rounded-full bg-[#0F766E] text-white text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
            </ul>
          </section>

          {renderSignatoryFooter('text-teal-800', 'text-slate-900', '#0F766E', 'border-t border-teal-600 pt-0.5')}
        </div>
      </div>
    );
  }

  /* ========================================================================= */
  /* DESIGN 5: CLASSIC LEDGER (High-Contrast Monochrome Laser Print Ready)     */
  /* ========================================================================= */
  return (
    <div
      data-testid="exam-routine-sheet"
      data-design="classic-ledger"
      data-page-size={pageSize}
      data-routine-scope={scopeAttr}
      data-font-scale={fontScale}
      className={`a4-sheet-exact print-page relative bg-white text-slate-950 select-none ${
        isPrintMode ? '' : 'shadow-xl border border-slate-300'
      }`}
      style={{ ...sheetSizeStyle, padding: '10mm' }}
    >
      {renderScopedFontStyle()}
      <div className="w-full h-full border-2 border-slate-950 p-6 flex flex-col gap-5 relative">
        <RoutineWatermark
          logoDataUrl={data.logoDataUrl}
          showWatermark={data.showWatermark}
          institutionNameBn={data.institutionNameBn}
          color="#0F172A"
        />

        <header className="relative z-10 text-center space-y-1 border-b-2 border-slate-950 pb-3">
          {data.arabicHeader && (
            <div dir="rtl" className="font-arabic-naskh text-[22px] font-bold text-slate-950">
              {data.arabicHeader}
            </div>
          )}
          <div className="flex items-center justify-center gap-4">
            {data.logoDataUrl ? (
              <img src={data.logoDataUrl} alt={data.institutionNameBn} className="w-12 h-12 object-contain" />
            ) : (
              <NooraniCrestEmblem color="#0F172A" className="w-13 h-11" />
            )}
            <div>
              <h1 className="text-[20px] font-extrabold text-slate-950 leading-tight">
                {data.institutionNameBn || data.institutionNameEn}
              </h1>
              <p className="text-[10.5px] font-medium text-slate-700">
                {data.addressBn || data.addressEn}
                {data.websiteOrPhone ? ` · ${data.websiteOrPhone}` : ''}
              </p>
            </div>
          </div>
          <div className="pt-2 space-y-1">
            <div className="text-[17px] font-extrabold text-slate-950">{data.examTitle}</div>
            {data.routineBadgeText && (
              <div className="inline-block border-2 border-slate-950 px-6 py-0.5 text-[14px] font-extrabold uppercase tracking-wide">
                {data.routineBadgeText}
              </div>
            )}
          </div>
        </header>

        <div className="relative z-10 border-2 border-slate-950 bg-white/90">
          <table className="w-full border-collapse text-center">
            <thead>
              <tr className={`bg-slate-900 text-white ${hasExtraCols ? 'text-[12.5px]' : 'text-[14px]'} font-bold`}>
                <th className={`py-2.5 px-2 border-r border-slate-600 ${hasExtraCols ? '' : 'w-[19%]'}`}>{data.colDateLabel}</th>
                <th className={`py-2.5 px-2 border-r border-slate-600 ${hasExtraCols ? '' : 'w-[16%]'}`}>{data.colDayLabel}</th>
                <th className={`py-2.5 px-2 ${showAfternoon || hasExtraCols ? 'border-r border-slate-600' : ''} ${hasExtraCols ? '' : showAfternoon ? 'w-[30%]' : 'w-[65%]'}`}>
                  {data.colMorningLabel}
                </th>
                {showAfternoon && (
                  <th className={`py-2.5 px-2 ${hasExtraCols ? 'border-r border-slate-600' : 'w-[35%]'}`}>
                    {data.colAfternoonLabel}
                  </th>
                )}
                {extraCols.map((col, cIdx) => (
                  <th key={col.id} className={`py-2.5 px-2 ${cIdx < extraCols.length - 1 ? 'border-r border-slate-600' : ''}`}>
                    {col.label || 'কলাম'}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => (
                <tr key={row.id} className="border-t border-slate-900">
                  <td className="py-2.5 px-2 border-r border-slate-900 font-mono-num font-bold text-[13.5px]">
                    {row.dateText || ''}
                  </td>
                  <td className="py-2.5 px-2 border-r border-slate-900 font-bold text-[13.5px]">
                    {row.dayName || ''}
                  </td>
                  <td className={`py-2.5 px-2 ${showAfternoon || hasExtraCols ? 'border-r border-slate-900' : ''} font-bold text-[14px]`}>
                    <span>{row.morningSubject || ''}</span>
                    {row.morningTag && (
                      <span className="inline-block ml-1 text-[10.5px] font-semibold">
                        {row.morningTag}
                      </span>
                    )}
                  </td>
                  {showAfternoon && (
                    <td className={`py-2.5 px-2 ${hasExtraCols ? 'border-r border-slate-900' : ''} font-bold text-[13.5px]`}>
                      <span>{row.afternoonSubject || ''}</span>
                      {row.afternoonTag && (
                        <span className="inline-block ml-1 text-[11px] font-semibold">
                          {row.afternoonTag}
                        </span>
                      )}
                    </td>
                  )}
                  {extraCols.map((col, cIdx) => (
                    <td key={col.id} className={`py-2.5 px-2 ${cIdx < extraCols.length - 1 ? 'border-r border-slate-900' : ''} font-semibold text-[12.5px]`}>
                      {row.extraValues?.[col.id] || ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <section className="relative z-10 space-y-2">
          {data.instructionsHeading && (
            <div className="text-[13.5px] font-extrabold underline underline-offset-4">
              {data.instructionsHeading}
            </div>
          )}
          <ol className="space-y-1.5 list-decimal list-inside">
            {data.instructions
              .filter((line) => line.trim())
              .map((line, idx) => (
                <li key={idx} className="text-[11.8px] leading-[1.42] font-medium text-slate-950">
                  {line}
                </li>
              ))}
          </ol>
        </section>

        {renderSignatoryFooter('text-slate-900', 'text-slate-950', '#0F172A', 'border-t border-slate-950 pt-0.5')}
      </div>
    </div>
  );
};
