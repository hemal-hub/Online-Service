import test from 'node:test';
import assert from 'node:assert/strict';
import {
  amountToWords,
  buildFormattedAddress,
  computePremiumVoucherTotals,
  DEFAULT_CV_DATA,
  DEFAULT_SERVICE_PRESETS,
  deleteServicePreset,
  formatDisplayDate,
  formatTaka,
  getLocalIsoDate,
  getPersonalProfileRows,
  recalculateVoucherPayment,
  upsertServicePreset,
  validateCvData,
  validatePremiumVoucher,
} from './documentLogic';
import {
  formatAddressParts,
  getDistrictList,
  getPostOfficesForUpazila,
  getUpazilasForDistrict,
  parseAddressParts,
} from './bdLocations';
import {
  clampSignatureScale,
  computeSignatureBoxMetrics,
  SIGNATURE_MAX_FILE_BYTES,
  validateSignatureFile,
} from './signatureUtils';
import {
  buildShopProfileFromUser,
  computeAdminStats,
  filterAdminUsers,
  isAdminRoutePath,
  parseFirebaseAuthOrFirestoreError,
  sanitizeUserProfilePayload,
  validateRegistrationInput,
} from './userAuthLogic';
import {
  computeLithoPattern,
  computeOmrColumnChunks,
  computePage1McqSplit,
  createDefaultOmrConfig,
  formatOmrQuestionNumber,
  formatOmrYearBoxes,
  getOmrDigitLabels,
  getOmrOptionLabels,
  getOmrSetLabels,
  validateOmrConfig,
} from './omrLogic';
import {
  ADMISSION_DESIGNS,
  computeFeeReceiptTotals,
  computeInstVoucherTotal,
  createDefaultAdmissionForm,
  createDefaultExamRoutine,
  createDefaultFeeReceipt,
  createDefaultInstVoucher,
  createSampleFilledFeeReceipt,
  createSchoolSampleExamRoutine,
  EXAM_ROUTINE_DESIGNS,
  FEE_RECEIPT_DESIGNS,
  INST_VOUCHER_DESIGNS,
  validateAdmissionForm,
  validateExamRoutine,
  validateFeeReceipt,
  validateInstVoucher,
} from './institutionalLogic';
import {
  createDefaultAdminProfile,
  createDefaultSiteBanner,
  DEFAULT_BANNER_IMAGE_PATH,
  extractPromptSubjects,
  filterAdminChatContacts,
  filterPrompts,
  mergeUsersAndChatThreads,
  sanitizeAdminProfilePayload,
  sanitizeBannerPayload,
  sanitizeChatMessageText,
  sanitizeNoticePayload,
  sanitizePromptPayload,
  sortChatThreadsByRecent,
  sortNoticesByRecent,
  validateAdminProfileInput,
  validateBannerInput,
  validateChatMessageText,
  validateNoticeInput,
  validatePromptInput,
  validateSafeExternalLink,
  validateSafeImageSource,
} from './communityLogic';
import {
  addMonthsToShortDate,
  clampDateMakerConfig,
  createDefaultDateMakerConfig,
  DATE_MAKER_PRESETS,
  formatIsoToShortDdMmYy,
  getTotalDateMakerStickers,
  loadUserDateMakerConfig,
  persistUserDateMakerConfig,
} from './dateMakerLogic';
import {
  adjustInventoryStockItem,
  applyInventorySaleDeductions,
  buildCsvContent,
  computeBusinessDashboardMetrics,
  computeBusinessReport,
  computeInvoiceTotals,
  convertDigitsToBengali,
  convertDigitsToEnglish,
  createDefaultSystemSettings,
  createSeedStaffMembers,
  generateNextInvoiceNumber,
  generateNextOrderNumber,
  mergeCustomersWithOrderHistory,
  normalizeDocumentWhitespace,
  toTitleCaseEnglish,
  validateCustomerInput,
  validateExpenseInput,
  validateInventoryInput,
  validatePosInvoiceInput,
  validateStaffInput,
} from './businessLogic';
import { parsePageRangeExpression } from './pdfTools';

test('computePremiumVoucherTotals calculates subtotal, clamped discount, and grand total', () => {
  const res = computePremiumVoucherTotals(
    [
      { id: '1', name: 'সিভি (২ পাতা)', qty: 2, unitPrice: 80, total: 160 },
      { id: '2', name: 'ছবি প্রিন্ট', qty: 1, unitPrice: 50, total: 50 },
    ],
    20
  );
  assert.equal(res.subtotal, 210);
  assert.equal(res.discount, 20);
  assert.equal(res.grandTotal, 190);
  assert.equal(res.itemCount, 2);

  // Discount cannot exceed subtotal
  const clamped = computePremiumVoucherTotals(
    [{ id: '1', name: 'ফটোকপি', qty: 2, unitPrice: 5, total: 10 }],
    50
  );
  assert.equal(clamped.discount, 10);
  assert.equal(clamped.grandTotal, 0);
});

test('formatTaka and amountToWords produce clean financial formatting', () => {
  assert.equal(formatTaka(1250.5), '৳ 1,250.50');
  assert.equal(amountToWords(0), 'Zero Taka Only');
  assert.equal(amountToWords(220), 'Two Hundred Twenty Taka Only');
  assert.equal(amountToWords(152500), 'One Lakh Fifty Two Thousand Five Hundred Taka Only');
});

test('getLocalIsoDate and formatDisplayDate format local dates cleanly without UTC shift', () => {
  const sampleDate = new Date(2026, 11, 3, 2, 15, 0); // Dec 3, 2026 local
  assert.equal(getLocalIsoDate(sampleDate), '2026-12-03');
  assert.equal(formatDisplayDate('2026-12-03'), '03-12-2026');
  assert.equal(formatDisplayDate('03-12-2026'), '03-12-2026');
});

test('DEFAULT_CV_DATA contains exact requested candidate profile and educations', () => {
  assert.equal(DEFAULT_CV_DATA.theme, 'executive-royal');
  assert.equal(DEFAULT_CV_DATA.fullName, 'Md Johirul Islam');
  assert.equal(DEFAULT_CV_DATA.fatherName, 'Menu Mia');
  assert.equal(DEFAULT_CV_DATA.motherName, 'Mst Asma Akter');
  assert.equal(DEFAULT_CV_DATA.nidNumber, '9181963852');
  assert.equal(DEFAULT_CV_DATA.mailingMobile, '01603371498');
  assert.equal(DEFAULT_CV_DATA.educations.length, 2);
  assert.equal(DEFAULT_CV_DATA.educations[0].institution, 'Dharmaroy Ramdhan High School');
  assert.equal(DEFAULT_CV_DATA.educations[1].institution, 'Teligati Government College');
});

test('buildFormattedAddress and getPersonalProfileRows format CV fields cleanly', () => {
  const addr = buildFormattedAddress(DEFAULT_CV_DATA);
  assert.equal(
    addr,
    'Village: Sukhari, Post office: Sukhari, Upazila: Atpara, District: Netrokona.'
  );
  const rows = getPersonalProfileRows(DEFAULT_CV_DATA);
  assert.equal(rows.length, 14);
  assert.equal(rows[0].label, 'Name');
  assert.equal(rows[0].value, 'Md Johirul Islam');
  assert.equal(rows[13].label, 'Mobile');
  assert.equal(rows[13].value, '01603371498');
});

test('validation rejects empty required fields', () => {
  assert.ok(validateCvData({ ...DEFAULT_CV_DATA, fullName: '   ' }) !== null);
  assert.equal(validateCvData(DEFAULT_CV_DATA), null);

  assert.ok(validatePremiumVoucher('', []) !== null);
  assert.ok(validatePremiumVoucher('রহিম', [{ id: '1', name: '', qty: 1, unitPrice: 0, total: 0 }]) !== null);
  assert.equal(
    validatePremiumVoucher('রহিম', [{ id: '1', name: 'সিভি', qty: 1, unitPrice: 50, total: 50 }]),
    null
  );
});

test('bdLocations provides all 64 districts, cascading upazilas, and clean address round-trip', () => {
  const districts = getDistrictList();
  assert.equal(districts.length, 64);
  assert.ok(districts.includes('Netrokona'));
  assert.ok(districts.includes('Dhaka'));

  const netrokonaUpazilas = getUpazilasForDistrict('netrokona');
  assert.ok(netrokonaUpazilas.includes('Atpara'));
  assert.ok(netrokonaUpazilas.includes('Kendua'));
  assert.equal(netrokonaUpazilas.length, 10);

  const dhakaUpazilas = getUpazilasForDistrict('Dhaka');
  assert.ok(dhakaUpazilas.includes('Savar'));

  const atparaPostOffices = getPostOfficesForUpazila('Atpara');
  assert.ok(atparaPostOffices.includes('Sukhari'));

  const parsed = parseAddressParts(DEFAULT_CV_DATA.permanentAddress);
  assert.deepEqual(parsed, {
    village: 'Sukhari',
    postOffice: 'Sukhari',
    upazila: 'Atpara',
    district: 'Netrokona',
  });
  assert.equal(formatAddressParts(parsed), DEFAULT_CV_DATA.permanentAddress);
});

test('signatureUtils clamps scale, enforces strict bounding limits, and validates files', () => {
  assert.equal(clampSignatureScale(undefined), 1);
  assert.equal(clampSignatureScale(0), 1);
  assert.equal(clampSignatureScale(0.2), 0.6);
  assert.equal(clampSignatureScale(2.5), 1.4);
  assert.equal(clampSignatureScale(1.15), 1.15);

  // Even at max scale (1.4), image max bounds never exceed container box bounds
  for (const compact of [true, false]) {
    for (const narrow of [false, true]) {
      const mMax = computeSignatureBoxMetrics(compact, 1.4, narrow);
      assert.ok(mMax.imgMaxWidthPx <= mMax.boxWidthPx - 4);
      assert.ok(mMax.imgMaxHeightPx <= mMax.boxHeightPx - 2);
      assert.equal(mMax.scalePercent, 140);

      const mMin = computeSignatureBoxMetrics(compact, 0.6, narrow);
      assert.ok(mMin.imgMaxWidthPx < mMax.imgMaxWidthPx);
      assert.ok(mMin.imgMaxHeightPx < mMax.imgMaxHeightPx);
    }
  }

  assert.equal(validateSignatureFile({ type: 'image/png', size: 120_000 }), null);
  assert.equal(validateSignatureFile({ type: 'image/svg+xml', size: 8_000 }), null);
  assert.ok(validateSignatureFile({ type: 'application/pdf', size: 10_000 }) !== null);
  assert.ok(validateSignatureFile({ type: 'image/png', size: SIGNATURE_MAX_FILE_BYTES + 1 }) !== null);
});

test('voucher payment calculation computes grandTotal, paidAmount, and dueAmount accurately', () => {
  const items = [
    { id: '1', name: 'সিভি (২ পাতা)', qty: 2, unitPrice: 80, total: 160 },
    { id: '2', name: 'ছবি প্রিন্ট', qty: 1, unitPrice: 50, total: 50 },
  ];

  // Default full payment when rawPaidAmount omitted
  const full = computePremiumVoucherTotals(items, 10);
  assert.equal(full.grandTotal, 200);
  assert.equal(full.paidAmount, 200);
  assert.equal(full.dueAmount, 0);

  // Partial payment
  const partial = computePremiumVoucherTotals(items, 10, 120);
  assert.equal(partial.grandTotal, 200);
  assert.equal(partial.paidAmount, 120);
  assert.equal(partial.dueAmount, 80);

  // Overpayment clamps to grandTotal
  const over = computePremiumVoucherTotals(items, 10, 500);
  assert.equal(over.paidAmount, 200);
  assert.equal(over.dueAmount, 0);

  // Smart recalculation: previously full-paid auto-follows new grandTotal
  const itemsMore = [...items, { id: '3', name: 'লেমিনেটিং', qty: 1, unitPrice: 20, total: 20 }];
  const stayedFull = recalculateVoucherPayment(200, 200, itemsMore, 10);
  assert.equal(stayedFull.grandTotal, 220);
  assert.equal(stayedFull.paidAmount, 220);
  assert.equal(stayedFull.dueAmount, 0);

  // Smart recalculation: previously partial-paid preserves paid amount & updates due
  const stayedPartial = recalculateVoucherPayment(200, 120, itemsMore, 10);
  assert.equal(stayedPartial.grandTotal, 220);
  assert.equal(stayedPartial.paidAmount, 120);
  assert.equal(stayedPartial.dueAmount, 100);
});

test('service preset upsert and delete validate input, deduplicate names, and update rates', () => {
  const invalidEmpty = upsertServicePreset(DEFAULT_SERVICE_PRESETS, { name: '  ', defaultPrice: 50 });
  assert.ok(invalidEmpty.error !== null);

  const invalidPrice = upsertServicePreset(DEFAULT_SERVICE_PRESETS, { name: 'প্লাস্টিক কার্ড', defaultPrice: -10 });
  assert.ok(invalidPrice.error !== null);

  const added = upsertServicePreset(DEFAULT_SERVICE_PRESETS, {
    name: 'প্লাস্টিক আইডি কার্ড প্রিন্ট',
    defaultPrice: 120,
  });
  assert.equal(added.error, null);
  assert.equal(added.presets.length, DEFAULT_SERVICE_PRESETS.length + 1);
  assert.equal(added.presets[0].name, 'প্লাস্টিক আইডি কার্ড প্রিন্ট');
  assert.equal(added.presets[0].defaultPrice, 120);

  // Editing by ID updates rate cleanly
  const edited = upsertServicePreset(added.presets, {
    id: added.presets[0].id,
    name: 'প্লাস্টিক আইডি কার্ড (ডাবল সাইড)',
    defaultPrice: 150,
  });
  assert.equal(edited.error, null);
  assert.equal(edited.presets[0].defaultPrice, 150);

  // Deleting removes preset
  const afterDelete = deleteServicePreset(edited.presets, edited.presets[0].id);
  assert.equal(afterDelete.length, DEFAULT_SERVICE_PRESETS.length);
});

test('userAuthLogic validates registration, enforces blueprint payload limits, and detects /admin route', () => {
  // Invalid registration cases
  assert.ok(
    validateRegistrationInput({
      fullName: 'A',
      shopName: 'Digital Shop',
      mobile: '01711223344',
      address: 'Dhaka',
      email: 'test@example.com',
      password: 'password123',
      photoUrl: '',
    }) !== null
  );
  assert.ok(
    validateRegistrationInput({
      fullName: 'Rafiqul Islam',
      shopName: 'Digital Shop',
      mobile: '01711223344',
      address: 'Dhaka',
      email: 'bad-email',
      password: 'password123',
      photoUrl: '',
    }) !== null
  );
  assert.ok(
    validateRegistrationInput({
      fullName: 'Rafiqul Islam',
      shopName: 'Digital Shop',
      mobile: '01711223344',
      address: 'Dhaka',
      email: 'rafiq@example.com',
      password: '123',
      photoUrl: '',
    }) !== null
  );
  // Valid registration
  assert.equal(
    validateRegistrationInput({
      fullName: 'Rafiqul Islam',
      shopName: 'Digital Computer Point',
      mobile: '01711223344',
      address: 'Atpara, Netrokona',
      email: 'rafiq@example.com',
      password: 'secret123',
      photoUrl: '',
    }),
    null
  );

  // Blueprint payload sanitization enforces max lengths and forces role='user'
  const sanitized = sanitizeUserProfilePayload({
    uid: 'user@bad#id',
    fullName: 'X'.repeat(200),
    shopName: 'S'.repeat(200),
    photoUrl: '',
    mobile: '01711223344',
    address: 'Netrokona',
    email: '  TEST@Example.COM ',
    role: 'user',
    status: 'active',
    voucherCount: -5,
    cvCount: 3.9,
    adminNote: 'Note',
  });
  assert.equal(sanitized.uid, 'user-bad-id');
  assert.equal(sanitized.fullName.length, 100);
  assert.equal(sanitized.shopName.length, 120);
  assert.equal(sanitized.email, 'test@example.com');
  assert.equal(sanitized.voucherCount, 0);
  assert.equal(sanitized.cvCount, 3);

  // Separate /admin route detection
  assert.equal(isAdminRoutePath('/admin', ''), true);
  assert.equal(isAdminRoutePath('/admin/', ''), true);
  assert.equal(isAdminRoutePath('/', '#/admin'), true);
  assert.equal(isAdminRoutePath('/', ''), false);

  // Standard registered user shop profile & admin stats/filter
  const registeredUser = {
    uid: 'u-1',
    fullName: 'Rafiqul Islam',
    shopName: 'ডিজিটাল কম্পিউটার পয়েন্ট',
    photoUrl: '',
    mobile: '01711223344',
    address: 'আটপাড়া, নেত্রকোনা',
    email: 'rafiq@example.com',
    role: 'user' as const,
    status: 'active' as const,
    voucherCount: 1,
    cvCount: 1,
    adminNote: '',
  };
  const shopProfile = buildShopProfileFromUser(registeredUser);
  assert.equal(shopProfile.name, 'ডিজিটাল কম্পিউটার পয়েন্ট');

  const sampleUsers = [
    registeredUser,
    {
      ...registeredUser,
      uid: 'u-2',
      fullName: 'Karim Uddin',
      shopName: 'Karim Online Center',
      email: 'karim@example.com',
      status: 'suspended' as const,
      voucherCount: 4,
      cvCount: 2,
    },
  ];
  const stats = computeAdminStats(sampleUsers);
  assert.equal(stats.total, 2);
  assert.equal(stats.active, 1);
  assert.equal(stats.suspended, 1);
  assert.equal(stats.totalVouchers, 5);
  assert.equal(stats.totalCvs, 3);

  assert.equal(filterAdminUsers(sampleUsers, 'karim', 'all').length, 1);
  assert.equal(filterAdminUsers(sampleUsers, '', 'suspended').length, 1);
});

test('omrLogic distributes MCQ columns symmetrically, localizes labels, and validates config', () => {
  const g25 = computeOmrColumnChunks(25);
  assert.equal(g25.columnCount, 2);
  assert.equal(g25.columns.flat().length, 25);

  const g50 = computeOmrColumnChunks(50);
  assert.equal(g50.columnCount, 3);
  assert.equal(g50.columns.flat().length, 50);

  const g100 = computeOmrColumnChunks(100);
  assert.equal(g100.columnCount, 4);
  assert.equal(g100.rowsPerColumn, 25);
  assert.equal(g100.columns[3][24], 100);

  assert.deepEqual(getOmrOptionLabels('en', 4), ['A', 'B', 'C', 'D']);
  assert.deepEqual(getOmrOptionLabels('bn', 5), ['ক', 'খ', 'গ', 'ঘ', 'ঙ']);
  assert.deepEqual(getOmrSetLabels('bn', 3), ['ক', 'খ', 'গ']);
  assert.equal(getOmrDigitLabels('bn')[0], '০');
  assert.equal(formatOmrQuestionNumber(7, 'bn', 100), '৭');
  assert.equal(formatOmrQuestionNumber(7, 'en', 50), '7');

  assert.deepEqual(formatOmrYearBoxes('2026', 'bn'), ['২', '০', '২', '৬']);
  assert.equal(computeLithoPattern('1400000032').length, 24);

  const split30 = computePage1McqSplit(30);
  assert.equal(split30.topColumns.length, 2);
  assert.equal(split30.topColumns[0].length, 15);
  assert.equal(split30.bottomColumns.length, 0);

  const split100 = computePage1McqSplit(100);
  assert.equal(split100.topColumns.flat().length, 36);
  assert.equal(split100.bottomColumns.flat().length, 64);
  assert.equal(split100.bottomColumns[3].slice(-1)[0], 100);

  const cfg = createDefaultOmrConfig();
  assert.equal(cfg.pageMode, 'both');
  assert.equal(validateOmrConfig(cfg), null);
  assert.ok(validateOmrConfig({ ...cfg, institutionName: '   ' }) !== null);
  assert.ok(validateOmrConfig({ ...cfg, questionCount: 150 }) !== null);
});

test('parseFirebaseAuthOrFirestoreError translates raw Firestore offline & permission JSON into Bengali', () => {
  const offlineErr = new Error(
    JSON.stringify({
      error: 'Failed to get document because the client is offline.',
      operationType: 'get',
      path: 'users/abc',
    })
  );
  const mappedOffline = parseFirebaseAuthOrFirestoreError(offlineErr, true, 'online-service');
  assert.equal(mappedOffline.needsFirestoreSetup, true);
  assert.equal(mappedOffline.message.includes('{'), false);
  assert.ok(mappedOffline.message.includes('online-service'));

  const permErr = new Error(
    JSON.stringify({
      error: 'Missing or insufficient permissions.',
      operationType: 'get',
      path: 'users/abc',
    })
  );
  const mappedPerm = parseFirebaseAuthOrFirestoreError(permErr, true, 'online-service');
  assert.equal(mappedPerm.needsFirestoreSetup, true);
  assert.ok(mappedPerm.message.includes('Rules'));
});

test('institutionalLogic provides 5 designs each and accurately computes totals and validation', () => {
  assert.equal(ADMISSION_DESIGNS.length, 5);
  assert.equal(ADMISSION_DESIGNS[0].id, 'butterfly-classic');
  assert.equal(FEE_RECEIPT_DESIGNS.length, 5);
  assert.equal(INST_VOUCHER_DESIGNS.length, 5);

  const adm = createDefaultAdmissionForm();
  assert.equal(adm.institutionName, 'Butterfly Study Point');
  assert.equal(validateAdmissionForm(adm), null);
  assert.ok(validateAdmissionForm({ ...adm, institutionName: '   ' }) !== null);

  const blankRec = createDefaultFeeReceipt();
  assert.equal(blankRec.blankMode, true);
  assert.equal(blankRec.items.length, 5);
  assert.equal(blankRec.studentName, '');
  assert.equal(validateFeeReceipt(blankRec), null);

  const filledRec = createSampleFilledFeeReceipt();
  const recTotals = computeFeeReceiptTotals(filledRec.items, 100, 1000);
  assert.equal(recTotals.subtotal, 1300);
  assert.equal(recTotals.discount, 100);
  assert.equal(recTotals.grandTotal, 1200);
  assert.equal(recTotals.paidAmount, 1000);
  assert.equal(recTotals.dueAmount, 200);
  assert.equal(validateFeeReceipt(filledRec), null);
  assert.ok(validateFeeReceipt({ ...filledRec, studentName: '  ' }) !== null);

  const iv = createDefaultInstVoucher();
  assert.equal(computeInstVoucherTotal(iv.items), 3200);
  assert.equal(validateInstVoucher(iv), null);
  assert.ok(validateInstVoucher({ ...iv, payeeName: '' }) !== null);
});

test('communityLogic validates safe banner images, filters prompts by subject, and sorts chat threads', () => {
  const defaultBanner = createDefaultSiteBanner();
  assert.equal(defaultBanner.imageUrl, DEFAULT_BANNER_IMAGE_PATH);
  assert.equal(defaultBanner.enabled, true);
  assert.equal(validateBannerInput(defaultBanner), null);

  // Blocks unsafe XSS image URLs
  assert.equal(validateSafeImageSource('javascript:alert(1)'), false);
  assert.equal(validateSafeImageSource('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(validateSafeImageSource('https://example.com/banner.jpg'), true);
  assert.equal(validateSafeImageSource(DEFAULT_BANNER_IMAGE_PATH), true);
  assert.ok(validateBannerInput({ ...defaultBanner, imageUrl: 'javascript:alert(1)' }) !== null);

  const cleanBanner = sanitizeBannerPayload({
    ...defaultBanner,
    headline: 'A'.repeat(250),
    imageUrl: 'javascript:evil()',
  });
  assert.equal(cleanBanner.headline.length, 160);
  assert.equal(cleanBanner.imageUrl, DEFAULT_BANNER_IMAGE_PATH);

  // Prompt validation & subject filtering
  assert.ok(
    validatePromptInput({
      subject: '',
      title: 'Passport Photo Prompt',
      promptText: 'Generate crisp studio portrait...',
      previewImageUrl: '',
    }) !== null
  );
  assert.equal(
    validatePromptInput({
      subject: 'ফটো এডিটিং',
      title: 'পাসপোর্ট ছবি এডিট',
      promptText: 'Studio formal suit background white',
      previewImageUrl: '',
    }),
    null
  );

  const samplePrompts = [
    sanitizePromptPayload({
      id: 'p@1',
      subject: 'ফটো এডিটিং',
      title: 'পাসপোর্ট ছবি ব্যাকগ্রাউন্ড',
      promptText: 'Make formal white studio portrait',
      previewImageUrl: '',
      isPublished: true,
      createdByEmail: 'admin@example.com',
    }),
    sanitizePromptPayload({
      id: 'p-2',
      subject: 'ভিজিটিং কার্ড',
      title: 'মডার্ন বিজনেস কার্ড',
      promptText: 'Minimalist navy gold visiting card',
      previewImageUrl: '',
      isPublished: true,
      createdByEmail: 'admin@example.com',
    }),
  ];
  assert.equal(samplePrompts[0].id, 'p-1');
  assert.equal(extractPromptSubjects(samplePrompts).length, 2);
  assert.equal(filterPrompts(samplePrompts, '', 'ভিজিটিং কার্ড').length, 1);
  assert.equal(filterPrompts(samplePrompts, 'white', 'all').length, 1);

  // Chat validation & recent thread sorting
  assert.ok(validateChatMessageText('   ') !== null);
  assert.equal(validateChatMessageText('হ্যালো এডমিন'), null);
  assert.equal(sanitizeChatMessageText('  সালাম  '), 'সালাম');

  const sorted = sortChatThreadsByRecent([
    {
      userId: 'u1',
      userName: 'A',
      shopName: 'Shop A',
      userEmail: 'a@test.com',
      userPhotoUrl: '',
      lastMessage: 'Old',
      lastSenderRole: 'user',
      unreadByAdmin: 0,
      unreadByUser: 0,
      updatedAt: '2026-12-10T08:00:00.000Z',
    },
    {
      userId: 'u2',
      userName: 'B',
      shopName: 'Shop B',
      userEmail: 'b@test.com',
      userPhotoUrl: '',
      lastMessage: 'New',
      lastSenderRole: 'user',
      unreadByAdmin: 2,
      unreadByUser: 0,
      updatedAt: '2026-12-11T09:00:00.000Z',
    },
  ]);
  assert.equal(sorted[0].userId, 'u2');
});

test('examRoutine provides 5 designs, exact Noorani Board 1448 Hijri defaults, and validation', () => {
  assert.equal(EXAM_ROUTINE_DESIGNS.length, 5);
  assert.equal(EXAM_ROUTINE_DESIGNS[0].id, 'noorani-board');

  const def = createDefaultExamRoutine();
  assert.equal(def.design, 'noorani-board');
  assert.equal(def.rows.length, 5);
  assert.equal(def.instructions.length, 9);
  assert.equal(def.websiteOrPhone, 'www.nooraniboardctg.com');
  assert.equal(def.controllerName, 'মুফতী মুহাম্মদ আলী');
  assert.equal(validateExamRoutine(def), null);

  const school = createSchoolSampleExamRoutine();
  assert.equal(school.design, 'royal-academy');
  assert.equal(validateExamRoutine(school), null);

  assert.ok(
    validateExamRoutine({ ...def, institutionNameBn: ' ', institutionNameEn: ' ' }) !== null
  );
  assert.ok(validateExamRoutine({ ...def, examTitle: '' }) !== null);
  assert.ok(validateExamRoutine({ ...def, rows: [] }) !== null);
});

test('dateMakerLogic matches 5x17 PDF grid defaults, calculates expiry dates, and clamps bounds', () => {
  const def = createDefaultDateMakerConfig();
  assert.equal(def.label1, 'MFG');
  assert.equal(def.date1, '01-01-27');
  assert.equal(def.label2, 'Exp');
  assert.equal(def.date2, '01-02-27');
  assert.equal(def.columns, 5);
  assert.equal(def.rows, 17);
  assert.equal(getTotalDateMakerStickers(def), 85);
  assert.equal(DATE_MAKER_PRESETS.length >= 4, true);

  // Date arithmetic & formatting
  assert.equal(formatIsoToShortDdMmYy('2027-01-01'), '01-01-27');
  assert.equal(addMonthsToShortDate('01-01-27', 1), '01-02-27');
  assert.equal(addMonthsToShortDate('15-06-26', 12), '15-06-27');

  // Clamping out-of-range grid inputs
  const clamped = clampDateMakerConfig({ columns: 99, rows: 1, fontSizePt: 100 });
  assert.equal(clamped.columns, 8);
  assert.equal(clamped.rows, 4);
  assert.equal(clamped.fontSizePt, 18);

  // User Date Maker config falls back cleanly outside browser window
  assert.equal(loadUserDateMakerConfig('user-1').columns, 5);
  persistUserDateMakerConfig(def, 'user-1');
});

test('adminProfile, global notices, and admin-to-any-user chat contacts work cleanly', () => {
  const defAdmin = createDefaultAdminProfile();
  assert.equal(defAdmin.displayName, 'Niloy Ahmed Hemal');
  assert.equal(validateAdminProfileInput(defAdmin), null);
  assert.ok(validateAdminProfileInput({ ...defAdmin, displayName: 'A' }) !== null);
  assert.ok(
    validateAdminProfileInput({ ...defAdmin, photoUrl: 'javascript:alert(1)' }) !== null
  );

  const sanitizedAdmin = sanitizeAdminProfilePayload({
    id: 'adminProfile',
    displayName: '  Niloy Hemal  ',
    designation: '  Admin  ',
    photoUrl: 'javascript:evil()',
  });
  assert.equal(sanitizedAdmin.displayName, 'Niloy Hemal');
  assert.equal(sanitizedAdmin.photoUrl, '');

  // Safe external link + notice validation
  assert.equal(validateSafeExternalLink(''), true);
  assert.equal(validateSafeExternalLink('https://example.com/form'), true);
  assert.equal(validateSafeExternalLink('javascript:alert(1)'), false);

  assert.ok(
    validateNoticeInput({
      title: 'A',
      body: 'বিস্তারিত',
      imageUrl: '',
      attachmentUrl: '',
    }) !== null
  );
  assert.ok(
    validateNoticeInput({
      title: 'জরুরি নোটিশ',
      body: 'আজ রাত ১০টায় আপডেট হবে।',
      imageUrl: '',
      attachmentUrl: 'ftp://unsafe.link',
    }) !== null
  );
  assert.equal(
    validateNoticeInput({
      title: 'জরুরি নোটিশ',
      body: 'নতুন ডিজাইন যুক্ত করা হয়েছে।',
      imageUrl: '',
      attachmentUrl: 'https://example.com',
    }),
    null
  );

  const cleanNotice = sanitizeNoticePayload({
    id: 'n@1',
    title: '  নতুন ফিচার  ',
    body: '  Date Maker সবার জন্য উন্মুক্ত করা হলো। ',
    imageUrl: '',
    attachmentUrl: 'https://example.com',
    priority: 'important',
    isPublished: true,
    authorName: 'Niloy Ahmed Hemal',
    authorPhotoUrl: '',
  });
  assert.equal(cleanNotice.id, 'n-1');
  assert.equal(cleanNotice.priority, 'important');

  const sortedNotices = sortNoticesByRecent([
    { ...cleanNotice, id: 'old', createdAt: '2026-12-01T00:00:00.000Z' },
    { ...cleanNotice, id: 'new', createdAt: '2026-12-12T00:00:00.000Z' },
  ]);
  assert.equal(sortedNotices[0].id, 'new');

  // Merging registered users + active chat threads for Admin direct messaging
  const users = [
    {
      uid: 'u1',
      fullName: 'Karim',
      shopName: 'Karim Digital',
      photoUrl: '',
      mobile: '01700000001',
      address: 'Dhaka',
      email: 'karim@test.com',
      role: 'user' as const,
      status: 'active' as const,
      voucherCount: 2,
      cvCount: 1,
      adminNote: '',
    },
    {
      uid: 'u2',
      fullName: 'Rahim',
      shopName: 'Rahim Point',
      photoUrl: '',
      mobile: '01700000002',
      address: 'Netrokona',
      email: 'rahim@test.com',
      role: 'user' as const,
      status: 'active' as const,
      voucherCount: 0,
      cvCount: 0,
      adminNote: '',
    },
  ];
  const threads = [
    {
      userId: 'u1',
      userName: 'Karim',
      shopName: 'Karim Digital',
      userEmail: 'karim@test.com',
      userPhotoUrl: '',
      lastMessage: 'Hello Admin',
      lastSenderRole: 'user' as const,
      unreadByAdmin: 1,
      unreadByUser: 0,
      updatedAt: '2026-12-12T08:00:00.000Z',
    },
  ];

  const contacts = mergeUsersAndChatThreads(users, threads);
  assert.equal(contacts.length, 2);
  assert.equal(contacts[0].userId, 'u1');
  assert.ok(contacts[0].thread !== null);
  assert.equal(contacts[1].userId, 'u2');
  assert.equal(contacts[1].thread, null);

  assert.equal(filterAdminChatContacts(contacts, 'rahim').length, 1);
  assert.equal(filterAdminChatContacts(contacts, 'karim@test.com').length, 1);
});

test('businessLogic handles POS invoice numbering, tax/discount totals, and inventory deduction', () => {
  const nextInv = generateNextInvoiceNumber(
    [{ invoiceNo: 'INV-20261218-0001' }, { invoiceNo: 'INV-20261218-0004' }],
    'INV',
    '2026-12-18'
  );
  assert.equal(nextInv, 'INV-20261218-0005');

  const nextOrd = generateNextOrderNumber([{ orderNo: 'ORD-261218-002' }], '2026-12-18');
  assert.equal(nextOrd, 'ORD-261218-003');

  const totals = computeInvoiceTotals(
    [
      { qty: 2, unitPrice: 150 },
      { qty: 1, unitPrice: 100 },
    ],
    50, // discount
    10, // 10% tax on 350 = 35 -> grandTotal 385
    200 // paid
  );
  assert.equal(totals.subtotal, 400);
  assert.equal(totals.discount, 50);
  assert.equal(totals.taxAmount, 35);
  assert.equal(totals.grandTotal, 385);
  assert.equal(totals.paidAmount, 200);
  assert.equal(totals.dueAmount, 185);
  assert.equal(totals.paymentStatus, 'partial');

  assert.ok(validatePosInvoiceInput({ customerName: ' ', items: [] }) !== null);
  assert.equal(
    validatePosInvoiceInput({
      customerName: 'সজীব আহমেদ',
      items: [{ id: '1', name: 'সিভি প্রিন্ট', qty: 1, unitPrice: 100, total: 100 }],
    }),
    null
  );

  // Inventory stock deduction & purchase adjustment
  const stockItem = {
    id: 'stk-1',
    ownerId: 'u1',
    sku: 'A4-PAPER',
    name: 'A4 রিম কাগজ',
    category: 'কাগজ ও প্রিন্টিং' as const,
    unit: 'রিম',
    purchasePrice: 380,
    sellingPrice: 450,
    stockQty: 20,
    minStockAlert: 5,
    transactions: [],
    createdAt: '2026-12-01T00:00:00.000Z',
  };
  const afterSale = applyInventorySaleDeductions(
    [stockItem],
    [{ id: '1', inventoryId: 'stk-1', name: 'A4 রিম কাগজ', qty: 4, unitPrice: 450, total: 1800 }],
    nextInv,
    '2026-12-18'
  );
  assert.equal(afterSale[0].stockQty, 16);
  assert.equal(afterSale[0].transactions[0].qtyDelta, -4);

  const afterPurchase = adjustInventoryStockItem(afterSale[0], 'purchase', 10, 'নতুন লট', '2026-12-18');
  assert.equal(afterPurchase.stockQty, 26);
  assert.equal(afterPurchase.transactions[0].qtyDelta, 10);
});

test('businessLogic computes merged customer history, dashboard KPIs, P&L reports, and text/CSV utilities', () => {
  const vouchers = [
    {
      id: 'v1',
      voucherNo: 'V-101',
      date: '2026-12-18',
      customerName: 'আরিফুল ইসলাম',
      customerPhone: '01711000111',
      customerAddress: 'ঢাকা',
      paymentMethod: 'নগদ (Cash)' as const,
      items: [{ id: '1', name: 'সিভি প্রিন্ট', qty: 1, unitPrice: 100, total: 100 }],
      subtotal: 100,
      discount: 0,
      grandTotal: 100,
      paidAmount: 60,
      dueAmount: 40,
      note: '',
      layoutMode: 'single' as const,
      theme: 'executive' as const,
      createdAt: '2026-12-18T08:00:00.000Z',
    },
  ];
  const invoices = [
    {
      id: 'inv1',
      ownerId: 'u1',
      invoiceNo: 'INV-20261218-0001',
      date: '2026-12-18',
      customerName: 'আরিফুল ইসলাম',
      customerPhone: '01711000111',
      customerAddress: 'ঢাকা',
      paymentMethod: 'নগদ (Cash)' as const,
      items: [{ id: '1', name: 'ল্যামিনেশন', qty: 2, unitPrice: 50, total: 100 }],
      subtotal: 100,
      discount: 0,
      taxPercent: 0,
      taxAmount: 0,
      grandTotal: 100,
      paidAmount: 100,
      dueAmount: 0,
      paymentStatus: 'paid' as const,
      note: '',
      createdAt: '2026-12-18T09:00:00.000Z',
    },
  ];
  const expenses = [
    {
      id: 'e1',
      ownerId: 'u1',
      date: '2026-12-18',
      category: 'বিদ্যুৎ ও ইন্টারনেট' as const,
      title: 'ইন্টারনেট বিল',
      amount: 50,
      note: '',
      createdAt: '2026-12-18T10:00:00.000Z',
    },
  ];

  const mergedCustomers = mergeCustomersWithOrderHistory([], vouchers, invoices, []);
  assert.equal(mergedCustomers.length, 1);
  assert.equal(mergedCustomers[0].totalOrders, 2);
  assert.equal(mergedCustomers[0].totalSpend, 200);
  assert.equal(mergedCustomers[0].totalDue, 40);

  const metrics = computeBusinessDashboardMetrics(
    vouchers,
    invoices,
    [],
    [],
    expenses,
    [],
    '2026-12-18'
  );
  assert.equal(metrics.todaySales, 200);
  assert.equal(metrics.todayExpenses, 50);
  assert.equal(metrics.monthlyProfit, 150);
  assert.equal(metrics.totalDueOutstanding, 40);
  assert.equal(metrics.chart7Days.length, 7);
  assert.equal(metrics.chart6Months.length, 6);

  const report = computeBusinessReport(vouchers, invoices, expenses, [], 'daily', '2026-12-18');
  assert.equal(report.totalRevenue, 200);
  assert.equal(report.totalExpenses, 50);
  assert.equal(report.netProfit, 150);

  // Formatters & CSV & Page range parser
  assert.equal(convertDigitsToBengali('2026-12-18'), '২০২৬-১২-১৮');
  assert.equal(convertDigitsToEnglish('২০২৬-১২-১৮'), '2026-12-18');
  assert.equal(normalizeDocumentWhitespace('  hello   world \n\n\n line2  '), 'hello world\n\nline2');
  assert.equal(toTitleCaseEnglish('hemal online SERVICE'), 'Hemal Online Service');

  const csv = buildCsvContent(['Name', 'Note'], [['হিমেল', '100, "BD"']]);
  assert.equal(csv.startsWith('\uFEFFName,Note'), true);
  assert.equal(csv.includes('"100, ""BD"""'), true);

  assert.deepEqual(parsePageRangeExpression('1, 3-5, 2, 99', 6), [0, 1, 2, 3, 4]);
  assert.equal(createSeedStaffMembers()[0].role, 'owner_admin');
  assert.equal(createDefaultSystemSettings().invoicePrefix, 'INV');

  assert.ok(validateCustomerInput({ name: 'A', mobile: '017' }) !== null);
  assert.ok(validateInventoryInput({ name: 'A', sellingPrice: -1, stockQty: 0 }) !== null);
  assert.ok(validateExpenseInput({ title: '', amount: 0 }) !== null);
  assert.ok(validateStaffInput({ name: 'A', email: 'bad', mobile: '1' }) !== null);
});


