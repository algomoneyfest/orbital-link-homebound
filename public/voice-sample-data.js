// Private listening guide only. An automatic flag is not an acting judgment.
export const samplePlaylists = {
  crew: [['ORI', 'garden.intro.0'], ['Sera', 'garden.intro.1'], ['Atlas', 'foundry.outro.0']],
  retakes: [['Sera · Luz', 'greenhouse.intro.0'], ['Sera · Meteoritos / Meteors', 'salvage.intro.0'], ['ORI · Puente / Bridge', 'garden.intro.2'], ['ORI · Salvamento / Rescue', 'salvage.outro.1']],
  journeys: [['Sera · Rui', 'spacewalk.intro.0'], ['ORI · Semillas / Seeds', 'courier.outro.0'], ['Sera · Pip', 'crane.outro.0']],
};
const speakerName = speaker => ({ ori: 'ORI', sera: 'Sera', atlas: 'Atlas' })[speaker] || 'Equipo / Crew';
export async function loadVoiceSamples(fetcher = globalThis.fetch) {
  const optionalReview = fetcher('voice-review.json', { cache: 'no-store', signal: AbortSignal.timeout(5000) }).then(response => response.ok ? response.json() : null).catch(() => null);
  const response = await fetcher('assets/voices/manifest.json', { cache: 'no-store', signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('Audio unavailable');
  const manifest = await response.json();
  // Render once: a late optional report must never rebuild and stop a sample
  // the visitor has already started listening to.
  return { manifest, review: await optionalReview };
}
export function currentSampleReview(review, key, clip) {
  const result = review?.clips?.[key];
  return result && /^[a-f0-9]{64}$/.test(clip?.audioSha256 || '') && result.audioSha256 === clip.audioSha256 && result.hash === clip.hash ? result : null;
}
export function sampleEntries(manifest, { locale, group = 'crew', review } = {}) {
  const byKey = manifest?.clips || {};
  let list = samplePlaylists[group] || samplePlaylists.crew;
  if (group === 'all' || group === 'review') list = Object.entries(byKey).filter(([key, clip]) => key.startsWith(locale + '/') && clip.locale === locale).map(([key, clip]) => [speakerName(clip.speaker), key.slice(locale.length + 1)]);
  return list.map(([name, id]) => {
    const key = `${locale}/${id}`, clip = byKey[key];
    return { name, id, key, clip, review: currentSampleReview(review, key, clip) };
  }).filter(entry => group !== 'review' || !entry.review || entry.review.status !== 'automatic-checks-pass');
}
