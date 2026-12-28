import assert from 'node:assert/strict';
import test from 'node:test';
import {
  escapeHtml,
  isSafeStylesheetHref,
  sanitizeStyleText,
} from './printDocument.ts';

test('escapeHtml neutralizes script tags and attribute quotes', () => {
  const payload = `<img src=x onerror="alert('xss')">&`;
  assert.equal(
    escapeHtml(payload),
    '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;'
  );
});

test('isSafeStylesheetHref allows https/http/relative and rejects javascript/data/protocol-relative', () => {
  assert.equal(isSafeStylesheetHref('https://fonts.googleapis.com/css2?family=Inter'), true);
  assert.equal(isSafeStylesheetHref('/assets/index.css'), true);
  assert.equal(isSafeStylesheetHref('./print.css'), true);
  assert.equal(isSafeStylesheetHref('javascript:alert(1)'), false);
  assert.equal(isSafeStylesheetHref('data:text/css,body{}'), false);
  assert.equal(isSafeStylesheetHref('//evil.example/a.css'), false);
  assert.equal(isSafeStylesheetHref('https://example.com/a.css\nInjected'), false);
});

test('sanitizeStyleText escapes closing style tags', () => {
  const payload = 'body { color: black; }</style><script>alert(1)</script>';
  assert.equal(
    sanitizeStyleText(payload),
    'body { color: black; }<\\/style><script>alert(1)</script>'
  );
});
