import React from 'react';
import { computeSignatureBoxMetrics } from '../utils/signatureUtils';

interface CvSignatureAreaProps {
  signatureDataUrl?: string;
  signatureScale?: number;
  compact: boolean;
  narrowColumn?: boolean;
  lineColorClass?: string;
  labelColorClass?: string;
}

/**
 * Designated print-ready CV footer signature area.
 * Scales any uploaded signature proportionally within strict bounding limits
 * directly above the dotted Signature line without overflowing A4 page height.
 */
export const CvSignatureArea: React.FC<CvSignatureAreaProps> = ({
  signatureDataUrl,
  signatureScale,
  compact,
  narrowColumn = false,
  lineColorClass = 'border-slate-900',
  labelColorClass = 'text-slate-900',
}) => {
  const metrics = computeSignatureBoxMetrics(compact, signatureScale, narrowColumn);

  return (
    <div className="text-center shrink-0" data-testid="cv-signature-area">
      <div
        data-testid="cv-signature-box"
        style={{
          width: `${metrics.boxWidthPx}px`,
          height: `${metrics.boxHeightPx}px`,
        }}
        className="mx-auto flex items-end justify-center pb-1 overflow-hidden"
      >
        {signatureDataUrl && (
          <img
            src={signatureDataUrl}
            alt="Candidate signature"
            referrerPolicy="no-referrer"
            style={{
              maxWidth: `${metrics.imgMaxWidthPx}px`,
              maxHeight: `${metrics.imgMaxHeightPx}px`,
            }}
            className="w-auto h-auto object-contain object-bottom mix-blend-multiply select-none"
          />
        )}
      </div>
      <div
        style={{ width: `${metrics.boxWidthPx}px` }}
        className={`mx-auto border-t border-dotted ${lineColorClass} pt-1 font-semibold ${labelColorClass}`}
      >
        Signature
      </div>
    </div>
  );
};
