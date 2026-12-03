import test from 'node:test';
import assert from 'node:assert/strict';
import {
  amountToWords,
  buildFormattedAddress,
  computePremiumVoucherTotals,
  DEFAULT_CV_DATA,
  formatDisplayDate,
  formatTaka,
  getLocalIsoDate,
  getPersonalProfileRows,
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
