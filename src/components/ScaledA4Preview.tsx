import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

export const A4_WIDTH_PX = 210 * 3.7795275591; // ~793.7px
export const A4_HEIGHT_PX = 297 * 3.7795275591; // ~1122.52px

interface ScaledA4PreviewProps {
  /** Explicit zoom factor (e.g. 0.65). Pass null for automatic fit-to-container-width. */
  zoom: number | null;
  /** Report the effective computed scale so the toolbar can display the active percentage. */
  onEffectiveScaleChange?: (scale: number) => void;
  /** Optional max height class for scrollable preview viewport. */
  maxHeightClassName?: string;
  children: React.ReactNode;
}

/**
 * Renders an A4 portrait document at its true 210mm width and scales it down
 * into a properly sized outer layout box so flex containers never clip the
 * left/right/top/bottom edges of the sheet.
 */
export const ScaledA4Preview: React.FC<ScaledA4PreviewProps> = ({
  zoom,
  onEffectiveScaleChange,
  maxHeightClassName = 'max-h-[calc(100vh-190px)]',
  children,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const sheetMeasureRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(600);
  const [sheetHeight, setSheetHeight] = useState<number>(A4_HEIGHT_PX);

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
      const h = Math.max(A4_HEIGHT_PX, sheetEl.scrollHeight || sheetEl.offsetHeight || A4_HEIGHT_PX);
      setSheetHeight(h);
    };
    measureSheet();
    const ro = new ResizeObserver(measureSheet);
    ro.observe(sheetEl);
    return () => ro.disconnect();
  }, [children]);

  const fitScale = Math.min(1, Math.max(0.28, viewportWidth / A4_WIDTH_PX));
  const effectiveScale = zoom === null ? fitScale : zoom;

  useEffect(() => {
    onEffectiveScaleChange?.(effectiveScale);
  }, [effectiveScale, onEffectiveScaleChange]);

  const scaledWidth = Math.ceil(A4_WIDTH_PX * effectiveScale);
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
            width: `${A4_WIDTH_PX}px`,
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
