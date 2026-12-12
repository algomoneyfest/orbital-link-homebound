import test from 'node:test';
import assert from 'node:assert/strict';
import { validateVoiceRetake } from '../tools/voice-selection.js';
const old = 'a'.repeat(64), fingerprint = 'b'.repeat(64);
function fixture() {
  const job = { text: 'The crew is safe. Let us go home!', locale: 'en', speaker: 'ori' };
  return { key: 'en/test', job, previous: { file: 'old.mp3', audioSha256: old }, candidate: { ...job, hash: 'new-take', audioSha256: fingerprint, file: 'new.mp3', bytes: 500, seconds: 4 }, decision: { audioSha256: fingerprint, previousAudioSha256: old, reason: 'The new take removes an unintended pause and preserves the complete line.' }, fingerprint, bytes: 500, reports: [{ method: 'transcription fixture', clips: { 'en/test': { expected: job.text, hash: 'new-take', audioSha256: fingerprint, result: 'automatic-checks-pass', flags: [] } } }] };
}
test('a technically reviewed replacement preserves provenance without claiming acting approval', () => {
  const selected = validateVoiceRetake(fixture());
  assert.equal(selected.selection.previousFile, 'old.mp3');
  assert.equal(selected.selection.actingReview, 'pending');
  assert.match(selected.review, /listening review pending/);
});
test('stale script, changed files, prior selection changes and stale reviews cannot be selected', () => {
  for (const change of [f => { f.candidate.text = 'An outdated line'; }, f => { f.fingerprint = old; }, f => { f.previous.audioSha256 = fingerprint; }, f => { f.reports[0].clips['en/test'].audioSha256 = old; }, f => { f.candidate.file = '../private.mp3'; }]) {
    const value = fixture(); change(value); assert.throws(() => validateVoiceRetake(value));
  }
});
test('remaining recognition flags must be documented and remain visible, not converted to approval', () => {
  const value = fixture(); value.reports[0].clips['en/test'].flags = ['Long internal pause']; value.reports[0].clips['en/test'].result = 'review-needed';
  assert.throws(() => validateVoiceRetake(value), /remaining automatic flags/);
  value.decision.flagRationale = 'The pause separates two speakers in the written joke; a listening check is still required.';
  const selected = validateVoiceRetake(value); assert.deepEqual(selected.selection.remainingFlags, ['Long internal pause']); assert.match(selected.review, /flags and listening review pending/);
});

test('Sera retakes preserve Spanish casting instead of requiring an English reference', () => {
  const value = fixture();value.job.speaker=value.candidate.speaker='sera';
  value.job.locale=value.candidate.locale='es';
  value.candidate.casting={synthetic:true,reference:'Kokoro ef_dora',referenceSha256:'c'.repeat(64)};
  assert.equal(validateVoiceRetake(value).casting.reference,'Kokoro ef_dora');
  value.candidate.casting.reference='Kokoro af_sarah';
  assert.throws(()=>validateVoiceRetake(value),/locale-specific/);
  value.job.locale=value.candidate.locale='en';
  assert.equal(validateVoiceRetake(value).casting.reference,'Kokoro af_sarah');
});
