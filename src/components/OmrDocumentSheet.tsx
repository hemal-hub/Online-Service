import React from 'react';
import { OmrColorTheme, OmrSheetConfig } from '../types';
import { formatDisplayDate } from '../utils/documentLogic';
import {
  computeLithoPattern,
  computePage1McqSplit,
  formatOmrQuestionNumber,
  formatOmrYearBoxes,
  getOmrDigitLabels,
  getOmrOptionLabels,
  getOmrSetLabels,
  toLanguageDigits,
} from '../utils/omrLogic';

interface OmrDocumentSheetProps {
  config: OmrSheetConfig;
  isPrintMode?: boolean;
}

interface PaletteSpec {
  primary: string;
  bannerBg: string;
  bannerText: string;
  boxHeaderBg: string;
  tintBg: string;
  softBorder: string;
  bubbleStroke: string;
  outerBorder: string;
}

const PALETTES: Record<OmrColorTheme, PaletteSpec> = {
  'scanner-pink': {
    primary: '#B8337A',
    bannerBg: '#EC298B',
    bannerText: '#FFFFFF',
    boxHeaderBg: '#ECEFF4',
    tintBg: '#FDF7FA',
    softBorder: '#D5A7C6',
    bubbleStroke: '#C23D84',
    outerBorder: '#475569',
  },
  'classic-black': {
    primary: '#0F172A',
    bannerBg: '#0F172A',
    bannerText: '#FFFFFF',
    boxHeaderBg: '#E2E8F0',
    tintBg: '#F8FAFC',
    softBorder: '#94A3B8',
    bubbleStroke: '#1E293B',
    outerBorder: '#0F172A',
  },
  'royal-navy': {
    primary: '#1E3A8A',
    bannerBg: '#1E3A8A',
    bannerText: '#FFFFFF',
    boxHeaderBg: '#DBEAFE',
    tintBg: '#F8FAFF',
    softBorder: '#93C5FD',
    bubbleStroke: '#1D4ED8',
    outerBorder: '#1E3A8A',
  },
  'emerald-green': {
    primary: '#065F46',
    bannerBg: '#047857',
    bannerText: '#FFFFFF',
    boxHeaderBg: '#D1FAE5',
    tintBg: '#F4FBF8',
    softBorder: '#6EE7B7',
    bubbleStroke: '#059669',
    outerBorder: '#065F46',
  },
  'crimson-gold': {
    primary: '#991B1B',
    bannerBg: '#991B1B',
    bannerText: '#FEF3C7',
    boxHeaderBg: '#FEF3C7',
    tintBg: '#FFFBF5',
    softBorder: '#FCD34D',
    bubbleStroke: '#B91C1C',
    outerBorder: '#7F1D1D',
  },
};

export const OmrDocumentSheet: React.FC<OmrDocumentSheetProps> = ({
  config,
  isPrintMode = false,
}) => {
  const palette = PALETTES[config.colorTheme] || PALETTES['scanner-pink'];
  const isBn = config.language === 'bn';
  const pageMode = config.pageMode || 'both';
  const showPage1 = pageMode === 'both' || pageMode === 'page1';
  const showPage2 = pageMode === 'both' || pageMode === 'page2';

  const digitLabels = getOmrDigitLabels(config.language);
  const optionLabels = getOmrOptionLabels(config.language, config.optionCount);
  const setLabels = getOmrSetLabels(config.language, config.setCodeCount);
  const yearBoxes = formatOmrYearBoxes(config.examYear, config.language);
  const page1Split = computePage1McqSplit(config.questionCount);
  const lithoBlocks = computeLithoPattern(config.lithoCode);

  const rollCols = Math.min(10, Math.max(4, Math.floor(config.rollDigits) || 6));
  const regCols = Math.min(10, Math.max(4, Math.floor(config.regDigits) || 10));
  const subCols = 3;
  const formattedDate = config.examDate ? formatDisplayDate(config.examDate) : '';
  const hasLowerContinuation = page1Split.bottomColumns.length > 0;
  const isCompactTopBubbles = config.questionCount > 40;

  const examTypes =
    config.page2ExamTypes && config.page2ExamTypes.length > 0
      ? config.page2ExamTypes.slice(0, 4)
      : isBn
      ? ['জেএসসি', 'এসএসসি', 'এইচএসসি']
      : ['JSC', 'SSC', 'HSC'];

  const labels = isBn
    ? {
        page1Subtitle: config.page1Subtitle?.trim() || 'নৈর্ব্যক্তিক অভীক্ষার উত্তরপত্র',
        warningBanner:
          config.warningBannerText?.trim() ||
          'উত্তরপত্রে নির্ধারিত স্থান ব্যতীত কোনো অবাঞ্ছিত দাগ দেয়া বা কোনো কিছু লেখা যাবে না',
        page2WarningBanner: 'এ বক্সের মধ্যে কোনো দাগ দেয়া যাবে না',
        instructionLine:
          config.instructionsText?.trim() ||
          'অবশ্যই কালো কালির বল-পয়েন্ট কলম দিয়ে বৃত্ত ভরাট করতে হবে',
        qNoHeader: 'প্রশ্ন নম্বর',
        ansHeader: 'উত্তর',
        rollTitle: 'রোল নম্বর',
        regTitle: 'রেজিস্ট্রেশন নম্বর',
        subCodeTitle: 'বিষয় কোড',
        setCodeTitle: 'সেট কোড',
        obtainedMarksTitle: 'প্রাপ্ত নম্বর',
        invigilatorVertical: 'কক্ষ প্রত্যবেক্ষকের স্বাক্ষর ও তারিখ',
        examTypeTitle: 'পরীক্ষা',
        extraSheetsTitle: 'অতিরিক্ত উত্তরপত্রের মোট সংখ্যা',
        invigilatorSign: 'কক্ষ পরিদর্শকের স্বাক্ষর',
        dateLabel: 'তারিখ',
        outsideNote: 'বক্সের বাইরে স্বাক্ষর দেয়া যাবে না',
        candidateName: 'পরীক্ষার্থীর নাম',
        classLabel: 'শ্রেণি',
        subjectLabel: 'বিষয়',
        fullMarksLabel: 'পূর্ণমান',
        correctLabel: 'সঠিক',
        wrongLabel: 'ভুল',
        marksSectionTitle: 'পরীক্ষক কর্তৃক পূরণীয় — প্রশ্নভিত্তিক নম্বর প্রদান সারণি',
        marksWordsLabel: 'মোট প্রাপ্ত নম্বর (কথায়)',
        examinerSign: 'পরীক্ষকের স্বাক্ষর ও তারিখ',
        scrutinizerSign: 'নিরীক্ষকের স্বাক্ষর ও তারিখ',
        headExaminerSign: 'প্রধান পরীক্ষক / অধ্যক্ষ',
      }
    : {
        page1Subtitle: config.page1Subtitle?.trim() || 'MCQ OBJECTIVE ANSWER SHEET',
        warningBanner:
          config.warningBannerText?.trim() ||
          'Do not make any stray marks or write anything outside the designated boxes',
        page2WarningBanner: 'Do not make any mark inside this box',
        instructionLine:
          config.instructionsText?.trim() ||
          'Fill the circles completely using a black ball-point pen only',
        qNoHeader: 'Q. No',
        ansHeader: 'Answer',
        rollTitle: 'Roll Number',
        regTitle: 'Registration Number',
        subCodeTitle: 'Subject Code',
        setCodeTitle: 'Set Code',
        obtainedMarksTitle: 'Marks',
        invigilatorVertical: "Invigilator's Signature & Date",
        examTypeTitle: 'Exam',
        extraSheetsTitle: 'Total Extra Sheets',
        invigilatorSign: "Invigilator's Signature",
        dateLabel: 'Date',
        outsideNote: 'Do not sign outside the box',
        candidateName: "Candidate's Name",
        classLabel: 'Class',
        subjectLabel: 'Subject',
        fullMarksLabel: 'Full Marks',
        correctLabel: 'Correct',
        wrongLabel: 'Wrong',
        marksSectionTitle: 'FOR EXAMINER USE ONLY — QUESTION-WISE MARKS GRID',
        marksWordsLabel: 'Total Marks (In Words)',
        examinerSign: "Examiner's Sign & Date",
        scrutinizerSign: "Scrutinizer's Sign & Date",
        headExaminerSign: 'Head Examiner / Principal',
      };

  const renderCornerMarks = () =>
    config.showTimingMarks ? (
      <>
        <div aria-hidden="true" className="absolute top-[4mm] left-[4mm] w-[3.2mm] h-[3.2mm] bg-black" />
        <div aria-hidden="true" className="absolute top-[4mm] right-[4mm] w-[3.2mm] h-[3.2mm] bg-black" />
        <div aria-hidden="true" className="absolute bottom-[4mm] left-[4mm] w-[3.2mm] h-[3.2mm] bg-black" />
        <div aria-hidden="true" className="absolute bottom-[4mm] right-[4mm] w-[3.2mm] h-[3.2mm] bg-black" />
      </>
    ) : null;

  const renderDigitMatrix = (
    title: string,
    colCount: number,
    options?: { compact?: boolean; bubbleSize?: 'sm' | 'md' }
  ) => {
    const compact = options?.compact ?? false;
    const bubbleClass =
      options?.bubbleSize === 'sm' || compact
        ? 'w-[12.5px] h-[12.5px] text-[7.5px]'
        : 'w-[14px] h-[14px] text-[8px]';

    return (
      <div
        className="flex flex-col bg-white overflow-hidden"
        style={{ border: `1px solid ${palette.outerBorder}` }}
      >
        <div
          className="text-center font-bold py-[2.5px] px-1 text-[9.5px] leading-tight text-slate-900"
          style={{
            backgroundColor: palette.boxHeaderBg,
            borderBottom: `1px solid ${palette.outerBorder}`,
          }}
        >
          {title}
        </div>
        {/* Digit write-in boxes */}
        <div
          className="grid bg-white"
          style={{
            gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
            borderBottom: `1px solid ${palette.outerBorder}`,
          }}
        >
          {Array.from({ length: colCount }).map((_, idx) => (
            <div
              key={idx}
              className={compact ? 'h-[17px]' : 'h-[20px]'}
              style={{
                borderRight: idx < colCount - 1 ? `1px solid ${palette.outerBorder}` : 'none',
              }}
            />
          ))}
        </div>
        {/* 0-9 bubble columns */}
        <div
          className={`${compact ? 'py-[3px] space-y-[2px]' : 'py-1 space-y-[2.5px]'} px-[3px]`}
          style={{ backgroundColor: palette.tintBg }}
        >
          {digitLabels.map((digit) => (
            <div
              key={digit}
              className="grid items-center justify-items-center gap-[2px]"
              style={{ gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: colCount }).map((_, cIdx) => (
                <span
                  key={cIdx}
                  className={`rounded-full bg-white flex items-center justify-center font-mono-num font-bold leading-none ${bubbleClass}`}
                  style={{
                    border: `1.1px solid ${palette.bubbleStroke}`,
                    color: palette.primary,
                  }}
                >
                  {digit}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderMcqColumnTable = (questions: number[], compactMode: boolean, spaciousMode = false) => (
    <div
      className="flex flex-col bg-white overflow-hidden"
      style={{ border: `1px solid ${palette.outerBorder}` }}
    >
      {/* Header Row: প্রশ্ন নম্বর | উত্তর */}
      <div
        className="grid grid-cols-12 text-[8.5px] font-bold text-slate-900"
        style={{
          backgroundColor: palette.boxHeaderBg,
          borderBottom: `1px solid ${palette.outerBorder}`,
        }}
      >
        <div
          className="col-span-3 py-[3.5px] px-1 text-center flex items-center justify-center leading-tight"
          style={{ borderRight: `1px solid ${palette.outerBorder}` }}
        >
          {labels.qNoHeader}
        </div>
        <div className="col-span-9 py-[3.5px] px-1 text-center flex items-center justify-center">
          {labels.ansHeader}
        </div>
      </div>

      {/* Question Rows */}
      <div className="flex flex-col">
        {questions.map((qNum, idx) => (
          <div
            key={qNum}
            className="grid grid-cols-12 items-center"
            style={{
              backgroundColor: idx % 2 === 1 ? palette.tintBg : '#FFFFFF',
              borderBottom:
                idx < questions.length - 1 ? `1px solid ${palette.softBorder}` : 'none',
            }}
          >
            <div
              className={`col-span-3 text-center font-mono-num font-bold text-slate-800 flex items-center justify-center ${
                compactMode
                  ? 'py-[2.6px] text-[8.5px]'
                  : spaciousMode
                  ? 'py-[7.5px] text-[10.5px]'
                  : 'py-[5px] text-[9.5px]'
              }`}
              style={{ borderRight: `1px solid ${palette.softBorder}` }}
            >
              {formatOmrQuestionNumber(qNum, config.language, config.questionCount)}
            </div>
            <div
              className={`col-span-9 flex items-center justify-center ${
                config.optionCount === 5 ? 'gap-[3.5px]' : 'gap-[5.5px]'
              } ${compactMode ? 'py-[2.6px]' : spaciousMode ? 'py-[7.5px]' : 'py-[5px]'}`}
            >
              {optionLabels.map((opt) => (
                <span
                  key={opt}
                  className={`rounded-full bg-white flex items-center justify-center font-bold leading-none ${
                    compactMode
                      ? 'w-[14px] h-[14px] text-[7.5px]'
                      : spaciousMode
                      ? 'w-[17px] h-[17px] text-[9px]'
                      : 'w-[16px] h-[16px] text-[8.5px]'
                  }`}
                  style={{
                    border: `1.1px solid ${palette.bubbleStroke}`,
                    color: palette.primary,
                  }}
                >
                  {opt}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className={isPrintMode ? '' : 'space-y-6'}>
      {/* ===================================================================== */}
      {/* PAGE 1: নৈর্ব্যক্তিক অভীক্ষার উত্তরপত্র (Photo 1 Exact Board MCQ OMR) */}
      {/* ===================================================================== */}
      {showPage1 && (
        <div
          data-testid="omr-page-1"
          className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none ${
            isPrintMode ? '' : 'shadow-xl border border-slate-300'
          }`}
          style={{ padding: '7mm 8mm 6mm 10mm' }}
        >
          {renderCornerMarks()}

          {config.showLogo && config.logoDataUrl && (
            <div
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.06]"
            >
              <img src={config.logoDataUrl} alt="" className="w-[300px] h-[300px] object-contain" />
            </div>
          )}

          {/* Left Optical Vertical Timing Track (Exact Match to Photo 1) */}
          {config.showTimingMarks && (
            <div
              aria-hidden="true"
              className="absolute left-[3.5mm] top-[34mm] bottom-[14mm] flex flex-col justify-between pointer-events-none"
            >
              {Array.from({ length: 28 }).map((_, i) => (
                <span key={i} className="block w-[2.8mm] h-[1.1mm] bg-black" />
              ))}
            </div>
          )}

          <div className="w-full h-full flex flex-col justify-between">
            {/* 1. Authentic Board / Institution Header */}
            <header className="space-y-1">
              <div className="relative flex items-center justify-center">
                {config.showLogo && config.logoDataUrl && (
                  <img
                    src={config.logoDataUrl}
                    alt={config.institutionName}
                    className="w-10 h-10 object-contain absolute left-0 top-0"
                  />
                )}
                <div className="text-center max-w-[82%]">
                  <h1 className="text-[18px] font-extrabold text-slate-900 tracking-tight leading-tight">
                    {config.institutionName || 'মাধ্যমিক ও উচ্চমাধ্যমিক শিক্ষাবোর্ড'}
                  </h1>
                  {config.institutionSubtitle.trim() && (
                    <div className="text-[10px] font-semibold text-slate-600 leading-tight">
                      {config.institutionSubtitle}
                      {config.eiinOrCode.trim() ? ` · ${config.eiinOrCode}` : ''}
                    </div>
                  )}

                  {/* Exam Title + 4 Year Boxes */}
                  <div className="flex items-center justify-center gap-1.5 mt-0.5 text-[12px] font-bold text-slate-900">
                    <span>{config.examTitle} -</span>
                    <span className="inline-flex items-center">
                      {yearBoxes.map((yrDigit, i) => (
                        <span
                          key={i}
                          className="w-[18px] h-[18px] text-[11px] font-mono-num font-bold flex items-center justify-center bg-white"
                          style={{
                            borderTop: `1px solid ${palette.outerBorder}`,
                            borderBottom: `1px solid ${palette.outerBorder}`,
                            borderLeft: `1px solid ${palette.outerBorder}`,
                            borderRight:
                              i === yearBoxes.length - 1
                                ? `1px solid ${palette.outerBorder}`
                                : 'none',
                          }}
                        >
                          {yrDigit}
                        </span>
                      ))}
                    </span>
                  </div>

                  <div className="text-[11.5px] font-bold text-slate-800 leading-tight mt-0.5">
                    {labels.page1Subtitle}
                  </div>
                </div>
              </div>

              {/* Pink Warning Strip */}
              <div
                className="w-full text-center py-[3px] px-2 text-[10px] font-bold tracking-wide"
                style={{
                  backgroundColor: palette.bannerBg,
                  color: palette.bannerText,
                }}
              >
                {labels.warningBanner}
              </div>

              {/* Instruction Strip + Quick Meta */}
              <div className="flex items-center justify-between gap-2 text-[9.5px] px-1">
                <span className="text-slate-600 truncate">
                  {labels.classLabel}: <strong className="text-slate-900">{config.className || '—'}</strong> ·{' '}
                  {labels.subjectLabel}: <strong className="text-slate-900">{config.subjectName || '—'}</strong>
                </span>
                <span className="font-bold text-slate-900 text-center">{labels.instructionLine}</span>
                <span className="text-slate-600 font-mono-num shrink-0">
                  {labels.fullMarksLabel}:{' '}
                  <strong className="text-slate-900">
                    {config.fullMarks || toLanguageDigits(config.questionCount, config.language)}
                  </strong>
                </span>
              </div>
            </header>

            {/* 2. Main Photo 1 Body: Left MCQ Answer Columns + Right Roll/Reg/Set/Subject/Invigilator */}
            <section className="grid grid-cols-12 gap-2.5 items-start mt-2">
              {/* Left MCQ Answer Tables (Photo 1 Style: 2 side-by-side columns) */}
              <div className="col-span-5 grid grid-cols-2 gap-2">
                {page1Split.topColumns.map((colQuestions, cIdx) => (
                  <React.Fragment key={cIdx}>
                    {renderMcqColumnTable(
                      colQuestions,
                      isCompactTopBubbles,
                      !hasLowerContinuation && config.questionCount <= 30
                    )}
                  </React.Fragment>
                ))}
              </div>

              {/* Right Student Metadata & Examiner Section */}
              <div className="col-span-7 flex flex-col gap-2">
                {/* Top Half of Right Column: Roll No + Set Code/Marks + Vertical Invigilator Strip */}
                <div className="flex items-stretch gap-2">
                  {/* Roll No + Set Code/Marks + Reg/Sub Stack */}
                  <div className="flex-1 flex flex-col gap-2">
                    <div className="flex items-stretch gap-2">
                      {/* Roll Number Matrix */}
                      <div className="flex-1">
                        {renderDigitMatrix(labels.rollTitle, rollCols, {
                          compact: isCompactTopBubbles,
                          bubbleSize: isCompactTopBubbles ? 'sm' : 'md',
                        })}
                      </div>

                      {/* Set Code + Obtained Marks Stack (Exact Photo 1 Layout) */}
                      <div className="w-[62px] shrink-0 flex flex-col gap-2">
                        {config.includeSetCode && (
                          <div
                            className="bg-white flex flex-col overflow-hidden"
                            style={{ border: `1px solid ${palette.outerBorder}` }}
                          >
                            <div
                              className="text-center font-bold py-[2.5px] px-1 text-[9px] text-slate-900"
                              style={{
                                backgroundColor: palette.boxHeaderBg,
                                borderBottom: `1px solid ${palette.outerBorder}`,
                              }}
                            >
                              {labels.setCodeTitle}
                            </div>
                            <div
                              className="h-[18px] bg-white"
                              style={{ borderBottom: `1px solid ${palette.outerBorder}` }}
                            />
                            <div
                              className="py-1 flex flex-col items-center gap-[3px]"
                              style={{ backgroundColor: palette.tintBg }}
                            >
                              {setLabels.map((s) => (
                                <span
                                  key={s}
                                  className="w-[14px] h-[14px] rounded-full bg-white flex items-center justify-center text-[8px] font-bold leading-none"
                                  style={{
                                    border: `1.1px solid ${palette.bubbleStroke}`,
                                    color: palette.primary,
                                  }}
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* প্রাপ্ত নম্বর (Obtained Marks Vertical Box) */}
                        <div
                          className="flex-1 min-h-[72px] bg-white flex items-center justify-center relative"
                          style={{ border: `1px solid ${palette.outerBorder}` }}
                        >
                          <span className="-rotate-90 whitespace-nowrap text-[9px] font-bold text-slate-700">
                            {labels.obtainedMarksTitle}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Half of Right Column: Registration No + Subject Code */}
                    {(config.includeRegNo || config.includeSubjectCode) && (
                      <div className="flex items-stretch gap-2">
                        {config.includeRegNo && (
                          <div className="flex-1">
                            {renderDigitMatrix(labels.regTitle, regCols, {
                              compact: true,
                              bubbleSize: 'sm',
                            })}
                          </div>
                        )}
                        {config.includeSubjectCode && (
                          <div className="w-[74px] shrink-0">
                            {renderDigitMatrix(labels.subCodeTitle, subCols, {
                              compact: true,
                              bubbleSize: 'sm',
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Far-Right Tall Vertical Invigilator Signature Strip (Exact Photo 1) */}
                  <div
                    className="w-[34px] shrink-0 bg-white flex items-center justify-center"
                    style={{ border: `1px solid ${palette.outerBorder}` }}
                  >
                    <span className="-rotate-90 whitespace-nowrap text-[9.5px] font-bold text-slate-800 tracking-wide">
                      {labels.invigilatorVertical}
                    </span>
                  </div>
                </div>

                {/* If questionCount <= 40, show neat Candidate Particulars & Bubble Guide under Matrices */}
                {!hasLowerContinuation && (
                  <div
                    className="p-2 bg-white space-y-2 text-[9.5px]"
                    style={{ border: `1px solid ${palette.softBorder}` }}
                  >
                    <div className="flex items-end gap-2">
                      <span className="font-semibold text-slate-700 shrink-0">
                        {labels.candidateName}:
                      </span>
                      <span
                        className="flex-1 border-b border-dotted pb-0.5"
                        style={{ borderColor: palette.outerBorder }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <div className="flex items-center gap-3 text-[8.5px]">
                        <span className="font-semibold text-emerald-800 inline-flex items-center gap-1">
                          <span className="w-3 h-3 rounded-full bg-slate-900 inline-block" />
                          {labels.correctLabel}
                        </span>
                        <span className="font-semibold text-rose-700 inline-flex items-center gap-1">
                          <span
                            className="w-3 h-3 rounded-full inline-flex items-center justify-center text-[8px] font-bold leading-none"
                            style={{ border: `1px solid ${palette.primary}`, color: palette.primary }}
                          >
                            ✓
                          </span>
                          {labels.wrongLabel}
                        </span>
                      </div>
                      <span className="text-[8.5px] text-slate-500 font-mono-num">
                        {labels.dateLabel}: {formattedDate || '____/____/______'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Continuation MCQ Columns (Only when questionCount > 40, e.g., 50/60/80/100) */}
            {hasLowerContinuation && (
              <section
                className="grid gap-2 mt-2"
                style={{
                  gridTemplateColumns: `repeat(${page1Split.bottomColumns.length}, minmax(0, 1fr))`,
                }}
              >
                {page1Split.bottomColumns.map((colQuestions, bIdx) => (
                  <React.Fragment key={bIdx}>
                    {renderMcqColumnTable(colQuestions, true)}
                  </React.Fragment>
                ))}
              </section>
            )}

            {/* 3. Page 1 Compact Bottom Signature Bar */}
            <footer className="mt-auto pt-2 flex items-center justify-between gap-4 text-[9px] text-slate-700">
              <div className="flex items-end gap-1.5 flex-1">
                <span className="font-semibold shrink-0">{config.footerLeftLabel}:</span>
                <span
                  className="flex-1 border-b border-dotted"
                  style={{ borderColor: palette.outerBorder }}
                />
              </div>
              <div className="text-[8.5px] font-mono-num text-slate-500 shrink-0">
                পাতা ১ / {showPage2 ? '২' : '১'} · {config.durationText}
              </div>
            </footer>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PAGE 2: সৃজনশীল / লিখিত পরীক্ষার OMR শীর্ষ-পৃষ্ঠা (Photo 2 Exact)    */}
      {/* ===================================================================== */}
      {showPage2 && (
        <div
          data-testid="omr-page-2"
          className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none ${
            isPrintMode ? '' : 'shadow-xl border border-slate-300'
          }`}
          style={{ padding: '8mm 8mm 7mm 8mm' }}
        >
          {renderCornerMarks()}

          {config.showLogo && config.logoDataUrl && (
            <div
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.06]"
            >
              <img src={config.logoDataUrl} alt="" className="w-[300px] h-[300px] object-contain" />
            </div>
          )}

          <div className="w-full h-full flex flex-col justify-between">
            {/* UPPER HALF: Exact Match to Photo 2 (Board Written Answer Top Sheet) */}
            <div className="space-y-1.5">
              {/* 1. Header with Institution/Board + Exam + Year Boxes + Litho Code */}
              <header className="text-center space-y-0.5 relative">
                {config.showLogo && config.logoDataUrl && (
                  <img
                    src={config.logoDataUrl}
                    alt={config.institutionName}
                    className="w-10 h-10 object-contain absolute left-0 top-0"
                  />
                )}
                <h1 className="text-[18px] font-extrabold text-slate-900 tracking-tight leading-tight">
                  {config.institutionName || 'মাধ্যমিক ও উচ্চমাধ্যমিক শিক্ষাবোর্ড'}
                </h1>
                {config.institutionSubtitle.trim() && (
                  <div className="text-[10px] font-semibold text-slate-600 leading-tight">
                    {config.institutionSubtitle}
                  </div>
                )}

                <div className="flex items-center justify-center gap-3 pt-0.5">
                  <div className="flex items-center gap-1.5 text-[12px] font-bold text-slate-900">
                    <span>{config.examTitle} -</span>
                    <span className="inline-flex items-center">
                      {yearBoxes.map((yrDigit, i) => (
                        <span
                          key={i}
                          className="w-[18px] h-[18px] text-[11px] font-mono-num font-bold flex items-center justify-center bg-white"
                          style={{
                            borderTop: `1px solid ${palette.outerBorder}`,
                            borderBottom: `1px solid ${palette.outerBorder}`,
                            borderLeft: `1px solid ${palette.outerBorder}`,
                            borderRight:
                              i === yearBoxes.length - 1
                                ? `1px solid ${palette.outerBorder}`
                                : 'none',
                          }}
                        >
                          {yrDigit}
                        </span>
                      ))}
                    </span>
                  </div>

                  {/* Litho Code Number */}
                  <span className="text-[12.5px] font-mono-num font-bold text-slate-900 tracking-wider">
                    {config.lithoCode || '1400000032'}
                  </span>
                </div>
              </header>

              {/* 2. Litho Optical Binary Strip ("এ বক্সের মধ্যে কোনো দাগ দেয়া যাবে না") */}
              <div className="space-y-1 pt-0.5">
                <div
                  className="text-center text-[9.5px] font-bold py-[2px]"
                  style={{
                    backgroundColor: palette.bannerBg,
                    color: palette.bannerText,
                  }}
                >
                  {labels.page2WarningBanner}
                </div>

                {/* Litho Binary Square Track + 5 Right Alignment Circles */}
                <div
                  className="flex items-center justify-between gap-2 px-2 py-1.5"
                  style={{
                    backgroundColor: palette.tintBg,
                    border: `1px solid ${palette.softBorder}`,
                  }}
                >
                  <div className="flex items-center gap-[3.5px] flex-1">
                    {lithoBlocks.map((isFilled, idx) => (
                      <span
                        key={idx}
                        className={`w-[12.5px] h-[12.5px] shrink-0 ${
                          isFilled ? 'bg-slate-900' : 'bg-white'
                        }`}
                        style={{
                          border: isFilled ? '1px solid #0F172A' : `1px solid ${palette.softBorder}`,
                        }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <span
                        key={idx}
                        className="w-[13px] h-[13px] rounded-full bg-white"
                        style={{ border: `1px solid ${palette.bubbleStroke}` }}
                      />
                    ))}
                  </div>
                </div>

                <div className="text-center text-[10px] font-bold text-slate-900">
                  {labels.instructionLine}
                </div>
              </div>

              {/* 3. Main 6-Block Horizontal OMR Table (Exact Match to Photo 2) */}
              <section className="flex items-stretch gap-1.5">
                {/* Block 1: পরীক্ষা (Exam Type Bubbles) */}
                <div
                  className="w-[92px] shrink-0 flex flex-col bg-white"
                  style={{ border: `1px solid ${palette.outerBorder}` }}
                >
                  <div
                    className="text-center font-bold py-[3px] px-1 text-[9.5px] text-slate-900"
                    style={{
                      backgroundColor: palette.boxHeaderBg,
                      borderBottom: `1px solid ${palette.outerBorder}`,
                    }}
                  >
                    {labels.examTypeTitle}
                  </div>
                  <div
                    className="flex-1 flex flex-col justify-center gap-3.5 px-2 py-3"
                    style={{ backgroundColor: palette.tintBg }}
                  >
                    {examTypes.map((ex) => (
                      <div key={ex} className="flex items-center gap-2">
                        <span
                          className="w-[14px] h-[14px] rounded-full bg-white shrink-0"
                          style={{ border: `1.2px solid ${palette.bubbleStroke}` }}
                        />
                        <span className="text-[10.5px] font-bold text-slate-900 leading-none truncate">
                          {ex}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Block 2: রোল নম্বর */}
                <div className="flex-1">
                  {renderDigitMatrix(labels.rollTitle, rollCols, { bubbleSize: 'sm' })}
                </div>

                {/* Block 3: রেজিস্ট্রেশন নম্বর */}
                <div className="flex-[1.55]">
                  {renderDigitMatrix(labels.regTitle, regCols, { bubbleSize: 'sm' })}
                </div>

                {/* Block 4: বিষয় কোড */}
                <div className="w-[62px] shrink-0">
                  {renderDigitMatrix(labels.subCodeTitle, subCols, { bubbleSize: 'sm' })}
                </div>

                {/* Block 5: অতিরিক্ত উত্তরপত্রের মোট সংখ্যা */}
                {config.includeExtraSheetsBox !== false && (
                  <div className="w-[64px] shrink-0">
                    {renderDigitMatrix(labels.extraSheetsTitle, 2, { bubbleSize: 'sm' })}
                  </div>
                )}

                {/* Block 6: কক্ষ পরিদর্শকের স্বাক্ষর ও তারিখ */}
                <div
                  className="w-[122px] shrink-0 flex flex-col justify-between p-2 bg-white text-center"
                  style={{ border: `1px solid ${palette.outerBorder}` }}
                >
                  <div className="space-y-2 pt-2">
                    <div
                      className="h-10 border-b border-dotted"
                      style={{ borderColor: palette.outerBorder }}
                    />
                    <div className="text-[9px] font-bold text-slate-900">
                      {labels.invigilatorSign}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div
                      className="h-8 border-b border-dotted"
                      style={{ borderColor: palette.outerBorder }}
                    />
                    <div className="text-[9px] font-bold text-slate-900">{labels.dateLabel}</div>
                  </div>

                  <div className="text-[8px] font-medium text-slate-600 leading-tight pb-1">
                    {labels.outsideNote}
                  </div>
                </div>
              </section>

              {/* 4. Bottom Horizontal Scanner Timing Track under Main Table (Exact Match to Photo 2) */}
              {config.showTimingMarks && (
                <div
                  aria-hidden="true"
                  className="flex items-center justify-between pt-2 px-1"
                >
                  {Array.from({ length: 38 }).map((_, i) => (
                    <span key={i} className="block w-[1.3mm] h-[3.2mm] bg-black" />
                  ))}
                </div>
              )}
            </div>

            {/* LOWER HALF OF PAGE 2: Examiner Question-Wise Marks Grid & Particulars */}
            {config.showPage2MarksGrid !== false && (
              <section className="pt-3 mt-2 border-t border-dashed border-slate-400 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[10px] font-bold px-2.5 py-0.5 tracking-wide"
                      style={{
                        backgroundColor: palette.boxHeaderBg,
                        color: palette.primary,
                        border: `1px solid ${palette.softBorder}`,
                      }}
                    >
                      {labels.marksSectionTitle}
                    </span>
                    <span className="text-[9px] font-mono-num text-slate-500">
                      Litho: {config.lithoCode || '1400000032'}
                    </span>
                  </div>

                  {/* Candidate Particulars Row */}
                  <div
                    className="grid grid-cols-12 gap-3 p-2.5 text-[10px] bg-white"
                    style={{ border: `1px solid ${palette.softBorder}` }}
                  >
                    <div className="col-span-6 flex items-end gap-1.5">
                      <span className="font-semibold text-slate-700 shrink-0">
                        {labels.candidateName}:
                      </span>
                      <span
                        className="flex-1 border-b border-dotted pb-0.5"
                        style={{ borderColor: palette.outerBorder }}
                      />
                    </div>
                    <div className="col-span-3 flex items-end gap-1.5">
                      <span className="font-semibold text-slate-700 shrink-0">
                        {labels.classLabel}:
                      </span>
                      <span
                        className="flex-1 border-b border-dotted font-medium text-slate-900 truncate"
                        style={{ borderColor: palette.outerBorder }}
                      >
                        {config.className}
                      </span>
                    </div>
                    <div className="col-span-3 flex items-end gap-1.5">
                      <span className="font-semibold text-slate-700 shrink-0">
                        {labels.subjectLabel}:
                      </span>
                      <span
                        className="flex-1 border-b border-dotted font-medium text-slate-900 truncate"
                        style={{ borderColor: palette.outerBorder }}
                      >
                        {config.subjectName}
                      </span>
                    </div>
                  </div>

                  {/* Question-wise Marks Table (1 to 12 + Total) */}
                  <div
                    className="bg-white overflow-hidden"
                    style={{ border: `1px solid ${palette.outerBorder}` }}
                  >
                    <div
                      className="grid grid-cols-13 text-[9.5px] font-bold text-slate-900 text-center"
                      style={{
                        gridTemplateColumns: '88px repeat(12, minmax(0, 1fr)) 68px',
                        backgroundColor: palette.boxHeaderBg,
                        borderBottom: `1px solid ${palette.outerBorder}`,
                      }}
                    >
                      <div
                        className="py-1.5 px-1.5 text-left"
                        style={{ borderRight: `1px solid ${palette.outerBorder}` }}
                      >
                        {isBn ? 'প্রশ্ন নং' : 'Q. No.'}
                      </div>
                      {Array.from({ length: 12 }).map((_, qIdx) => (
                        <div
                          key={qIdx}
                          className="py-1.5 font-mono-num"
                          style={{ borderRight: `1px solid ${palette.outerBorder}` }}
                        >
                          {toLanguageDigits(qIdx + 1, config.language)}
                        </div>
                      ))}
                      <div className="py-1.5">{isBn ? 'মোট নম্বর' : 'Total'}</div>
                    </div>

                    {/* Row: ক / খ / গ / ঘ sub-marks or main marks */}
                    {['ক / ক.', 'খ / খ.', 'গ / গ.', 'ঘ / ঘ.', isBn ? 'মোট প্রাপ্ত' : 'Sub Total'].map(
                      (rowLbl, rIdx, arr) => {
                        const displayLbl = isBn
                          ? rowLbl
                          : rIdx < 4
                          ? ['(a)', '(b)', '(c)', '(d)'][rIdx]
                          : 'Marks';
                        const isLast = rIdx === arr.length - 1;
                        return (
                          <div
                            key={rIdx}
                            className="grid text-[9.5px] text-center"
                            style={{
                              gridTemplateColumns: '88px repeat(12, minmax(0, 1fr)) 68px',
                              backgroundColor: isLast ? palette.tintBg : '#FFFFFF',
                              borderBottom: isLast ? 'none' : `1px solid ${palette.softBorder}`,
                            }}
                          >
                            <div
                              className={`py-2 px-1.5 text-left font-semibold ${
                                isLast ? 'font-bold text-slate-900' : 'text-slate-700'
                              }`}
                              style={{ borderRight: `1px solid ${palette.outerBorder}` }}
                            >
                              {displayLbl}
                            </div>
                            {Array.from({ length: 12 }).map((_, cIdx) => (
                              <div
                                key={cIdx}
                                className="py-2"
                                style={{ borderRight: `1px solid ${palette.softBorder}` }}
                              />
                            ))}
                            <div
                              className="py-2"
                              style={{ borderLeft: `1px solid ${palette.outerBorder}` }}
                            />
                          </div>
                        );
                      }
                    )}
                  </div>

                  {/* Total Marks in Words */}
                  <div className="flex items-end gap-2 pt-1 text-[10px]">
                    <span className="font-bold text-slate-800 shrink-0">
                      {labels.marksWordsLabel}:
                    </span>
                    <span
                      className="flex-1 border-b border-dotted pb-0.5"
                      style={{ borderColor: palette.outerBorder }}
                    />
                  </div>
                </div>

                {/* Examiner / Scrutinizer / Head Examiner Signatures */}
                <footer className="pt-4 flex items-end justify-between gap-6 text-[9.5px]">
                  <div className="flex-1 text-center">
                    <div
                      className="h-8 border-b border-dotted"
                      style={{ borderColor: palette.outerBorder }}
                    />
                    <div className="font-semibold text-slate-800 mt-1">{labels.examinerSign}</div>
                  </div>
                  <div className="flex-1 text-center">
                    <div
                      className="h-8 border-b border-dotted"
                      style={{ borderColor: palette.outerBorder }}
                    />
                    <div className="font-semibold text-slate-800 mt-1">{labels.scrutinizerSign}</div>
                  </div>
                  <div className="flex-1 text-center">
                    <div
                      className="h-8 border-b border-dotted"
                      style={{ borderColor: palette.outerBorder }}
                    />
                    <div className="font-semibold text-slate-800 mt-1">{labels.headExaminerSign}</div>
                  </div>
                </footer>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
