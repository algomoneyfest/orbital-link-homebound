export const ROLES = ['vanguard', 'engineer', 'scout'];
export const roleFor = role => ROLES.includes(role) ? role : 'vanguard';
export const rankFor = xp => Math.min(12, 1 + Math.floor(Math.sqrt(Math.max(0, Number(xp) || 0) / 70)));
export const xpForRank = rank => (Math.max(1, rank) - 1) ** 2 * 70;
export const sanitizeName = (name, fallback = 'Pilot') => typeof name === 'string' ? name.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 20) || fallback : fallback;
export function missionMedals(state, level) {
  if (state.phase !== 'complete') return 0;
  const supplies = (level.props || []).filter(p => p.type === 'cache');
  return 1 + Number(supplies.every(p => state.caches.includes(p.id))) + Number(state.damageTaken <= 45 * state.players.length);
}
export function awardMission(profile, state, level) {
  const medals = missionMedals(state, level); if (!medals) return null;
  profile.records ||= {};
  const previous = profile.records[level.id], improvement = Math.max(0, medals - (previous?.medals || 0));
  const xp = (previous ? 0 : 100) + improvement * 35, before = rankFor(profile.xp);
  profile.xp = Math.min(20000, (profile.xp || 0) + xp);
  const record = { medals: Math.max(medals, previous?.medals || 0), bestSeconds: Math.min(previous?.bestSeconds ?? Infinity, Math.max(0, state.time)), completions: Math.min(999, (previous?.completions || 0) + 1) };
  profile.records[level.id] = record;
  return { medals, xp, previousRank: before, rank: rankFor(profile.xp), improved: improvement > 0 };
}
export function validateRpg(raw, chapterIds) {
  const records = {};
  for (const id of chapterIds) {
    const entry = raw?.records?.[id];
    if (!entry || !Number.isInteger(entry.medals) || entry.medals < 1 || entry.medals > 3 || !Number.isFinite(entry.bestSeconds) || entry.bestSeconds < 0) continue;
    records[id] = { medals: entry.medals, bestSeconds: Math.min(100000, entry.bestSeconds), completions: Math.min(999, Math.max(1, Math.floor(entry.completions) || 1)) };
  }
  return { xp: Number.isFinite(raw?.xp) ? Math.min(20000, Math.max(0, Math.floor(raw.xp))) : 0, roles: [roleFor(raw?.roles?.[0]), roleFor(raw?.roles?.[1] || 'engineer')], records };
}

