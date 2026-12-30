import React, { useEffect, useRef, useState } from 'react';
import { ResultSheetConfig, ResultSheetStudent } from '../utils/resultSheetLogic';
import {
  resolveDocumentFontFamily,
  resolveDocumentFontScale,
} from '../utils/documentFontLogic';

export const RESULT_LANDSCAPE_W = 1123; // 297mm @ 96 DPI
export const RESULT_LANDSCAPE_H = 794; // 210mm @ 96 DPI
export const RESULT_PORTRAIT_W = 794; // 210mm @ 96 DPI
export const RESULT_PORTRAIT_H = 1123; // 297mm @ 96 DPI

interface SingleResultCopyProps {
  config: ResultSheetConfig;
  student: ResultSheetStudent;
  isSecondCopy?: boolean;
  compact: boolean;
}

const SingleResultCopy: React.FC<SingleResultCopyProps> = ({
  config,
  student,
  isSecondCopy = false,
  compact,
}) => {
  const scale = resolveDocumentFontScale(config.fontSizeScale);
  const resolvedFont = resolveDocumentFontFamily(config.fontFamily, 'hind-siliguri');
  const totalWidthPct = config.columns.reduce(
    (sum, c) => sum + (c.widthPercent > 0 ? c.widthPercent : 1),
    0
  );

  // Dynamic sizing: fits comfortably inside half an A4 landscape page (148.5 × 210 mm)
  const titlePx = Math.round((compact ? 27 : 36) * scale);
  const examPx = Math.round((compact ? 17 : 22) * scale);
  const classPx = Math.round((compact ? 15.5 : 20) * scale);
  const branchPx = Math.round((compact ? 14 : 18) * scale);
  const studentPx = Math.round((compact ? 14 : 18) * scale);
  const thPx = Math.round((compact ? 12.2 : 15.5) * scale);
  const tdPx = Math.round((compact ? 12.4 : 15.5) * scale);
  const footPx = Math.round((compact ? 13.5 : 17) * scale);
  const sigPx = Math.round((compact ? 13.5 : 17) * scale);

  // Adjust row height automatically so even 16+ rows fit cleanly inside the half-sheet
  const maxTableAreaH = compact ? 570 : 790;
  const naturalRowH = Math.round(config.rowHeightPx * (compact ? 0.96 : 1.24));
  const computedRowH = Math.max(
    18,
    Math.min(naturalRowH, Math.floor((maxTableAreaH - 36) / Math.max(1, config.rows.length)))
  );

  return (
    <div
      className={`h-full w-full flex flex-col justify-between bg-white ${
        config.showOuterBorder ? 'border-2 rounded-sm' : ''
      }`}
      style={{
        padding: compact ? '16px 20px 28px 20px' : '26px 34px 40px 34px',
        borderColor: config.showOuterBorder ? config.tableBorderColor : 'transparent',
        fontFamily: resolvedFont,
      }}
    >
      {/* Top Header Block */}
      <div>
        <div className="flex flex-col items-center text-center leading-[1.28]">
          {config.logoDataUrl && (
            <img
              src={config.logoDataUrl}
              alt="Institution logo"
              className="object-contain mb-1"
              style={{
                width: `${Math.round(config.logoSizePx * (compact ? 0.85 : 1.1))}px`,
                height: `${Math.round(config.logoSizePx * (compact ? 0.85 : 1.1))}px`,
              }}
            />
          )}
          <div
            className="font-extrabold tracking-tight"
            style={{ color: config.institutionColor, fontSize: `${titlePx}px`, lineHeight: 1.18 }}
          >
            {config.institutionName}
          </div>
          <div
            className="font-bold mt-[2px]"
            style={{ color: config.examTitleColor, fontSize: `${examPx}px`, lineHeight: 1.25 }}
          >
            {config.examTitle}
          </div>
          <div
            className="font-bold mt-[1px]"
            style={{ color: config.classTextColor, fontSize: `${classPx}px`, lineHeight: 1.25 }}
          >
            {config.classText}
          </div>
          <div
            className="font-bold mt-[1px]"
            style={{ color: config.branchTextColor, fontSize: `${branchPx}px`, lineHeight: 1.2 }}
          >
            {config.branchLabel}
            {student.branch ? ` ${student.branch}` : ''}
          </div>
        </div>

        {/* Name & Roll Line */}
        <div
          className="flex items-end gap-2 mt-[12px] mb-[6px] font-bold"
          style={{ color: config.labelColor, fontSize: `${studentPx}px` }}
        >
          <span className="shrink-0">{config.nameLabel}</span>
          <div
            className="flex-1 border-b border-dashed pb-[1px] px-1 text-slate-900 font-semibold leading-tight min-h-[18px] truncate"
            style={{ borderColor: config.labelColor }}
          >
            {student.name}
          </div>
          <span className="shrink-0 ml-1">{config.rollLabel}</span>
          <div
            className="w-[74px] border-b border-dashed pb-[1px] px-1 text-center text-slate-900 font-semibold leading-tight min-h-[18px] truncate"
            style={{ borderColor: config.labelColor }}
          >
            {student.roll}
          </div>
        </div>

        {/* Marks Table */}
        <table
          className="w-full border-collapse table-fixed"
          style={{ border: `1px solid ${config.tableBorderColor}` }}
        >
          <thead>
            <tr style={{ backgroundColor: config.headerBgColor }}>
              {config.columns.map((col) => {
                const wPct = ((col.widthPercent > 0 ? col.widthPercent : 1) / totalWidthPct) * 100;
                return (
                  <th
                    key={col.id}
                    className="font-bold px-1 py-[4px] leading-tight align-middle whitespace-pre-line break-words"
                    style={{
                      width: `${wPct}%`,
                      border: `1px solid ${config.tableBorderColor}`,
                      color: config.labelColor,
                      fontSize: `${thPx}px`,
                      textAlign: col.align || 'center',
                    }}
                  >
                    {col.label}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {config.rows.map((row) => (
              <tr
                key={row.id}
                style={{
                  height: `${computedRowH}px`,
                  backgroundColor: row.isTotalRow ? '#F8FAFC' : '#FFFFFF',
                }}
              >
                {config.columns.map((col) => {
                  const isSubject = Boolean(col.isSubjectCol);
                  const val =
                    isSecondCopy && !isSubject && config.layoutMode === 'dual-different'
                      ? config.student2Cells[row.id]?.[col.id] ?? ''
                      : row.cells[col.id] ?? '';
                  return (
                    <td
                      key={col.id}
                      className={`px-1 py-[2px] align-middle whitespace-pre-line break-words leading-[1.16] ${
                        isSubject || row.isTotalRow ? 'font-bold' : 'font-semibold'
                      }`}
                      style={{
                        border: `1px solid ${config.tableBorderColor}`,
                        color: isSubject ? config.labelColor : '#0F172A',
                        fontSize: `${tdPx}px`,
                        textAlign: col.align || 'center',
                      }}
                    >
                      {val}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        {/* Comment & Merit Row */}
        <div
          className="flex items-end justify-between gap-4 mt-[6px] font-bold"
          style={{ color: config.labelColor, fontSize: `${footPx}px` }}
        >
          <div className="flex items-end gap-1.5 flex-1 min-w-0">
            <span className="shrink-0">{config.commentLabel}</span>
            <span className="text-slate-900 font-semibold truncate">{student.comment}</span>
          </div>
          <div className="flex items-end gap-1.5 shrink-0 min-w-[110px]">
            <span className="shrink-0">{config.meritLabel}</span>
            <span className="text-slate-900 font-semibold">{student.merit}</span>
          </div>
        </div>
      </div>

      {/* Signatures Row */}
      <div
        className="flex items-end justify-between gap-6 pt-[28px]"
        style={{ fontSize: `${sigPx}px` }}
      >
        <div
          className="border-t pt-[3px] font-bold text-center min-w-[130px]"
          style={{
            borderColor: '#111827',
            color: config.signatureColor,
          }}
        >
          {config.leftSignatureLabel}
        </div>
        <div
          className="border-t pt-[3px] font-bold text-center min-w-[130px]"
          style={{
            borderColor: '#111827',
            color: config.signatureColor,
          }}
        >
          {config.rightSignatureLabel}
        </div>
      </div>
    </div>
  );
};

interface ResultSheetDocumentProps {
  config: ResultSheetConfig;
  isPrintMode?: boolean;
  fluidPreview?: boolean;
  sheetRef?: React.RefObject<HTMLDivElement | null>;
}

export const ResultSheetDocument: React.FC<ResultSheetDocumentProps> = ({
  config,
  isPrintMode = false,
  fluidPreview = false,
  sheetRef,
}) => {
  const isSingle = config.layoutMode === 'single-portrait';
  const baseW = isSingle ? RESULT_PORTRAIT_W : RESULT_LANDSCAPE_W;
  const baseH = isSingle ? RESULT_PORTRAIT_H : RESULT_LANDSCAPE_H;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.65);

  useEffect(() => {
    if (!fluidPreview || !containerRef.current) return;
    const el = containerRef.current;
    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(w / baseW);
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fluidPreview, baseW]);

  const student2Data =
    config.layoutMode === 'dual-different' ? config.student2 : config.student1;

  const sheetContent = (
    <div
      ref={sheetRef}
      data-testid="result-sheet-canvas"
      className="relative bg-white text-slate-900 overflow-hidden"
      style={{
        width: `${baseW}px`,
        height: `${baseH}px`,
      }}
    >
      {isSingle ? (
        <SingleResultCopy config={config} student={config.student1} compact={false} />
      ) : (
        <div className="w-full h-full grid grid-cols-2 relative">
          <div className="h-full overflow-hidden">
            <SingleResultCopy config={config} student={config.student1} compact />
          </div>
          {config.showCutGuide && (
            <div
              className="absolute top-2 bottom-2 left-1/2 -translate-x-1/2 pointer-events-none z-10"
              style={{ borderLeft: '1.25px dashed #64748B' }}
              aria-hidden="true"
            />
          )}
          <div className="h-full overflow-hidden">
            <SingleResultCopy
              config={config}
              student={student2Data}
              isSecondCopy={config.layoutMode === 'dual-different'}
              compact
            />
          </div>
        </div>
      )}
    </div>
  );

  if (isPrintMode) {
    const mmW = isSingle ? 210 : 297;
    const mmH = isSingle ? 297 : 210;
    const scaleFactor = mmW / (baseW * (25.4 / 96));
    return (
      <div
        className="print-page overflow-hidden bg-white mx-auto"
        style={{ width: `${mmW}mm`, height: `${mmH}mm` }}
      >
        <div
          style={{
            width: `${baseW}px`,
            height: `${baseH}px`,
            transform: `scale(${scaleFactor})`,
            transformOrigin: 'top left',
          }}
        >
          {sheetContent}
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
          maxWidth: isSingle ? '580px' : '860px',
          aspectRatio: `${baseW} / ${baseH}`,
        }}
      >
        <div
          style={{
            width: `${baseW}px`,
            height: `${baseH}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          {sheetContent}
        </div>
      </div>
    );
  }

  return sheetContent;
};
