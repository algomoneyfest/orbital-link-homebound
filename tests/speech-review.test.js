import test from 'node:test';
import assert from 'node:assert/strict';
import { spokenScript } from '../src/voice-inventory.js';
import { currentSpeechReview } from '../src/speech-review.js';

const job = spokenScript()[0], key = `${job.locale}/${job.id}`;
const manifest = { clips: { [key]: { ...job, hash: 'current', audioSha256: 'a'.repeat(64), seconds: 5 } } };
const report = (hash, extras = {}) => ({ method: 'fixture', clips: { [key]: { hash, audioSha256: 'a'.repeat(64), expected: job.text, result: 'automatic-checks-pass', flags: [], ...extras } } });

test('a superseded green speech review never approves the replacement take', () => {
  const review = currentSpeechReview(manifest, [report('old')]);
  assert.equal(review.expected, spokenScript().length); assert.equal(review.counts['not-reviewed'], 1);
  assert.equal(review.counts.missing, spokenScript().length-1); assert.equal(review.counts['automatic-checks-pass'], 0);
});

test('a second recognizer can provide evidence but cannot hide a conflicting flag', () => {
  const review = currentSpeechReview(manifest, [report('current'), report('current', { result: 'review-needed', flags: ['Long internal pause'] })]);
  assert.equal(review.clips[0].status, 'review-needed'); assert.equal(review.clips[0].reviews.length, 2);
  assert.equal(review.clips[0].actingReview, 'pending');
});

test('matching text, speaker and locale are required before current audio can be reviewed', () => {
  const changed = structuredClone(manifest); changed.clips[key].text = 'Previous version';
  assert.equal(currentSpeechReview(changed, [report('current')]).clips[0].status, 'outdated-script');
  const good = currentSpeechReview(manifest, [report('current')]);
  assert.equal(good.clips[0].status, 'automatic-checks-pass');
  assert.equal(good.clips[0].actingReview, 'pending', 'ASR is not a listener or an acting evaluation');
});

test('matching script hashes cannot approve different audio bytes or legacy unbound reviews', () => {
  for (const audioSha256 of ['b'.repeat(64), undefined]) {
    const result = currentSpeechReview(manifest, [report('current', { audioSha256 })]);
    assert.equal(result.clips[0].status, 'not-reviewed');
  }
});
