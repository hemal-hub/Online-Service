import React from 'react';
import {
  computePhotoSheetLayout,
  getSheetDimensionsMm,
  PhotoSheetItem,
  PhotoSheetSettings,
} from '../utils/photoSheetLogic';

export interface PhotoPrintSheetData {
  items: PhotoSheetItem[];
  settings: PhotoSheetSettings;
}

interface PhotoPrintSheetProps {
  data: PhotoPrintSheetData;
  isPrintMode?: boolean;
  fluidPreview?: boolean;
}

/**
 * Exact physical-scale A4 Photo Print Sheet (210 × 297 mm portrait or 297 × 210 mm landscape).
 * Supports mixed photo sizes (e.g. 45×55 mm passport, 4R, A4, stamp) and
 * independent copy counts per photo across multiple A4 pages.
 */
export const PhotoPrintSheet: React.FC<PhotoPrintSheetProps> = ({
  data,
  isPrintMode = false,
  fluidPreview = false,
}) => {
  const layout = computePhotoSheetLayout(data.items, data.settings);
  const { pageWidthMm, pageHeightMm } = getSheetDimensionsMm(data.settings);

  if (layout.pages.length === 0) {
    return (
      <div
        className="w-full bg-white text-slate-400 rounded-lg border border-dashed border-slate-300 mx-auto flex flex-col items-center justify-center p-6 text-center text-xs"
        style={
          fluidPreview
            ? {
                aspectRatio: `${pageWidthMm} / ${pageHeightMm}`,
                maxWidth: pageWidthMm > pageHeightMm ? '680px' : '500px',
              }
            : { width: `${pageWidthMm}mm`, height: `${pageHeightMm}mm` }
        }
      >
        উপর থেকে ছবি ক্রপ বা ব্যাকগ্রাউন্ড ঠিক করে{' '}
        <strong className="text-slate-600 mt-1">“Add to Page”</strong> বাটনে ক্লিক করুন।
      </div>
    );
  }

  return (
    <div className={fluidPreview ? 'space-y-4 w-full' : ''}>
      {layout.pages.map((slots, pageIdx) => (
        <div
          key={pageIdx}
          className={
            fluidPreview
              ? 'relative w-full bg-white text-slate-900 rounded-lg border border-slate-200 shadow-md mx-auto overflow-hidden'
              : `relative a4-sheet-exact bg-white text-slate-900 mx-auto overflow-hidden ${
                  isPrintMode ? 'print-page' : 'shadow-lg border border-slate-200'
                }`
          }
          style={
            fluidPreview
              ? {
                  aspectRatio: `${layout.pageWidthMm} / ${layout.pageHeightMm}`,
                  maxWidth: layout.pageWidthMm > layout.pageHeightMm ? '680px' : '520px',
                }
              : {
                  width: `${layout.pageWidthMm}mm`,
                  height: `${layout.pageHeightMm}mm`,
                  pageBreakAfter: pageIdx < layout.pages.length - 1 ? 'always' : 'auto',
                }
          }
        >
          {data.settings.titleText.trim() && (
            <div
              className="absolute inset-x-0 text-center font-bold text-slate-800 truncate px-4"
              style={
                fluidPreview
                  ? { top: `${(data.settings.marginMm / layout.pageHeightMm) * 100}%`, fontSize: '10px' }
                  : { top: `${data.settings.marginMm}mm`, fontSize: '10pt' }
              }
            >
              {data.settings.titleText}
            </div>
          )}

          {slots.map((slot) => (
            <div
              key={slot.slotIndex}
              className={`absolute overflow-hidden bg-white ${
                data.settings.showBorder ? 'border border-slate-500' : ''
              } ${data.settings.showCutGuides ? 'outline outline-1 outline-dashed outline-slate-300 outline-offset-1' : ''}`}
              style={
                fluidPreview
                  ? {
                      left: `${(slot.xMm / layout.pageWidthMm) * 100}%`,
                      top: `${(slot.yMm / layout.pageHeightMm) * 100}%`,
                      width: `${(slot.widthMm / layout.pageWidthMm) * 100}%`,
                      height: `${(slot.heightMm / layout.pageHeightMm) * 100}%`,
                    }
                  : {
                      left: `${slot.xMm}mm`,
                      top: `${slot.yMm}mm`,
                      width: `${slot.widthMm}mm`,
                      height: `${slot.heightMm}mm`,
                    }
              }
            >
              <img
                src={slot.dataUrl}
                alt={slot.label}
                className="w-full h-full object-fill block"
              />
            </div>
          ))}

          {fluidPreview && layout.pages.length > 1 && (
            <div className="absolute bottom-1.5 right-2 text-[9px] font-semibold px-1.5 py-0.5 rounded bg-slate-900/70 text-white">
              পাতা {pageIdx + 1}/{layout.pages.length}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
