import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getCustomerInitial,
  MAX_CUSTOMER_PHOTO_CHARS,
  mergeCustomersPreservingLocalPhotos,
  sanitizeCustomerPhotoDataUrl,
} from './customerPhoto.ts';

describe('customerPhoto', () => {
  it('accepts valid image base64 data URLs and rejects unsafe or oversized strings', () => {
    const valid = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
    assert.equal(sanitizeCustomerPhotoDataUrl(valid), valid);
    assert.equal(sanitizeCustomerPhotoDataUrl('data:image/png;base64,iVBORw0KGgo='), 'data:image/png;base64,iVBORw0KGgo=');
    assert.equal(sanitizeCustomerPhotoDataUrl('javascript:alert(1)'), '');
    assert.equal(sanitizeCustomerPhotoDataUrl('data:image/svg+xml;base64,PHN2Zz4='), '');
    assert.equal(sanitizeCustomerPhotoDataUrl('https://evil.example/a.jpg'), '');
    assert.equal(
      sanitizeCustomerPhotoDataUrl(`data:image/jpeg;base64,${'A'.repeat(MAX_CUSTOMER_PHOTO_CHARS)}`),
      ''
    );
    assert.equal(sanitizeCustomerPhotoDataUrl(null), '');
  });

  it('extracts clean Bengali or Latin customer initials', () => {
    assert.equal(getCustomerInitial('সালমা খাতুন'), 'স');
    assert.equal(getCustomerInitial('  Rahim'), 'R');
    assert.equal(getCustomerInitial(''), 'গ');
  });

  it('preserves local customer photos when remote docs omit photoDataUrl and prefers remote when present', () => {
    const localPhoto = 'data:image/jpeg;base64,LOCAL==';
    const remotePhoto = 'data:image/jpeg;base64,REMOTE==';
    const merged = mergeCustomersPreservingLocalPhotos(
      [
        { id: 'c1', photoDataUrl: '' },
        { id: 'c2', photoDataUrl: remotePhoto },
        { id: 'c3' },
      ],
      [
        { id: 'c1', photoDataUrl: localPhoto },
        { id: 'c2', photoDataUrl: localPhoto },
      ]
    );
    assert.equal(merged[0].photoDataUrl, localPhoto);
    assert.equal(merged[1].photoDataUrl, remotePhoto);
    assert.equal(merged[2].photoDataUrl, undefined);
  });
});
