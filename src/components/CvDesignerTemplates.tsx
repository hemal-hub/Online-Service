import React from 'react';
import { CvData } from '../types';
import { getPersonalProfileRows } from '../utils/documentLogic';
import { parseExperienceLines } from '../utils/cvSkillsLogic';
import { CvAutoFitPage } from './CvAutoFitPage';
import { CvSignatureArea } from './CvSignatureArea';

interface DesignerTemplateProps {
  cv: CvData;
  isPrintMode?: boolean;
}

function renderMultiLineExperiences(
  items: string[],
  bulletColorClass: string,
  compact: boolean
) {
  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2.5'}>
      {items.map((exp, i) => {
        const lines = parseExperienceLines(exp);
        return (
          <div key={i} className="space-y-0.5">
            {lines.map((line, li) => {
              if (!line.text.trim()) {
                return <div key={li} className={compact ? 'h-1' : 'h-1.5'} />;
              }
              if (line.isBullet) {
                return (
                  <div key={li} className="flex items-start gap-2 pl-2">
                    <span className={`${bulletColorClass} shrink-0 leading-[1.35]`}>•</span>
                    <span className="text-slate-900 break-words whitespace-pre-wrap flex-1">
                      {line.text}
                    </span>
                  </div>
                );
              }
              return (
                <div key={li} className="flex items-start gap-2">
                  {li === 0 ? (
                    <span className={`${bulletColorClass} shrink-0`}>➢</span>
                  ) : (
                    <span className="w-3 shrink-0" />
                  )}
                  <span
                    className={`break-words whitespace-pre-wrap flex-1 ${
                      li === 0 ? 'text-slate-900 font-semibold' : 'text-slate-800'
                    }`}
                  >
                    {line.text}
                  </span>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getMailingRows(cv: CvData) {
  return [
    { label: 'Care of', value: cv.mailingCareOf },
    { label: 'Village', value: cv.mailingVillage },
    { label: 'Post office', value: cv.mailingPostOffice },
    { label: 'Upazila', value: cv.mailingUpazila },
    { label: 'District', value: cv.mailingDistrict },
    { label: 'Mobile', value: cv.mailingMobile },
    ...(cv.mailingEmail.trim() ? [{ label: 'Email', value: cv.mailingEmail }] : []),
  ].filter((r) => r.value.trim().length > 0);
}

/* ============================================================================
   GRAPHIC DESIGNER TEMPLATE 1: DESIGNER SIDEBAR (Asymmetric Architectural Rail)
   ============================================================================ */
export const DesignerSidebarCv: React.FC<DesignerTemplateProps> = ({
  cv,
  isPrintMode = false,
}) => {
  const personalRows = getPersonalProfileRows(cv);
  const mailingRows = getMailingRows(cv);
  const activeExperiences = cv.experiences.filter((e) => e.trim().length > 0);
  const activeSkills = cv.computerSkills.filter((s) => s.trim().length > 0);
  const activeHobbies = cv.hobbies.filter((h) => h.trim().length > 0);
  const activeLanguages = cv.languages.filter(
    (l) => l.label.trim().length > 0 || l.proficiency.trim().length > 0
  );

  const sheetCardClass = isPrintMode
    ? ''
    : 'shadow-[0_14px_44px_rgba(15,23,42,0.16)] border border-slate-200';

  const renderRightHeading = (title: string, compact: boolean) => (
    <div className={`flex items-center gap-2.5 ${compact ? 'mb-1.5' : 'mb-2.5'}`}>
      <span className="w-2 h-2 rotate-45 bg-[#C89B3C] shrink-0" />
      <h3
        className={`font-cv-serif font-bold text-[#101E33] tracking-wide shrink-0 ${
          compact ? 'text-[11px]' : 'text-[13.5px]'
        }`}
      >
        {title}
      </h3>
      <div className="flex-1 h-[1px] bg-slate-200" />
    </div>
  );

  const renderSidebarHeading = (title: string, compact: boolean) => (
    <div className={compact ? 'mb-1.5' : 'mb-2.5'}>
      <div
        className={`font-semibold tracking-[0.16em] uppercase text-[#E5C675] ${
          compact ? 'text-[9px]' : 'text-[10.5px]'
        }`}
      >
        {title}
      </div>
      <div className="mt-1 flex items-center gap-1">
        <span className="w-7 h-[1.5px] bg-[#C89B3C]" />
        <span className="flex-1 h-[1px] bg-white/15" />
      </div>
    </div>
  );

  const renderSignatureFooter = (compact: boolean) => (
    <div className="mt-auto">
      <div className={compact ? 'mb-3' : 'mb-10'}>
        {renderRightHeading('Declaration of Authenticity', compact)}
        <p
          className={`${
            compact ? 'text-[9.5px] leading-[1.38]' : 'text-[11.5px] leading-[1.6]'
          } text-slate-700 text-justify`}
        >
          {cv.declaration}
        </p>
      </div>

      <div
        className={`flex items-end justify-between px-1 ${
          compact ? 'text-[10px]' : 'text-[11.5px]'
        }`}
      >
        <div className="text-center">
          <div className="min-h-[22px] flex items-end justify-center pb-1 text-slate-800 font-mono-num text-[10px] font-medium">
            {cv.dateText}
          </div>
          <div className="border-t border-dotted border-slate-900 w-32 pt-1 font-semibold text-slate-900">
            Date
          </div>
        </div>

        <CvSignatureArea
          signatureDataUrl={cv.signatureDataUrl}
          signatureScale={cv.signatureScale}
          compact={compact}
          narrowColumn
        />
      </div>
    </div>
  );

  const renderEducationBlock = (compact: boolean) => {
    if (cv.educations.length === 0) return null;
    return (
      <div className={compact ? 'mb-2' : 'mb-5'}>
        {renderRightHeading('Educational Qualification', compact)}

        {cv.educationStyle === 'table' ? (
          <table
            className={`w-full border-collapse border border-slate-300 ${
              compact ? 'text-[8.8px]' : 'text-[10.8px]'
            }`}
          >
            <thead>
              <tr className="bg-[#101E33] text-white font-semibold">
                <th className="border border-slate-300/40 px-1.5 py-1 text-left">Exam</th>
                <th className="border border-slate-300/40 px-1.5 py-1 text-left">Institution</th>
                <th className="border border-slate-300/40 px-1.5 py-1 text-left">Subject</th>
                <th className="border border-slate-300/40 px-1.5 py-1 text-left">Board</th>
                <th className="border border-slate-300/40 px-1.5 py-1 text-left">Result</th>
                <th className="border border-slate-300/40 px-1.5 py-1 text-center">Year</th>
              </tr>
            </thead>
            <tbody>
              {cv.educations.map((edu) => (
                <tr key={edu.id} className="odd:bg-[#F8FAFC]">
                  <td className="border border-slate-200 px-1.5 py-1 font-semibold text-slate-900">
                    {edu.examTitle}
                  </td>
                  <td className="border border-slate-200 px-1.5 py-1 text-slate-800">
                    {edu.institution}
                  </td>
                  <td className="border border-slate-200 px-1.5 py-1 text-slate-700">
                    {edu.subject}
                  </td>
                  <td className="border border-slate-200 px-1.5 py-1 text-slate-700">{edu.board}</td>
                  <td className="border border-slate-200 px-1.5 py-1 text-slate-800">{edu.result}</td>
                  <td className="border border-slate-200 px-1.5 py-1 text-center font-mono-num font-semibold text-slate-900">
                    {edu.passingYear}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className={compact ? 'space-y-1.5' : 'space-y-3'}>
            {cv.educations.map((edu) => (
              <div
                key={edu.id}
                className={`border border-slate-200 bg-[#F8FAFC]/70 ${
                  compact ? 'text-[9.2px] leading-[1.3]' : 'text-[11.5px] leading-[1.52]'
                }`}
              >
                <div
                  className={`bg-[#101E33] text-white flex items-center justify-between gap-2 ${
                    compact ? 'px-2.5 py-1' : 'px-3.5 py-1.5'
                  }`}
                >
                  <span className="font-semibold truncate">{edu.examTitle}</span>
                  <span className="font-mono-num text-[#E5C675] font-semibold shrink-0">
                    {edu.passingYear}
                  </span>
                </div>
                <div className={compact ? 'px-2.5 py-1.5 space-y-0.5' : 'px-3.5 py-2.5 space-y-1'}>
                  <div className={`grid ${compact ? 'grid-cols-[64px_10px_1fr]' : 'grid-cols-[96px_12px_1fr]'}`}>
                    <span className="text-slate-500 font-medium">Institution</span>
                    <span>:</span>
                    <span className="font-semibold text-slate-900">{edu.institution}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3">
                    <div className={`grid ${compact ? 'grid-cols-[64px_10px_1fr]' : 'grid-cols-[96px_12px_1fr]'}`}>
                      <span className="text-slate-500 font-medium">Subject</span>
                      <span>:</span>
                      <span className="text-slate-800">{edu.subject}</span>
                    </div>
                    <div className={`grid ${compact ? 'grid-cols-[42px_8px_1fr]' : 'grid-cols-[56px_10px_1fr]'}`}>
                      <span className="text-slate-500 font-medium">Board</span>
                      <span>:</span>
                      <span className="text-slate-800">{edu.board}</span>
                    </div>
                  </div>
                  <div className={`grid ${compact ? 'grid-cols-[64px_10px_1fr]' : 'grid-cols-[96px_12px_1fr]'}`}>
                    <span className="text-slate-500 font-medium">Result</span>
                    <span>:</span>
                    <span className="text-slate-900 font-medium">{edu.result}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderRailContent = (compact: boolean, showPhotoAndMailing: boolean) => (
    <aside
      className={`${
        compact ? 'w-[64mm] px-[6mm] py-[7mm]' : 'w-[68mm] px-[7mm] py-[10mm]'
      } bg-[#101E33] text-white shrink-0 relative flex flex-col justify-between overflow-hidden`}
    >
      {/* Crisp Architectural SVG Corner Geometry */}
      <svg
        aria-hidden="true"
        viewBox="0 0 240 110"
        className="absolute top-0 left-0 w-full h-auto pointer-events-none opacity-25"
      >
        <polygon points="0,0 240,0 0,88" fill="#1D3557" />
        <line x1="0" y1="88" x2="240" y2="0" stroke="#C89B3C" strokeWidth="1.5" />
      </svg>

      <CvAutoFitPage minScale={0.54} className="relative z-10">
        <div className={compact ? 'space-y-3.5' : 'space-y-5'}>
        {showPhotoAndMailing ? (
          <>
            {/* Framed Passport Portrait */}
            {cv.showPhoto && (
              <div className="flex justify-center pt-1">
                <div className="p-[3px] border border-[#C89B3C]/80 bg-[#0B1626]">
                  <div
                    className={`${
                      compact ? 'w-[30mm] h-[36mm]' : 'w-[34mm] h-[42mm]'
                    } bg-[#1A2D4A] flex items-center justify-center overflow-hidden`}
                  >
                    {cv.photoDataUrl ? (
                      <img
                        src={cv.photoDataUrl}
                        alt={cv.fullName || 'Candidate photo'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center px-2 text-[8.5px] text-slate-300/80 leading-tight">
                        Passport Size
                        <br />
                        Photo
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Mailing Address */}
            <div>
              {renderSidebarHeading('Mailing Address', compact)}
              <div className={`${compact ? 'text-[9.2px] leading-[1.42] space-y-0.5' : 'text-[10.8px] leading-[1.58] space-y-1'}`}>
                {mailingRows.map((row) => (
                  <div key={row.label} className="grid grid-cols-[62px_8px_1fr] items-baseline">
                    <span className="text-slate-300">{row.label}</span>
                    <span className="text-[#C89B3C]">:</span>
                    <span className="text-white font-medium break-words">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Language Skill */}
            {activeLanguages.length > 0 && (
              <div>
                {renderSidebarHeading('Language Skill', compact)}
                <div className={`${compact ? 'text-[9.2px] leading-[1.4] space-y-1.5' : 'text-[10.8px] leading-[1.55] space-y-2'}`}>
                  {activeLanguages.map((lang) => (
                    <div key={lang.id}>
                      <div className="flex items-center gap-1.5 text-[#E5C675] font-semibold">
                        <span>➢</span>
                        <span>{lang.label}</span>
                      </div>
                      <div className="pl-3.5 text-slate-100">{lang.proficiency}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Hobbies & Interests */}
            {activeHobbies.length > 0 && (
              <div>
                {renderSidebarHeading('Hobbies & Interests', compact)}
                <div className={`${compact ? 'text-[9.2px] leading-[1.4] space-y-1' : 'text-[10.8px] leading-[1.55] space-y-1.5'}`}>
                  {activeHobbies.map((hobby, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <span className="text-[#C89B3C] shrink-0">➢</span>
                      <span className="text-slate-100">{hobby}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Computer Skills (1-page rail placement if provided) */}
            {compact && activeSkills.length > 0 && (
              <div>
                {renderSidebarHeading('Computer Skills', compact)}
                <div className="text-[9px] leading-[1.38] space-y-1">
                  {activeSkills.map((skill, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <span className="text-[#C89B3C] shrink-0">➢</span>
                      <span className="text-slate-100">{skill}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          /* Page 2 Continuation Architectural Rail */
          <>
            <div className="flex flex-col items-center text-center pt-2 pb-4 border-b border-white/15">
              <div className="w-16 h-16 border-2 border-[#C89B3C] bg-[#0B1626] flex items-center justify-center font-cv-serif text-2xl font-bold text-[#E5C675] tracking-wider">
                {getInitials(cv.fullName)}
              </div>
              <div className="mt-3 font-cv-serif text-sm font-bold text-white">
                {cv.fullName.trim() || 'Candidate Name'}
              </div>
              <div className="text-[10px] font-mono-num text-[#E5C675] mt-0.5">
                {cv.mailingMobile}
              </div>
            </div>

            {activeSkills.length > 0 && (
              <div>
                {renderSidebarHeading('Computer Skills', false)}
                <div className="text-[10.8px] leading-[1.55] space-y-1.5">
                  {activeSkills.map((skill, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <span className="text-[#C89B3C] shrink-0">➢</span>
                      <span className="text-slate-100">{skill}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="text-[10px] text-slate-300 leading-relaxed space-y-1.5">
              {renderSidebarHeading('Quick Profile', false)}
              {cv.homeDistrict && (
                <div>
                  <span className="text-slate-400">Home District: </span>
                  <span className="text-white font-medium">{cv.homeDistrict}</span>
                </div>
              )}
              {cv.nationality && (
                <div>
                  <span className="text-slate-400">Nationality: </span>
                  <span className="text-white font-medium">{cv.nationality}</span>
                </div>
              )}
              {cv.nidNumber && (
                <div>
                  <span className="text-slate-400">NID: </span>
                  <span className="text-white font-mono-num font-medium">{cv.nidNumber}</span>
                </div>
              )}
            </div>
          </>
        )}
        </div>
      </CvAutoFitPage>

      {/* Bottom Gold Accent Bar */}
      <div className="relative z-10 pt-4">
        <div className="h-[2px] w-12 bg-[#C89B3C] mb-1.5" />
        <div className="text-[8.5px] tracking-[0.14em] uppercase text-slate-400">
          Curriculum Vitae
        </div>
      </div>
    </aside>
  );

  /* ---------- 1-Page Designer Sidebar ---------- */
  if (cv.pageMode === '1-page') {
    return (
      <div
        data-testid={isPrintMode ? 'print-cv-1page' : 'preview-cv-1page'}
        className={`a4-sheet-exact print-page font-cv-sans ${sheetCardClass} flex flex-row`}
      >
        {renderRailContent(true, true)}

        <main className="flex-1 min-w-0 bg-white flex flex-col overflow-hidden">
          <CvAutoFitPage minScale={0.56} className="px-[8mm] py-[7mm] flex-1">
            {/* Editorial Name Masthead */}
            <div className="mb-2.5">
              <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-[#A17822]">
                Curriculum Vitae Of
              </div>
              <h1 className="font-cv-serif text-[23px] font-bold text-[#101E33] tracking-tight leading-tight mt-0.5">
                {cv.fullName.trim() || 'Candidate Name'}
              </h1>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="w-14 h-[2.5px] bg-[#C89B3C]" />
                <span className="flex-1 h-[1px] bg-slate-200" />
              </div>
            </div>

            {/* Career Objective */}
            <div className="mb-2">
              {renderRightHeading('Career Objective', true)}
              <p className="text-[9.6px] leading-[1.4] text-slate-700 text-justify bg-[#F8FAFC] border border-slate-200 px-2.5 py-1.5">
                {cv.careerObjective}
              </p>
            </div>

            {/* Personal Profile */}
            <div className="mb-2">
              {renderRightHeading('Personal Profile', true)}
              <div className="border border-slate-200/80 text-[9.5px] leading-[1.3]">
                {personalRows.map((row) => (
                  <div
                    key={row.label}
                    className="odd:bg-[#F8FAFC] grid grid-cols-[14px_112px_10px_1fr] px-2 py-[1.5px] items-baseline border-b border-slate-100 last:border-b-0"
                  >
                    <span className="text-[#C89B3C] text-[8.5px] select-none">❖</span>
                    <span className="font-semibold text-slate-700">{row.label}</span>
                    <span className="text-slate-500 font-semibold">:</span>
                    <span className="text-slate-900">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Educational Qualification */}
            {renderEducationBlock(true)}

            {/* Experience */}
            {activeExperiences.length > 0 && (
              <div className="mb-2">
                {renderRightHeading('Experience', true)}
                <div className="text-[9.4px] leading-[1.38]">
                  {renderMultiLineExperiences(activeExperiences, 'text-[#C89B3C]', true)}
                </div>
              </div>
            )}

            {renderSignatureFooter(true)}
          </CvAutoFitPage>
        </main>
      </div>
    );
  }

  /* ---------- 2-Page Designer Sidebar ---------- */
  return (
    <div
      data-testid={isPrintMode ? 'print-cv-2page' : 'preview-cv-2page'}
      className={isPrintMode ? '' : 'space-y-8'}
    >
      {/* Page 1 of 2 */}
      <div
        data-testid={isPrintMode ? 'print-cv-page-1' : 'preview-cv-page-1'}
        className={`a4-sheet-exact print-page font-cv-sans ${sheetCardClass} flex flex-row`}
      >
        {renderRailContent(false, true)}

        <main className="flex-1 px-[10mm] py-[10mm] flex flex-col justify-between min-w-0 bg-white">
          <div>
            {/* Masthead */}
            <div className="mb-5">
              <div className="text-[10.5px] font-bold tracking-[0.24em] uppercase text-[#A17822]">
                Curriculum Vitae Of
              </div>
              <h1 className="font-cv-serif text-[29px] font-bold text-[#101E33] tracking-tight leading-tight mt-1">
                {cv.fullName.trim() || 'Candidate Name'}
              </h1>
              <div className="mt-2.5 flex items-center gap-2">
                <span className="w-16 h-[3px] bg-[#C89B3C]" />
                <span className="flex-1 h-[1px] bg-slate-200" />
              </div>
            </div>

            {/* Career Objective */}
            <div className="mb-5">
              {renderRightHeading('Career Objective', false)}
              <p className="text-[11.5px] leading-[1.65] text-slate-700 text-justify bg-[#F8FAFC] border border-slate-200 px-3.5 py-2.5">
                {cv.careerObjective}
              </p>
            </div>

            {/* Personal Profile */}
            <div>
              {renderRightHeading('Personal Profile', false)}
              <div className="border border-slate-200 text-[11.5px] leading-[1.52]">
                {personalRows.map((row) => (
                  <div
                    key={row.label}
                    className="odd:bg-[#F8FAFC] grid grid-cols-[18px_136px_12px_1fr] px-3 py-1.5 items-baseline border-b border-slate-100 last:border-b-0"
                  >
                    <span className="text-[#C89B3C] text-[10px] select-none">❖</span>
                    <span className="font-semibold text-slate-700">{row.label}</span>
                    <span className="text-slate-500 font-semibold">:</span>
                    <span className="text-slate-900">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-400">
            <span>{cv.fullName.trim() || 'Candidate'}</span>
            <span className="font-mono-num">Page 1 of 2</span>
          </div>
        </main>
      </div>

      {/* Page 2 of 2 */}
      <div
        data-testid={isPrintMode ? 'print-cv-page-2' : 'preview-cv-page-2'}
        className={`a4-sheet-exact print-page font-cv-sans ${sheetCardClass} flex flex-row`}
      >
        {renderRailContent(false, false)}

        <main className="flex-1 min-w-0 bg-white flex flex-col overflow-hidden">
          <CvAutoFitPage minScale={0.56} className="px-[10mm] py-[10mm] flex-1 justify-between">
            <div className="flex-1 flex flex-col">
              {renderEducationBlock(false)}

              {activeExperiences.length > 0 && (
                <div className="mb-5">
                  {renderRightHeading('Experience', false)}
                  <div className="text-[11.2px] leading-[1.56]">
                    {renderMultiLineExperiences(activeExperiences, 'text-[#C89B3C]', false)}
                  </div>
                </div>
              )}

              {renderSignatureFooter(false)}
            </div>

            <div className="pt-2.5 mt-4 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-400">
              <span>{cv.fullName.trim() || 'Candidate'}</span>
              <span className="font-mono-num">Page 2 of 2</span>
            </div>
          </CvAutoFitPage>
        </main>
      </div>
    </div>
  );
};

/* ============================================================================
   GRAPHIC DESIGNER TEMPLATE 2: EDITORIAL LUXE (Burgundy, Champagne Gold & Serif)
   ============================================================================ */
export const EditorialLuxeCv: React.FC<DesignerTemplateProps> = ({
  cv,
  isPrintMode = false,
}) => {
  const personalRows = getPersonalProfileRows(cv);
  const mailingRows = getMailingRows(cv);
  const activeExperiences = cv.experiences.filter((e) => e.trim().length > 0);
  const activeSkills = cv.computerSkills.filter((s) => s.trim().length > 0);
  const activeHobbies = cv.hobbies.filter((h) => h.trim().length > 0);
  const activeLanguages = cv.languages.filter(
    (l) => l.label.trim().length > 0 || l.proficiency.trim().length > 0
  );

  const sheetCardClass = isPrintMode
    ? ''
    : 'shadow-[0_14px_44px_rgba(15,23,42,0.16)] border border-slate-200';

  const renderNumberedHeading = (num: string, title: string, compact: boolean) => (
    <div className={`flex items-center gap-2.5 ${compact ? 'mb-1.5' : 'mb-2.5'}`}>
      <span
        className={`font-mono-num font-bold text-[#9E7524] ${
          compact ? 'text-[10px]' : 'text-[12px]'
        }`}
      >
        {num}
      </span>
      <span className="w-[1px] h-3.5 bg-[#D4B46A]" />
      <h3
        className={`font-cv-serif font-bold text-[#3D0C20] tracking-wide ${
          compact ? 'text-[11px]' : 'text-[13.5px]'
        }`}
      >
        {title}
      </h3>
      <div className="flex-1 h-[1px] bg-gradient-to-r from-[#D4B46A] to-transparent" />
    </div>
  );

  const renderArchitecturalBanner = (compact: boolean) => (
    <div className={compact ? 'mb-2' : 'mb-5'}>
      <div
        className={`relative bg-[#3D0C20] text-white overflow-hidden ${
          compact
            ? '-mx-[10mm] -mt-[8mm] px-[10mm] py-[4.5mm]'
            : '-mx-[15mm] -mt-[13mm] px-[15mm] py-[7mm]'
        }`}
      >
        {/* Vector Architectural Facets */}
        <svg
          aria-hidden="true"
          viewBox="0 0 800 180"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <polygon points="520,0 800,0 800,180 420,180" fill="#52122D" opacity="0.72" />
          <polygon points="620,0 800,0 800,180 560,180" fill="#2A0716" opacity="0.55" />
          <line x1="520" y1="0" x2="420" y2="180" stroke="#C89B3C" strokeWidth="1.2" opacity="0.7" />
        </svg>

        <div className="relative z-10 flex items-center justify-between gap-5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="w-6 h-[1.5px] bg-[#D9B566]" />
              <span
                className={`text-[#EBD08D] font-semibold tracking-[0.24em] uppercase ${
                  compact ? 'text-[8.5px]' : 'text-[10.5px]'
                }`}
              >
                Curriculum Vitae Of
              </span>
            </div>
            <h1
              className={`font-cv-serif font-bold text-white tracking-tight leading-tight ${
                compact ? 'text-[22px] mt-0.5' : 'text-[28px] mt-1'
              }`}
            >
              {cv.fullName.trim() || 'Candidate Name'}
            </h1>
            <div
              className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[#F6E9CE]/90 ${
                compact ? 'text-[9.5px] mt-1.5' : 'text-[11.5px] mt-2.5'
              }`}
            >
              {cv.mailingMobile.trim() && (
                <span className="font-mono-num">Mobile: {cv.mailingMobile.trim()}</span>
              )}
              {cv.mailingDistrict.trim() && (
                <>
                  <span aria-hidden="true" className="text-[#D9B566]">
                    ❖
                  </span>
                  <span>
                    {cv.mailingUpazila ? `${cv.mailingUpazila}, ` : ''}
                    {cv.mailingDistrict}
                  </span>
                </>
              )}
              {cv.mailingEmail.trim() && (
                <>
                  <span aria-hidden="true" className="text-[#D9B566]">
                    ❖
                  </span>
                  <span>{cv.mailingEmail.trim()}</span>
                </>
              )}
            </div>
          </div>

          {cv.showPhoto && (
            <div className="p-[2.5px] bg-[#D9B566] shrink-0 shadow-md">
              <div
                className={`${
                  compact ? 'w-[24mm] h-[30mm]' : 'w-[31mm] h-[39mm]'
                } bg-[#2A0716] flex items-center justify-center overflow-hidden`}
              >
                {cv.photoDataUrl ? (
                  <img
                    src={cv.photoDataUrl}
                    alt={cv.fullName || 'Candidate photo'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center px-1.5 text-[8px] text-[#EBD08D]/80 leading-tight">
                    Passport Size
                    <br />
                    Photo
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Double Champagne Gold Accent Bar */}
      <div
        className={`h-[3px] bg-[#C69C43] ${compact ? '-mx-[10mm] mb-2' : '-mx-[15mm] mb-4'}`}
      />

      {/* Alabaster Mailing Address Strip */}
      <div
        className={`bg-[#FAF6EE] border border-[#E4D7BE] ${
          compact ? 'px-3 py-1.5 text-[9.5px]' : 'px-4 py-3 text-[11.5px]'
        }`}
      >
        <div
          className={`font-cv-serif font-bold text-[#3D0C20] ${
            compact ? 'text-[9.5px] mb-0.5' : 'text-[11.5px] mb-1.5'
          }`}
        >
          Mailing Address:
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-0.5">
          {mailingRows.map((row) => (
            <div
              key={row.label}
              className={`grid ${
                compact ? 'grid-cols-[68px_10px_1fr]' : 'grid-cols-[84px_12px_1fr]'
              } leading-[1.35]`}
            >
              <span className="font-medium text-[#6B5444]">{row.label}</span>
              <span className="text-[#9E7524]">:</span>
              <span className="text-slate-900 font-medium">{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderEducationLuxe = (compact: boolean) => {
    if (cv.educations.length === 0) return null;
    return (
      <div className={compact ? 'mb-2' : 'mb-5'}>
        {renderNumberedHeading('03', 'Educational Qualification', compact)}

        {cv.educationStyle === 'table' ? (
          <table
            className={`w-full border-collapse border border-[#DFD2BA] ${
              compact ? 'text-[9.5px]' : 'text-[11.5px]'
            }`}
          >
            <thead>
              <tr className="bg-[#3D0C20] text-[#FBF6EC] font-semibold">
                <th className="border border-[#5A1934] px-2 py-1.5 text-left">Exam</th>
                <th className="border border-[#5A1934] px-2 py-1.5 text-left">Institution</th>
                <th className="border border-[#5A1934] px-2 py-1.5 text-left">Subject</th>
                <th className="border border-[#5A1934] px-2 py-1.5 text-left">Board</th>
                <th className="border border-[#5A1934] px-2 py-1.5 text-left">Result</th>
                <th className="border border-[#5A1934] px-2 py-1.5 text-center">Year</th>
              </tr>
            </thead>
            <tbody>
              {cv.educations.map((edu) => (
                <tr key={edu.id} className="odd:bg-[#FAF6EE]/75">
                  <td className="border border-[#E4D7BE] px-2 py-1.5 font-semibold text-[#3D0C20]">
                    {edu.examTitle}
                  </td>
                  <td className="border border-[#E4D7BE] px-2 py-1.5 text-slate-900">
                    {edu.institution}
                  </td>
                  <td className="border border-[#E4D7BE] px-2 py-1.5 text-slate-800">
                    {edu.subject}
                  </td>
                  <td className="border border-[#E4D7BE] px-2 py-1.5 text-slate-800">{edu.board}</td>
                  <td className="border border-[#E4D7BE] px-2 py-1.5 text-slate-900">{edu.result}</td>
                  <td className="border border-[#E4D7BE] px-2 py-1.5 text-center font-mono-num font-bold text-[#3D0C20]">
                    {edu.passingYear}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div
            className={
              compact && cv.educations.length >= 2 ? 'grid grid-cols-2 gap-2.5' : 'space-y-3'
            }
          >
            {cv.educations.map((edu) => (
              <div
                key={edu.id}
                className={`bg-[#FAF6EE]/70 border border-[#E4D7BE] overflow-hidden ${
                  compact ? 'text-[9.5px] leading-[1.32]' : 'text-[12px] leading-[1.55]'
                }`}
              >
                <div
                  className={`bg-[#3D0C20] text-white flex items-center justify-between gap-2 ${
                    compact ? 'px-2.5 py-1 text-[9.5px]' : 'px-3.5 py-1.5 text-[12px]'
                  }`}
                >
                  <span className="font-semibold truncate">{edu.examTitle}</span>
                  <span className="font-mono-num text-[#EBD08D] font-semibold shrink-0">
                    {edu.passingYear}
                  </span>
                </div>
                <div className={compact ? 'px-2.5 py-1.5 space-y-0.5' : 'px-3.5 py-2.5 space-y-1'}>
                  <div className={`grid ${compact ? 'grid-cols-[70px_10px_1fr]' : 'grid-cols-[118px_14px_1fr]'}`}>
                    <span className="font-medium text-[#6B5444]">Institution</span>
                    <span className="text-[#9E7524]">:</span>
                    <span className="text-slate-900 font-semibold">{edu.institution}</span>
                  </div>
                  <div className={`grid ${compact ? 'grid-cols-[70px_10px_1fr]' : 'grid-cols-[118px_14px_1fr]'}`}>
                    <span className="font-medium text-[#6B5444]">Subject</span>
                    <span className="text-[#9E7524]">:</span>
                    <span className="text-slate-900">{edu.subject}</span>
                  </div>
                  <div className={`grid ${compact ? 'grid-cols-[70px_10px_1fr]' : 'grid-cols-[118px_14px_1fr]'}`}>
                    <span className="font-medium text-[#6B5444]">Board</span>
                    <span className="text-[#9E7524]">:</span>
                    <span className="text-slate-900">{edu.board}</span>
                  </div>
                  <div className={`grid ${compact ? 'grid-cols-[70px_10px_1fr]' : 'grid-cols-[118px_14px_1fr]'}`}>
                    <span className="font-medium text-[#6B5444]">Result</span>
                    <span className="text-[#9E7524]">:</span>
                    <span className="text-slate-900 font-medium">{edu.result}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderFooterLuxe = (compact: boolean) => (
    <div className="mt-auto">
      <div className={compact ? 'mb-3.5' : 'mb-11'}>
        {renderNumberedHeading('07', 'Declaration of Authenticity', compact)}
        <p
          className={`${
            compact ? 'text-[9.8px] leading-[1.38] px-2.5 py-1.5' : 'text-[12px] leading-[1.6] px-3.5 py-2.5'
          } text-slate-800 text-justify bg-[#FAF6EE]/70 border border-[#E4D7BE]`}
        >
          {cv.declaration}
        </p>
      </div>

      <div
        className={`flex items-end justify-between px-2 ${
          compact ? 'text-[10.5px]' : 'text-[12px]'
        }`}
      >
        <div className="text-center">
          <div className="min-h-[22px] flex items-end justify-center pb-1 text-slate-800 font-mono-num text-[10px] font-medium">
            {cv.dateText}
          </div>
          <div className="border-t border-dotted border-[#3D0C20] w-36 pt-1 font-semibold text-[#3D0C20]">
            Date
          </div>
        </div>

        <CvSignatureArea
          signatureDataUrl={cv.signatureDataUrl}
          signatureScale={cv.signatureScale}
          compact={compact}
          lineColorClass="border-[#3D0C20]"
          labelColorClass="text-[#3D0C20]"
        />
      </div>
    </div>
  );

  /* ---------- 1-Page Editorial Luxe ---------- */
  if (cv.pageMode === '1-page') {
    return (
      <div
        data-testid={isPrintMode ? 'print-cv-1page' : 'preview-cv-1page'}
        className={`a4-sheet-exact print-page font-cv-sans ${sheetCardClass} flex flex-col bg-white overflow-hidden`}
      >
        <CvAutoFitPage minScale={0.56} className="px-[10mm] py-[8mm] flex-1">
          {renderArchitecturalBanner(true)}

          <div className="mb-2">
            {renderNumberedHeading('01', 'Career Objective', true)}
            <p className="text-[9.8px] leading-[1.38] text-slate-800 text-justify px-1">
              {cv.careerObjective}
            </p>
          </div>

          <div className="mb-2">
            {renderNumberedHeading('02', 'Personal Profile', true)}
            <div className="border border-[#E4D7BE] text-[9.8px] leading-[1.3]">
              {personalRows.map((row) => (
                <div
                  key={row.label}
                  className="odd:bg-[#FAF6EE]/70 grid grid-cols-[16px_132px_12px_1fr] px-2 py-[1.5px] items-baseline border-b border-[#EFE6D5] last:border-b-0"
                >
                  <span className="text-[#9E7524] text-[9px] select-none">❖</span>
                  <span className="font-semibold text-[#4A2030]">{row.label}</span>
                  <span className="text-[#9E7524] font-semibold">:</span>
                  <span className="text-slate-900">{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {renderEducationLuxe(true)}

          {activeLanguages.length > 0 && (
            <div className="mb-2">
              {renderNumberedHeading('04', 'Language Skill', true)}
              <div className="text-[9.8px] leading-[1.35] space-y-0.5 px-1">
                {activeLanguages.map((lang) => (
                  <div
                    key={lang.id}
                    className="grid grid-cols-[16px_118px_12px_1fr] items-baseline"
                  >
                    <span className="text-[#9E7524] select-none">➢</span>
                    <span className="font-semibold text-[#3D0C20]">{lang.label}</span>
                    <span className="text-[#9E7524]">:</span>
                    <span className="text-slate-900">{lang.proficiency}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeExperiences.length > 0 && (
            <div className="mb-2">
              {renderNumberedHeading('05', 'Experience', true)}
              <div className="text-[9.6px] leading-[1.36] px-1">
                {renderMultiLineExperiences(activeExperiences, 'text-[#9E7524]', true)}
              </div>
            </div>
          )}

          {activeSkills.length > 0 && (
            <div className="mb-2">
              {renderNumberedHeading('06', 'Computer & Technical Skills', true)}
              <div
                className={`${
                  activeSkills.length >= 5
                    ? 'grid grid-cols-2 gap-x-4 gap-y-0.5 text-[9.1px]'
                    : 'space-y-0.5 text-[9.8px]'
                } leading-[1.34] px-1`}
              >
                {activeSkills.map((skill, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-[#9E7524] shrink-0">➢</span>
                    <span className="text-slate-900">{skill}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeHobbies.length > 0 && (
            <div className="mb-2">
              {renderNumberedHeading(activeSkills.length > 0 ? '06B' : '06', 'Hobbies and Interests', true)}
              <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[9.8px] leading-[1.35] px-1">
                {activeHobbies.map((hobby, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-[#9E7524] shrink-0">➢</span>
                    <span className="text-slate-900">{hobby}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {renderFooterLuxe(true)}
        </CvAutoFitPage>
      </div>
    );
  }

  /* ---------- 2-Page Editorial Luxe ---------- */
  return (
    <div
      data-testid={isPrintMode ? 'print-cv-2page' : 'preview-cv-2page'}
      className={isPrintMode ? '' : 'space-y-8'}
    >
      {/* Page 1 of 2 */}
      <div
        data-testid={isPrintMode ? 'print-cv-page-1' : 'preview-cv-page-1'}
        className={`a4-sheet-exact print-page font-cv-sans ${sheetCardClass} px-[15mm] py-[13mm] flex flex-col justify-between bg-white`}
      >
        <div>
          {renderArchitecturalBanner(false)}

          <div className="mb-5">
            {renderNumberedHeading('01', 'Career Objective', false)}
            <p className="text-[12px] leading-[1.65] text-slate-800 text-justify px-1.5">
              {cv.careerObjective}
            </p>
          </div>

          <div>
            {renderNumberedHeading('02', 'Personal Profile', false)}
            <div className="border border-[#E4D7BE] text-[12px] leading-[1.52]">
              {personalRows.map((row) => (
                <div
                  key={row.label}
                  className="odd:bg-[#FAF6EE]/70 grid grid-cols-[20px_166px_16px_1fr] px-3 py-1.5 items-baseline border-b border-[#EFE6D5] last:border-b-0"
                >
                  <span className="text-[#9E7524] text-[10px] select-none">❖</span>
                  <span className="font-semibold text-[#4A2030]">{row.label}</span>
                  <span className="text-[#9E7524] font-semibold">:</span>
                  <span className="text-slate-900">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-2.5 border-t border-[#E4D7BE] flex items-center justify-between text-[10px] text-[#6B5444]">
          <span>Curriculum Vitae — {cv.fullName.trim() || 'Candidate'}</span>
          <span className="font-mono-num font-semibold text-[#3D0C20]">Page 1 of 2</span>
        </div>
      </div>

      {/* Page 2 of 2 */}
      <div
        data-testid={isPrintMode ? 'print-cv-page-2' : 'preview-cv-page-2'}
        className={`a4-sheet-exact print-page font-cv-sans ${sheetCardClass} flex flex-col bg-white overflow-hidden`}
      >
        <CvAutoFitPage minScale={0.56} className="px-[15mm] py-[13mm] flex-1 justify-between">
          <div className="flex-1 flex flex-col">
            <div className="h-2 bg-[#3D0C20] -mx-[15mm] -mt-[13mm]" />
            <div className="h-[2.5px] bg-[#C69C43] -mx-[15mm] mb-[6mm]" />

            <div className="flex items-center justify-between pb-2 mb-5 border-b border-[#E4D7BE] text-[10.5px] text-[#6B5444]">
              <span className="font-cv-serif font-bold text-[#3D0C20]">
                {cv.fullName.trim() || 'Candidate Name'}
              </span>
              <span className="font-mono-num">
                {cv.mailingMobile}
                {cv.mailingDistrict ? ` · ${cv.mailingDistrict}` : ''}
              </span>
            </div>

            {renderEducationLuxe(false)}

            {activeLanguages.length > 0 && (
              <div className="mb-5">
                {renderNumberedHeading('04', 'Language Skill', false)}
                <div className="text-[12px] leading-[1.6] space-y-1 px-1.5">
                  {activeLanguages.map((lang) => (
                    <div
                      key={lang.id}
                      className="grid grid-cols-[20px_148px_16px_1fr] items-baseline"
                    >
                      <span className="text-[#9E7524] select-none">➢</span>
                      <span className="font-semibold text-[#3D0C20]">{lang.label}</span>
                      <span className="text-[#9E7524]">:</span>
                      <span className="text-slate-900">{lang.proficiency}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeExperiences.length > 0 && (
              <div className="mb-5">
                {renderNumberedHeading('05', 'Experience', false)}
                <div className="text-[11.5px] leading-[1.56] px-1.5">
                  {renderMultiLineExperiences(activeExperiences, 'text-[#9E7524]', false)}
                </div>
              </div>
            )}

            {activeSkills.length > 0 && (
              <div className="mb-5">
                {renderNumberedHeading('06', 'Computer & Technical Skills', false)}
                <div
                  className={`${
                    activeSkills.length >= 5
                      ? 'grid grid-cols-2 gap-x-5 gap-y-1 text-[10.8px]'
                      : 'space-y-1.5 text-[12px]'
                  } leading-[1.5] px-1.5`}
                >
                  {activeSkills.map((skill, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="text-[#9E7524] shrink-0">➢</span>
                      <span className="text-slate-900">{skill}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeHobbies.length > 0 && (
              <div className="mb-5">
                {renderNumberedHeading(activeSkills.length > 0 ? '06B' : '06', 'Hobbies and Interests', false)}
                <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-[12px] leading-[1.55] px-1.5">
                  {activeHobbies.map((hobby, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="text-[#9E7524] shrink-0">➢</span>
                      <span className="text-slate-900">{hobby}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {renderFooterLuxe(false)}
          </div>

          <div className="pt-2.5 mt-4 border-t border-[#E4D7BE] flex items-center justify-between text-[10px] text-[#6B5444]">
            <span>Curriculum Vitae — {cv.fullName.trim() || 'Candidate'}</span>
            <span className="font-mono-num font-semibold text-[#3D0C20]">Page 2 of 2</span>
          </div>
        </CvAutoFitPage>
      </div>
    </div>
  );
};
