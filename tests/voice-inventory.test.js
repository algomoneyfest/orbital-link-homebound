import test from 'node:test';
import assert from 'node:assert/strict';
import { spokenScript, voiceInventory } from '../src/voice-inventory.js';
const complete = () => ({ clips: Object.fromEntries(spokenScript().map(job => [`${job.locale}/${job.id}`, { ...job, file: `${job.locale}-${job.id}.mp3`, audioSha256: 'a'.repeat(64), seconds: 3, bytes: 1000, ...(job.speaker === 'sera' ? { casting: { synthetic: true, reference: job.locale === 'es' ? 'Kokoro ef_dora' : 'Kokoro af_sarah', referenceSha256: '0'.repeat(64), listeningApproval: 'pending' } } : {}) }])) });
test('a release needs every current spoken line in every supported language, not an obsolete fixed count', () => {
  const manifest = complete(); assert.equal(spokenScript().length, 384); assert.deepEqual(voiceInventory(manifest).issues, []);
  delete manifest.clips['es/spacewalk.intro.0']; assert.ok(voiceInventory(manifest).issues.some(i => i.includes('Missing voice')));
});
test('a file count alone cannot approve old dialogue, a wrong speaker or a path escape', () => {
  const manifest = complete(), clip = manifest.clips['es/garden.intro.1'];
  clip.text = 'Old plot'; clip.speaker = 'atlas'; clip.file = '../../other-project.mp3';
  const report = voiceInventory(manifest); assert.ok(report.issues.some(i => i.includes('Outdated'))); assert.ok(report.issues.some(i => i.includes('Unsafe')));
});

test('release inventory rejects the old Sera casting even when its text still matches', () => {
  const manifest = complete();
  delete manifest.clips['es/garden.intro.1'].casting;
  assert.ok(voiceInventory(manifest).issues.some(i => i.includes('Sera female casting provenance missing: es/garden.intro.1')));
});

test('release inventory requires a physical audio checksum, not only the source text id', () => {
  const manifest = complete(); delete manifest.clips['es/garden.intro.0'].audioSha256;
  assert.ok(voiceInventory(manifest).issues.includes('Audio fingerprint missing: es/garden.intro.0'));
});
