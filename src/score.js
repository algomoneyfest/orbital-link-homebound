// Original, deterministic arrangements. No samples, licensed melodies or network.
// A common six-note identity is reharmonised for each dramatic situation.
export const SCORES = {
  transit: { bpm:110, roots:[45,48,50,55], lead:[0,7,12,14,16,14,19,12], drums:.7, density:4, pad:.03 },
  arrival: { bpm:90, roots:[48,53,55,48], lead:[0,4,7,12,16,19,16,12], drums:.3, density:4, pad:.036 },
  bridge: { bpm:80, roots:[48,53,55,48], lead:[0,4,7,12,11,7,4,2], drums:0, density:8, pad:.037 },
  navigation: { bpm:102, roots:[45,50,48,55], lead:[0,7,14,12,4,7,16,14], drums:.45, density:4, pad:.029 },
  discovery: { bpm:74, roots:[48,50,53,55], lead:[0,7,11,14,12,7,4,2], drums:0, density:8, pad:.034 },
  pirates: { bpm:126, roots:[40,43,38,45], lead:[0,7,12,15,14,7,10,12], drums:1.05, density:2, pad:.029 },
  menu: { bpm: 112, roots: [45, 41, 48, 43], lead: [0, 7, 12, 16, 14, 7, 12, 4], drums: 1, density: 2, pad: .026 },
  garden: { bpm: 88, roots: [48, 53, 45, 55], lead: [0, 4, 7, 11, 7, 4, 14, 12], drums: .25, density: 8, pad: .031 },
  exploration: { bpm: 96, roots: [45, 48, 41, 43], lead: [0, 7, 12, 10, 7, 3, 14, 12], drums: .48, density: 4, pad: .027 },
  interior: { bpm: 100, roots: [38, 41, 36, 43], lead: [0, 7, 10, 12, 7, 2, 10, 7], drums: .65, density: 4, pad: .025 },
  convoy: { bpm: 118, roots: [43, 46, 41, 48], lead: [0, 7, 12, 15, 12, 7, 10, 17], drums: 1, density: 2, pad: .023 },
  boss: { bpm: 132, roots: [38, 34, 41, 36], lead: [0, 7, 12, 14, 15, 12, 7, 10], drums: 1.2, density: 2, pad: .028 },
  story: { bpm: 76, roots: [45, 41, 48, 43], lead: [0, 7, 12, 4, 7, 16, 14, 12], drums: 0, density: 8, pad: .026 },
  victory: { bpm: 108, roots: [48, 53, 55, 48], lead: [0, 4, 7, 12, 16, 14, 12, 7], drums: .8, density: 4, pad: .032 },
};
export const scoreFor = stage => SCORES[stage] || SCORES.exploration;
export function musicScene(level, fightingBoss = false, combatRemaining = true) {
  if(fightingBoss)return 'boss';
  if(level?.bridge)return 'bridge';
  if(level?.requiresAmmo)return combatRemaining ? 'pirates' : 'exploration';
  if(level?.flight)return level.enemies?.length && combatRemaining ? 'pirates' : 'navigation';
  if(level?.darkShip || level?.routeVariant)return 'discovery';
  return ({garden:'garden',greenhouse:'garden',cargo:'convoy',evacuation:'convoy',interior:'interior',finale:'interior'})[level?.theme] || 'exploration';
}
export function cinematicMusic(level, phase = 'intro') {
  if (level?.finalAward && phase === 'outro') return 'arrival';
  if (phase === 'outro' && ['homebound','answer-call','three-stars'].includes(level?.id)) return 'transit';
  if (phase === 'outro') return level?.bridge ? 'bridge' : 'victory';
  if (level?.bridge) return 'bridge';
  if (level?.derelict || level?.darkShip || level?.routeVariant) return 'discovery';
  if (level?.flight) return level.enemies?.length ? 'pirates' : 'transit';
  return level?.requiresAmmo ? 'pirates' : 'story';
}
export const frequency = note => 440 * 2 ** ((note - 69) / 12);
export function scoreFrame(stage, step) {
  const score = scoreFor(stage), beat = 60 / score.bpm / 4;
  const n = Math.max(0, Math.floor(step)), root = score.roots[Math.floor(n / 32) % score.roots.length], notes = [];
  if (n % 32 === 0) for (const offset of [0, ['garden','victory','arrival','bridge'].includes(stage) ? 4 : 3, 7, 14]) notes.push({ midi: root + 12 + offset, duration: beat * 30, gain: score.pad, shape: 'sine' });
  if (n % 4 === 0) notes.push({ midi: root + (n % 16 === 12 ? 12 : 0), duration: beat * 2.7, gain: .12, shape: 'triangle' });
  if (n % score.density === 0) notes.push({ midi: root + 24 + score.lead[Math.floor(n / score.density) % score.lead.length], duration: beat * 2.1, gain: stage === 'boss' ? .052 : .038, shape: 'sawtooth' });
  return { beat, notes, kick: score.drums && n % 8 === 0, snare: score.drums && n % 8 === 4, hat: score.drums && n % 2 === 1, drumGain: score.drums };
}
export const MIX_DEFAULTS = { volume: .8, musicVolume: .72, effectsVolume: .8, voiceVolume: .95 };
export function mixLevel(options, key) {
  const value = options[key]; return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : MIX_DEFAULTS[key] ?? 1;
}
