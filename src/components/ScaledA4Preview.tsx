import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

const MM_TO_PX = 3.7795275591;
export const A4_WIDTH_PX = 210 * MM_TO_PX; // ~793.7px
export const A4_HEIGHT_PX = 297 * MM_TO_PX; // ~1122.52px

interface ScaledA4PreviewProps {
  /** Explicit zoom factor (e.g. 0.65). Pass null for automatic fit-to-container-width. */
  zoom: number | null;
  /** Report the effective computed scale so the toolbar can display the active percentage. */
  onEffectiveScaleChange?: (scale: number) => void;
  /** Optional max height class for scrollable preview viewport. */
  maxHeightClassName?: string;
  /** Optional paper width in mm (defaults to A4 210mm). */
  widthMm?: number;
  /** Optional paper height in mm (defaults to A4 297mm). */
  heightMm?: number;
  children: React.ReactNode;
}

/**
 * Renders a portrait print document at its true mm width (A4 or Legal) and scales it down
 * into a properly sized outer layout box so flex containers never clip the
 * left/right/top/bottom edges of the sheet.
 */
export const ScaledA4Preview: React.FC<ScaledA4PreviewProps> = ({
  zoom,
  onEffectiveScaleChange,
  maxHeightClassName = 'max-h-[calc(100vh-190px)]',
  widthMm = 210,
  heightMm = 297,
  children,
}) => {
  const sheetWidthPx = widthMm * MM_TO_PX;
  const minSheetHeightPx = heightMm * MM_TO_PX;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const sheetMeasureRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(600);
  const [sheetHeight, setSheetHeight] = useState<number>(minSheetHeightPx);

  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const style = window.getComputedStyle(el);
      const padX =
        (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const next = Math.max(220, el.clientWidth - padX);
      setViewportWidth(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const sheetEl = sheetMeasureRef.current;
    if (!sheetEl) return;
    const measureSheet = () => {
      const h = Math.max(
        minSheetHeightPx,
        sheetEl.scrollHeight || sheetEl.offsetHeight || minSheetHeightPx
      );
      setSheetHeight(h);
    };
    measureSheet();
    const ro = new ResizeObserver(measureSheet);
    ro.observe(sheetEl);
    return () => ro.disconnect();
  }, [children, minSheetHeightPx, widthMm]);

  const fitScale = Math.min(1, Math.max(0.28, viewportWidth / sheetWidthPx));
  const effectiveScale = zoom === null ? fitScale : zoom;

  useEffect(() => {
    onEffectiveScaleChange?.(effectiveScale);
  }, [effectiveScale, onEffectiveScaleChange]);

  const scaledWidth = Math.ceil(sheetWidthPx * effectiveScale);
  const scaledHeight = Math.ceil(sheetHeight * effectiveScale);

  return (
    <div
      ref={viewportRef}
      className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-200/80 dark:bg-slate-950/80 p-3 sm:p-4 overflow-auto ${maxHeightClassName}`}
    >
      <div
        className="relative mx-auto bg-white shadow-xl rounded-[2px]"
        style={{
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`,
        }}
      >
        <div
          ref={sheetMeasureRef}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: `${sheetWidthPx}px`,
            transformOrigin: 'top left',
            transform: `scale(${effectiveScale})`,
            backgroundColor: '#ffffff',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};
