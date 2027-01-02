import React from 'react';
import {
  computeMadrasaAccountReport,
  formatMadrasaAmount,
  MadrasaAccountConfig,
  MadrasaAccountDesignId,
} from '../utils/madrasaAccountLogic';
import { MADRASA_PAGE_DIMENSIONS, resolvePageSize } from '../utils/madrasaWeeklyLogic';
import {
  resolveDocumentFontFamily,
  resolveDocumentFontScale,
} from '../utils/documentFontLogic';

interface MadrasaAccountSheetProps {
  data: MadrasaAccountConfig;
  isPrintMode?: boolean;
}

interface AccountTheme {
  frameBorder: string;
  headerBg: string;
  headerText: string;
  headerSubText: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  accentLine: string;
  monthHeaderBg: string;
  monthHeaderText: string;
  monthBorder: string;
  colHeadBg: string;
  incomeAccent: string;
  expenseAccent: string;
  surplusText: string;
  deficitText: string;
  summaryCardBg: string;
  summaryCardBorder: string;
  divider: string;
}

const THEMES: Record<MadrasaAccountDesignId, AccountTheme> = {
  'classic-clean': {
    frameBorder: '#111111',
    headerBg: 'transparent',
    headerText: '#000000',
    headerSubText: '#1F2937',
    badgeBg: '#F9FAFB',
    badgeBorder: '#111111',
    badgeText: '#000000',
    accentLine: '#111111',
    monthHeaderBg: '#F3F4F6',
    monthHeaderText: '#000000',
    monthBorder: '#1F2937',
    colHeadBg: '#FFFFFF',
    incomeAccent: '#111111',
    expenseAccent: '#111111',
    surplusText: '#000000',
    deficitText: '#111111',
    summaryCardBg: '#F9FAFB',
    summaryCardBorder: '#1F2937',
    divider: '#374151',
  },
  'emerald-madrasa': {
    frameBorder: '#047857',
    headerBg: '#ECFDF5',
    headerText: '#064E3B',
    headerSubText: '#065F46',
    badgeBg: '#047857',
    badgeBorder: '#047857',
    badgeText: '#FFFFFF',
    accentLine: '#047857',
    monthHeaderBg: '#047857',
    monthHeaderText: '#FFFFFF',
    monthBorder: '#059669',
    colHeadBg: '#F0FDF4',
    incomeAccent: '#065F46',
    expenseAccent: '#9F1239',
    surplusText: '#047857',
    deficitText: '#BE123C',
    summaryCardBg: '#ECFDF5',
    summaryCardBorder: '#6EE7B7',
    divider: '#A7F3D0',
  },
  'royal-blue': {
    frameBorder: '#1E3A8A',
    headerBg: '#EFF6FF',
    headerText: '#0F172A',
    headerSubText: '#1E3A8A',
    badgeBg: '#1E3A8A',
    badgeBorder: '#1E3A8A',
    badgeText: '#FFFFFF',
    accentLine: '#1E3A8A',
    monthHeaderBg: '#1E3A8A',
    monthHeaderText: '#FFFFFF',
    monthBorder: '#2563EB',
    colHeadBg: '#EFF6FF',
    incomeAccent: '#1E3A8A',
    expenseAccent: '#9F1239',
    surplusText: '#047857',
    deficitText: '#BE123C',
    summaryCardBg: '#EFF6FF',
    summaryCardBorder: '#93C5FD',
    divider: '#BFDBFE',
  },
  'warm-ledger': {
    frameBorder: '#92400E',
    headerBg: '#FFFBEB',
    headerText: '#451A03',
    headerSubText: '#78350F',
    badgeBg: '#92400E',
    badgeBorder: '#92400E',
    badgeText: '#FFFFFF',
    accentLine: '#92400E',
    monthHeaderBg: '#FEF3C7',
    monthHeaderText: '#451A03',
    monthBorder: '#B45309',
    colHeadBg: '#FFFBEB',
    incomeAccent: '#065F46',
    expenseAccent: '#9A3412',
    surplusText: '#065F46',
    deficitText: '#9F123C',
    summaryCardBg: '#FFFBEB',
    summaryCardBorder: '#FCD34D',
    divider: '#D97706',
  },
};

export const MadrasaAccountSheet: React.FC<MadrasaAccountSheetProps> = ({
  data,
  isPrintMode = false,
}) => {
  const theme = THEMES[data.design] || THEMES['classic-clean'];
  const isClassic = data.design === 'classic-clean';
  const pageSize = resolvePageSize(data.pageSize);
  const pageDim = MADRASA_PAGE_DIMENSIONS[pageSize];
  const fontScale = resolveDocumentFontScale(data.fontSizeScale);
  const fontFamily = resolveDocumentFontFamily(data.fontFamily, 'noto-sans-bengali');
  const fs = (px: number) => `${(px * fontScale).toFixed(2)}px`;
  const fmt = (val: number) =>
    formatMadrasaAmount(val, data.useBanglaDigits, data.currencySuffix ?? '/=');

  const report = computeMadrasaAccountReport(data);
  const validSignatories = (data.signatories || []).filter(
    (s) => s.title.trim() || s.name.trim() || s.signatureDataUrl
  );

  return (
    <div
      data-testid="madrasa-account-sheet"
      data-page-size={pageSize}
      data-font-scale={fontScale}
      className={`a4-sheet relative bg-white text-black mx-auto overflow-hidden ${
        isPrintMode ? 'print-page' : ''
      }`}
      style={{
        width: `${pageDim.widthMm}mm`,
        minHeight: `${pageDim.heightMm}mm`,
        padding: isClassic ? '10mm 11mm 9mm 11mm' : '10mm 10.5mm 9mm 10.5mm',
        fontFamily,
        color: '#000000',
        boxSizing: 'border-box',
      }}
    >
      {/* Subtle Watermark */}
      {data.showWatermark && (data.logoDataUrl || data.watermarkText || data.institutionNameBn) && (
        <div
          className="pointer-events-none select-none absolute inset-0 flex items-center justify-center"
          style={{ opacity: isClassic ? 0.065 : 0.055, zIndex: 0 }}
        >
          {data.logoDataUrl ? (
            <img
              src={data.logoDataUrl}
              alt=""
              style={{ width: '96mm', height: '96mm', objectFit: 'contain' }}
            />
          ) : (
            <div
              className="text-center font-extrabold"
              style={{
                fontSize: '52px',
                color: theme.headerText,
                transform: 'rotate(-24deg)',
                lineHeight: 1.25,
                maxWidth: '150mm',
                border: `4px solid ${theme.headerText}`,
                borderRadius: '999px',
                padding: '28px 34px',
              }}
            >
              {data.watermarkText?.trim() || data.institutionNameBn}
            </div>
          )}
        </div>
      )}

      {/* Outer Frame */}
      {!isClassic && (
        <div
          className="pointer-events-none absolute"
          style={{
            inset: '4.5mm',
            border: `1.6px solid ${theme.frameBorder}`,
            borderRadius: '6px',
            zIndex: 0,
          }}
        />
      )}

      <div
        className="relative flex flex-col justify-between"
        style={{ zIndex: 1, minHeight: `${pageDim.innerMinHeightMm - 4}mm` }}
      >
        <div>
          {/* HEADER */}
          <div
            className="text-center relative"
            style={{
              backgroundColor: theme.headerBg,
              borderRadius: isClassic ? '0' : '8px',
              padding: isClassic ? '0 0 8px 0' : '10px 14px 10px 14px',
              borderBottom: isClassic
                ? `2px solid ${theme.accentLine}`
                : `2px solid ${theme.frameBorder}`,
              marginBottom: '10px',
            }}
          >
            {data.logoDataUrl && (
              <div
                className="absolute left-2 top-2 flex items-center justify-center"
                style={{ width: '18mm', height: '18mm' }}
              >
                <img
                  src={data.logoDataUrl}
                  alt="Logo"
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                />
              </div>
            )}

            {data.arabicHeader?.trim() && (
              <div
                dir="rtl"
                style={{
                  fontSize: fs(14),
                  fontWeight: 700,
                  color: theme.headerSubText,
                  marginBottom: '2px',
                  lineHeight: 1.3,
                }}
              >
                {data.arabicHeader}
              </div>
            )}

            <h1
              style={{
                fontSize: fs(21.5),
                fontWeight: 800,
                lineHeight: 1.22,
                color: theme.headerText,
                margin: 0,
                paddingLeft: data.logoDataUrl ? '18mm' : '0',
                paddingRight: data.logoDataUrl ? '18mm' : '0',
              }}
            >
              {data.institutionNameBn || 'মাদরাসার নাম'}
            </h1>

            {data.institutionNameEn?.trim() && (
              <div
                style={{
                  fontSize: fs(13.5),
                  fontWeight: 600,
                  color: theme.headerSubText,
                  lineHeight: 1.25,
                  marginTop: '2px',
                  letterSpacing: '0.01em',
                }}
              >
                {data.institutionNameEn}
              </div>
            )}

            {(data.address?.trim() || data.contactInfo?.trim()) && (
              <div
                style={{
                  fontSize: fs(12.5),
                  fontWeight: 500,
                  color: theme.headerSubText,
                  lineHeight: 1.3,
                  marginTop: '2px',
                }}
              >
                {data.address}
                {data.address?.trim() && data.contactInfo?.trim() ? ' · ' : ''}
                {data.contactInfo}
              </div>
            )}

            <div className="flex items-center justify-center flex-wrap gap-2" style={{ marginTop: '6px' }}>
              {data.reportTitle?.trim() && (
                <span
                  style={{
                    display: 'inline-block',
                    backgroundColor: theme.badgeBg,
                    color: theme.badgeText,
                    border: `1.2px solid ${theme.badgeBorder}`,
                    borderRadius: '999px',
                    padding: '2px 16px',
                    fontSize: fs(13.5),
                    fontWeight: 800,
                    lineHeight: 1.35,
                  }}
                >
                  {data.reportTitle}
                </span>
              )}
              {data.subtitle?.trim() && (
                <span
                  style={{
                    fontSize: fs(12),
                    fontWeight: 600,
                    color: theme.headerSubText,
                  }}
                >
                  ({data.subtitle})
                </span>
              )}
            </div>
          </div>

          {/* OPTIONAL OVERALL SUMMARY STRIP */}
          {data.showSummaryStrip && (
            <div
              className="grid gap-2"
              style={{
                gridTemplateColumns:
                  data.showCarryForward && data.openingBalance !== 0
                    ? 'repeat(4, minmax(0, 1fr))'
                    : 'repeat(3, minmax(0, 1fr))',
                marginBottom: '12px',
              }}
            >
              {data.showCarryForward && data.openingBalance !== 0 && (
                <div
                  style={{
                    backgroundColor: theme.summaryCardBg,
                    border: `1px solid ${theme.summaryCardBorder}`,
                    borderRadius: '6px',
                    padding: '5px 8px',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: fs(10.5), fontWeight: 700, color: theme.headerSubText }}>
                    {data.openingBalanceLabel}
                  </div>
                  <div
                    style={{
                      fontSize: fs(13),
                      fontWeight: 800,
                      color: data.openingBalance >= 0 ? theme.surplusText : theme.deficitText,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {data.openingBalance >= 0 ? `${data.prevSurplusLabel}: ` : `${data.prevDeficitLabel}: `}
                    {fmt(data.openingBalance)}
                  </div>
                </div>
              )}

              <div
                style={{
                  backgroundColor: theme.summaryCardBg,
                  border: `1px solid ${theme.summaryCardBorder}`,
                  borderRadius: '6px',
                  padding: '5px 8px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: fs(10.5), fontWeight: 700, color: theme.headerSubText }}>
                  {data.grandTotalIncomeLabel}
                </div>
                <div
                  style={{
                    fontSize: fs(13.5),
                    fontWeight: 800,
                    color: theme.incomeAccent,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {fmt(report.grandTotalIncome)}
                </div>
              </div>

              <div
                style={{
                  backgroundColor: theme.summaryCardBg,
                  border: `1px solid ${theme.summaryCardBorder}`,
                  borderRadius: '6px',
                  padding: '5px 8px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: fs(10.5), fontWeight: 700, color: theme.headerSubText }}>
                  {data.grandTotalExpenseLabel}
                </div>
                <div
                  style={{
                    fontSize: fs(13.5),
                    fontWeight: 800,
                    color: theme.expenseAccent,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {fmt(report.grandTotalExpense)}
                </div>
              </div>

              <div
                style={{
                  backgroundColor: theme.summaryCardBg,
                  border: `1.2px solid ${theme.monthBorder}`,
                  borderRadius: '6px',
                  padding: '5px 8px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: fs(10.5), fontWeight: 700, color: theme.headerSubText }}>
                  {report.finalBalance >= 0 ? data.netSurplusLabel : data.netDeficitLabel}
                </div>
                <div
                  style={{
                    fontSize: fs(13.5),
                    fontWeight: 800,
                    color: report.finalBalance >= 0 ? theme.surplusText : theme.deficitText,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {fmt(report.finalBalance)}
                </div>
              </div>
            </div>
          )}

          {/* MONTH BLOCKS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {report.months.map((month, mIdx) => {
              const isSurplusMonth = month.monthDiff >= 0;
              const hasPrevBalance = data.showCarryForward && (month.prevBalance !== 0 || (mIdx > 0 && report.months[mIdx - 1].endingBalance !== 0));
              const isPrevSurplus = month.prevBalance >= 0;
              const isEndingSurplus = month.endingBalance >= 0;
              const maxRows = Math.max(month.incomeItems.length, month.expenseItems.length, 1);

              return (
                <section
                  key={month.id}
                  style={{
                    breakInside: 'avoid',
                    pageBreakInside: 'avoid',
                    border: `1.2px solid ${theme.monthBorder}`,
                    borderRadius: '6px',
                    overflow: 'hidden',
                    backgroundColor: 'rgba(255,255,255,0.88)',
                  }}
                >
                  {/* Month Header Bar */}
                  <div
                    className="flex items-center justify-between gap-2"
                    style={{
                      backgroundColor: theme.monthHeaderBg,
                      color: theme.monthHeaderText,
                      padding: '4px 10px',
                      borderBottom: `1px solid ${theme.monthBorder}`,
                    }}
                  >
                    <span style={{ fontSize: fs(13.5), fontWeight: 800 }}>
                      {month.monthLabel || `মাস ${mIdx + 1}`}
                    </span>
                    {month.note?.trim() && (
                      <span style={{ fontSize: fs(11), fontWeight: 500, opacity: 0.9 }}>
                        {month.note}
                      </span>
                    )}
                  </div>

                  {/* Two-Column Income vs Expense Table */}
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      tableLayout: 'fixed',
                    }}
                  >
                    <thead>
                      <tr style={{ backgroundColor: theme.colHeadBg }}>
                        <th
                          colSpan={2}
                          style={{
                            width: '50%',
                            borderBottom: `1px solid ${theme.divider}`,
                            borderRight: `1px solid ${theme.monthBorder}`,
                            padding: '4px 10px',
                            textAlign: 'center',
                            fontSize: fs(13),
                            fontWeight: 800,
                            color: theme.incomeAccent,
                          }}
                        >
                          {data.incomeHeading || 'আয়'}
                        </th>
                        <th
                          colSpan={2}
                          style={{
                            width: '50%',
                            borderBottom: `1px solid ${theme.divider}`,
                            padding: '4px 10px',
                            textAlign: 'center',
                            fontSize: fs(13),
                            fontWeight: 800,
                            color: theme.expenseAccent,
                          }}
                        >
                          {data.expenseHeading || 'ব্যয়'}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from({ length: maxRows }).map((_, idx) => {
                        const inc = month.incomeItems[idx];
                        const exp = month.expenseItems[idx];
                        return (
                          <tr key={`${month.id}-r-${idx}`}>
                            <td
                              style={{
                                width: '33%',
                                padding: '3px 6px 3px 10px',
                                fontSize: fs(12.5),
                                lineHeight: 1.35,
                                verticalAlign: 'top',
                                borderBottom: '1px dotted #E5E7EB',
                              }}
                            >
                              {inc ? (
                                <span>
                                  {data.incomeBullet ? (
                                    <span style={{ marginRight: '5px', fontWeight: 700 }}>
                                      {data.incomeBullet}
                                    </span>
                                  ) : null}
                                  {inc.label}
                                </span>
                              ) : null}
                            </td>
                            <td
                              style={{
                                width: '17%',
                                padding: '3px 10px 3px 4px',
                                fontSize: fs(12.5),
                                textAlign: 'right',
                                fontVariantNumeric: 'tabular-nums',
                                whiteSpace: 'nowrap',
                                borderRight: `1px solid ${theme.monthBorder}`,
                                borderBottom: '1px dotted #E5E7EB',
                              }}
                            >
                              {inc ? fmt(inc.amount) : null}
                            </td>

                            <td
                              style={{
                                width: '33%',
                                padding: '3px 6px 3px 10px',
                                fontSize: fs(12.5),
                                lineHeight: 1.35,
                                verticalAlign: 'top',
                                borderBottom: '1px dotted #E5E7EB',
                              }}
                            >
                              {exp ? (
                                <span>
                                  {data.expenseBullet ? (
                                    <span style={{ marginRight: '5px', fontWeight: 700 }}>
                                      {data.expenseBullet}
                                    </span>
                                  ) : null}
                                  {exp.label}
                                </span>
                              ) : null}
                            </td>
                            <td
                              style={{
                                width: '17%',
                                padding: '3px 10px 3px 4px',
                                fontSize: fs(12.5),
                                textAlign: 'right',
                                fontVariantNumeric: 'tabular-nums',
                                whiteSpace: 'nowrap',
                                borderBottom: '1px dotted #E5E7EB',
                              }}
                            >
                              {exp ? fmt(exp.amount) : null}
                            </td>
                          </tr>
                        );
                      })}

                      {/* Subtotals Row */}
                      <tr style={{ fontWeight: 800, backgroundColor: isClassic ? '#FAFAFA' : theme.colHeadBg }}>
                        <td
                          style={{
                            borderTop: `1.2px solid ${theme.divider}`,
                            padding: '4px 6px 4px 10px',
                            fontSize: fs(12.5),
                            color: theme.incomeAccent,
                          }}
                        >
                          {data.totalIncomeLabel || 'মোট আয়'}
                        </td>
                        <td
                          style={{
                            borderTop: `1.2px solid ${theme.divider}`,
                            borderRight: `1px solid ${theme.monthBorder}`,
                            padding: '4px 10px 4px 4px',
                            fontSize: fs(12.5),
                            textAlign: 'right',
                            fontVariantNumeric: 'tabular-nums',
                            whiteSpace: 'nowrap',
                            color: theme.incomeAccent,
                          }}
                        >
                          {fmt(month.totalIncome)}
                        </td>
                        <td
                          style={{
                            borderTop: `1.2px solid ${theme.divider}`,
                            padding: '4px 6px 4px 10px',
                            fontSize: fs(12.5),
                            color: theme.expenseAccent,
                          }}
                        >
                          {data.totalExpenseLabel || 'মোট ব্যয়'}
                        </td>
                        <td
                          style={{
                            borderTop: `1.2px solid ${theme.divider}`,
                            padding: '4px 10px 4px 4px',
                            fontSize: fs(12.5),
                            textAlign: 'right',
                            fontVariantNumeric: 'tabular-nums',
                            whiteSpace: 'nowrap',
                            color: theme.expenseAccent,
                          }}
                        >
                          {fmt(month.totalExpense)}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Month Reconciliation & Carry-Forward Footer */}
                  <div
                    className="flex flex-wrap items-start justify-between gap-3"
                    style={{
                      borderTop: `1px solid ${theme.monthBorder}`,
                      padding: '5px 10px',
                      backgroundColor: isClassic ? '#FFFFFF' : '#FCFEFD',
                      fontSize: fs(12.5),
                    }}
                  >
                    {/* Left: Monthly result (অবশিষ্ট or ঋণ) */}
                    <div className="flex items-center gap-1.5" style={{ fontWeight: 700 }}>
                      <span style={{ color: isSurplusMonth ? theme.surplusText : theme.deficitText }}>
                        {isSurplusMonth
                          ? `${data.surplusLabel || 'অবশিষ্ট'} =`
                          : `${data.deficitLabel || 'ঋণ'} =`}
                      </span>
                      <span
                        style={{
                          fontVariantNumeric: 'tabular-nums',
                          color: isSurplusMonth ? theme.surplusText : theme.deficitText,
                        }}
                      >
                        {fmt(month.monthDiff)}
                      </span>
                    </div>

                    {/* Right: Carry-forward stack if enabled and previous balance exists */}
                    {hasPrevBalance && (
                      <div
                        style={{
                          minWidth: '58mm',
                          marginLeft: 'auto',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        <div className="flex items-center justify-between gap-4">
                          <span style={{ fontWeight: 600 }}>
                            {isSurplusMonth ? data.surplusLabel : data.deficitLabel}
                          </span>
                          <span style={{ fontWeight: 700 }}>{fmt(month.monthDiff)}</span>
                        </div>
                        <div
                          className="flex items-center justify-between gap-4"
                          style={{
                            borderBottom: `1.2px solid ${theme.divider}`,
                            paddingBottom: '2px',
                            marginBottom: '2px',
                          }}
                        >
                          <span style={{ fontWeight: 600 }}>
                            {isPrevSurplus ? data.prevSurplusLabel : data.prevDeficitLabel}
                          </span>
                          <span style={{ fontWeight: 700 }}>{fmt(month.prevBalance)}</span>
                        </div>
                        <div
                          className="flex items-center justify-between gap-4"
                          style={{
                            fontWeight: 800,
                            borderBottom: `3px double ${theme.frameBorder}`,
                            paddingBottom: '1px',
                            color: isEndingSurplus ? theme.surplusText : theme.deficitText,
                          }}
                        >
                          <span>
                            {isEndingSurplus ? data.netSurplusLabel : data.netDeficitLabel}
                          </span>
                          <span>{fmt(month.endingBalance)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>

        {/* FOOTER: Notes & Signatures */}
        <div style={{ marginTop: '14px' }}>
          {data.showSignatures && validSignatories.length > 0 && (
            <div
              className="flex items-end justify-between gap-6"
              style={{
                paddingTop: '16mm',
                paddingLeft: '6px',
                paddingRight: '6px',
              }}
            >
              {validSignatories.map((sig) => (
                <div
                  key={sig.id}
                  className="text-center"
                  style={{ minWidth: '42mm', maxWidth: '64mm', flex: '0 1 auto' }}
                >
                  {sig.signatureDataUrl && (
                    <div className="flex justify-center mb-1" style={{ height: '11mm' }}>
                      <img
                        src={sig.signatureDataUrl}
                        alt=""
                        style={{ maxHeight: '100%', maxWidth: '38mm', objectFit: 'contain' }}
                      />
                    </div>
                  )}
                  <div
                    style={{
                      borderTop: `1.2px solid ${theme.headerText}`,
                      paddingTop: '3px',
                      fontSize: fs(12),
                      fontWeight: 800,
                      color: theme.headerText,
                    }}
                  >
                    {sig.title}
                  </div>
                  {sig.name?.trim() && (
                    <div
                      style={{
                        fontSize: fs(11.5),
                        fontWeight: 600,
                        color: theme.headerSubText,
                      }}
                    >
                      {sig.name}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {data.footerNote?.trim() && (
            <div
              className="text-center"
              style={{
                marginTop: '10px',
                paddingTop: '5px',
                borderTop: `1px solid ${isClassic ? '#D1D5DB' : theme.divider}`,
                fontSize: fs(11),
                fontWeight: 600,
                color: theme.headerSubText,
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
