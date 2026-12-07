export type ActiveWorkspace = 'voucher' | 'cv-1page' | 'cv-2page' | 'omr' | 'archive';

export type UserAccountStatus = 'active' | 'suspended' | 'pending';

export interface UserAccountProfile {
  uid: string;
  fullName: string;
  shopName: string;
  photoUrl: string;
  mobile: string;
  address: string;
  email: string;
  role: 'user';
  status: UserAccountStatus;
  voucherCount: number;
  cvCount: number;
  adminNote: string;
  createdAt?: string;
  updatedAt?: string;
  authSource?: 'firebase' | 'local';
}

export type VoucherLayoutMode = 'dual' | 'single';
export type VoucherTheme = 'executive' | 'classic' | 'minimal';
export type PaymentMethod = 'নগদ (Cash)' | 'বিকাশ (bKash)' | 'নগদ (Nagad)' | 'রকেট (Rocket)' | 'ব্যাংক (Bank)';

export interface VoucherItem {
  id: string;
  name: string;
  qty: number;
  unitPrice: number;
  total: number;
}

export interface ShopProfile {
  name: string;
  englishName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  footerNote: string;
}

export interface PremiumVoucher {
  id: string;
  voucherNo: string;
  date: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  paymentMethod: PaymentMethod;
  items: VoucherItem[];
  subtotal: number;
  discount: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  note: string;
  layoutMode: VoucherLayoutMode;
  theme: VoucherTheme;
  createdAt: string;
}

export interface ServicePreset {
  id: string;
  name: string;
  defaultPrice: number;
}

/* ---------- CV Studio Types ---------- */

export type CvPageMode = '1-page' | '2-page';
export type CvVisualTheme =
  | 'executive-royal'
  | 'designer-sidebar'
  | 'editorial-luxe'
  | 'emerald-prestige'
  | 'classic-formal'
  | 'modern-minimal';
export type CvEducationStyle = 'colon-list' | 'table';

export interface CvEducationEntry {
  id: string;
  examTitle: string;
  institution: string;
  subject: string;
  board: string;
  result: string;
  passingYear: string;
}

export interface CvLanguageSkill {
  id: string;
  label: string;
  proficiency: string;
}

export interface CvData {
  id: string;
  savedAt?: string;
  pageMode: CvPageMode;
  theme: CvVisualTheme;
  educationStyle: CvEducationStyle;
  showPhoto: boolean;
  photoDataUrl: string;

  // Mailing Address
  mailingCareOf: string;
  mailingVillage: string;
  mailingPostOffice: string;
  mailingUpazila: string;
  mailingDistrict: string;
  mailingMobile: string;
  mailingEmail: string;

  // Header & Objective
  fullName: string;
  careerObjective: string;

  // Personal Profile
  fatherName: string;
  motherName: string;
  dateOfBirth: string;
  permanentAddress: string;
  presentAddress: string;
  homeDistrict: string;
  nationality: string;
  religion: string;
  maritalStatus: string;
  height: string;
  weight: string;
  nidNumber: string;
  bloodGroup: string;

  // Education
  educations: CvEducationEntry[];

  // Languages
  languages: CvLanguageSkill[];

  // Experience & Skills
  experiences: string[];
  computerSkills: string[];
  hobbies: string[];

  // Declaration & Signature
  declaration: string;
  dateText: string;
  signatureDataUrl: string;
  signatureScale?: number;
}

/* ---------- OMR Sheet Types ---------- */

export type OmrOptionCount = 4 | 5;
export type OmrLanguageMode = 'en' | 'bn';
export type OmrColorTheme = 'scanner-pink' | 'classic-black' | 'royal-navy' | 'emerald-green';
export type OmrPageMode = 'both' | 'page1' | 'page2';

export interface OmrSheetConfig {
  id: string;
  savedAt?: string;
  pageMode?: OmrPageMode;
  institutionName: string;
  institutionSubtitle: string;
  eiinOrCode: string;
  logoDataUrl: string;
  showLogo: boolean;
  examTitle: string;
  examYear?: string;
  page1Subtitle?: string;
  subjectName: string;
  className: string;
  examDate: string;
  durationText: string;
  fullMarks: string;
  language: OmrLanguageMode;
  colorTheme: OmrColorTheme;
  questionCount: number;
  optionCount: OmrOptionCount;
  rollDigits: number;
  includeRegNo: boolean;
  regDigits: number;
  includeSubjectCode: boolean;
  includeSetCode: boolean;
  setCodeCount: number;
  showTimingMarks: boolean;
  showInstructions: boolean;
  instructionsText: string;
  warningBannerText?: string;
  lithoCode?: string;
  page2ExamTypes?: string[];
  includeExtraSheetsBox?: boolean;
  showPage2MarksGrid?: boolean;
  footerLeftLabel: string;
  footerRightLabel: string;
}
