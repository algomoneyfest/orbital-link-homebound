import { spokenScript } from './voice-inventory.js';

// Only a review of the currently selected recording can count. A green report
// for a superseded take is evidence about that old take, not its replacement.
export function currentSpeechReview(manifest, reports = []) {
  const clips = spokenScript().map(job => {
    const key = `${job.locale}/${job.id}`, clip = manifest?.clips?.[key];
    if (!clip) return { key, status: 'missing', reviews: [] };
    if (clip.text !== job.text || clip.speaker !== job.speaker || clip.locale !== job.locale) return { key, hash: clip.hash, status: 'outdated-script', reviews: [] };
    const reviews = reports.flatMap(report => {
      const review = report.clips?.[key];
      return /^[a-f0-9]{64}$/.test(clip.audioSha256 || '') && review?.hash === clip.hash && review.audioSha256 === clip.audioSha256 && (review.expected === clip.text || review.result === 'review-error') ? [{ method: report.method, result: review.result, flags: review.flags || [], error: review.error, wordErrorRate: review.wordErrorRate, wordsPerMinute: review.wordsPerMinute }] : [];
    });
    const status = !reviews.length ? 'not-reviewed' : reviews.some(r => r.result !== 'automatic-checks-pass' || r.flags.length) ? 'review-needed' : 'automatic-checks-pass';
    return { key, hash: clip.hash, audioSha256: clip.audioSha256, status, seconds: clip.seconds, actingReview: 'pending', reviews };
  });
  const counts = Object.fromEntries(['missing', 'outdated-script', 'not-reviewed', 'review-needed', 'automatic-checks-pass'].map(status => [status, clips.filter(c => c.status === status).length]));
  return { expected: clips.length, counts, clips, interpretation: 'Automated transcription and signal checks only. Conflicting recognizers remain flagged. Acting, perceived casting and native-language listening are not approved by this report.' };
}
