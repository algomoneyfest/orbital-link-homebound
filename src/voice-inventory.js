import { CHAPTERS } from './campaign.js';
export const VOICE_LOCALES = ['es', 'en', 'pt', 'fr', 'de', 'it'];
export function spokenScript() {
  return CHAPTERS.flatMap(chapter => ['intro', 'outro'].flatMap(phase => chapter[phase].flatMap(line => VOICE_LOCALES.map(locale => ({ id: line.id, locale, speaker: line.speaker, text: line.text[locale] })))));
}
export function voiceInventory(manifest) {
  const expected = spokenScript(), issues = [], selected = new Set();
  for (const job of expected) {
    const key = `${job.locale}/${job.id}`, clip = manifest?.clips?.[key];
    if (!clip) { issues.push(`Missing voice: ${key}`); continue; }
    if (clip.text !== job.text || clip.speaker !== job.speaker || clip.locale !== job.locale) issues.push(`Outdated voice: ${key}`);
    const acceptedCast = clip.casting?.reference === (job.locale === 'es' ? 'Kokoro ef_dora' : 'Kokoro af_sarah');
    if (job.speaker === 'sera' && (clip.casting?.synthetic !== true || !acceptedCast || !/^[a-f0-9]{64}$/.test(clip.casting?.referenceSha256 || ''))) issues.push(`Sera female casting provenance missing: ${key}`);
    if (typeof clip.file !== 'string' || !/^[a-z0-9][a-z0-9._-]*\.mp3$/i.test(clip.file)) issues.push(`Unsafe voice filename: ${key}`);
    else selected.add(clip.file);
    if (!Number.isFinite(clip.seconds) || clip.seconds <= 0 || !Number.isFinite(clip.bytes) || clip.bytes <= 0) issues.push(`Invalid audio metadata: ${key}`);
    if (!/^[a-f0-9]{64}$/.test(clip.audioSha256 || '')) issues.push(`Audio fingerprint missing: ${key}`);
  }
  if (selected.size !== expected.length) issues.push(`Expected ${expected.length} distinct current clips; found ${selected.size}`);
  return { expected: expected.length, selected: [...selected], issues };
}
