import { CHAPTERS, WEAPONS, UPGRADES, DECISIONS } from './campaign.js';
import { validateRpg } from './rpg.js';
import { gadgetFor } from './equipment.js';
import { validateAlbum } from './crew-album.js';
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export const finite = n => typeof n === 'number' && Number.isFinite(n);
export const freshProfile = () => ({ schema: 2, chapter: 0, completed: [], salvage: 0, upgrades: { hull: 0, damage: 0, cooling: 0, rescue: 0 }, weapons: ['pulse'], loadout: ['pulse', 'pulse'], novaBank: [0, 0], choices: {}, rescued: [], names: ['Pilot', 'Engineer'], endings: [], xp: 0, roles: ['vanguard', 'engineer'], gadgets: ['none', 'none'], album: [], records: {} });
export function validateProfile(raw) {
  if (!raw || raw.schema !== 2 || !Number.isInteger(raw.chapter) || raw.chapter < 0 || raw.chapter >= CHAPTERS.length) return null;
  const p = freshProfile(); p.chapter = raw.chapter;
  Object.assign(p, validateRpg(raw, CHAPTERS.map(c => c.id)));
  p.gadgets = [0, 1].map(i => gadgetFor({ xp: p.xp, gadgets: raw.gadgets }, i));
  p.album = validateAlbum(raw.album);
  if (raw.replay && Number.isInteger(raw.replay.returnChapter) && raw.replay.returnChapter >= 0 && raw.replay.returnChapter < CHAPTERS.length) p.replay = { returnChapter: raw.replay.returnChapter };
  p.salvage = finite(raw.salvage) ? clamp(Math.floor(raw.salvage), 0, 99999) : 0;
  p.completed = [...new Set((Array.isArray(raw.completed) ? raw.completed : []).filter(i => Number.isInteger(i) && i >= 0 && i < CHAPTERS.length))];
  p.rescued = [...new Set((Array.isArray(raw.rescued) ? raw.rescued : []).filter(id => typeof id === 'string' && id.length < 40))].slice(0, 100);
  p.weapons = WEAPONS.filter(w => w.id === 'pulse' || (Array.isArray(raw.weapons) && raw.weapons.includes(w.id))).map(w => w.id);
  p.loadout = p.loadout.map((fallback, i) => p.weapons.includes(raw.loadout?.[i]) ? raw.loadout[i] : fallback);
  p.novaBank = p.novaBank.map((fallback, i) => finite(raw.novaBank?.[i]) ? clamp(Math.floor(raw.novaBank[i]), 0, 3) : fallback);
  for (const upgrade of UPGRADES) p.upgrades[upgrade.id] = clamp(Math.floor(Number(raw.upgrades?.[upgrade.id]) || 0), 0, upgrade.max);
  for (const [key, decision] of Object.entries(DECISIONS)) if (decision.options.some(o => o.id === raw.choices?.[key])) p.choices[key] = raw.choices[key];
  p.names = p.names.map((fallback, i) => typeof raw.names?.[i] === 'string' ? raw.names[i].replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 20) || fallback : fallback);
  p.endings = [...new Set((Array.isArray(raw.endings) ? raw.endings : []).filter(s => typeof s === 'string' && /^(home|planet|ship)-(shield|engine)-(pip|ori)$/.test(s)))];
  return p;
}
export function upgradeCost(profile, id) {
  const item = UPGRADES.find(u => u.id === id); return item ? item.cost + (profile.upgrades[id] || 0) * 20 : Infinity;
}
export function buyUpgrade(profile, id) {
  const item = UPGRADES.find(u => u.id === id), cost = upgradeCost(profile, id);
  if (!item || profile.upgrades[id] >= item.max || profile.salvage < cost) return false;
  profile.salvage -= cost; profile.upgrades[id]++; return true;
}
export function makeChoice(profile, key, option) {
  if (!DECISIONS[key]?.options.some(o => o.id === option)) return false;
  profile.choices[key] = option; return true;
}
