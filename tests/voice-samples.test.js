import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spokenScript } from '../src/voice-inventory.js';
import { sampleEntries, currentSampleReview, loadVoiceSamples } from '../public/voice-sample-data.js';

test('the private listening guide exposes every current line in each language', () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/assets/voices/manifest.json', import.meta.url), 'utf8'));
  for (const locale of ['en', 'es', 'pt', 'fr', 'de', 'it']) {
    const entries = sampleEntries(manifest, { locale, group: 'all' });
    const jobs = spokenScript().filter(job => job.locale === locale);
    assert.equal(entries.length, jobs.length);
    for (const job of jobs) assert.ok(entries.some(entry => entry.id === job.id && entry.clip.text === job.text));
    for (const group of ['crew', 'retakes', 'journeys']) assert.ok(sampleEntries(manifest, { locale, group }).every(entry => entry.clip?.file));
  }
});
test('a stale or missing listening report cannot make an unchecked recording look approved', () => {
  const key = 'es/garden.intro.0', clip = { locale: 'es', hash: 'take2', audioSha256: 'a'.repeat(64), speaker: 'ori' };
  const manifest = { clips: { [key]: clip } };
  const stale = { clips: { [key]: { hash: 'take1', audioSha256: 'a'.repeat(64), status: 'automatic-checks-pass' } } };
  assert.equal(currentSampleReview(stale, key, clip), null);
  assert.equal(sampleEntries(manifest, { locale: 'es', group: 'review', review: stale }).length, 1);
  assert.equal(sampleEntries(manifest, { locale: 'es', group: 'review' }).length, 1);
  const current = { clips: { [key]: { hash: clip.hash, audioSha256: clip.audioSha256, status: 'automatic-checks-pass' } } };
  assert.equal(sampleEntries(manifest, { locale: 'es', group: 'review', review: current }).length, 0);
  current.clips[key].status = 'review-needed';
  assert.equal(sampleEntries(manifest, { locale: 'es', group: 'review', review: current }).length, 1);
});
test('late optional metadata is settled before the single sample render, and failed metadata stays pending', async () => {
  let finishReview, delivered = 0;
  const manifest = { clips: {} }, review = { clips: {} };
  const loading = loadVoiceSamples(url => url === 'voice-review.json' ? new Promise(resolve => { finishReview = () => resolve({ ok: true, json: async () => review }); }) : Promise.resolve({ ok: true, json: async () => manifest })).then(data => { delivered++; return data; });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(delivered, 0);
  finishReview();
  assert.deepEqual(await loading, { manifest, review });
  assert.equal(delivered, 1);
  const unavailable = await loadVoiceSamples(url => url === 'voice-review.json' ? Promise.reject(Error('offline')) : Promise.resolve({ ok: true, json: async () => manifest }));
  assert.deepEqual(unavailable, { manifest, review: null });
});
