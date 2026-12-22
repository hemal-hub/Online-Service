import React from 'react';
import { CvData } from '../types';
import { getPersonalProfileRows } from '../utils/documentLogic';
import { parseExperienceLines } from '../utils/cvSkillsLogic';
import { CvAutoFitPage } from './CvAutoFitPage';
import { DesignerSidebarCv, EditorialLuxeCv } from './CvDesignerTemplates';
import { CvSignatureArea } from './CvSignatureArea';

interface CvDocumentSheetProps {
  cv: CvData;
  isPrintMode?: boolean;
}

type StandardCvTheme = 'executive-royal' | 'emerald-prestige' | 'classic-formal' | 'modern-minimal';

interface ThemeTokens {
  layout: 'banner' | 'editorial';
  fontClass: string;
  bannerBg: string;
  bannerSubText: string;
  bannerAccentRule: string;
  photoRing: string;
  sectionWrap: string;
  sectionTitle: string;
  sectionRule: string;
  bulletColor: string;
  eduCardBg: string;
  eduTitleBg: string;
  tableHeadBg: string;
  zebraRow: string;
  outerFrame: boolean;
  pageAccentBar: string;
}

const CV_THEMES: Record<StandardCvTheme, ThemeTokens> = {
  'executive-royal': {
    layout: 'banner',
    fontClass: 'font-cv-sans',
    bannerBg: 'bg-[#0F2442] text-white',
    bannerSubText: 'text-[#E5C675]',
    bannerAccentRule: 'bg-[#C89B3C]',
    photoRing: 'border-2 border-[#E5C675] bg-white/10',
    sectionWrap: 'bg-[#F1F5F9] border-y border-[#CBD5E1]',
    sectionTitle: 'text-[#0F2442] font-bold tracking-wide',
    sectionRule: 'bg-[#0F2442]',
    bulletColor: 'text-[#B48224]',
    eduCardBg: 'bg-[#F8FAFC] border border-[#CBD5E1]',
    eduTitleBg: 'bg-[#0F2442] text-white',
    tableHeadBg: 'bg-[#0F2442] text-white',
    zebraRow: 'odd:bg-[#F8FAFC]',
    outerFrame: false,
    pageAccentBar: 'bg-[#0F2442]',
  },
  'emerald-prestige': {
    layout: 'banner',
    fontClass: 'font-cv-sans',
    bannerBg: 'bg-[#064E3B] text-white',
    bannerSubText: 'text-[#A7F3D0]',
    bannerAccentRule: 'bg-[#10B981]',
    photoRing: 'border-2 border-[#A7F3D0] bg-white/10',
    sectionWrap: 'bg-[#ECFDF5] border-y border-[#A7F3D0]',
    sectionTitle: 'text-[#064E3B] font-bold tracking-wide',
    sectionRule: 'bg-[#047857]',
    bulletColor: 'text-[#047857]',
    eduCardBg: 'bg-[#F0FDF4]/60 border border-[#BBF7D0]',
    eduTitleBg: 'bg-[#064E3B] text-white',
    tableHeadBg: 'bg-[#064E3B] text-white',
    zebraRow: 'odd:bg-[#F0FDF4]/50',
    outerFrame: false,
    pageAccentBar: 'bg-[#064E3B]',
  },
  'classic-formal': {
    layout: 'editorial',
    fontClass: 'font-cv-serif',
    bannerBg: 'bg-white text-slate-950',
    bannerSubText: 'text-slate-600',
    bannerAccentRule: 'bg-slate-900',
    photoRing: 'border border-slate-500 bg-[#F8FAFC]',
    sectionWrap: 'bg-[#F1F5F9] border-y border-slate-900',
    sectionTitle: 'text-slate-950 font-bold tracking-wide',
    sectionRule: 'bg-slate-900',
    bulletColor: 'text-slate-900',
    eduCardBg: 'bg-[#F8FAFC] border border-slate-300',
    eduTitleBg: 'bg-slate-800 text-white',
    tableHeadBg: 'bg-slate-900 text-white',
    zebraRow: 'odd:bg-slate-50/70',
    outerFrame: true,
    pageAccentBar: 'bg-slate-900',
  },
  'modern-minimal': {
    layout: 'banner',
    fontClass: 'font-cv-sans',
    bannerBg: 'bg-[#1E293B] text-white',
    bannerSubText: 'text-slate-300',
    bannerAccentRule: 'bg-[#94A3B8]',
    photoRing: 'border-2 border-slate-300 bg-white/10',
    sectionWrap: 'border-b border-slate-800 bg-transparent',
    sectionTitle: 'text-slate-900 font-bold tracking-wide',
    sectionRule: 'bg-slate-800',
    bulletColor: 'text-slate-700',
    eduCardBg: 'bg-white border border-slate-300',
    eduTitleBg: 'bg-slate-100 text-slate-900 border-b border-slate-300',
    tableHeadBg: 'bg-slate-800 text-white',
    zebraRow: 'odd:bg-slate-50/80',
    outerFrame: false,
    pageAccentBar: 'bg-slate-800',
  },
};

export const CvDocumentSheet: React.FC<CvDocumentSheetProps> = ({ cv, isPrintMode = false }) => {
  if (cv.theme === 'designer-sidebar') {
    return <DesignerSidebarCv cv={cv} isPrintMode={isPrintMode} />;
  }
  if (cv.theme === 'editorial-luxe') {
    return <EditorialLuxeCv cv={cv} isPrintMode={isPrintMode} />;
  }

  const theme = CV_THEMES[cv.theme as StandardCvTheme] || CV_THEMES['executive-royal'];
  const personalRows = getPersonalProfileRows(cv);
  const activeExperiences = cv.experiences.filter((e) => e.trim().length > 0);
  const activeSkills = cv.computerSkills.filter((s) => s.trim().length > 0);
  const activeHobbies = cv.hobbies.filter((h) => h.trim().length > 0);
  const activeLanguages = cv.languages.filter(
    (l) => l.label.trim().length > 0 || l.proficiency.trim().length > 0
  );

  const mailingRows = [
    { label: 'Care of', value: cv.mailingCareOf },
    { label: 'Village', value: cv.mailingVillage },
    { label: 'Post office', value: cv.mailingPostOffice },
    { label: 'Upazila', value: cv.mailingUpazila },
    { label: 'District', value: cv.mailingDistrict },
    { label: 'Mobile', value: cv.mailingMobile },
    ...(cv.mailingEmail.trim() ? [{ label: 'Email', value: cv.mailingEmail }] : []),
  ].filter((r) => r.value.trim().length > 0);

  const renderPhotoFrame = (compact: boolean) => {
    if (!cv.showPhoto) return null;
    return (
      <div
        className={`${
          compact ? 'w-[25mm] h-[31mm]' : 'w-[32mm] h-[40mm]'
        } ${theme.photoRing} shrink-0 flex items-center justify-center overflow-hidden shadow-xs`}
      >
        {cv.photoDataUrl ? (
          <img
            src={cv.photoDataUrl}
            alt={cv.fullName || 'Candidate photo'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-center px-1.5 text-[8.5px] opacity-70 leading-tight">
            Passport Size
            <br />
            Photo
          </div>
        )}
      </div>
    );
  };

  const renderSectionHeading = (title: string, compact: boolean) => {
    const isMinimal = cv.theme === 'modern-minimal';
    return (
      <div
        className={`${theme.sectionWrap} ${
          isMinimal
            ? compact
              ? 'pb-0.5 mb-1.5'
              : 'pb-1 mb-2.5'
            : compact
            ? 'px-2.5 py-0.5 mb-1.5'
            : 'px-3 py-1 mb-2.5'
        } flex items-center gap-2`}
      >
        <span className={`${theme.bulletColor} ${compact ? 'text-[9px]' : 'text-[11px]'} select-none`}>
          ❖
        </span>
        <h3 className={`${theme.sectionTitle} ${compact ? 'text-[10.5px]' : 'text-[13px]'}`}>
          {title}
        </h3>
      </div>
    );
  };

  const renderHeaderBlock = (compact: boolean) => {
    if (theme.layout === 'banner') {
      return (
        <div className={compact ? 'mb-2' : 'mb-5'}>
          {/* Full-Bleed Executive Banner */}
          <div
            className={`${theme.bannerBg} ${
              compact ? '-mx-[10mm] -mt-[8mm] px-[10mm] py-[4.5mm]' : '-mx-[15mm] -mt-[13mm] px-[15mm] py-[7mm]'
            }`}
          >
            <div className="flex items-center justify-between gap-5">
              <div className="min-w-0 flex-1">
                <div
                  className={`${theme.bannerSubText} ${
                    compact ? 'text-[9px]' : 'text-[11px]'
                  } font-semibold tracking-[0.22em] uppercase`}
                >
                  Curriculum Vitae Of
                </div>
                <h1
                  className={`${
                    compact ? 'text-[21px] mt-0.5' : 'text-[27px] mt-1'
                  } font-bold tracking-tight leading-tight text-white`}
                >
                  {cv.fullName.trim() || 'Candidate Name'}
                </h1>

                <div
                  className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 ${
                    compact ? 'text-[9.5px] mt-1.5' : 'text-[11.5px] mt-2.5'
                  } text-white/85`}
                >
                  {cv.mailingMobile.trim() && (
                    <span className="font-mono-num">Mobile: {cv.mailingMobile.trim()}</span>
                  )}
                  {cv.mailingDistrict.trim() && (
                    <>
                      <span aria-hidden="true" className="opacity-50">
                        ·
                      </span>
                      <span>
                        {cv.mailingUpazila ? `${cv.mailingUpazila}, ` : ''}
                        {cv.mailingDistrict}
                      </span>
                    </>
                  )}
                  {cv.mailingEmail.trim() && (
                    <>
                      <span aria-hidden="true" className="opacity-50">
                        ·
                      </span>
                      <span>{cv.mailingEmail.trim()}</span>
                    </>
                  )}
                </div>
              </div>

              {renderPhotoFrame(compact)}
            </div>
          </div>

          {/* Crisp Accent Hairline Under Banner */}
          <div
            className={`h-[2.5px] ${theme.bannerAccentRule} ${
              compact ? '-mx-[10mm] mb-2' : '-mx-[15mm] mb-4'
            }`}
          />

          {/* Clean Structured Mailing Address Strip */}
          <div
            className={`bg-[#F8FAFC] border border-slate-200 ${
              compact ? 'px-3 py-1.5 text-[9.5px]' : 'px-4 py-3 text-[11.5px]'
            }`}
          >
            <div
              className={`font-bold text-slate-900 ${
                compact ? 'text-[9.5px] mb-1' : 'text-[11.5px] mb-1.5'
              } tracking-wide`}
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
                  <span className="font-medium text-slate-600">{row.label}</span>
                  <span className="text-slate-500">:</span>
                  <span className="text-slate-900 font-medium">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    /* Classic Formal Editorial Header */
    return (
      <div className={compact ? 'mb-2' : 'mb-5'}>
        <div className="flex items-start justify-between gap-6">
          <div className={compact ? 'text-[10px] leading-[1.32]' : 'text-[12px] leading-[1.55]'}>
            <div className="font-bold underline underline-offset-2 text-slate-900 mb-0.5">
              Mailing Address:
            </div>
            <div>
              {mailingRows.map((row) => (
                <div key={row.label} className="grid grid-cols-[76px_12px_1fr]">
                  <span className="font-medium text-slate-800">{row.label}</span>
                  <span className="text-slate-700">:</span>
                  <span className="text-slate-900">{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {renderPhotoFrame(compact)}
        </div>

        {/* Centered Formal Title with Ornamental Rule */}
        <div className={`text-center ${compact ? 'mt-1.5' : 'mt-4'}`}>
          <div
            className={`inline-block border-b-2 border-slate-900 pb-0.5 ${
              compact ? 'text-[15px]' : 'text-[19px]'
            } font-bold text-slate-950 tracking-wider uppercase`}
          >
            Curriculum Vitae
          </div>
          <div className={`${compact ? 'text-[10.5px]' : 'text-[13px]'} italic text-slate-700`}>
            Of
          </div>
          <h1
            className={`${
              compact ? 'text-[17px]' : 'text-[22px]'
            } font-bold text-slate-950 tracking-tight`}
          >
            {cv.fullName.trim() || 'Candidate Name'}
          </h1>
          <div className="flex items-center justify-center gap-2 mt-1 text-slate-400 text-[9px]">
            <span className="w-16 h-[1px] bg-slate-300" />
            <span>❖</span>
            <span className="w-16 h-[1px] bg-slate-300" />
          </div>
        </div>
      </div>
    );
  };

  const renderObjective = (compact: boolean) => (
    <div className={compact ? 'mb-2' : 'mb-5'}>
      {renderSectionHeading('Career Objective', compact)}
      <p
        className={`${
          compact ? 'text-[10px] leading-[1.38] px-1' : 'text-[12.5px] leading-[1.65] px-1.5'
        } text-slate-800 text-justify`}
      >
        {cv.careerObjective}
      </p>
    </div>
  );

  const renderPersonalProfile = (compact: boolean) => (
    <div className={compact ? 'mb-2' : 'mb-5'}>
      {renderSectionHeading('Personal Profile', compact)}
      <div
        className={`${
          compact ? 'text-[10px] leading-[1.32]' : 'text-[12px] leading-[1.55]'
        } border border-slate-200/80`}
      >
        {personalRows.map((row) => (
          <div
            key={row.label}
            className={`${theme.zebraRow} grid ${
              compact
                ? 'grid-cols-[16px_132px_12px_1fr] px-2 py-[1.5px]'
                : 'grid-cols-[20px_168px_16px_1fr] px-3 py-1.5'
            } items-baseline border-b border-slate-100 last:border-b-0`}
          >
            <span className={`${theme.bulletColor} select-none text-[9.5px]`}>❖</span>
            <span className="font-semibold text-slate-800">{row.label}</span>
            <span className="text-slate-600 font-semibold">:</span>
            <span className="text-slate-900">{row.value}</span>
          </div>
        ))}
      </div>
    </div>
  );

  const renderEducation = (compact: boolean) => {
    if (cv.educations.length === 0) return null;

    return (
      <div className={compact ? 'mb-2' : 'mb-5'}>
        {renderSectionHeading('Educational Qualification', compact)}

        {cv.educationStyle === 'table' ? (
          <table
            className={`w-full border-collapse border border-slate-300 ${
              compact ? 'text-[9.5px]' : 'text-[11.5px]'
            }`}
          >
            <thead>
              <tr className={`${theme.tableHeadBg} font-semibold`}>
                <th className="border border-slate-300/60 px-2 py-1.5 text-left">Exam</th>
                <th className="border border-slate-300/60 px-2 py-1.5 text-left">Institution</th>
                <th className="border border-slate-300/60 px-2 py-1.5 text-left">Subject</th>
                <th className="border border-slate-300/60 px-2 py-1.5 text-left">Board</th>
                <th className="border border-slate-300/60 px-2 py-1.5 text-left">Result</th>
                <th className="border border-slate-300/60 px-2 py-1.5 text-center">Year</th>
              </tr>
            </thead>
            <tbody>
              {cv.educations.map((edu) => (
                <tr key={edu.id} className={theme.zebraRow}>
                  <td className="border border-slate-300 px-2 py-1.5 font-semibold text-slate-900">
                    {edu.examTitle}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 text-slate-800">
                    {edu.institution}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 text-slate-800">
                    {edu.subject}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 text-slate-800">{edu.board}</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-slate-800">{edu.result}</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-center font-mono-num font-semibold text-slate-900">
                    {edu.passingYear}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div
            className={
              compact && cv.educations.length >= 2
                ? 'grid grid-cols-2 gap-2.5'
                : 'space-y-3'
            }
          >
            {cv.educations.map((edu) => (
              <div
                key={edu.id}
                className={`${theme.eduCardBg} overflow-hidden ${
                  compact ? 'text-[9.5px] leading-[1.32]' : 'text-[12px] leading-[1.55]'
                }`}
              >
                <div
                  className={`${theme.eduTitleBg} ${
                    compact ? 'px-2.5 py-1 text-[9.5px]' : 'px-3.5 py-1.5 text-[12px]'
                  } font-semibold tracking-wide`}
                >
                  {edu.examTitle}
                </div>
                <div className={compact ? 'px-2.5 py-1.5 space-y-0.5' : 'px-3.5 py-2.5 space-y-1'}>
                  <div
                    className={`grid ${
                      compact ? 'grid-cols-[70px_10px_1fr]' : 'grid-cols-[118px_14px_1fr]'
                    }`}
                  >
                    <span className="font-medium text-slate-600">Institution</span>
                    <span>:</span>
                    <span className="text-slate-900 font-semibold">{edu.institution}</span>
                  </div>
                  <div
                    className={`grid ${
                      compact ? 'grid-cols-[70px_10px_1fr]' : 'grid-cols-[118px_14px_1fr]'
                    }`}
                  >
                    <span className="font-medium text-slate-600">Subject</span>
                    <span>:</span>
                    <span className="text-slate-900">{edu.subject}</span>
                  </div>
                  <div
                    className={`grid ${
                      compact ? 'grid-cols-[70px_10px_1fr]' : 'grid-cols-[118px_14px_1fr]'
                    }`}
                  >
                    <span className="font-medium text-slate-600">Board</span>
                    <span>:</span>
                    <span className="text-slate-900">{edu.board}</span>
                  </div>
                  <div
                    className={`grid ${
                      compact ? 'grid-cols-[70px_10px_1fr]' : 'grid-cols-[118px_14px_1fr]'
                    }`}
                  >
                    <span className="font-medium text-slate-600">Result</span>
                    <span>:</span>
                    <span className="text-slate-900 font-medium">{edu.result}</span>
                  </div>
                  <div
                    className={`grid ${
                      compact ? 'grid-cols-[70px_10px_1fr]' : 'grid-cols-[118px_14px_1fr]'
                    }`}
                  >
                    <span className="font-medium text-slate-600">Passing Year</span>
                    <span>:</span>
                    <span className="text-slate-900 font-mono-num font-semibold">
                      {edu.passingYear}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderLanguages = (compact: boolean) => {
    if (activeLanguages.length === 0) return null;
    return (
      <div className={compact ? 'mb-2' : 'mb-5'}>
        {renderSectionHeading('Language Skill', compact)}
        <div
          className={`${
            compact ? 'text-[10px] leading-[1.35] space-y-0.5 px-1' : 'text-[12px] leading-[1.6] space-y-1 px-1.5'
          }`}
        >
          {activeLanguages.map((lang) => (
            <div
              key={lang.id}
              className={`grid ${
                compact ? 'grid-cols-[16px_118px_12px_1fr]' : 'grid-cols-[20px_148px_16px_1fr]'
              } items-baseline`}
            >
              <span className={`${theme.bulletColor} select-none`}>➢</span>
              <span className="font-semibold text-slate-800">{lang.label}</span>
              <span>:</span>
              <span className="text-slate-900">{lang.proficiency}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderExperience = (compact: boolean) => {
    if (activeExperiences.length === 0) return null;
    return (
      <div className={compact ? 'mb-2' : 'mb-5'}>
        {renderSectionHeading('Experience', compact)}
        <div
          className={`${
            compact ? 'text-[10px] leading-[1.35] space-y-1 px-1' : 'text-[12px] leading-[1.58] space-y-2 px-1.5'
          }`}
        >
          {activeExperiences.map((exp, i) => {
            const lines = parseExperienceLines(exp);
            const hasMultiple = lines.length > 1;
            return (
              <div key={i} className="space-y-0.5">
                {lines.map((line, lIdx) => {
                  if (line.text.trim().length === 0) {
                    return <div key={lIdx} className={compact ? 'h-1' : 'h-1.5'} />;
                  }
                  const showLeadBullet = line.isBullet || lIdx === 0;
                  return (
                    <div
                      key={lIdx}
                      className={`flex items-start gap-2 ${
                        lIdx > 0 && line.isBullet ? 'pl-3' : lIdx > 0 ? 'pl-4' : ''
                      }`}
                    >
                      {showLeadBullet && (
                        <span className={`${theme.bulletColor} select-none shrink-0`}>
                          {line.isBullet && lIdx > 0 ? '•' : '➢'}
                        </span>
                      )}
                      <span
                        className={`text-slate-900 whitespace-pre-wrap ${
                          lIdx === 0 && (hasMultiple || !line.isBullet) ? 'font-semibold' : 'font-normal'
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
      </div>
    );
  };

  const renderComputerSkills = (compact: boolean) => {
    if (activeSkills.length === 0) return null;
    const useTwoCols = activeSkills.length >= 5;
    return (
      <div className={compact ? 'mb-2' : 'mb-5'}>
        {renderSectionHeading('Computer & Technical Skills', compact)}
        <div
          className={`${
            useTwoCols ? 'grid grid-cols-2 gap-x-4 gap-y-0.5' : 'space-y-0.5'
          } ${
            compact ? 'text-[9.5px] leading-[1.3] px-1' : 'text-[11.5px] leading-[1.48] px-1.5'
          }`}
        >
          {activeSkills.map((skill, i) => (
            <div key={i} className="flex items-start gap-1.5 min-w-0">
              <span className={`${theme.bulletColor} select-none shrink-0`}>➢</span>
              <span className="text-slate-900 break-words">{skill}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderHobbies = (compact: boolean) => {
    if (activeHobbies.length === 0) return null;
    return (
      <div className={compact ? 'mb-2' : 'mb-5'}>
        {renderSectionHeading('Hobbies and Interests', compact)}
        <div
          className={`${
            compact
              ? 'grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10px] leading-[1.35] px-1'
              : 'grid grid-cols-2 gap-x-6 gap-y-1.5 text-[12px] leading-[1.55] px-1.5'
          }`}
        >
          {activeHobbies.map((hobby, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className={`${theme.bulletColor} select-none shrink-0`}>➢</span>
              <span className="text-slate-900">{hobby}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderDeclarationAndSignature = (compact: boolean) => (
    <div className="mt-auto">
      <div className={compact ? 'mb-4' : 'mb-12'}>
        {renderSectionHeading('Declaration of Authenticity', compact)}
        <p
          className={`${
            compact ? 'text-[10px] leading-[1.38] px-1' : 'text-[12px] leading-[1.6] px-1.5'
          } text-slate-800 text-justify`}
        >
          {cv.declaration}
        </p>
      </div>

      <div
        className={`flex items-end justify-between px-2 ${
          compact ? 'text-[10.5px] pt-1' : 'text-[12px] pt-3'
        }`}
      >
        <div className="text-center">
          <div className="min-h-[15px] text-slate-800 font-mono-num text-[10px] font-medium">
            {cv.dateText}
          </div>
          <div className="border-t border-dotted border-slate-900 w-36 pt-1 font-semibold text-slate-900">
            Date
          </div>
        </div>

        <CvSignatureArea
          signatureDataUrl={cv.signatureDataUrl}
          signatureScale={cv.signatureScale}
          compact={compact}
        />
      </div>
    </div>
  );

  const sheetCardClass = isPrintMode
    ? ''
    : 'shadow-[0_12px_40px_rgba(15,23,42,0.14)] border border-slate-200';

  const wrapWithClassicFrame = (content: React.ReactNode, compact: boolean) => {
    if (!theme.outerFrame) return content;
    return (
      <div
        className={`h-full w-full border-[2px] border-slate-800 p-[2.5px] flex flex-col`}
      >
        <div
          className={`h-full w-full border border-slate-400 ${
            compact ? 'px-[7mm] py-[6mm]' : 'px-[10mm] py-[9mm]'
          } flex flex-col justify-between`}
        >
          {content}
        </div>
      </div>
    );
  };

  /* ---------- 1-Page Compact Prestige CV ---------- */
  if (cv.pageMode === '1-page') {
    const innerContent = (
      <>
        {renderHeaderBlock(true)}
        {renderObjective(true)}
        {renderPersonalProfile(true)}
        {renderEducation(true)}
        {renderLanguages(true)}
        {renderExperience(true)}
        {renderComputerSkills(true)}
        {renderHobbies(true)}
        {renderDeclarationAndSignature(true)}
      </>
    );

    return (
      <div
        data-testid={isPrintMode ? 'print-cv-1page' : 'preview-cv-1page'}
        className={`a4-sheet-exact print-page ${theme.fontClass} ${sheetCardClass} flex flex-col`}
      >
        <CvAutoFitPage
          className={theme.outerFrame ? 'p-[6mm] flex-1' : 'px-[10mm] py-[8mm] flex-1'}
        >
          {theme.outerFrame ? wrapWithClassicFrame(innerContent, true) : innerContent}
        </CvAutoFitPage>
      </div>
    );
  }

  /* ---------- 2-Page Detailed Prestige CV ---------- */
  const page1Inner = (
    <>
      <div>
        {renderHeaderBlock(false)}
        {renderObjective(false)}
        {renderPersonalProfile(false)}
      </div>

      <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
        <span>Curriculum Vitae — {cv.fullName.trim() || 'Candidate'}</span>
        <span className="font-mono-num font-medium">Page 1 of 2</span>
      </div>
    </>
  );

  const page2Inner = (
    <>
      <div className="flex-1 flex flex-col">
        {!theme.outerFrame && (
          <div className={`h-2 ${theme.pageAccentBar} -mx-[15mm] -mt-[13mm] mb-[6mm]`} />
        )}

        {/* Running Header on Page 2 */}
        <div className="flex items-center justify-between pb-2 mb-5 border-b border-slate-300 text-[10.5px] text-slate-600">
          <span className="font-bold text-slate-900">
            {cv.fullName.trim() || 'Candidate Name'}
          </span>
          <span className="font-mono-num">
            {cv.mailingMobile}
            {cv.mailingDistrict ? ` · ${cv.mailingDistrict}` : ''}
          </span>
        </div>

        {renderEducation(false)}
        {renderLanguages(false)}
        {renderExperience(false)}
        {renderComputerSkills(false)}
        {renderHobbies(false)}
        {renderDeclarationAndSignature(false)}
      </div>

      <div className="pt-2.5 mt-4 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
        <span>Curriculum Vitae — {cv.fullName.trim() || 'Candidate'}</span>
        <span className="font-mono-num font-medium">Page 2 of 2</span>
      </div>
    </>
  );

  return (
    <div
      data-testid={isPrintMode ? 'print-cv-2page' : 'preview-cv-2page'}
      className={isPrintMode ? '' : 'space-y-8'}
    >
      {/* Page 1 of 2 */}
      <div
        data-testid={isPrintMode ? 'print-cv-page-1' : 'preview-cv-page-1'}
        className={`a4-sheet-exact print-page ${theme.fontClass} ${sheetCardClass} ${
          theme.outerFrame ? 'p-[8mm]' : 'px-[15mm] py-[13mm]'
        } flex flex-col justify-between`}
      >
        {theme.outerFrame ? wrapWithClassicFrame(page1Inner, false) : page1Inner}
      </div>

      {/* Page 2 of 2 */}
      <div
        data-testid={isPrintMode ? 'print-cv-page-2' : 'preview-cv-page-2'}
        className={`a4-sheet-exact print-page ${theme.fontClass} ${sheetCardClass} flex flex-col`}
      >
        <CvAutoFitPage
          className={
            theme.outerFrame
              ? 'p-[8mm] flex-1 justify-between'
              : 'px-[15mm] py-[13mm] flex-1 justify-between'
          }
        >
          {theme.outerFrame ? wrapWithClassicFrame(page2Inner, false) : page2Inner}
        </CvAutoFitPage>
      </div>
    </div>
  );
};
