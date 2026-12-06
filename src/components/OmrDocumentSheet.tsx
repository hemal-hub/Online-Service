import React from 'react';
import { OmrColorTheme, OmrSheetConfig } from '../types';
import { formatDisplayDate } from '../utils/documentLogic';
import {
  computeOmrColumnChunks,
  formatOmrQuestionNumber,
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
  tintBg: string;
  softBorder: string;
  bubbleStroke: string;
  headerBg: string;
  headerText: string;
}

const PALETTES: Record<OmrColorTheme, PaletteSpec> = {
  'scanner-pink': {
    primary: '#B01862',
    tintBg: '#FDF2F7',
    softBorder: '#F3B8D4',
    bubbleStroke: '#B01862',
    headerBg: '#B01862',
    headerText: '#FFFFFF',
  },
  'classic-black': {
    primary: '#0F172A',
    tintBg: '#F8FAFC',
    softBorder: '#CBD5E1',
    bubbleStroke: '#1E293B',
    headerBg: '#0F172A',
    headerText: '#FFFFFF',
  },
  'royal-navy': {
    primary: '#1E3A8A',
    tintBg: '#EFF6FF',
    softBorder: '#BFDBFE',
    bubbleStroke: '#1E3A8A',
    headerBg: '#0B162C',
    headerText: '#FFFFFF',
  },
  'emerald-green': {
    primary: '#065F46',
    tintBg: '#ECFDF5',
    softBorder: '#A7F3D0',
    bubbleStroke: '#047857',
    headerBg: '#064E3B',
    headerText: '#FFFFFF',
  },
};

export const OmrDocumentSheet: React.FC<OmrDocumentSheetProps> = ({
  config,
  isPrintMode = false,
}) => {
  const palette = PALETTES[config.colorTheme] || PALETTES['scanner-pink'];
  const digitLabels = getOmrDigitLabels(config.language);
  const optionLabels = getOmrOptionLabels(config.language, config.optionCount);
  const setLabels = getOmrSetLabels(config.language, config.setCodeCount);
  const grid = computeOmrColumnChunks(config.questionCount);

  const isBn = config.language === 'bn';
  const isDenseGrid = grid.rowsPerColumn >= 21;
  const isCompactTop = config.rollDigits + (config.includeRegNo ? config.regDigits : 0) + (config.includeSubjectCode ? 3 : 0) > 15;

  const rollCols = Math.min(10, Math.max(4, Math.floor(config.rollDigits) || 6));
  const regCols = Math.min(10, Math.max(4, Math.floor(config.regDigits) || 8));
  const subCols = 3;

  const labels = isBn
    ? {
        omrBadge: 'ওএমআর উত্তরপত্র (OMR ANSWER SHEET)',
        name: 'পরীক্ষার্থীর নাম',
        classLabel: 'শ্রেণি / শাখা',
        subject: 'বিষয়',
        date: 'তারিখ',
        time: 'সময়',
        marks: 'পূর্ণমান',
        setCode: 'সেট কোড',
        rollNo: 'রোল নম্বর',
        regNo: 'রেজিঃ / আইডি নং',
        subCode: 'বিষয় কোড',
        correctWay: 'সঠিক ভরাট',
        wrongWay: 'ভুল পদ্ধতি',
        instructionsTitle: 'নির্দেশনাবলি',
        qHeader: 'প্রশ্ন',
        optHeader: 'উত্তর বৃত্ত',
        answersTitle: `বহুনির্বাচনি প্রশ্নোত্তর অংশ (প্রশ্ন ১ - ${toLanguageDigits(config.questionCount, 'bn')})`,
        totalCorrect: 'সঠিক উত্তর',
        obtainedMarks: 'প্রাপ্ত নম্বর',
        examinerSign: 'পরীক্ষকের স্বাক্ষর',
      }
    : {
        omrBadge: 'OMR ANSWER SHEET',
        name: "Candidate's Name",
        classLabel: 'Class / Section',
        subject: 'Subject',
        date: 'Date',
        time: 'Duration',
        marks: 'Full Marks',
        setCode: 'Set Code',
        rollNo: 'Roll No.',
        regNo: 'Reg. / ID No.',
        subCode: 'Sub. Code',
        correctWay: 'Correct',
        wrongWay: 'Wrong',
        instructionsTitle: 'Instructions',
        qHeader: 'Q.',
        optHeader: 'Options',
        answersTitle: `Multiple Choice Answer Grid (Q. 1 - ${config.questionCount})`,
        totalCorrect: 'Correct',
        obtainedMarks: 'Marks',
        examinerSign: 'Examiner Sign',
      };

  const formattedDate = config.examDate ? formatDisplayDate(config.examDate) : '';

  const renderDigitMatrix = (title: string, colCount: number, compact: boolean) => (
    <div
      className="rounded-sm overflow-hidden flex flex-col"
      style={{ border: `1px solid ${palette.primary}` }}
    >
      <div
        className="text-center font-bold tracking-tight py-[2px] px-1 text-[9px] leading-tight"
        style={{ backgroundColor: palette.headerBg, color: palette.headerText }}
      >
        {title}
      </div>
      {/* Digit write-in boxes */}
      <div
        className="grid bg-white"
        style={{
          gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
          borderBottom: `1px solid ${palette.primary}`,
        }}
      >
        {Array.from({ length: colCount }).map((_, idx) => (
          <div
            key={idx}
            className="h-[19px]"
            style={{
              borderRight: idx < colCount - 1 ? `1px solid ${palette.softBorder}` : 'none',
            }}
          />
        ))}
      </div>
      {/* 0-9 bubble columns */}
      <div
        className="py-1 px-[3px] space-y-[2px]"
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
                className={`rounded-full bg-white flex items-center justify-center font-mono-num font-bold leading-none ${
                  compact ? 'w-[12px] h-[12px] text-[7.5px]' : 'w-[13.5px] h-[13.5px] text-[8px]'
                }`}
                style={{
                  border: `1px solid ${palette.bubbleStroke}`,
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

  return (
    <div
      data-testid="omr-document-sheet"
      className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none ${
        isPrintMode ? '' : 'shadow-xl border border-slate-300'
      }`}
      style={{
        padding: config.showTimingMarks ? '6.5mm 7mm' : '6mm 7mm',
      }}
    >
      {/* Optical Scanner Corner Fiducials & Vertical Timing Track */}
      {config.showTimingMarks && (
        <>
          <div
            aria-hidden="true"
            className="absolute top-[3mm] left-[3mm] w-[3mm] h-[3mm] bg-black"
          />
          <div
            aria-hidden="true"
            className="absolute top-[3mm] right-[3mm] w-[3mm] h-[3mm] bg-black"
          />
          <div
            aria-hidden="true"
            className="absolute bottom-[3mm] left-[3mm] w-[3mm] h-[3mm] bg-black"
          />
          <div
            aria-hidden="true"
            className="absolute bottom-[3mm] right-[3mm] w-[3mm] h-[3mm] bg-black"
          />
          <div
            aria-hidden="true"
            className="absolute left-[2.8mm] top-[14mm] bottom-[14mm] flex flex-col justify-between pointer-events-none"
          >
            {Array.from({ length: 34 }).map((_, i) => (
              <span key={i} className="block w-[2.2mm] h-[1.1mm] bg-black" />
            ))}
          </div>
          <div
            aria-hidden="true"
            className="absolute right-[2.8mm] top-[14mm] bottom-[14mm] flex flex-col justify-between pointer-events-none"
          >
            {Array.from({ length: 34 }).map((_, i) => (
              <span key={i} className="block w-[2.2mm] h-[1.1mm] bg-black" />
            ))}
          </div>
        </>
      )}

      {/* Inner Sheet Container */}
      <div
        className="w-full h-full flex flex-col justify-between rounded-xs px-2.5 py-2"
        style={{ border: `1.5px solid ${palette.primary}` }}
      >
        {/* 1. Institution Header */}
        <header
          className="pb-2 mb-1.5"
          style={{ borderBottom: `1.5px solid ${palette.primary}` }}
        >
          <div className="flex items-center justify-between gap-3">
            {/* Logo / Monogram */}
            {config.showLogo && (
              <div
                className="w-11 h-11 rounded-md shrink-0 overflow-hidden flex items-center justify-center bg-white"
                style={{ border: `1px solid ${palette.softBorder}` }}
              >
                {config.logoDataUrl ? (
                  <img
                    src={config.logoDataUrl}
                    alt={config.institutionName}
                    className="w-full h-full object-contain p-0.5"
                  />
                ) : (
                  <span
                    className="font-bold text-sm tracking-tight"
                    style={{ color: palette.primary }}
                  >
                    OMR
                  </span>
                )}
              </div>
            )}

            {/* Center Institution & Exam Title */}
            <div className="flex-1 text-center min-w-0">
              <div className="flex items-center justify-center gap-2">
                <span
                  className="text-[9px] font-bold tracking-wider px-2 py-[1px] rounded-xs"
                  style={{ backgroundColor: palette.headerBg, color: palette.headerText }}
                >
                  {labels.omrBadge}
                </span>
                {config.eiinOrCode.trim() && (
                  <span
                    className="text-[9px] font-mono-num font-semibold"
                    style={{ color: palette.primary }}
                  >
                    {config.eiinOrCode}
                  </span>
                )}
              </div>
              <h1
                className="text-[17px] font-extrabold tracking-tight leading-tight mt-0.5 truncate"
                style={{ color: palette.primary }}
              >
                {config.institutionName || 'স্কুল / প্রতিষ্ঠানের নাম'}
              </h1>
              {config.institutionSubtitle.trim() && (
                <p className="text-[9.5px] text-slate-600 truncate leading-tight">
                  {config.institutionSubtitle}
                </p>
              )}
              <div className="text-[11.5px] font-bold text-slate-900 mt-0.5 truncate">
                {config.examTitle || 'বহুনির্বাচনি পরীক্ষা'}
              </div>
            </div>

            {/* Right Exam Meta Mini-Box */}
            <div
              className="w-[138px] shrink-0 rounded-xs px-2 py-1 text-[8.5px] space-y-0.5"
              style={{
                border: `1px solid ${palette.softBorder}`,
                backgroundColor: palette.tintBg,
              }}
            >
              <div className="flex justify-between gap-1">
                <span className="text-slate-600">{labels.date}:</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  {formattedDate || '—'}
                </span>
              </div>
              <div className="flex justify-between gap-1">
                <span className="text-slate-600">{labels.time}:</span>
                <span className="font-semibold text-slate-900 truncate">
                  {config.durationText || '—'}
                </span>
              </div>
              <div className="flex justify-between gap-1">
                <span className="text-slate-600">{labels.marks}:</span>
                <span className="font-mono-num font-bold" style={{ color: palette.primary }}>
                  {config.fullMarks || toLanguageDigits(config.questionCount, config.language)}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* 2. Candidate Info + Set Code + Roll / Reg / Subject Bubble Matrices */}
        <section className="grid grid-cols-12 gap-2.5 mb-2 items-stretch">
          {/* Left Side: Candidate Fields + Set Code + Filling Instructions */}
          <div className="col-span-5 flex flex-col justify-between gap-1.5">
            {/* Candidate Written Particulars */}
            <div
              className="rounded-xs px-2 py-1.5 space-y-1 text-[9px]"
              style={{ border: `1px solid ${palette.primary}` }}
            >
              <div className="flex items-end gap-1.5">
                <span className="font-semibold text-slate-700 shrink-0">{labels.name}:</span>
                <span
                  className="flex-1 border-b border-dotted pb-0.5"
                  style={{ borderColor: palette.primary }}
                />
              </div>
              <div className="flex items-end gap-1.5">
                <span className="font-semibold text-slate-700 shrink-0">{labels.classLabel}:</span>
                <span
                  className="flex-1 border-b border-dotted text-[9px] font-medium text-slate-800 truncate"
                  style={{ borderColor: palette.primary }}
                >
                  {config.className}
                </span>
              </div>
              <div className="flex items-end gap-1.5">
                <span className="font-semibold text-slate-700 shrink-0">{labels.subject}:</span>
                <span
                  className="flex-1 border-b border-dotted text-[9px] font-medium text-slate-800 truncate"
                  style={{ borderColor: palette.primary }}
                >
                  {config.subjectName}
                </span>
              </div>
            </div>

            {/* Set Code & Bubble Filling Demo */}
            <div className="grid grid-cols-12 gap-1.5 items-stretch">
              {config.includeSetCode && (
                <div
                  className="col-span-6 rounded-xs px-2 py-1.5 flex flex-col justify-center"
                  style={{
                    border: `1px solid ${palette.primary}`,
                    backgroundColor: palette.tintBg,
                  }}
                >
                  <div
                    className="text-[8.5px] font-bold text-center mb-1"
                    style={{ color: palette.primary }}
                  >
                    {labels.setCode}
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    {setLabels.map((lbl) => (
                      <span
                        key={lbl}
                        className="w-[17px] h-[17px] rounded-full bg-white flex items-center justify-center text-[9px] font-bold"
                        style={{
                          border: `1.2px solid ${palette.bubbleStroke}`,
                          color: palette.primary,
                        }}
                      >
                        {lbl}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div
                className={`${
                  config.includeSetCode ? 'col-span-6' : 'col-span-12'
                } rounded-xs px-2 py-1.5 flex flex-col justify-center bg-white`}
                style={{ border: `1px solid ${palette.softBorder}` }}
              >
                <div className="flex items-center justify-between gap-1 text-[8px]">
                  <span className="font-semibold text-emerald-800 flex items-center gap-1">
                    <span className="w-3 h-3 rounded-full bg-slate-900 inline-block" />
                    {labels.correctWay}
                  </span>
                  <span className="font-semibold text-rose-700 flex items-center gap-1">
                    <span
                      className="w-3 h-3 rounded-full inline-flex items-center justify-center text-[8px] font-bold leading-none"
                      style={{ border: `1px solid ${palette.primary}`, color: palette.primary }}
                    >
                      ✓
                    </span>
                    {labels.wrongWay}
                  </span>
                </div>
              </div>
            </div>

            {/* Instructions Box */}
            {config.showInstructions && (
              <div
                className="flex-1 rounded-xs px-2 py-1.5 text-[8.2px] leading-[1.35] text-slate-700"
                style={{
                  border: `1px solid ${palette.softBorder}`,
                  backgroundColor: palette.tintBg,
                }}
              >
                <div className="font-bold mb-0.5" style={{ color: palette.primary }}>
                  {labels.instructionsTitle}:
                </div>
                <p className="line-clamp-4">{config.instructionsText}</p>
              </div>
            )}
          </div>

          {/* Right Side: Roll Number, Reg Number & Subject Code Bubble Matrices */}
          <div className="col-span-7 flex items-stretch justify-end gap-1.5">
            <div className="flex-1">{renderDigitMatrix(labels.rollNo, rollCols, isCompactTop)}</div>
            {config.includeRegNo && (
              <div className="flex-1">{renderDigitMatrix(labels.regNo, regCols, isCompactTop)}</div>
            )}
            {config.includeSubjectCode && (
              <div className="w-[74px] shrink-0">
                {renderDigitMatrix(labels.subCode, subCols, isCompactTop)}
              </div>
            )}
          </div>
        </section>

        {/* 3. MCQ Answer Bubble Grid */}
        <section className="flex-1 flex flex-col min-h-0">
          <div
            className="text-center text-[9.5px] font-bold py-[3px] rounded-t-xs tracking-wide"
            style={{ backgroundColor: palette.headerBg, color: palette.headerText }}
          >
            {labels.answersTitle}
          </div>

          <div
            className="flex-1 grid gap-2 p-1.5 rounded-b-xs bg-white"
            style={{
              gridTemplateColumns: `repeat(${grid.columnCount}, minmax(0, 1fr))`,
              borderLeft: `1px solid ${palette.primary}`,
              borderRight: `1px solid ${palette.primary}`,
              borderBottom: `1px solid ${palette.primary}`,
              borderTop: 'none',
            }}
          >
            {grid.columns.map((colQuestions, colIdx) => (
              <div
                key={colIdx}
                className="flex flex-col rounded-xs overflow-hidden"
                style={{ border: `1px solid ${palette.softBorder}` }}
              >
                {/* Column Sub-header */}
                <div
                  className="flex items-center justify-between px-2 py-[2px] text-[8.5px] font-bold"
                  style={{
                    backgroundColor: palette.tintBg,
                    borderBottom: `1px solid ${palette.softBorder}`,
                    color: palette.primary,
                  }}
                >
                  <span>{labels.qHeader}</span>
                  <span>{labels.optHeader}</span>
                </div>

                {/* Question Rows */}
                <div className="flex-1 flex flex-col justify-start divide-y divide-slate-100">
                  {colQuestions.map((qNum, rowIdx) => {
                    const isEven = rowIdx % 2 === 1;
                    return (
                      <div
                        key={qNum}
                        className={`flex items-center justify-between px-1.5 ${
                          isDenseGrid ? 'py-[2.2px]' : 'py-[3.5px]'
                        }`}
                        style={{
                          backgroundColor: isEven ? palette.tintBg : '#FFFFFF',
                        }}
                      >
                        <span
                          className={`font-mono-num font-bold leading-none ${
                            isDenseGrid ? 'text-[8.5px] w-6' : 'text-[9.5px] w-7'
                          }`}
                          style={{ color: palette.primary }}
                        >
                          {formatOmrQuestionNumber(qNum, config.language, config.questionCount)}
                        </span>

                        <div
                          className={`flex items-center ${
                            config.optionCount === 5 ? 'gap-1' : 'gap-1.5'
                          }`}
                        >
                          {optionLabels.map((opt) => (
                            <span
                              key={opt}
                              className={`rounded-full bg-white flex items-center justify-center font-bold leading-none ${
                                isDenseGrid
                                  ? 'w-[14px] h-[14px] text-[7.5px]'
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
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Signature & Examiner Evaluation Footer */}
        <footer className="mt-2 pt-1.5 flex items-end justify-between gap-4 text-[9px]">
          <div className="w-[155px] text-center">
            <div
              className="h-5 border-b border-dotted"
              style={{ borderColor: palette.primary }}
            />
            <div className="font-semibold text-slate-800 mt-0.5">{config.footerLeftLabel}</div>
          </div>

          <div className="w-[155px] text-center">
            <div
              className="h-5 border-b border-dotted"
              style={{ borderColor: palette.primary }}
            />
            <div className="font-semibold text-slate-800 mt-0.5">{config.footerRightLabel}</div>
          </div>

          <div
            className="flex items-stretch rounded-xs overflow-hidden text-[8.5px]"
            style={{ border: `1px solid ${palette.primary}` }}
          >
            <div
              className="px-2.5 py-1 text-center"
              style={{ borderRight: `1px solid ${palette.softBorder}` }}
            >
              <div className="text-slate-500 font-medium">{labels.totalCorrect}</div>
              <div className="h-3.5" />
            </div>
            <div
              className="px-2.5 py-1 text-center"
              style={{
                borderRight: `1px solid ${palette.softBorder}`,
                backgroundColor: palette.tintBg,
              }}
            >
              <div className="font-bold" style={{ color: palette.primary }}>
                {labels.obtainedMarks}
              </div>
              <div className="h-3.5" />
            </div>
            <div className="px-3 py-1 text-center">
              <div className="text-slate-500 font-medium">{labels.examinerSign}</div>
              <div className="h-3.5" />
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};
