import React, { useLayoutEffect, useRef, useState } from 'react';

interface CvAutoFitPageProps {
  children: React.ReactNode;
  /** Minimum scale allowed before stopping further shrinking (keeps text legible). */
  minScale?: number;
  /** Optional class applied to the flex column inner content container. */
  className?: string;
}

/**
 * Guarantees CV content stays strictly inside a single A4 page height.
 * Renders at 100% scale when content naturally fits; smoothly scales down
 * ONLY when extra skills or detailed multi-line experiences exceed A4 bounds.
 */
export const CvAutoFitPage: React.FC<CvAutoFitPageProps> = ({
  children,
  minScale = 0.56,
  className = '',
}) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [fitScale, setFitScale] = useState(1);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const recompute = () => {
      const availH = outer.clientHeight;
      if (availH <= 10) return;

      // Measure natural unscaled height cleanly
      const prevTransform = inner.style.transform;
      const prevWidth = inner.style.width;
      const prevMinHeight = inner.style.minHeight;
      inner.style.transform = 'none';
      inner.style.width = '100%';
      inner.style.minHeight = `${availH}px`;
      const naturalH = inner.scrollHeight;
      inner.style.transform = prevTransform;
      inner.style.width = prevWidth;
      inner.style.minHeight = prevMinHeight;

      if (naturalH > availH + 2) {
        const next = Math.max(minScale, Math.floor((availH / naturalH) * 1000) / 1000);
        setFitScale((prev) => (Math.abs(prev - next) > 0.005 ? next : prev));
      } else {
        setFitScale((prev) => (prev !== 1 ? 1 : prev));
      }
    };

    recompute();
    const ro = new ResizeObserver(recompute);
    ro.observe(outer);
    ro.observe(inner);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(recompute).catch(() => {});
    }
    return () => ro.disconnect();
  });

  const needsScale = fitScale < 0.999;

  return (
    <div ref={outerRef} className="flex-1 min-h-0 w-full relative overflow-hidden flex flex-col">
      <div
        ref={innerRef}
        className={`flex flex-col ${className}`}
        style={
          needsScale
            ? {
                width: `${(100 / fitScale).toFixed(3)}%`,
                minHeight: `${(100 / fitScale).toFixed(3)}%`,
                transform: `scale(${fitScale})`,
                transformOrigin: 'top left',
              }
            : {
                width: '100%',
                flex: '1 1 auto',
              }
        }
      >
        {children}
      </div>
    </div>
  );
};
