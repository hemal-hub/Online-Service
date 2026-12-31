export type ActiveWorkspace =
  | 'dashboard'
  | 'daily-income'
  | 'due-ledger'
  | 'pos'
  | 'customers'
  | 'inventory'
  | 'digital-tools'
  | 'reports'
  | 'voucher'
  | 'cv-1page'
  | 'cv-2page'
  | 'institutional'
  | 'date-maker'
  | 'poster-maker'
  | 'result-sheet'
  | 'madrasa-work'
  | 'prompts'
  | 'chat-admin'
  | 'archive';

export type ThemeMode = 'light' | 'dark';

export type ChatSenderRole = 'user' | 'admin';
export type NoticePriority = 'normal' | 'important';

export interface AdminProfileConfig {
  id: 'adminProfile';
  displayName: string;
  designation: string;
  photoUrl: string;
  updatedAt?: string;
}

export interface NoticeItem {
  id: string;
  title: string;
  body: string;
  imageUrl: string;
  attachmentUrl: string;
  priority: NoticePriority;
  isPublished: boolean;
  authorName: string;
  authorPhotoUrl: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SiteBannerConfig {
  id: 'banner';
  badgeText: string;
  headline: string;
  subtitle: string;
  ctaLabel: string;
  imageUrl: string;
  enabled: boolean;
  updatedAt?: string;
}

export interface PromptItem {
  id: string;
  subject: string;
  title: string;
  promptText: string;
  previewImageUrl: string;
  isPublished: boolean;
  createdByEmail: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminChatThread {
  userId: string;
  userName: string;
  shopName: string;
  userEmail: string;
  userPhotoUrl: string;
  lastMessage: string;
  lastSenderRole: ChatSenderRole;
  unreadByAdmin: number;
  unreadByUser: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminChatMessage {
  id: string;
  threadUserId: string;
  senderId: string;
  senderRole: ChatSenderRole;
  senderName: string;
  text: string;
  createdAt?: string;
}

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
export type PaymentMethod = 'নগদ (Cash)' | 'বিকাশ (bKash)' | 'নগদ (Nagad)' | 'রকেট (Rocket)' | 'ব্যাংক (Bank)' | 'বাকি (Due)';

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
export type OmrColorTheme =
  | 'scanner-pink'
  | 'classic-black'
  | 'royal-navy'
  | 'emerald-green'
  | 'crimson-gold';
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

/* ---------- Institutional Work (প্রাতিষ্ঠানিক কাজ) Types ---------- */

export type InstitutionalTab = 'admission' | 'receipt' | 'inst-voucher' | 'omr' | 'exam-routine';

export type AdmissionDesignId =
  | 'butterfly-classic'
  | 'royal-board'
  | 'modern-school'
  | 'madrasah-heritage'
  | 'coaching-compact';

export interface AdmissionFormData {
  id: string;
  savedAt?: string;
  design: AdmissionDesignId;
  institutionName: string;
  institutionAddress: string;
  institutionPhone: string;
  logoDataUrl: string;
  studentPhotoDataUrl: string;
  formSerialNo: string;
  studentNameBn: string;
  studentNameEn: string;
  dateOfBirth: string;
  religion: string;
  fatherName: string;
  motherName: string;
  guardianName: string;
  guardianRelation: string;
  presentVillage: string;
  presentPostOffice: string;
  presentUpazila: string;
  presentDistrict: string;
  permanentVillage: string;
  permanentPostOffice: string;
  permanentUpazila: string;
  permanentDistrict: string;
  parentMobile: string;
  desiredClass: string;
  previousSchool: string;
  admissionDate: string;
  studentCopyRoll: string;
  blankMode: boolean;
}

export type FeeReceiptDesignId =
  | 'dual-sky-wave'
  | 'bank-booklet'
  | 'emerald-madrasah'
  | 'burgundy-prestige'
  | 'slate-minimal';

export interface FeeLineItem {
  id: string;
  label: string;
  amount: number;
}

export interface FeeReceiptData {
  id: string;
  savedAt?: string;
  design: FeeReceiptDesignId;
  institutionName: string;
  institutionAddress: string;
  institutionPhone: string;
  logoDataUrl: string;
  receiptNo: string;
  date: string;
  academicMonth: string;
  studentName: string;
  fatherName: string;
  className: string;
  rollNo: string;
  studentMobile: string;
  paymentMethod: string;
  items: FeeLineItem[];
  discount: number;
  paidAmount: number;
  note: string;
  receiverName: string;
  blankMode?: boolean;
}

export type InstVoucherDesignId =
  | 'debit-navy'
  | 'credit-emerald'
  | 'dual-office-copy'
  | 'audit-ledger'
  | 'laser-monochrome';

export interface InstVoucherLine {
  id: string;
  description: string;
  qty: number;
  rate: number;
}

export interface InstVoucherData {
  id: string;
  savedAt?: string;
  design: InstVoucherDesignId;
  voucherType: 'debit' | 'credit';
  institutionName: string;
  institutionAddress: string;
  institutionPhone: string;
  logoDataUrl: string;
  voucherNo: string;
  date: string;
  departmentHead: string;
  payeeName: string;
  payeeDesignation: string;
  payeeMobile: string;
  paymentMethod: string;
  referenceNo: string;
  items: InstVoucherLine[];
  note: string;
  preparedByLabel: string;
  accountantLabel: string;
  approvedByLabel: string;
}

export type ExamRoutineDesignId =
  | 'noorani-board'
  | 'royal-academy'
  | 'madrasah-emerald'
  | 'modern-teal'
  | 'classic-ledger';

export interface ExamRoutineExtraColumn {
  id: string;
  label: string;
}

export interface ExamRoutineRow {
  id: string;
  dateText: string;
  dayName: string;
  morningSubject: string;
  morningTag?: string;
  afternoonSubject: string;
  afternoonTag: string;
  extraValues?: Record<string, string>;
}

export interface ExamRoutineData {
  id: string;
  savedAt?: string;
  design: ExamRoutineDesignId;
  pageSize?: 'a4' | 'legal';
  fontFamily?: string;
  fontSizeScale?: number;
  arabicHeader: string;
  institutionNameBn: string;
  addressBn: string;
  institutionNameEn: string;
  addressEn: string;
  websiteOrPhone: string;
  logoDataUrl: string;
  showWatermark: boolean;
  examTitle: string;
  routineBadgeText: string;
  showAfternoonColumn: boolean;
  colDateLabel: string;
  colDayLabel: string;
  colMorningLabel: string;
  colAfternoonLabel: string;
  extraColumns?: ExamRoutineExtraColumn[];
  rows: ExamRoutineRow[];
  instructionsHeading: string;
  instructions: string[];
  footerNote?: string;
  controllerTitle: string;
  controllerName: string;
  signatureDataUrl: string;
  secondaryControllerTitle?: string;
  secondaryControllerName?: string;
  secondarySignatureDataUrl?: string;
}

/* ---------- Business Expansion Modules (100% Additive) ---------- */

export type InvoicePaymentStatus = 'paid' | 'partial' | 'due';

export interface PosInvoiceItem {
  id: string;
  inventoryId?: string;
  name: string;
  qty: number;
  unitPrice: number;
  total: number;
}

export interface PosInvoice {
  id: string;
  ownerId: string;
  invoiceNo: string;
  date: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  paymentMethod: PaymentMethod;
  items: PosInvoiceItem[];
  subtotal: number;
  discount: number;
  taxPercent: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: InvoicePaymentStatus;
  note: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CustomerRecord {
  id: string;
  ownerId: string;
  name: string;
  shopOrOrg: string;
  mobile: string;
  email: string;
  address: string;
  notes: string;
  photoDataUrl?: string;
  createdAt: string;
  updatedAt?: string;
}

export type InventoryCategory =
  | 'কাগজ ও প্রিন্টিং'
  | 'কার্ড ও লেমিনেটিং'
  | 'স্টেশনারি'
  | 'কম্পিউটার এক্সেসরিজ'
  | 'ডিজিটাল সেবা'
  | 'অন্যান্য';

export interface StockTransaction {
  id: string;
  date: string;
  type: 'purchase' | 'sale' | 'adjustment';
  qtyDelta: number;
  note: string;
}

export interface InventoryItem {
  id: string;
  ownerId: string;
  sku: string;
  name: string;
  category: InventoryCategory;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  stockQty: number;
  minStockAlert: number;
  transactions: StockTransaction[];
  createdAt: string;
  updatedAt?: string;
}

export type ExpenseCategory =
  | 'দোকান ভাড়া'
  | 'বিদ্যুৎ ও ইন্টারনেট'
  | 'কাগজ ও কালি ক্রয়'
  | 'স্টাফ বেতন'
  | 'যন্ত্রপাতি মেরামত'
  | 'অন্যান্য খরচ';

export interface ExpenseRecord {
  id: string;
  ownerId: string;
  date: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  note: string;
  createdAt: string;
}

export interface DailyLedgerEntry {
  id: string;
  ownerId: string;
  date: string;
  income: number;
  expense: number;
  netProfit: number;
  cashIncome?: number;
  onlineIncome?: number;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface DuePaymentRecord {
  id: string;
  date: string;
  amount: number;
  note: string;
}

export interface DueLedgerEntry {
  id: string;
  ownerId: string;
  date: string;
  customerName: string;
  customerPhone: string;
  description: string;
  totalAmount: number;
  paidAmount: number;
  remainingDue: number;
  status: 'due' | 'partial' | 'paid';
  payments: DuePaymentRecord[];
  createdAt: string;
  updatedAt: string;
}

export type PrintOrderStatus = 'pending' | 'processing' | 'ready' | 'delivered';
export type PrintOrderServiceType = 'প্রিন্ট' | 'ফটোকপি' | 'স্ক্যান' | 'লেমিনেটিং' | 'সিভি টাইপিং' | 'অন্যান্য';

export interface PrintScanOrder {
  id: string;
  ownerId: string;
  orderNo: string;
  date: string;
  customerName: string;
  customerPhone: string;
  serviceType: PrintOrderServiceType;
  pageCount: number;
  colorMode: 'B&W' | 'Color';
  totalFee: number;
  paidAmount: number;
  dueAmount: number;
  status: PrintOrderStatus;
  notes: string;
  createdAt: string;
  updatedAt?: string;
}

export type StaffRole = 'owner_admin' | 'manager' | 'operator' | 'accountant';

export interface StaffPermissions {
  manageUsers: boolean;
  managePos: boolean;
  manageInventory: boolean;
  viewReports: boolean;
  manageContent: boolean;
  manageSettings: boolean;
}

export interface StaffMemberRecord {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: StaffRole;
  status: 'active' | 'inactive';
  permissions: StaffPermissions;
  createdAt: string;
  updatedAt?: string;
}

export interface ActivityLogEntry {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  target: string;
  details: string;
  createdAt: string;
}

export interface SystemSettingsConfig {
  id: 'system';
  platformName: string;
  currencySymbol: string;
  defaultTaxPercent: number;
  invoicePrefix: string;
  defaultLowStockAlert: number;
  enableDarkModeToggle: boolean;
  maintenanceBanner: string;
  updatedAt?: string;
}

