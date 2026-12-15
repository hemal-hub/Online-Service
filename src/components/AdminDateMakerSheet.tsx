import React from 'react';
import { DateMakerConfig } from '../utils/dateMakerLogic';

interface AdminDateMakerSheetProps {
  config: DateMakerConfig;
  isPrintMode?: boolean;
}

export const AdminDateMakerSheet: React.FC<AdminDateMakerSheetProps> = ({
  config,
  isPrintMode = false,
}) => {
  const totalCells = Math.max(1, config.columns) * Math.max(1, config.rows);
  const cells = Array.from({ length: totalCells }, (_, idx) => idx);

  const fontFamilyClass =
    config.fontStyle === 'serif'
      ? 'font-cv-serif'
      : config.fontStyle === 'mono'
        ? 'font-mono-num'
        : 'font-cv-sans';

  return (
    <div
      data-testid="admin-date-maker-sheet"
      className={`a4-sheet-exact print-page bg-white text-black select-none ${
        isPrintMode ? '' : 'shadow-xl border border-slate-300'
      }`}
      style={{
        paddingTop: `${config.paddingTopMm}mm`,
        paddingBottom: `${config.paddingTopMm}mm`,
        paddingLeft: `${config.paddingXMm}mm`,
        paddingRight: `${config.paddingXMm}mm`,
      }}
    >
      <div
        className={`w-full h-full grid content-start ${fontFamilyClass}`}
        style={{
          gridTemplateColumns: `repeat(${config.columns}, minmax(0, 1fr))`,
          columnGap: `${config.colGapMm}mm`,
          rowGap: `${config.rowGapMm}mm`,
          fontSize: `${config.fontSizePt}pt`,
          lineHeight: config.lineHeight,
          fontWeight: config.isBold ? 700 : 400,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {cells.map((idx) => (
          <div
            key={idx}
            className={`flex flex-col justify-center ${
              config.showCutGuides
                ? 'border border-dashed border-slate-300 px-1.5 py-1 rounded-[2px]'
                : 'px-0.5 py-0.5'
            }`}
          >
            {(config.label1 || config.date1) && (
              <div className="flex items-baseline gap-2 whitespace-nowrap">
                {config.label1 && (
                  <span className="inline-block min-w-[2.45em]">{config.label1}</span>
                )}
                <span className="tabular-nums">{config.date1}</span>
              </div>
            )}
            {(config.label2 || config.date2) && (
              <div className="flex items-baseline gap-2 whitespace-nowrap">
                {config.label2 && (
                  <span className="inline-block min-w-[2.45em]">{config.label2}</span>
                )}
                <span className="tabular-nums">{config.date2}</span>
              </div>
            )}
            {config.showThirdLine && (config.label3 || config.value3) && (
              <div className="flex items-baseline gap-2 whitespace-nowrap">
                {config.label3 && (
                  <span className="inline-block min-w-[2.45em]">{config.label3}</span>
                )}
                <span className="tabular-nums">{config.value3}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
