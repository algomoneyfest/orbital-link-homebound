import test from 'node:test';
import assert from 'node:assert/strict';
import { compareHostedDocument } from '../tools/document-comparison.js';
const original = '<html><head><script src="./assets/game.js"></script></head><body>Rescue</body></html>';
const origin = 'https://private.example.invalid';
test('identical HTML and provider insertions stay separate from source modifications', () => {
  assert.equal(compareHostedDocument(original, original, origin).exact, true);
  const inserted = original.replace('</head>', '<script src="/runtime.js?temporary=secret-fixture"></script></head>');
  const result = compareHostedDocument(original, inserted, origin);
  assert.equal(result.exact, false); assert.equal(result.sourcePreservedBySingleInsertion, true); assert.equal(result.originalScriptReferencesPreserved, true);
  assert.equal(result.scripts[0].externalScript, origin + '/runtime.js');
  assert.ok(!JSON.stringify(result).includes('secret-fixture'));
  assert.equal(compareHostedDocument(original, original.replace('Rescue', 'Changed story'), origin).sourcePreservedBySingleInsertion, false);
  assert.equal(compareHostedDocument(original, original.replace('game.js', 'different.js'), origin).originalScriptReferencesPreserved, false);
});
test('inline hosting code is fingerprinted, not copied into the report', () => {
  const inserted = original.replace('</body>', '<script>window.token="secret-fixture";</script></body>');
  const result = compareHostedDocument(original, inserted, origin);
  assert.equal(result.scripts[0].inlineSha256.length, 64); assert.ok(result.scripts[0].inlineCharacters > 0);
  assert.ok(!JSON.stringify(result).includes('secret-fixture'));
});
