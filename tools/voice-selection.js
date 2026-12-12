// Selection is a technical production decision, never a listening approval.
export function validateVoiceRetake({ key, job, previous, candidate, decision, fingerprint, bytes, reports }) {
  const fail = message => { throw new Error(`${key}: ${message}`); };
  if (!job || !previous || !candidate || !decision) fail('Missing script, current take, candidate or selection decision');
  if (candidate.text !== job.text || candidate.locale !== job.locale || candidate.speaker !== job.speaker) fail('Candidate does not match the current script');
  if (!/^[a-z0-9][a-z0-9._-]*\.mp3$/i.test(candidate.file || '')) fail('Unsafe candidate filename');
  if (!/^[a-f0-9]{64}$/.test(fingerprint || '') || fingerprint !== candidate.audioSha256 || fingerprint !== decision.audioSha256) fail('Candidate recording differs from the reviewed selection');
  if (bytes !== candidate.bytes || bytes <= 0 || !(candidate.seconds > 0)) fail('Invalid audio metadata');
  if (!previous.audioSha256 || previous.audioSha256 !== decision.previousAudioSha256) fail('The current selection changed; compare the takes again');
  if (typeof decision.reason !== 'string' || decision.reason.trim().length < 25) fail('Explain why this take improves the current one');
  const seraReference = candidate.locale === 'es' ? 'Kokoro ef_dora' : 'Kokoro af_sarah';
  if (candidate.speaker === 'sera' && (candidate.casting?.reference !== seraReference || candidate.casting?.synthetic !== true || !/^[a-f0-9]{64}$/.test(candidate.casting?.referenceSha256 || ''))) fail('Missing Sera locale-specific synthetic female casting provenance');
  const reviews = reports.flatMap(report => {
    const review = report.clips?.[key];
    return review?.audioSha256 === fingerprint && review.hash === candidate.hash && review.expected === candidate.text ? [{ method: report.method, ...review }] : [];
  });
  if (!reviews.length || reviews.some(review => !['automatic-checks-pass', 'review-needed'].includes(review.result))) fail('A current, completed transcription review is required');
  const flags = reviews.flatMap(review => review.flags || []);
  if (flags.length && (typeof decision.flagRationale !== 'string' || decision.flagRationale.trim().length < 25)) fail('Explain the remaining automatic flags; do not silently waive them');
  return {
    ...candidate,
    review: flags.length ? 'selected after technical comparison; automatic flags and listening review pending' : 'selected after automatic transcription and signal checks; listening review pending',
    selection: { previousFile: previous.file, previousAudioSha256: previous.audioSha256, reason: decision.reason, flagRationale: decision.flagRationale || null, remainingFlags: [...new Set(flags)], actingReview: 'pending' },
  };
}
