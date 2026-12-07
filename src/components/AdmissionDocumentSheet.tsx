import React from 'react';
import { AdmissionDesignId, AdmissionFormData } from '../types';
import { formatDisplayDate } from '../utils/documentLogic';

interface AdmissionDocumentSheetProps {
  data: AdmissionFormData;
  isPrintMode?: boolean;
}

const ButterflyEmblem: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="bf-wing-l" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#0EA5E9" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
      <linearGradient id="bf-wing-r" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#F43F5E" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
    </defs>
    {/* Laurel arc */}
    <path
      d="M20 88 C8 65, 14 34, 34 20 M100 88 C112 65, 106 34, 86 20"
      fill="none"
      stroke="#16A34A"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {/* Wings */}
    <path d="M58 56 C40 24, 14 26, 20 52 C24 68, 44 68, 58 60 Z" fill="url(#bf-wing-l)" opacity="0.9" />
    <path d="M62 56 C80 24, 106 26, 100 52 C96 68, 76 68, 62 60 Z" fill="url(#bf-wing-r)" opacity="0.9" />
    <path d="M58 62 C40 66, 26 84, 38 92 C48 98, 56 80, 58 66 Z" fill="#38BDF8" opacity="0.9" />
    <path d="M62 62 C80 66, 94 84, 82 92 C72 98, 64 80, 62 66 Z" fill="#FB7185" opacity="0.9" />
    {/* Graduation Cap */}
    <polygon points="60,12 88,22 60,32 32,22" fill="#0F172A" />
    <rect x="46" y="29" width="28" height="7" rx="2" fill="#1E293B" />
    {/* Body */}
    <rect x="57" y="42" width="6" height="44" rx="3" fill="#0F172A" />
  </svg>
);

export const AdmissionDocumentSheet: React.FC<AdmissionDocumentSheetProps> = ({
  data,
  isPrintMode = false,
}) => {
  const val = (txt: string) => (data.blankMode ? '' : txt.trim());
  const formattedDob = data.blankMode ? '' : data.dateOfBirth ? formatDisplayDate(data.dateOfBirth) : '';
  const formattedAdmDate = data.blankMode
    ? ''
    : data.admissionDate
    ? formatDisplayDate(data.admissionDate)
    : '';

  const design: AdmissionDesignId = data.design || 'butterfly-classic';

  /* ========================================================================= */
  /* DESIGN 1: BUTTERFLY CLASSIC (Exact Match to Uploaded Scanned Form)        */
  /* ========================================================================= */
  if (design === 'butterfly-classic') {
    const SkyBar: React.FC<{ value?: string; className?: string }> = ({
      value = '',
      className = '',
    }) => (
      <div
        className={`flex-1 h-[30px] bg-[#E3F3FB] rounded-[2px] px-2.5 flex items-center text-[13.5px] font-medium text-slate-900 ${className}`}
      >
        {value}
      </div>
    );

    return (
      <div
        data-testid="admission-document-sheet"
        className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none flex flex-col justify-between ${
          isPrintMode ? '' : 'shadow-xl border border-slate-300'
        }`}
      >
        {/* Top Sky-Blue Curved Header Wave (Exact Match to Photo) */}
        <div className="relative overflow-hidden pt-5 pb-3 px-8">
          <svg
            viewBox="0 0 800 125"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="sky-wave-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#93DDF9" />
                <stop offset="55%" stopColor="#60C5F1" />
                <stop offset="100%" stopColor="#2EA7DF" />
              </linearGradient>
            </defs>
            <path d="M0,0 L800,0 L800,82 C590,118 270,92 0,108 Z" fill="url(#sky-wave-grad)" opacity="0.72" />
            <path d="M0,0 L800,0 L800,72 C550,100 220,76 0,92 Z" fill="url(#sky-wave-grad)" opacity="0.45" />
          </svg>

          <div className="relative z-10 flex items-center gap-4">
            {/* Left Institution Logo */}
            <div className="w-[78px] h-[74px] shrink-0 flex items-center justify-center">
              {data.logoDataUrl ? (
                <img
                  src={data.logoDataUrl}
                  alt={data.institutionName}
                  className="w-full h-full object-contain"
                />
              ) : (
                <ButterflyEmblem className="w-[74px] h-[74px]" />
              )}
            </div>

            {/* Center Institution Name & Address */}
            <div className="flex-1 text-center pr-6">
              <h1
                className="font-cv-serif text-[32px] font-extrabold tracking-tight leading-none"
                style={{ color: '#D81B60' }}
              >
                {data.institutionName || 'Butterfly Study Point'}
              </h1>
              <p className="font-cv-serif text-[14.5px] font-semibold text-slate-800 mt-1">
                {data.institutionAddress || 'Kulshree, Atpara, Netrokona'}
              </p>
            </div>
          </div>
        </div>

        {/* ADMISSION FORM Sky-Blue Rounded Banner */}
        <div className="px-10 flex items-center justify-center -mt-1 mb-2">
          <div className="px-8 py-1.5 rounded-xl bg-gradient-to-b from-[#4FC3F7] to-[#29B6F6] text-white font-cv-serif text-[14px] font-bold tracking-[0.14em] uppercase shadow-xs">
            ADMISSION FORM
          </div>
        </div>

        {/* Main Form Body with Subtle Centered Watermark */}
        <div className="relative px-10 flex-1 flex flex-col justify-between pb-4">
          {/* Faded Center Watermark (Exact Match to Photo) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.08]"
          >
            {data.logoDataUrl ? (
              <img src={data.logoDataUrl} alt="" className="w-[290px] h-[290px] object-contain" />
            ) : (
              <ButterflyEmblem className="w-[310px] h-[310px]" />
            )}
          </div>

          <div className="relative z-10 space-y-[11px] font-cv-serif text-[13.5px] font-semibold text-slate-900">
            <div className="flex items-center gap-3">
              <span className="shrink-0">1. Student&apos;s Name (in Bangla):</span>
              <SkyBar value={val(data.studentNameBn)} />
            </div>

            <div className="flex items-center gap-3">
              <span className="shrink-0">(In English Capital Letters):</span>
              <SkyBar value={val(data.studentNameEn).toUpperCase()} />
            </div>

            <div className="flex items-center gap-3">
              <span className="shrink-0">2. Student&apos;s Date of Birth:</span>
              <SkyBar value={formattedDob} />
            </div>

            <div className="flex items-center gap-3">
              <span className="shrink-0">Religion:</span>
              <SkyBar value={val(data.religion)} />
            </div>

            <div className="flex items-center gap-3">
              <span className="shrink-0">3. Father&apos;s Name:</span>
              <SkyBar value={val(data.fatherName)} />
            </div>

            <div className="flex items-center gap-3">
              <span className="shrink-0">4. Mother&apos;s Name:</span>
              <SkyBar value={val(data.motherName)} />
            </div>

            <div className="flex items-center gap-3">
              <span className="shrink-0">5. Name of Present Guardian:</span>
              <SkyBar value={val(data.guardianName)} />
            </div>

            <div className="flex items-center gap-3">
              <span className="shrink-0">Relationship:</span>
              <SkyBar value={val(data.guardianRelation)} />
            </div>

            {/* 6. Present Address */}
            <div className="pt-1 space-y-[9px]">
              <div>6. Present Address:</div>
              <div className="pl-10 grid grid-cols-2 gap-x-5 gap-y-[9px]">
                <div className="flex items-center gap-2">
                  <span className="shrink-0">Village/Para:</span>
                  <SkyBar value={val(data.presentVillage)} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="shrink-0">Post Office:</span>
                  <SkyBar value={val(data.presentPostOffice)} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="shrink-0">Upazila:</span>
                  <SkyBar value={val(data.presentUpazila)} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="shrink-0">District:</span>
                  <SkyBar value={val(data.presentDistrict)} />
                </div>
              </div>
            </div>

            {/* 7. Permanent Address */}
            <div className="pt-1 space-y-[9px]">
              <div>7. Permanent Address:</div>
              <div className="pl-10 grid grid-cols-2 gap-x-5 gap-y-[9px]">
                <div className="flex items-center gap-2">
                  <span className="shrink-0">Village/Para:</span>
                  <SkyBar value={val(data.permanentVillage)} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="shrink-0">Post Office:</span>
                  <SkyBar value={val(data.permanentPostOffice)} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="shrink-0">Upazila:</span>
                  <SkyBar value={val(data.permanentUpazila)} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="shrink-0">District:</span>
                  <SkyBar value={val(data.permanentDistrict)} />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-0.5">
              <span className="shrink-0">8. Father&apos;s/Mother&apos;s Mobile Number:</span>
              <SkyBar value={val(data.parentMobile)} className="font-mono-num" />
            </div>

            <div className="flex items-center gap-3">
              <span className="shrink-0">10. Class in Which Admission is Desired:</span>
              <SkyBar value={val(data.desiredClass)} />
            </div>
          </div>

          {/* Tear-Off Dashed Pink Divider + Student Copy Bottom Slip */}
          <div className="relative z-10 mt-3 pt-3 border-t-2 border-dashed border-rose-300 space-y-2.5 pb-3">
            <div className="text-center">
              <div
                className="font-cv-serif text-[23px] font-extrabold leading-none"
                style={{ color: '#D81B60' }}
              >
                {data.institutionName || 'Butterfly Study Point'}
              </div>
              <div className="font-cv-serif text-[12px] font-semibold text-slate-800 mt-0.5">
                {data.institutionAddress || 'Kulshree, Atpara, Netrokona'}
              </div>
              <div className="mt-1.5 inline-block px-5 py-0.5 rounded-lg bg-[#38BDF8] text-white font-cv-serif text-[11px] font-bold">
                Student Copy
              </div>
            </div>

            <div className="space-y-2.5 font-cv-serif text-[12.5px] font-semibold text-slate-900 pt-1">
              <div className="flex items-end gap-2">
                <span className="shrink-0">Students Name :</span>
                <span className="flex-1 border-b border-dotted border-slate-700 pb-0.5 px-2 text-slate-900">
                  {val(data.studentNameEn) || val(data.studentNameBn)}
                </span>
              </div>

              <div className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-6 flex items-end gap-1.5">
                  <span className="shrink-0">Fathers Name:</span>
                  <span className="flex-1 border-b border-dotted border-slate-700 pb-0.5 px-1 truncate">
                    {val(data.fatherName)}
                  </span>
                </div>
                <div className="col-span-4 flex items-end gap-1.5">
                  <span className="shrink-0">, Class:</span>
                  <span className="flex-1 border-b border-dotted border-slate-700 pb-0.5 px-1 truncate">
                    {val(data.desiredClass)}
                  </span>
                </div>
                <div className="col-span-2 flex items-end gap-1">
                  <span className="shrink-0">, Roll:</span>
                  <span className="flex-1 border-b border-dotted border-slate-700 pb-0.5 px-1 truncate font-mono-num">
                    {val(data.studentCopyRoll)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ========================================================================= */
  /* DESIGNS 2–5: Royal Board / Modern School / Madrasah / Coaching Compact    */
  /* ========================================================================= */
  const themeMap: Record<
    Exclude<AdmissionDesignId, 'butterfly-classic'>,
    {
      headerBg: string;
      headerText: string;
      accent: string;
      tint: string;
      border: string;
      badgeLabel: string;
      titleText: string;
      useSerif?: boolean;
      doubleFrame?: boolean;
    }
  > = {
    'royal-board': {
      headerBg: '#0B162C',
      headerText: '#FFFFFF',
      accent: '#1E3A8A',
      tint: '#EFF6FF',
      border: '#1E3A8A',
      badgeLabel: 'ADMISSION APPLICATION FORM',
      titleText: 'ভর্তি আবেদন ফরম',
    },
    'modern-school': {
      headerBg: '#0F766E',
      headerText: '#FFFFFF',
      accent: '#0F766E',
      tint: '#F0FDFA',
      border: '#5EEAD4',
      badgeLabel: 'STUDENT ENROLMENT FORM',
      titleText: 'শিক্ষার্থী ভর্তি ফরম',
    },
    'madrasah-heritage': {
      headerBg: '#064E3B',
      headerText: '#FFFFFF',
      accent: '#065F46',
      tint: '#ECFDF5',
      border: '#059669',
      badgeLabel: 'ভর্তি ফরম · ইসলামিক ও সাধারণ শাখা',
      titleText: 'বিসমিল্লাহির রাহমানির রাহিম — ভর্তি ফরম',
      useSerif: true,
      doubleFrame: true,
    },
    'coaching-compact': {
      headerBg: '#312E81',
      headerText: '#FFFFFF',
      accent: '#4338CA',
      tint: '#EEF2FF',
      border: '#6366F1',
      badgeLabel: 'COACHING & IT ADMISSION CARD',
      titleText: 'ভর্তি ও নিবন্ধন ফরম',
    },
  };

  const t = themeMap[design];

  const FieldBox: React.FC<{ label: string; value?: string; mono?: boolean }> = ({
    label,
    value = '',
    mono = false,
  }) => (
    <div
      className="px-2.5 py-1.5 rounded-xs bg-white flex flex-col justify-between min-h-[42px]"
      style={{ border: `1px solid ${t.border}` }}
    >
      <span className="text-[9px] font-bold text-slate-500 leading-none">{label}</span>
      <span
        className={`text-[11.5px] font-semibold text-slate-900 mt-1 truncate ${
          mono ? 'font-mono-num' : ''
        }`}
      >
        {value || '\u00A0'}
      </span>
    </div>
  );

  return (
    <div
      data-testid="admission-document-sheet"
      className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none ${
        isPrintMode ? '' : 'shadow-xl border border-slate-300'
      }`}
      style={{ padding: '10mm' }}
    >
      <div
        className={`w-full h-full flex flex-col justify-between p-4 ${
          t.doubleFrame ? 'border-4 border-double' : 'border-2'
        }`}
        style={{ borderColor: t.accent }}
      >
        {/* Top Header */}
        <header
          className="rounded-sm p-3.5 flex items-center justify-between gap-4"
          style={{ backgroundColor: t.headerBg, color: t.headerText }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-14 h-14 rounded-md bg-white/95 shrink-0 overflow-hidden flex items-center justify-center p-1">
              {data.logoDataUrl ? (
                <img
                  src={data.logoDataUrl}
                  alt={data.institutionName}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="font-bold text-xs" style={{ color: t.accent }}>
                  LOGO
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[9.5px] font-bold tracking-widest opacity-85 uppercase">
                {t.badgeLabel}
              </div>
              <h1
                className={`text-[21px] font-extrabold tracking-tight leading-tight truncate ${
                  t.useSerif ? 'font-cv-serif' : ''
                }`}
              >
                {data.institutionName || 'প্রতিষ্ঠানের নাম'}
              </h1>
              <p className="text-[11px] opacity-90 truncate">
                {data.institutionAddress}
                {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
              </p>
            </div>
          </div>

          {/* Right Student Passport Photo Box */}
          <div className="w-[74px] h-[88px] rounded-xs bg-white text-slate-500 shrink-0 overflow-hidden flex flex-col items-center justify-center border border-white/60 text-center">
            {data.studentPhotoDataUrl ? (
              <img
                src={data.studentPhotoDataUrl}
                alt="Student"
                className="w-full h-full object-cover"
              />
            ) : (
              <>
                <span className="text-[8.5px] font-bold leading-tight">পাসপোর্ট</span>
                <span className="text-[8.5px] font-bold leading-tight">সাইজ ছবি</span>
              </>
            )}
          </div>
        </header>

        {/* Sub-strip: Form Serial & Title */}
        <div
          className="flex items-center justify-between px-3 py-1.5 rounded-xs text-xs font-bold"
          style={{ backgroundColor: t.tint, color: t.accent, border: `1px solid ${t.border}` }}
        >
          <span>ফরম নং: <span className="font-mono-num">{data.formSerialNo || '—'}</span></span>
          <span className="text-[13px]">{t.titleText}</span>
          <span>তারিখ: <span className="font-mono-num">{formattedAdmDate || '____/____/______'}</span></span>
        </div>

        {/* Main Fields Grid */}
        <section className="space-y-2.5 flex-1 py-2">
          <div className="grid grid-cols-2 gap-2.5">
            <FieldBox label="১. শিক্ষার্থীর নাম (বাংলায়)" value={val(data.studentNameBn)} />
            <FieldBox
              label="২. Student's Name (In English)"
              value={val(data.studentNameEn).toUpperCase()}
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <FieldBox label="৩. জন্ম তারিখ (Date of Birth)" value={formattedDob} mono />
            <FieldBox label="৪. ধর্ম (Religion)" value={val(data.religion)} />
            <FieldBox label="৫. ভর্তিচ্ছু শ্রেণি / ব্যাচ" value={val(data.desiredClass)} />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <FieldBox label="৬. পিতার নাম (Father's Name)" value={val(data.fatherName)} />
            <FieldBox label="৭. মাতার নাম (Mother's Name)" value={val(data.motherName)} />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <FieldBox label="৮. অভিভাবকের নাম" value={val(data.guardianName)} />
            <FieldBox label="সম্পর্ক (Relationship)" value={val(data.guardianRelation)} />
            <FieldBox label="৯. অভিভাবকের মোবাইল" value={val(data.parentMobile)} mono />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div
              className="p-2.5 rounded-xs space-y-1.5"
              style={{ backgroundColor: t.tint, border: `1px solid ${t.border}` }}
            >
              <div className="text-[10px] font-bold" style={{ color: t.accent }}>
                ১০. বর্তমান ঠিকানা (Present Address)
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                <div>গ্রাম/পাড়া: <strong>{val(data.presentVillage) || '............'}</strong></div>
                <div>ডাকঘর: <strong>{val(data.presentPostOffice) || '............'}</strong></div>
                <div>উপজেলা: <strong>{val(data.presentUpazila) || '............'}</strong></div>
                <div>জেলা: <strong>{val(data.presentDistrict) || '............'}</strong></div>
              </div>
            </div>

            <div
              className="p-2.5 rounded-xs space-y-1.5"
              style={{ backgroundColor: t.tint, border: `1px solid ${t.border}` }}
            >
              <div className="text-[10px] font-bold" style={{ color: t.accent }}>
                ১১. স্থায়ী ঠিকানা (Permanent Address)
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                <div>গ্রাম/পাড়া: <strong>{val(data.permanentVillage) || '............'}</strong></div>
                <div>ডাকঘর: <strong>{val(data.permanentPostOffice) || '............'}</strong></div>
                <div>উপজেলা: <strong>{val(data.permanentUpazila) || '............'}</strong></div>
                <div>জেলা: <strong>{val(data.permanentDistrict) || '............'}</strong></div>
              </div>
            </div>
          </div>

          <FieldBox label="১২. পূর্ববর্তী প্রতিষ্ঠানের নাম ও শ্রেণি (যদি থাকে)" value={val(data.previousSchool)} />

          {/* Declaration */}
          <div
            className="p-2.5 rounded-xs text-[10px] text-slate-700 leading-relaxed bg-slate-50"
            style={{ border: `1px dashed ${t.border}` }}
          >
            <strong className="text-slate-900">অঙ্গীকারনামা:</strong> আমি এই মর্মে অঙ্গীকার করছি যে, উপরে প্রদত্ত
            সকল তথ্য সত্য ও নির্ভুল। আমি প্রতিষ্ঠানের সকল নিয়ম-শৃঙ্খলা মেনে চলব।
          </div>
        </section>

        {/* Signatures + Student Slip */}
        <footer className="space-y-3 pt-2">
          <div className="grid grid-cols-3 gap-6 text-[10px] text-center pt-4">
            <div>
              <div className="border-b border-dotted border-slate-500 h-5" />
              <div className="font-semibold text-slate-800 mt-1">শিক্ষার্থীর স্বাক্ষর</div>
            </div>
            <div>
              <div className="border-b border-dotted border-slate-500 h-5" />
              <div className="font-semibold text-slate-800 mt-1">অভিভাবকের স্বাক্ষর</div>
            </div>
            <div>
              <div className="border-b border-dotted border-slate-500 h-5" />
              <div className="font-semibold text-slate-800 mt-1">অধ্যক্ষ / পরিচালকের স্বাক্ষর</div>
            </div>
          </div>

          {/* Tear-off Admission Acknowledge Slip */}
          <div className="pt-2 border-t-2 border-dashed border-slate-400">
            <div
              className="p-2.5 rounded-xs flex items-center justify-between gap-4 text-[10px]"
              style={{ backgroundColor: t.tint, border: `1px solid ${t.border}` }}
            >
              <div>
                <div className="font-bold text-[11px]" style={{ color: t.accent }}>
                  {data.institutionName} — শিক্ষার্থী প্রবেশ/প্রাপ্তি রশিদ (Student Copy)
                </div>
                <div className="text-slate-700 mt-0.5">
                  নাম: <strong>{val(data.studentNameBn) || val(data.studentNameEn) || '....................'}</strong> ·
                  শ্রেণি: <strong>{val(data.desiredClass) || '..........'}</strong> ·
                  রোল: <strong className="font-mono-num">{val(data.studentCopyRoll) || '......'}</strong>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="h-4 border-b border-dotted border-slate-500 w-28" />
                <div className="text-[9px] font-semibold mt-0.5">আদায়কারীর স্বাক্ষর</div>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};
