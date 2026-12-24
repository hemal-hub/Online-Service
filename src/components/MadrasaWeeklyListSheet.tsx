import React from 'react';
import {
  MadrasaWeeklyListConfig,
  toBanglaDigits,
  WeeklyExamDesignId,
} from '../utils/madrasaWeeklyLogic';

interface MadrasaWeeklyListSheetProps {
  data: MadrasaWeeklyListConfig;
  isPrintMode?: boolean;
}

interface ThemeTokens {
  border: string;
  headerText: string;
  subHeaderText: string;
  tableHeaderBg: string;
  tableHeaderText: string;
  dayCellBg: string;
  dayCellText: string;
  rowAltBg: string;
  titleBadgeBg: string;
  titleBadgeText: string;
  accentLine: string;
}

const THEMES: Record<WeeklyExamDesignId, ThemeTokens> = {
  'classic-exact': {
    border: '#111111',
    headerText: '#000000',
    subHeaderText: '#111111',
    tableHeaderBg: '#FFFFFF',
    tableHeaderText: '#000000',
    dayCellBg: '#FFFFFF',
    dayCellText: '#000000',
    rowAltBg: '#FFFFFF',
    titleBadgeBg: 'transparent',
    titleBadgeText: '#000000',
    accentLine: '#111111',
  },
  'emerald-madrasa': {
    border: '#047857',
    headerText: '#064E3B',
    subHeaderText: '#065F46',
    tableHeaderBg: '#047857',
    tableHeaderText: '#FFFFFF',
    dayCellBg: '#ECFDF5',
    dayCellText: '#064E3B',
    rowAltBg: '#F0FDF4',
    titleBadgeBg: '#ECFDF5',
    titleBadgeText: '#065F46',
    accentLine: '#047857',
  },
  'royal-blue': {
    border: '#1E3A8A',
    headerText: '#0F172A',
    subHeaderText: '#1E3A8A',
    tableHeaderBg: '#1E3A8A',
    tableHeaderText: '#FFFFFF',
    dayCellBg: '#EFF6FF',
    dayCellText: '#1E3A8A',
    rowAltBg: '#F8FAFC',
    titleBadgeBg: '#EFF6FF',
    titleBadgeText: '#1E3A8A',
    accentLine: '#1E3A8A',
  },
  'modern-teal': {
    border: '#0F766E',
    headerText: '#134E4A',
    subHeaderText: '#0F766E',
    tableHeaderBg: '#0F766E',
    tableHeaderText: '#FFFFFF',
    dayCellBg: '#F0FDFA',
    dayCellText: '#115E59',
    rowAltBg: '#F0FDFA',
    titleBadgeBg: '#CCFBF1',
    titleBadgeText: '#115E59',
    accentLine: '#0F766E',
  },
};

export const MadrasaWeeklyListSheet: React.FC<MadrasaWeeklyListSheetProps> = ({
  data,
  isPrintMode = false,
}) => {
  const theme = THEMES[data.design] || THEMES['classic-exact'];
  const isClassic = data.design === 'classic-exact';
  const extraColumns = data.extraColumns || [];
  const totalRows = data.days.reduce((sum, day) => sum + Math.max(1, day.rows.length), 0);

  // Auto-tighten row heights slightly if user adds more than 36 rows so it fits neatly on A4 portrait
  const rowHeightPx =
    totalRows <= 30 ? 25.5 : totalRows <= 36 ? 22.8 : totalRows <= 42 ? 19.8 : 17.5;
  const cellFontPx =
    totalRows <= 36 ? 13.5 : totalRows <= 42 ? 12.2 : 11.2;

  const hasSecondarySign = Boolean(
    data.secondarySignTitle?.trim() ||
      data.secondarySignName?.trim() ||
      data.secondarySignatureDataUrl
  );

  return (
    <div
      className={`a4-sheet relative bg-white text-black mx-auto overflow-hidden ${
        isPrintMode ? 'print-page' : ''
      }`}
      style={{
        width: '210mm',
        minHeight: '297mm',
        padding: isClassic ? '9mm 7.5mm 7mm 7.5mm' : '8.5mm 7.5mm 7mm 7.5mm',
        fontFamily: "'Noto Sans Bengali', 'Hind Siliguri', 'SolaimanLipi', sans-serif",
        color: '#000000',
        boxSizing: 'border-box',
      }}
    >
      {/* Optional Watermark */}
      {data.showWatermark && (
        <div
          className="pointer-events-none select-none absolute inset-0 flex items-center justify-center"
          style={{ opacity: 0.06, zIndex: 0 }}
        >
          {data.logoDataUrl ? (
            <img
              src={data.logoDataUrl}
              alt=""
              style={{ width: '92mm', height: '92mm', objectFit: 'contain' }}
            />
          ) : (
            <div
              className="text-center font-bold"
              style={{
                fontSize: '42px',
                color: theme.headerText,
                transform: 'rotate(-28deg)',
                lineHeight: 1.3,
              }}
            >
              {data.institutionName}
            </div>
          )}
        </div>
      )}

      {/* Optional Outer Accent Frame for non-classic designs */}
      {!isClassic && (
        <div
          className="pointer-events-none absolute"
          style={{
            inset: '4mm',
            border: `1.5px solid ${theme.border}`,
            borderRadius: '4px',
            zIndex: 0,
          }}
        />
      )}

      <div className="relative flex flex-col justify-between" style={{ zIndex: 1, minHeight: '280mm' }}>
        <div>
          {/* HEADER */}
          <div className="relative text-center mb-1">
            {data.logoDataUrl && (
              <div
                className="absolute left-0 top-0 flex items-center justify-center"
                style={{ width: '19mm', height: '19mm' }}
              >
                <img
                  src={data.logoDataUrl}
                  alt="Logo"
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                />
              </div>
            )}

            <h1
              style={{
                fontSize: '27px',
                fontWeight: 800,
                lineHeight: 1.18,
                color: theme.headerText,
                letterSpacing: '0.01em',
                margin: 0,
              }}
            >
              {data.institutionName || 'মাদরাসার নাম'}
            </h1>
            {data.address && (
              <p
                style={{
                  fontSize: '15.5px',
                  fontWeight: 600,
                  color: theme.subHeaderText,
                  marginTop: '3px',
                  marginBottom: '2px',
                  lineHeight: 1.25,
                }}
              >
                {data.address}
              </p>
            )}

            {/* Class & List Title Row */}
            <div
              className="flex items-center justify-center flex-wrap"
              style={{
                gap: isClassic ? '36px' : '18px',
                marginTop: '2px',
                fontSize: '15px',
                fontWeight: 600,
                color: theme.subHeaderText,
              }}
            >
              {data.classLabel && <span>{data.classLabel}</span>}
              {data.listTitle && (
                <span
                  style={{
                    backgroundColor: theme.titleBadgeBg,
                    color: theme.titleBadgeText,
                    padding: isClassic ? '0' : '1px 12px',
                    borderRadius: isClassic ? '0' : '999px',
                    border: isClassic ? 'none' : `1px solid ${theme.border}`,
                    fontWeight: isClassic ? 600 : 700,
                  }}
                >
                  {data.listTitle}
                </span>
              )}
            </div>

            {/* Sheet No (left) & Date Range (right) */}
            <div
              className="flex items-end justify-between"
              style={{
                marginTop: '2px',
                marginBottom: '3px',
                fontSize: '14.5px',
                fontWeight: 600,
                color: '#000000',
              }}
            >
              <span style={{ paddingLeft: '2px' }}>{data.sheetNoLabel}</span>
              <span style={{ paddingRight: '2px' }}>{data.dateRangeText}</span>
            </div>
          </div>

          {/* MAIN WEEKLY TABLE */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              tableLayout: 'fixed',
              border: `1.3px solid ${theme.border}`,
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: theme.tableHeaderBg,
                  color: theme.tableHeaderText,
                  height: '25px',
                }}
              >
                <th
                  style={{
                    width: '10.5mm',
                    border: `1px solid ${theme.border}`,
                    fontSize: '14px',
                    fontWeight: 700,
                    textAlign: 'center',
                    verticalAlign: 'middle',
                    padding: '1px 2px',
                  }}
                >
                  {data.colDayLabel || 'দিন'}
                </th>
                <th
                  style={{
                    width: '21.5mm',
                    border: `1px solid ${theme.border}`,
                    fontSize: '14px',
                    fontWeight: 700,
                    textAlign: 'center',
                    verticalAlign: 'middle',
                    padding: '1px 3px',
                  }}
                >
                  {data.colSubjectLabel || 'বিষয়'}
                </th>
                <th
                  style={{
                    border: `1px solid ${theme.border}`,
                    fontSize: '14px',
                    fontWeight: 700,
                    textAlign: 'center',
                    verticalAlign: 'middle',
                    padding: '1px 6px',
                  }}
                >
                  {data.colTaskLabel || 'পড়া / বাড়ির কাজ'}
                </th>
                {extraColumns.map((col) => (
                  <th
                    key={col.id}
                    style={{
                      width: extraColumns.length === 1 ? '26mm' : '21mm',
                      border: `1px solid ${theme.border}`,
                      fontSize: '13px',
                      fontWeight: 700,
                      textAlign: 'center',
                      verticalAlign: 'middle',
                      padding: '1px 3px',
                    }}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.days.map((day, dayIdx) => {
                const rows = day.rows.length > 0 ? day.rows : [{ id: `${day.id}-empty`, subject: '', task: '' }];
                return rows.map((row, rowIdx) => {
                  const isFirstOfDay = rowIdx === 0;
                  const hasTask = Boolean(row.task && row.task.trim().length > 0);
                  const rowBg = !isClassic && dayIdx % 2 === 1 ? theme.rowAltBg : '#FFFFFF';
                  return (
                    <tr
                      key={row.id}
                      style={{
                        height: `${rowHeightPx}px`,
                        backgroundColor: rowBg,
                      }}
                    >
                      {isFirstOfDay && (
                        <td
                          rowSpan={rows.length}
                          style={{
                            border: `1px solid ${theme.border}`,
                            backgroundColor: theme.dayCellBg,
                            color: theme.dayCellText,
                            textAlign: 'center',
                            verticalAlign: 'middle',
                            padding: '2px 0',
                            position: 'relative',
                          }}
                        >
                          <div
                            style={{
                              writingMode: 'vertical-rl',
                              transform: 'rotate(180deg)',
                              display: 'inline-block',
                              fontSize: totalRows <= 38 ? '14.5px' : '12.5px',
                              fontWeight: isClassic ? 600 : 700,
                              letterSpacing: '0.02em',
                              lineHeight: 1.1,
                              whiteSpace: 'nowrap',
                              margin: '0 auto',
                            }}
                          >
                            {day.dayName}
                          </div>
                        </td>
                      )}

                      <td
                        style={{
                          border: `1px solid ${theme.border}`,
                          fontSize: `${cellFontPx}px`,
                          fontWeight: 500,
                          textAlign: 'center',
                          verticalAlign: 'middle',
                          padding: '1px 3px',
                          lineHeight: 1.15,
                          wordBreak: 'break-word',
                        }}
                      >
                        {row.subject}
                      </td>

                      <td
                        style={{
                          border: `1px solid ${theme.border}`,
                          fontSize: `${cellFontPx}px`,
                          fontWeight: 500,
                          textAlign: 'center',
                          verticalAlign: 'middle',
                          padding: '1px 8px',
                          lineHeight: 1.2,
                          wordBreak: 'break-word',
                        }}
                      >
                        {hasTask ? (
                          <span dir="auto">{row.task}</span>
                        ) : data.showDottedLines ? (
                          <div
                            aria-hidden="true"
                            style={{
                              width: '100%',
                              borderBottom: `1.6px dotted ${isClassic ? '#111111' : theme.border}`,
                              transform: 'translateY(3px)',
                              opacity: isClassic ? 0.9 : 0.6,
                            }}
                          />
                        ) : null}
                      </td>

                      {extraColumns.map((col) => {
                        const val = row.extraValues?.[col.id] || '';
                        return (
                          <td
                            key={col.id}
                            style={{
                              border: `1px solid ${theme.border}`,
                              fontSize: `${Math.max(10.5, cellFontPx - 1)}px`,
                              textAlign: 'center',
                              verticalAlign: 'middle',
                              padding: '1px 4px',
                              lineHeight: 1.15,
                              wordBreak: 'break-word',
                            }}
                          >
                            {val.trim() ? (
                              <span dir="auto">{val}</span>
                            ) : data.showDottedLines ? (
                              <div
                                aria-hidden="true"
                                style={{
                                  width: '100%',
                                  borderBottom: `1.4px dotted ${isClassic ? '#111111' : theme.border}`,
                                  transform: 'translateY(3px)',
                                  opacity: 0.7,
                                }}
                              />
                            ) : null}
                          </td>
                        );
                      })}
                    </tr>
                  );
                });
              })}
            </tbody>
          </table>
        </div>

        {/* FOOTER: Guardian Instructions (Left) + Teacher / Secondary Signature (Right) */}
        <div
          style={{
            marginTop: '6px',
            paddingTop: isClassic ? '2px' : '6px',
            borderTop: isClassic ? 'none' : `1px dashed ${theme.border}`,
          }}
        >
          <div className="flex items-end justify-between gap-4">
            {/* Left Instructions */}
            <div style={{ flex: '1 1 auto', maxWidth: hasSecondarySign ? '56%' : '66%' }}>
              {data.instructionsHeading && (
                <div
                  style={{
                    fontSize: '14px',
                    fontWeight: 700,
                    color: theme.headerText,
                    marginBottom: '2px',
                    lineHeight: 1.25,
                  }}
                >
                  {data.instructionsHeading}
                </div>
              )}
              {data.instructions.length > 0 && (
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: 500,
                    lineHeight: 1.38,
                    color: '#000000',
                    paddingLeft: '14px',
                  }}
                >
                  {data.instructions.map((line, idx) => (
                    <div key={`ins-${idx}`} className="flex items-start gap-1.5">
                      <span style={{ minWidth: '16px', flexShrink: 0 }}>
                        {toBanglaDigits(idx + 1)}.
                      </span>
                      <span>{line}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Signatory Area */}
            <div
              className="flex items-end justify-end shrink-0"
              style={{
                gap: hasSecondarySign ? '18px' : '0',
                paddingBottom: '12px',
                paddingRight: '8px',
              }}
            >
              {hasSecondarySign && (
                <div className="text-center" style={{ minWidth: '34mm' }}>
                  {data.secondarySignatureDataUrl && (
                    <div className="flex justify-center mb-1" style={{ height: '10mm' }}>
                      <img
                        src={data.secondarySignatureDataUrl}
                        alt="Signature"
                        style={{ maxHeight: '100%', maxWidth: '32mm', objectFit: 'contain' }}
                      />
                    </div>
                  )}
                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: theme.headerText }}>
                    {data.secondarySignTitle}
                  </div>
                  {data.secondarySignName && (
                    <div style={{ fontSize: '12px', fontWeight: 600, color: '#111111' }}>
                      {data.secondarySignName}
                    </div>
                  )}
                </div>
              )}

              <div className="text-center" style={{ minWidth: '48mm' }}>
                {data.teacherSignatureDataUrl && (
                  <div className="flex justify-center mb-1" style={{ height: '11mm' }}>
                    <img
                      src={data.teacherSignatureDataUrl}
                      alt="Teacher signature"
                      style={{ maxHeight: '100%', maxWidth: '36mm', objectFit: 'contain' }}
                    />
                  </div>
                )}
                <div
                  style={{
                    fontSize: '14.5px',
                    fontWeight: 700,
                    color: theme.headerText,
                    lineHeight: 1.25,
                  }}
                >
                  {data.teacherTitle || 'শ্রেণি শিক্ষক'}
                </div>
                {data.teacherNameAndPhone && (
                  <div
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#000000',
                      lineHeight: 1.25,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {data.teacherNameAndPhone}
                  </div>
                )}
              </div>
            </div>
          </div>

          {data.footerNote?.trim() && (
            <div
              className="text-center"
              style={{
                marginTop: '4px',
                paddingTop: '3px',
                borderTop: `1px solid ${isClassic ? '#D1D5DB' : theme.border}`,
                fontSize: '11.5px',
                fontWeight: 600,
                color: theme.subHeaderText,
              }}
            >
              {data.footerNote}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
