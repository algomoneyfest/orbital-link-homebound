import test from 'node:test';
import assert from 'node:assert/strict';
import { freshProfile, validateProfile } from '../src/progression.js';
import { CHAPTERS } from '../src/campaign.js';
import { rankFor, sanitizeName, missionMedals, awardMission } from '../src/rpg.js';
import { GameSession } from '../src/engine.js';
test('names and RPG imports reject unsafe data while old profiles still load', () => {
  const p = freshProfile(); p.names = ['<Sera>\u0000', '']; p.xp = Infinity; p.roles = ['root', 'engineer']; p.records.garden = { medals: 999 };
  const valid = validateProfile(p); assert.deepEqual(valid.names, ['Sera', 'Engineer']); assert.equal(valid.xp, 0); assert.equal(valid.roles[0], 'vanguard'); assert.deepEqual(valid.records, {});
  assert.equal(sanitizeName('<Mina>'), 'Mina'); assert.equal(sanitizeName(''), 'Pilot'); assert.equal(rankFor(0), 1); assert.ok(rankFor(1000) > 1);
});
test('mission medals reward success, exploration and protection, never speed', () => {
  const session = new GameSession(), s = session.state; s.phase = 'complete'; s.time = 4000;
  assert.equal(missionMedals(s, CHAPTERS[0]), 2, 'supplies are optional but earn the exploration medal');
  s.caches = CHAPTERS[0].props.filter(p => p.type === 'cache').map(p => p.id);
  assert.equal(missionMedals(s, CHAPTERS[0]), 3); s.damageTaken = 80; assert.equal(missionMedals(s, CHAPTERS[0]), 2);
  s.phase = 'playing'; assert.equal(missionMedals(s, CHAPTERS[0]), 0);
});
test('replays grant only improved-medal XP, no repeated first completion XP', () => {
  const p = freshProfile(), session = new GameSession({ profile: p }); session.state.phase = 'complete';
  session.finishChapter(); const first = session.profile.xp; session.finishChapter(); assert.equal(session.profile.xp, first);
  const replay = awardMission(session.profile, session.state, CHAPTERS[0]); assert.equal(replay.xp, 0); assert.equal(session.profile.xp, first);
  assert.equal(validateProfile(session.profile).records.garden.completions, 2);
});
test('roles offer optional cooperative advantages without locking abilities', () => {
  const session = new GameSession({ mode: 'coop' }); const [p1, p2] = session.state.players;
  p1.x = 0; p1.z = 12; p2.x = 3.7; p2.z = 12; p1.shielding = true;
  assert.equal(session.damagePlayer(p2, 10), false);
  p1.role = 'scout'; p1.energy = 0; session.addEnergy(p1, 10); assert.equal(p1.energy, 12);
  p1.role = 'engineer'; p2.hp = 0; session.interact(p1, p2, 1.61, true); assert.ok(p2.hp > 0);
});
