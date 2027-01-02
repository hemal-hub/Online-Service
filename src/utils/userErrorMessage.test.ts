import assert from 'node:assert/strict';
import test from 'node:test';
import { formatUserSafeErrorMessage } from './userErrorMessage.ts';

test('maps structured Firestore permission error JSON to safe Bengali message without leaking authInfo or path', () => {
  const rawJson = JSON.stringify({
    error: 'Missing or insufficient permissions.',
    authInfo: {
      userId: 'secret-uid-123',
      email: 'owner@example.com',
      emailVerified: true,
    },
    operationType: 'write',
    path: 'users/secret-uid-123/customers/cust-1',
  });

  const msg = formatUserSafeErrorMessage(new Error(rawJson), 'সেভ করা যায়নি।');
  assert.ok(msg.includes('Firestore Rules'));
  assert.ok(!msg.includes('secret-uid-123'));
  assert.ok(!msg.includes('owner@example.com'));
  assert.ok(!msg.includes('users/'));
  assert.ok(!msg.includes('{'));
});

test('preserves friendly Bengali validation errors verbatim and hides unknown JSON payloads', () => {
  assert.equal(
    formatUserSafeErrorMessage(new Error('ছবির সাইজ ১০ MB এর বেশি হতে পারবে না।'), 'fallback'),
    'ছবির সাইজ ১০ MB এর বেশি হতে পারবে না।'
  );
  assert.equal(
    formatUserSafeErrorMessage(new Error('{"internal":"details"}'), 'ছবি আপলোড করা যায়নি।'),
    'ছবি আপলোড করা যায়নি।'
  );
});

test('maps quota exceeded errors cleanly', () => {
  const msg = formatUserSafeErrorMessage(new Error('Quota exceeded.'), 'fallback');
  assert.ok(msg.includes('লিমিট'));
});
