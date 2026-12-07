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
    <path
      d="M20 88 C8 65, 14 34, 34 20 M100 88 C112 65, 106 34, 86 20"
      fill="none"
      stroke="#16A34A"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path d="M58 56 C40 24, 14 26, 20 52 C24 68, 44 68, 58 60 Z" fill="url(#bf-wing-l)" opacity="0.9" />
    <path d="M62 56 C80 24, 106 26, 100 52 C96 68, 76 68, 62 60 Z" fill="url(#bf-wing-r)" opacity="0.9" />
    <path d="M58 62 C40 66, 26 84, 38 92 C48 98, 56 80, 58 66 Z" fill="#38BDF8" opacity="0.9" />
    <path d="M62 62 C80 66, 94 84, 82 92 C72 98, 64 80, 62 66 Z" fill="#FB7185" opacity="0.9" />
    <polygon points="60,12 88,22 60,32 32,22" fill="#0F172A" />
    <rect x="46" y="29" width="28" height="7" rx="2" fill="#1E293B" />
    <rect x="57" y="42" width="6" height="44" rx="3" fill="#0F172A" />
  </svg>
);

const RoyalShieldEmblem: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <path
      d="M50 8 L86 20 V50 C86 73 68 88 50 94 C32 88 14 73 14 50 V20 Z"
      fill="#1E3A8A"
      stroke="#F59E0B"
      strokeWidth="4"
    />
    <path d="M50 22 L68 38 L50 76 L32 38 Z" fill="#F59E0B" opacity="0.9" />
    <circle cx="50" cy="44" r="10" fill="#FFFFFF" />
  </svg>
);

const IslamicCrestEmblem: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <circle cx="50" cy="50" r="44" fill="#ECFDF5" stroke="#065F46" strokeWidth="4" />
    <circle cx="50" cy="50" r="36" fill="none" stroke="#10B981" strokeWidth="1.5" strokeDasharray="4 3" />
    <path d="M56 26 A22 22 0 1 0 72 64 A17 17 0 1 1 56 26 Z" fill="#065F46" />
    <polygon points="64,34 67,41 74,41 68,45 70,52 64,48 58,52 60,45 54,41 61,41" fill="#D97706" />
  </svg>
);

const TechHexEmblem: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <polygon points="50,6 90,28 90,72 50,94 10,72 10,28" fill="#4338CA" stroke="#A5B4FC" strokeWidth="3" />
    <polygon points="50,20 76,35 76,65 50,80 24,65 24,35" fill="none" stroke="#FFFFFF" strokeWidth="2" />
    <circle cx="50" cy="50" r="10" fill="#FDE047" />
  </svg>
);

const CenterWatermark: React.FC<{ logoDataUrl?: string; fallback: React.ReactNode }> = ({
  logoDataUrl,
  fallback,
}) => (
  <div
    aria-hidden="true"
    className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.08]"
  >
    {logoDataUrl ? (
      <img src={logoDataUrl} alt="" className="w-[300px] h-[300px] object-contain" />
    ) : (
      fallback
    )}
  </div>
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
        data-design="butterfly-classic"
        className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none flex flex-col justify-between ${
          isPrintMode ? '' : 'shadow-xl border border-slate-300'
        }`}
      >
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
            <div className="w-[78px] h-[74px] shrink-0 flex items-center justify-center">
              {data.logoDataUrl ? (
                <img src={data.logoDataUrl} alt={data.institutionName} className="w-full h-full object-contain" />
              ) : (
                <ButterflyEmblem className="w-[74px] h-[74px]" />
              )}
            </div>
            <div className="flex-1 text-center pr-6">
              <h1 className="font-cv-serif text-[32px] font-extrabold tracking-tight leading-none" style={{ color: '#D81B60' }}>
                {data.institutionName || 'Butterfly Study Point'}
              </h1>
              <p className="font-cv-serif text-[14.5px] font-semibold text-slate-800 mt-1">
                {data.institutionAddress || 'Kulshree, Atpara, Netrokona'}
              </p>
            </div>
          </div>
        </div>

        <div className="px-10 flex items-center justify-center -mt-1 mb-2">
          <div className="px-8 py-1.5 rounded-xl bg-gradient-to-b from-[#4FC3F7] to-[#29B6F6] text-white font-cv-serif text-[14px] font-bold tracking-[0.14em] uppercase shadow-xs">
            ADMISSION FORM
          </div>
        </div>

        <div className="relative px-10 flex-1 flex flex-col justify-between pb-4">
          <CenterWatermark logoDataUrl={data.logoDataUrl} fallback={<ButterflyEmblem className="w-[310px] h-[310px]" />} />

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

            <div className="pt-1 space-y-[9px]">
              <div>6. Present Address:</div>
              <div className="pl-10 grid grid-cols-2 gap-x-5 gap-y-[9px]">
                <div className="flex items-center gap-2"><span className="shrink-0">Village/Para:</span><SkyBar value={val(data.presentVillage)} /></div>
                <div className="flex items-center gap-2"><span className="shrink-0">Post Office:</span><SkyBar value={val(data.presentPostOffice)} /></div>
                <div className="flex items-center gap-2"><span className="shrink-0">Upazila:</span><SkyBar value={val(data.presentUpazila)} /></div>
                <div className="flex items-center gap-2"><span className="shrink-0">District:</span><SkyBar value={val(data.presentDistrict)} /></div>
              </div>
            </div>

            <div className="pt-1 space-y-[9px]">
              <div>7. Permanent Address:</div>
              <div className="pl-10 grid grid-cols-2 gap-x-5 gap-y-[9px]">
                <div className="flex items-center gap-2"><span className="shrink-0">Village/Para:</span><SkyBar value={val(data.permanentVillage)} /></div>
                <div className="flex items-center gap-2"><span className="shrink-0">Post Office:</span><SkyBar value={val(data.permanentPostOffice)} /></div>
                <div className="flex items-center gap-2"><span className="shrink-0">Upazila:</span><SkyBar value={val(data.permanentUpazila)} /></div>
                <div className="flex items-center gap-2"><span className="shrink-0">District:</span><SkyBar value={val(data.permanentDistrict)} /></div>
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

          <div className="relative z-10 mt-3 pt-3 border-t-2 border-dashed border-rose-300 space-y-2.5 pb-3">
            <div className="text-center">
              <div className="font-cv-serif text-[23px] font-extrabold leading-none" style={{ color: '#D81B60' }}>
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
                  <span className="flex-1 border-b border-dotted border-slate-700 pb-0.5 px-1 truncate">{val(data.fatherName)}</span>
                </div>
                <div className="col-span-4 flex items-end gap-1.5">
                  <span className="shrink-0">, Class:</span>
                  <span className="flex-1 border-b border-dotted border-slate-700 pb-0.5 px-1 truncate">{val(data.desiredClass)}</span>
                </div>
                <div className="col-span-2 flex items-end gap-1">
                  <span className="shrink-0">, Roll:</span>
                  <span className="flex-1 border-b border-dotted border-slate-700 pb-0.5 px-1 truncate font-mono-num">{val(data.studentCopyRoll)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ========================================================================= */
  /* DESIGN 2: ROYAL BOARD (Vertical Left Ribbon + Diagonal Gold SVG Banner)   */
  /* ========================================================================= */
  if (design === 'royal-board') {
    return (
      <div
        data-testid="admission-document-sheet"
        data-design="royal-board"
        className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none flex ${
          isPrintMode ? '' : 'shadow-xl border border-slate-300'
        }`}
      >
        {/* Left Vertical Royal Spine Graphic */}
        <div className="w-[54px] shrink-0 bg-[#0B162C] text-white flex flex-col items-center justify-between py-6 px-1 relative overflow-hidden">
          <div className="w-9 h-9 rounded-full bg-white p-0.5 flex items-center justify-center overflow-hidden">
            <RoyalShieldEmblem className="w-8 h-8" />
          </div>
          <div
            className="text-[12px] font-extrabold tracking-[0.28em] text-[#F59E0B] uppercase whitespace-nowrap"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            ADMISSION APPLICATION · {data.formSerialNo || '2026'}
          </div>
          <div className="w-6 h-6 rounded-full border-2 border-[#F59E0B]/70 flex items-center justify-center text-[8px] font-bold text-[#F59E0B]">
            ★
          </div>
        </div>

        {/* Main Right Canvas */}
        <div className="flex-1 flex flex-col justify-between p-6 relative">
          <CenterWatermark logoDataUrl={data.logoDataUrl} fallback={<RoyalShieldEmblem className="w-[290px] h-[290px]" />} />

          {/* Diagonal Navy-Gold SVG Top Header */}
          <header className="relative z-10 rounded-md overflow-hidden border border-[#1E3A8A]/25 bg-[#EFF6FF] p-4 flex items-center justify-between gap-4">
            <svg viewBox="0 0 600 120" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
              <polygon points="0,0 440,0 380,120 0,120" fill="#1E3A8A" opacity="0.94" />
              <polygon points="440,0 458,0 398,120 380,120" fill="#F59E0B" />
            </svg>

            <div className="relative z-10 flex items-center gap-3.5 text-white min-w-0 max-w-[74%]">
              <div className="w-14 h-14 rounded-lg bg-white p-1 shrink-0 flex items-center justify-center shadow-sm">
                {data.logoDataUrl ? (
                  <img src={data.logoDataUrl} alt={data.institutionName} className="w-full h-full object-contain" />
                ) : (
                  <RoyalShieldEmblem className="w-11 h-11" />
                )}
              </div>
              <div className="min-w-0">
                <span className="inline-block px-2 py-0.5 rounded-xs bg-[#F59E0B] text-[#0B162C] text-[9px] font-extrabold tracking-widest uppercase">
                  ভর্তি আবেদন ফরম
                </span>
                <h1 className="text-[20px] font-extrabold leading-tight truncate mt-0.5">
                  {data.institutionName || 'প্রতিষ্ঠানের নাম'}
                </h1>
                <p className="text-[10.5px] text-blue-100 truncate">
                  {data.institutionAddress}
                  {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
                </p>
              </div>
            </div>

            <div className="relative z-10 w-[76px] h-[90px] rounded-xs bg-white border-2 border-[#1E3A8A] shrink-0 overflow-hidden flex flex-col items-center justify-center text-center shadow-sm">
              {data.studentPhotoDataUrl ? (
                <img src={data.studentPhotoDataUrl} alt="Student" className="w-full h-full object-cover" />
              ) : (
                <>
                  <span className="text-[8.5px] font-bold text-[#1E3A8A]">পাসপোর্ট</span>
                  <span className="text-[8.5px] font-bold text-[#1E3A8A]">ছবি সংযুক্ত</span>
                </>
              )}
            </div>
          </header>

          {/* Serial Strip */}
          <div className="relative z-10 flex items-center justify-between text-[11px] font-semibold bg-slate-100 px-3 py-1.5 rounded-xs border-l-4 border-[#F59E0B]">
            <span>ফরম নং: <strong className="font-mono-num text-[#1E3A8A]">{data.formSerialNo || '—'}</strong></span>
            <span>ভর্তির তারিখ: <strong className="font-mono-num">{formattedAdmDate || '____/____/______'}</strong></span>
          </div>

          {/* Ruled Fields with Dotted Lines */}
          <section className="relative z-10 space-y-2.5 text-[11.5px] flex-1 py-2">
            {[
              ['১. শিক্ষার্থীর নাম (বাংলায়)', val(data.studentNameBn)],
              ['২. Student Name (In English)', val(data.studentNameEn).toUpperCase()],
            ].map(([lbl, v]) => (
              <div key={lbl} className="flex items-end gap-2">
                <span className="font-bold text-slate-700 w-52 shrink-0">{lbl}:</span>
                <span className="flex-1 border-b border-slate-400 pb-0.5 font-semibold text-slate-900 min-h-[20px]">
                  {v}
                </span>
              </div>
            ))}

            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="bg-slate-50 border border-slate-200 rounded-xs p-2">
                <div className="text-[9px] font-bold text-[#1E3A8A]">৩. জন্ম তারিখ</div>
                <div className="font-mono-num font-bold mt-0.5">{formattedDob || '—'}</div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xs p-2">
                <div className="text-[9px] font-bold text-[#1E3A8A]">৪. ধর্ম (Religion)</div>
                <div className="font-bold mt-0.5">{val(data.religion) || '—'}</div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xs p-2">
                <div className="text-[9px] font-bold text-[#1E3A8A]">৫. ভর্তিচ্ছু শ্রেণি</div>
                <div className="font-bold mt-0.5">{val(data.desiredClass) || '—'}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div className="flex items-end gap-2">
                <span className="font-bold text-slate-700 shrink-0">৬. পিতার নাম:</span>
                <span className="flex-1 border-b border-slate-400 pb-0.5 font-semibold">{val(data.fatherName)}</span>
              </div>
              <div className="flex items-end gap-2">
                <span className="font-bold text-slate-700 shrink-0">৭. মাতার নাম:</span>
                <span className="flex-1 border-b border-slate-400 pb-0.5 font-semibold">{val(data.motherName)}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="flex items-end gap-1.5">
                <span className="font-bold text-slate-700 shrink-0">৮. অভিভাবক:</span>
                <span className="flex-1 border-b border-slate-400 pb-0.5 font-semibold truncate">{val(data.guardianName)}</span>
              </div>
              <div className="flex items-end gap-1.5">
                <span className="font-bold text-slate-700 shrink-0">সম্পর্ক:</span>
                <span className="flex-1 border-b border-slate-400 pb-0.5 font-semibold truncate">{val(data.guardianRelation)}</span>
              </div>
              <div className="flex items-end gap-1.5">
                <span className="font-bold text-slate-700 shrink-0">৯. মোবাইল:</span>
                <span className="flex-1 border-b border-slate-400 pb-0.5 font-mono-num font-semibold truncate">{val(data.parentMobile)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1.5">
              <div className="p-2.5 rounded-xs border border-[#1E3A8A]/25 bg-[#EFF6FF]/60 space-y-1">
                <div className="text-[10px] font-extrabold text-[#1E3A8A]">১০. বর্তমান ঠিকানা</div>
                <div className="text-[10.5px]">গ্রাম: <strong>{val(data.presentVillage) || '.........'}</strong> · ডাক: <strong>{val(data.presentPostOffice) || '.........'}</strong></div>
                <div className="text-[10.5px]">উপজেলা: <strong>{val(data.presentUpazila) || '.........'}</strong> · জেলা: <strong>{val(data.presentDistrict) || '.........'}</strong></div>
              </div>
              <div className="p-2.5 rounded-xs border border-[#1E3A8A]/25 bg-[#EFF6FF]/60 space-y-1">
                <div className="text-[10px] font-extrabold text-[#1E3A8A]">১১. স্থায়ী ঠিকানা</div>
                <div className="text-[10.5px]">গ্রাম: <strong>{val(data.permanentVillage) || '.........'}</strong> · ডাক: <strong>{val(data.permanentPostOffice) || '.........'}</strong></div>
                <div className="text-[10.5px]">উপজেলা: <strong>{val(data.permanentUpazila) || '.........'}</strong> · জেলা: <strong>{val(data.permanentDistrict) || '.........'}</strong></div>
              </div>
            </div>

            <div className="flex items-end gap-2 pt-1">
              <span className="font-bold text-slate-700 shrink-0">১২. পূর্ববর্তী প্রতিষ্ঠান (যদি থাকে):</span>
              <span className="flex-1 border-b border-slate-400 pb-0.5 font-semibold">{val(data.previousSchool)}</span>
            </div>

            <div className="p-2.5 rounded-xs bg-amber-50/70 border border-amber-300 text-[10px] text-slate-700">
              <strong className="text-slate-900">অঙ্গীকারনামা:</strong> উপরে প্রদত্ত সকল তথ্য সঠিক ও নির্ভুল। ভর্তির পর প্রতিষ্ঠানের সকল শৃঙ্খলা ও নিয়মকানুন মেনে চলতে বাধ্য থাকব।
            </div>
          </section>

          {/* Footer + Perforated Slip */}
          <footer className="relative z-10 space-y-3">
            <div className="grid grid-cols-3 gap-6 text-[10px] text-center pt-4">
              <div><div className="border-b border-slate-500 h-5" /><div className="font-bold mt-1">শিক্ষার্থীর স্বাক্ষর</div></div>
              <div><div className="border-b border-slate-500 h-5" /><div className="font-bold mt-1">অভিভাবকের স্বাক্ষর</div></div>
              <div><div className="border-b border-slate-500 h-5" /><div className="font-bold mt-1">অধ্যক্ষ / পরিচালকের স্বাক্ষর</div></div>
            </div>

            <div className="pt-2 border-t-2 border-dashed border-[#1E3A8A]/40">
              <div className="p-2.5 rounded-xs bg-[#0B162C] text-white flex items-center justify-between text-[10px]">
                <div>
                  <div className="font-bold text-[#F59E0B]">{data.institutionName} · STUDENT ACKNOWLEDGE SLIP</div>
                  <div className="mt-0.5 text-slate-200">
                    নাম: <strong>{val(data.studentNameBn) || val(data.studentNameEn) || '................'}</strong> · শ্রেণি: <strong>{val(data.desiredClass) || '......'}</strong> · রোল: <strong className="font-mono-num">{val(data.studentCopyRoll) || '....'}</strong>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="h-4 border-b border-slate-400 w-24" />
                  <div className="text-[8.5px] text-slate-300 mt-0.5">আদায়কারীর স্বাক্ষর</div>
                </div>
              </div>
            </div>
          </footer>
        </div>
      </div>
    );
  }

  /* ========================================================================= */
  /* DESIGN 3: MODERN SCHOOL (Layered Teal Wave + Pill Sections + Minimal UI)  */
  /* ========================================================================= */
  if (design === 'modern-school') {
    return (
      <div
        data-testid="admission-document-sheet"
        data-design="modern-school"
        className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none flex flex-col justify-between ${
          isPrintMode ? '' : 'shadow-xl border border-slate-300'
        }`}
      >
        {/* Top Layered Teal Geometric Wave Banner */}
        <div className="relative overflow-hidden px-8 pt-6 pb-8">
          <svg viewBox="0 0 800 150" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
            <defs>
              <linearGradient id="teal-modern" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0F766E" />
                <stop offset="100%" stopColor="#06B6D4" />
              </linearGradient>
            </defs>
            <path d="M0,0 L800,0 L800,115 C640,145 480,95 260,130 C130,148 45,120 0,128 Z" fill="url(#teal-modern)" />
            <circle cx="720" cy="30" r="62" fill="#FFFFFF" opacity="0.1" />
            <circle cx="660" cy="95" r="38" fill="#FFFFFF" opacity="0.08" />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-4 text-white">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-[70px] h-[70px] rounded-full bg-white p-1.5 shadow-md shrink-0 flex items-center justify-center overflow-hidden">
                {data.logoDataUrl ? (
                  <img src={data.logoDataUrl} alt={data.institutionName} className="w-full h-full object-contain" />
                ) : (
                  <ButterflyEmblem className="w-12 h-12" />
                )}
              </div>
              <div className="min-w-0">
                <h1 className="text-[24px] font-extrabold tracking-tight truncate">{data.institutionName || 'প্রতিষ্ঠানের নাম'}</h1>
                <p className="text-[11px] text-teal-50 truncate">
                  {data.institutionAddress}
                  {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
                </p>
                <div className="mt-1.5 inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-white/20 text-[10px] font-bold tracking-wider uppercase">
                  <span>STUDENT ENROLMENT FORM</span>
                  <span>·</span>
                  <span className="font-mono-num">{data.formSerialNo}</span>
                </div>
              </div>
            </div>

            <div className="w-[74px] h-[88px] rounded-lg bg-white text-teal-800 border-2 border-teal-100 shadow-md shrink-0 overflow-hidden flex flex-col items-center justify-center text-center">
              {data.studentPhotoDataUrl ? (
                <img src={data.studentPhotoDataUrl} alt="Student" className="w-full h-full object-cover" />
              ) : (
                <span className="text-[9px] font-bold leading-tight">পাসপোর্ট<br />ছবি</span>
              )}
            </div>
          </div>
        </div>

        {/* Floating Section Cards with Centered Watermark */}
        <div className="relative flex-1 px-8 pb-6 flex flex-col justify-between">
          <CenterWatermark logoDataUrl={data.logoDataUrl} fallback={<ButterflyEmblem className="w-[290px] h-[290px]" />} />

          <div className="relative z-10 space-y-3">
            {/* Section 01 */}
            <div className="rounded-xl border border-teal-200 bg-teal-50/25 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="px-3 py-0.5 rounded-full bg-[#0F766E] text-white text-[10px] font-bold">
                  ০১ · শিক্ষার্থীর ব্যক্তিগত তথ্য
                </span>
                <span className="text-[10px] font-semibold text-teal-800 font-mono-num">
                  তারিখ: {formattedAdmDate || '—'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[11.5px]">
                <div className="border-b border-dotted border-teal-400 pb-1">
                  <span className="text-[9.5px] text-teal-700 block font-bold">শিক্ষার্থীর নাম (বাংলায়)</span>
                  <span className="font-semibold text-slate-900">{val(data.studentNameBn) || '\u00A0'}</span>
                </div>
                <div className="border-b border-dotted border-teal-400 pb-1">
                  <span className="text-[9.5px] text-teal-700 block font-bold">Name (English Capital)</span>
                  <span className="font-semibold text-slate-900">{val(data.studentNameEn).toUpperCase() || '\u00A0'}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-[11.5px]">
                <div className="border-b border-dotted border-teal-400 pb-1">
                  <span className="text-[9.5px] text-teal-700 block font-bold">জন্ম তারিখ</span>
                  <span className="font-mono-num font-semibold">{formattedDob || '\u00A0'}</span>
                </div>
                <div className="border-b border-dotted border-teal-400 pb-1">
                  <span className="text-[9.5px] text-teal-700 block font-bold">ধর্ম (Religion)</span>
                  <span className="font-semibold">{val(data.religion) || '\u00A0'}</span>
                </div>
                <div className="border-b border-dotted border-teal-400 pb-1">
                  <span className="text-[9.5px] text-teal-700 block font-bold">ভর্তিচ্ছু শ্রেণি</span>
                  <span className="font-semibold">{val(data.desiredClass) || '\u00A0'}</span>
                </div>
              </div>
            </div>

            {/* Section 02 */}
            <div className="rounded-xl border border-teal-200 bg-white/90 p-3.5 space-y-2.5">
              <span className="inline-block px-3 py-0.5 rounded-full bg-[#0F766E] text-white text-[10px] font-bold">
                ০২ · পিতা-মাতা ও অভিভাবকের বিবরণ
              </span>
              <div className="grid grid-cols-2 gap-3 text-[11.5px]">
                <div className="border-b border-dotted border-teal-400 pb-1">
                  <span className="text-[9.5px] text-teal-700 block font-bold">পিতার নাম (Father&apos;s Name)</span>
                  <span className="font-semibold">{val(data.fatherName) || '\u00A0'}</span>
                </div>
                <div className="border-b border-dotted border-teal-400 pb-1">
                  <span className="text-[9.5px] text-teal-700 block font-bold">মাতার নাম (Mother&apos;s Name)</span>
                  <span className="font-semibold">{val(data.motherName) || '\u00A0'}</span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 text-[11.5px]">
                <div className="border-b border-dotted border-teal-400 pb-1">
                  <span className="text-[9.5px] text-teal-700 block font-bold">বর্তমান অভিভাবক</span>
                  <span className="font-semibold">{val(data.guardianName) || '\u00A0'}</span>
                </div>
                <div className="border-b border-dotted border-teal-400 pb-1">
                  <span className="text-[9.5px] text-teal-700 block font-bold">সম্পর্ক</span>
                  <span className="font-semibold">{val(data.guardianRelation) || '\u00A0'}</span>
                </div>
                <div className="border-b border-dotted border-teal-400 pb-1">
                  <span className="text-[9.5px] text-teal-700 block font-bold">মোবাইল নম্বর</span>
                  <span className="font-mono-num font-semibold">{val(data.parentMobile) || '\u00A0'}</span>
                </div>
              </div>
            </div>

            {/* Section 03 */}
            <div className="rounded-xl border border-teal-200 bg-teal-50/25 p-3.5 space-y-2">
              <span className="inline-block px-3 py-0.5 rounded-full bg-[#0F766E] text-white text-[10px] font-bold">
                ০৩ · ঠিকানা ও পূর্ববর্তী তথ্য
              </span>
              <div className="grid grid-cols-2 gap-3 text-[10.5px]">
                <div className="bg-white rounded-lg p-2.5 border border-teal-100">
                  <div className="font-bold text-teal-800 mb-1">বর্তমান ঠিকানা</div>
                  <div>গ্রাম: <strong>{val(data.presentVillage) || '........'}</strong> · ডাক: <strong>{val(data.presentPostOffice) || '........'}</strong></div>
                  <div>উপজেলা: <strong>{val(data.presentUpazila) || '........'}</strong> · জেলা: <strong>{val(data.presentDistrict) || '........'}</strong></div>
                </div>
                <div className="bg-white rounded-lg p-2.5 border border-teal-100">
                  <div className="font-bold text-teal-800 mb-1">স্থায়ী ঠিকানা</div>
                  <div>গ্রাম: <strong>{val(data.permanentVillage) || '........'}</strong> · ডাক: <strong>{val(data.permanentPostOffice) || '........'}</strong></div>
                  <div>উপজেলা: <strong>{val(data.permanentUpazila) || '........'}</strong> · জেলা: <strong>{val(data.permanentDistrict) || '........'}</strong></div>
                </div>
              </div>
              <div className="text-[11px] pt-1">
                পূর্ববর্তী বিদ্যালয় / প্রতিষ্ঠান: <strong>{val(data.previousSchool) || '....................................................................................'}</strong>
              </div>
            </div>
          </div>

          <footer className="relative z-10 space-y-3">
            <div className="grid grid-cols-3 gap-6 text-[10px] text-center pt-3">
              <div><div className="border-b border-dotted border-teal-600 h-5" /><div className="font-semibold text-teal-900 mt-1">শিক্ষার্থীর স্বাক্ষর</div></div>
              <div><div className="border-b border-dotted border-teal-600 h-5" /><div className="font-semibold text-teal-900 mt-1">অভিভাবকের স্বাক্ষর</div></div>
              <div><div className="border-b border-dotted border-teal-600 h-5" /><div className="font-semibold text-teal-900 mt-1">প্রতিষ্ঠান প্রধান</div></div>
            </div>

            <div className="border-t-2 border-dashed border-teal-400 pt-2.5 flex items-center justify-between rounded-b-lg bg-[#F0FDFA] px-4 py-2.5 text-[10.5px]">
              <div>
                <div className="font-extrabold text-[#0F766E]">STUDENT ENTRY PASS · {data.institutionName}</div>
                <div className="text-slate-700 mt-0.5">
                  Name: <strong>{val(data.studentNameEn) || val(data.studentNameBn) || '..................'}</strong> · Class: <strong>{val(data.desiredClass) || '......'}</strong> · Roll: <strong className="font-mono-num">{val(data.studentCopyRoll) || '....'}</strong>
                </div>
              </div>
              <div className="px-3 py-1 rounded-full bg-[#0F766E] text-white text-[9px] font-bold">OFFICE SEAL</div>
            </div>
          </footer>
        </div>
      </div>
    );
  }

  /* ========================================================================= */
  /* DESIGN 4: MADRASAH HERITAGE (Ornate Corner Filigree + Tabular Ledger)     */
  /* ========================================================================= */
  if (design === 'madrasah-heritage') {
    return (
      <div
        data-testid="admission-document-sheet"
        data-design="madrasah-heritage"
        className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none ${
          isPrintMode ? '' : 'shadow-xl border border-slate-300'
        }`}
        style={{ padding: '8mm' }}
      >
        <div className="w-full h-full border-4 border-double border-[#065F46] p-4 flex flex-col justify-between relative">
          {/* Ornate Emerald Corner Brackets SVG */}
          <svg viewBox="0 0 40 40" className="w-8 h-8 absolute top-1.5 left-1.5 text-[#065F46]" aria-hidden="true">
            <path d="M2 38 V6 C2 3 3 2 6 2 H38 M8 26 V10 H26" fill="none" stroke="currentColor" strokeWidth="2.5" />
          </svg>
          <svg viewBox="0 0 40 40" className="w-8 h-8 absolute top-1.5 right-1.5 text-[#065F46]" style={{ transform: 'scaleX(-1)' }} aria-hidden="true">
            <path d="M2 38 V6 C2 3 3 2 6 2 H38 M8 26 V10 H26" fill="none" stroke="currentColor" strokeWidth="2.5" />
          </svg>

          <CenterWatermark logoDataUrl={data.logoDataUrl} fallback={<IslamicCrestEmblem className="w-[300px] h-[300px]" />} />

          {/* Header with Bismillah Arch & Top-Left Crest */}
          <header className="relative z-10 text-center space-y-1.5 pb-2 border-b-2 border-[#065F46]">
            <div className="inline-block px-5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#10B981] text-[10.5px] font-bold text-[#065F46]">
              বিসমিল্লাহির রাহমানির রাহিম
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="w-16 h-16 rounded-full border-2 border-[#065F46] p-1 bg-white shrink-0 flex items-center justify-center overflow-hidden">
                {data.logoDataUrl ? (
                  <img src={data.logoDataUrl} alt={data.institutionName} className="w-full h-full object-contain" />
                ) : (
                  <IslamicCrestEmblem className="w-13 h-13" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="font-cv-serif text-[23px] font-extrabold text-[#064E3B] truncate">
                  {data.institutionName || 'মাদ্রাসা / প্রতিষ্ঠানের নাম'}
                </h1>
                <p className="text-[11px] font-medium text-slate-700 truncate">
                  {data.institutionAddress} {data.institutionPhone ? `· ফোন: ${data.institutionPhone}` : ''}
                </p>
                <div className="mt-1 inline-block px-4 py-0.5 bg-[#064E3B] text-white text-[11px] font-bold tracking-wider rounded-xs">
                  ভর্তি আবেদন ফরম · নং: <span className="font-mono-num">{data.formSerialNo}</span>
                </div>
              </div>
              <div className="w-[68px] h-[80px] border-2 border-[#065F46] bg-[#ECFDF5] shrink-0 flex items-center justify-center overflow-hidden text-center">
                {data.studentPhotoDataUrl ? (
                  <img src={data.studentPhotoDataUrl} alt="Student" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[8.5px] font-bold text-[#065F46]">শিক্ষার্থীর<br />ছবি</span>
                )}
              </div>
            </div>
          </header>

          {/* Traditional Ruled Tabular Ledger */}
          <div className="relative z-10 flex-1 py-2 flex flex-col justify-between">
            <table className="w-full border-collapse text-[11px]">
              <tbody>
                {[
                  ['১. শিক্ষার্থীর নাম (বাংলায়)', val(data.studentNameBn), 'ভর্তির তারিখ', formattedAdmDate || '—'],
                  ['২. নাম (ইংরেজি বড় অক্ষরে)', val(data.studentNameEn).toUpperCase(), 'ভর্তিচ্ছু শ্রেণি', val(data.desiredClass)],
                  ['৩. জন্ম তারিখ', formattedDob, 'ধর্ম', val(data.religion)],
                  ['৪. পিতার নাম', val(data.fatherName), 'মাতার নাম', val(data.motherName)],
                  ['৫. বর্তমান অভিভাবকের নাম', val(data.guardianName), 'সম্পর্ক', val(data.guardianRelation)],
                  ['৬. অভিভাবকের মোবাইল', val(data.parentMobile), 'পূর্ববর্তী প্রতিষ্ঠান', val(data.previousSchool)],
                ].map(([l1, v1, l2, v2], idx) => (
                  <tr key={idx}>
                    <td className="border border-[#065F46]/45 bg-[#ECFDF5]/60 px-2.5 py-2 font-bold text-[#064E3B] w-[24%]">{l1}</td>
                    <td className="border border-[#065F46]/45 px-2.5 py-2 font-semibold w-[28%]">{v1}</td>
                    <td className="border border-[#065F46]/45 bg-[#ECFDF5]/60 px-2.5 py-2 font-bold text-[#064E3B] w-[18%]">{l2}</td>
                    <td className="border border-[#065F46]/45 px-2.5 py-2 font-semibold w-[30%]">{v2}</td>
                  </tr>
                ))}
                <tr>
                  <td className="border border-[#065F46]/45 bg-[#ECFDF5]/60 px-2.5 py-2 font-bold text-[#064E3B]">৭. বর্তমান ঠিকানা</td>
                  <td colSpan={3} className="border border-[#065F46]/45 px-2.5 py-2">
                    গ্রাম/পাড়া: <strong>{val(data.presentVillage) || '.........'}</strong> · ডাকঘর: <strong>{val(data.presentPostOffice) || '.........'}</strong> · উপজেলা: <strong>{val(data.presentUpazila) || '.........'}</strong> · জেলা: <strong>{val(data.presentDistrict) || '.........'}</strong>
                  </td>
                </tr>
                <tr>
                  <td className="border border-[#065F46]/45 bg-[#ECFDF5]/60 px-2.5 py-2 font-bold text-[#064E3B]">৮. স্থায়ী ঠিকানা</td>
                  <td colSpan={3} className="border border-[#065F46]/45 px-2.5 py-2">
                    গ্রাম/পাড়া: <strong>{val(data.permanentVillage) || '.........'}</strong> · ডাকঘর: <strong>{val(data.permanentPostOffice) || '.........'}</strong> · উপজেলা: <strong>{val(data.permanentUpazila) || '.........'}</strong> · জেলা: <strong>{val(data.permanentDistrict) || '.........'}</strong>
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="p-2.5 border border-dashed border-[#065F46] bg-[#ECFDF5]/40 text-[10px] leading-relaxed">
              <strong>অঙ্গীকারনামা:</strong> আমি সজ্ঞানে অঙ্গীকার করছি যে, উপরে বর্ণিত সকল তথ্য সত্য এবং আমি প্রতিষ্ঠানের ধর্মীয় ও প্রাতিষ্ঠানিক আদব-কায়দা ও নিয়ম-শৃঙ্খলা মেনে চলতে বাধ্য থাকব।
            </div>
          </div>

          <footer className="relative z-10 space-y-2.5">
            <div className="grid grid-cols-3 gap-6 text-center text-[10px] pt-3">
              <div><div className="border-b border-dotted border-[#065F46] h-5" /><div className="font-bold text-[#064E3B] mt-1">শিক্ষার্থীর স্বাক্ষর</div></div>
              <div><div className="border-b border-dotted border-[#065F46] h-5" /><div className="font-bold text-[#064E3B] mt-1">অভিভাবকের স্বাক্ষর</div></div>
              <div><div className="border-b border-dotted border-[#065F46] h-5" /><div className="font-bold text-[#064E3B] mt-1">মুহতামিম / অধ্যক্ষের স্বাক্ষর</div></div>
            </div>

            <div className="border-t-2 border-dashed border-[#065F46] pt-2 flex items-center justify-between text-[10px] bg-[#ECFDF5] px-3 py-2">
              <div>
                <div className="font-extrabold text-[#064E3B]">{data.institutionName} · শিক্ষার্থী প্রাপ্তি রশিদ</div>
                <div>নাম: <strong>{val(data.studentNameBn) || val(data.studentNameEn) || '................'}</strong> · শ্রেণি: <strong>{val(data.desiredClass) || '......'}</strong> · রোল: <strong className="font-mono-num">{val(data.studentCopyRoll) || '....'}</strong></div>
              </div>
              <div className="w-12 h-12 rounded-full border border-dashed border-[#065F46] flex items-center justify-center text-[8px] font-bold text-[#065F46] text-center">অফিস<br />সিল</div>
            </div>
          </footer>
        </div>
      </div>
    );
  }

  /* ========================================================================= */
  /* DESIGN 5: COACHING COMPACT (Polygon Indigo Header + Class Chips + ID Card)*/
  /* ========================================================================= */
  const classOptions = ['Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'];
  return (
    <div
      data-testid="admission-document-sheet"
      data-design="coaching-compact"
      className={`a4-sheet-exact print-page relative bg-white text-slate-900 select-none flex flex-col justify-between ${
        isPrintMode ? '' : 'shadow-xl border border-slate-300'
      }`}
      style={{ padding: '8mm' }}
    >
      {/* Polygon Indigo Graphic Banner */}
      <header className="relative rounded-xl overflow-hidden bg-[#312E81] text-white p-4 flex items-center justify-between gap-4">
        <svg viewBox="0 0 700 120" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
          <polygon points="0,0 520,0 440,120 0,120" fill="#4338CA" />
          <polygon points="520,0 560,0 480,120 440,120" fill="#FACC15" opacity="0.85" />
        </svg>

        <div className="relative z-10 flex items-center gap-3.5 min-w-0">
          <div className="w-14 h-14 rounded-xl bg-white p-1 shrink-0 flex items-center justify-center overflow-hidden shadow-sm">
            {data.logoDataUrl ? (
              <img src={data.logoDataUrl} alt={data.institutionName} className="w-full h-full object-contain" />
            ) : (
              <TechHexEmblem className="w-11 h-11" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-[9.5px] font-bold tracking-[0.2em] text-amber-300 uppercase">
              COACHING &amp; ACADEMIC ADMISSION
            </div>
            <h1 className="text-[22px] font-extrabold leading-tight truncate">{data.institutionName || 'প্রতিষ্ঠানের নাম'}</h1>
            <p className="text-[11px] text-indigo-100 truncate">
              {data.institutionAddress}
              {data.institutionPhone ? ` · মোবাইল: ${data.institutionPhone}` : ''}
            </p>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2.5 shrink-0">
          <div className="text-right text-[10px]">
            <div className="px-2.5 py-0.5 rounded-md bg-amber-300 text-indigo-950 font-extrabold font-mono-num">
              {data.formSerialNo || 'ADM-001'}
            </div>
            <div className="mt-1 text-indigo-100 font-mono-num">{formattedAdmDate || '2026'}</div>
          </div>
          <div className="w-[68px] h-[80px] rounded-lg bg-white text-indigo-900 overflow-hidden flex items-center justify-center text-center border-2 border-amber-300">
            {data.studentPhotoDataUrl ? (
              <img src={data.studentPhotoDataUrl} alt="Student" className="w-full h-full object-cover" />
            ) : (
              <span className="text-[8.5px] font-bold leading-tight">ছবি</span>
            )}
          </div>
        </div>
      </header>

      {/* Main Bento Cards with Centered Watermark */}
      <div className="relative flex-1 py-3 flex flex-col justify-between">
        <CenterWatermark logoDataUrl={data.logoDataUrl} fallback={<TechHexEmblem className="w-[290px] h-[290px]" />} />

        <div className="relative z-10 space-y-2.5">
          {/* Course / Class Matrix */}
          <div className="p-2.5 rounded-lg bg-indigo-50/70 border border-indigo-200 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
            <span className="font-extrabold text-[#312E81]">ভর্তিচ্ছু ব্যাচ / শ্রেণি নির্বাচন:</span>
            <div className="flex flex-wrap items-center gap-2">
              {classOptions.map((cls) => {
                const active = val(data.desiredClass).toLowerCase() === cls.toLowerCase();
                return (
                  <span key={cls} className="inline-flex items-center gap-1 font-semibold text-slate-800">
                    <span className={`w-3.5 h-3.5 rounded-xs border flex items-center justify-center text-[8px] ${active ? 'bg-[#4338CA] border-[#4338CA] text-white' : 'bg-white border-indigo-400'}`}>
                      {active ? '✓' : ''}
                    </span>
                    {cls}
                  </span>
                );
              })}
              {val(data.desiredClass) && (
                <span className="px-2 py-0.5 rounded-xs bg-[#4338CA] text-white text-[9.5px] font-bold">
                  {val(data.desiredClass)}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-indigo-200 bg-white/95 p-2.5">
              <div className="text-[9px] font-bold text-[#4338CA]">শিক্ষার্থীর নাম (বাংলায়)</div>
              <div className="text-[12px] font-bold mt-0.5">{val(data.studentNameBn) || '\u00A0'}</div>
            </div>
            <div className="rounded-lg border border-indigo-200 bg-white/95 p-2.5">
              <div className="text-[9px] font-bold text-[#4338CA]">Student Name (ENGLISH CAPITAL)</div>
              <div className="text-[12px] font-bold mt-0.5">{val(data.studentNameEn).toUpperCase() || '\u00A0'}</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-lg border border-indigo-200 bg-white/95 p-2.5">
              <div className="text-[9px] font-bold text-[#4338CA]">জন্ম তারিখ</div>
              <div className="text-[11.5px] font-mono-num font-bold mt-0.5">{formattedDob || '\u00A0'}</div>
            </div>
            <div className="rounded-lg border border-indigo-200 bg-white/95 p-2.5">
              <div className="text-[9px] font-bold text-[#4338CA]">ধর্ম</div>
              <div className="text-[11.5px] font-bold mt-0.5">{val(data.religion) || '\u00A0'}</div>
            </div>
            <div className="rounded-lg border border-indigo-200 bg-white/95 p-2.5">
              <div className="text-[9px] font-bold text-[#4338CA]">অভিভাবকের মোবাইল</div>
              <div className="text-[11.5px] font-mono-num font-bold mt-0.5">{val(data.parentMobile) || '\u00A0'}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-indigo-200 bg-white/95 p-2.5">
              <div className="text-[9px] font-bold text-[#4338CA]">পিতার নাম</div>
              <div className="text-[11.5px] font-bold mt-0.5">{val(data.fatherName) || '\u00A0'}</div>
            </div>
            <div className="rounded-lg border border-indigo-200 bg-white/95 p-2.5">
              <div className="text-[9px] font-bold text-[#4338CA]">মাতার নাম</div>
              <div className="text-[11.5px] font-bold mt-0.5">{val(data.motherName) || '\u00A0'}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-[10.5px]">
            <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-2.5 space-y-1">
              <div className="font-extrabold text-[#312E81]">বর্তমান ঠিকানা</div>
              <div>গ্রাম: <strong>{val(data.presentVillage) || '.......'}</strong> · ডাক: <strong>{val(data.presentPostOffice) || '.......'}</strong></div>
              <div>উপজেলা: <strong>{val(data.presentUpazila) || '.......'}</strong> · জেলা: <strong>{val(data.presentDistrict) || '.......'}</strong></div>
            </div>
            <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-2.5 space-y-1">
              <div className="font-extrabold text-[#312E81]">স্থায়ী ঠিকানা</div>
              <div>গ্রাম: <strong>{val(data.permanentVillage) || '.......'}</strong> · ডাক: <strong>{val(data.permanentPostOffice) || '.......'}</strong></div>
              <div>উপজেলা: <strong>{val(data.permanentUpazila) || '.......'}</strong> · জেলা: <strong>{val(data.permanentDistrict) || '.......'}</strong></div>
            </div>
          </div>
        </div>

        {/* Signatures */}
        <div className="relative z-10 grid grid-cols-3 gap-6 text-center text-[10px] pt-3">
          <div><div className="border-b border-dotted border-slate-500 h-4" /><div className="font-bold mt-1">শিক্ষার্থীর স্বাক্ষর</div></div>
          <div><div className="border-b border-dotted border-slate-500 h-4" /><div className="font-bold mt-1">অভিভাবকের স্বাক্ষর</div></div>
          <div><div className="border-b border-dotted border-slate-500 h-4" /><div className="font-bold mt-1">পরিচালক / অধ্যক্ষ</div></div>
        </div>
      </div>

      {/* Cut-out Student ID Card / Admit Card */}
      <div className="border-t-2 border-dashed border-indigo-400 pt-3">
        <div className="rounded-xl border-2 border-[#4338CA] overflow-hidden flex items-stretch bg-gradient-to-r from-[#EEF2FF] to-white">
          <div className="w-24 bg-[#312E81] text-white p-2.5 flex flex-col items-center justify-center text-center shrink-0">
            <div className="w-10 h-10 rounded-md bg-white p-0.5 flex items-center justify-center overflow-hidden">
              {data.logoDataUrl ? (
                <img src={data.logoDataUrl} alt="" className="w-full h-full object-contain" />
              ) : (
                <TechHexEmblem className="w-8 h-8" />
              )}
            </div>
            <div className="text-[8px] font-extrabold text-amber-300 mt-1 uppercase tracking-wider">STUDENT ID</div>
          </div>
          <div className="flex-1 p-3 flex items-center justify-between gap-3 text-[10.5px]">
            <div className="space-y-0.5">
              <div className="font-extrabold text-[#312E81] text-[12px]">{data.institutionName}</div>
              <div>Student: <strong>{val(data.studentNameEn) || val(data.studentNameBn) || '.......................'}</strong></div>
              <div>Father: <strong>{val(data.fatherName) || '.................'}</strong> · Class: <strong>{val(data.desiredClass) || '......'}</strong> · Roll: <strong className="font-mono-num">{val(data.studentCopyRoll) || '....'}</strong></div>
            </div>
            <div className="text-right shrink-0 flex flex-col items-end">
              {/* Graphic Barcode */}
              <div className="flex items-end gap-[1.5px] h-7 px-1" aria-hidden="true">
                {[3,1,2,4,1,2,3,1,4,2,1,3,2,1,4,2,3].map((w, i) => (
                  <span key={i} className="bg-slate-900 h-full inline-block" style={{ width: `${w}px` }} />
                ))}
              </div>
              <div className="text-[8.5px] font-mono-num text-slate-600 mt-0.5">{data.formSerialNo}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
