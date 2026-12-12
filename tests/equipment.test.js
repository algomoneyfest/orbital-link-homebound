import test from 'node:test';
import assert from 'node:assert/strict';
import { GADGETS, EQUIPMENT_COPY, equipGadget, gadgetFor, passiveRepair, dodgeDelay } from '../src/equipment.js';
import { freshProfile, validateProfile } from '../src/progression.js';
import { GameSession } from '../src/engine.js';

test('gadgets unlock through rank, are optional, free and independently assigned to local players', () => {
  const p = freshProfile(); assert.equal(gadgetFor(p, 0), 'none'); assert.equal(equipGadget(p, 0, 'boots'), false);
  p.xp = 700; assert.equal(equipGadget(p, 0, 'patch'), true); assert.equal(equipGadget(p, 1, 'boots'), true);
  assert.deepEqual(validateProfile(p).gadgets, ['patch', 'boots']); assert.equal(p.salvage, 0);
  p.xp = 0; assert.deepEqual(validateProfile(p).gadgets, ['none', 'none']);
  assert.equal(equipGadget(p, 2, 'none'), false); assert.equal(equipGadget(p, 0, 'root'), false);
});
test('repair kit works only after a safe break, caps at 60%, and cannot revive the player', () => {
  const p = { hp: 20, maxHp: 100, gadget: 'patch', lastHurtAt: 2, x: 0, z: 0 }, s = { time: 7, enemies: [] };
  assert.equal(passiveRepair(p, s, 1), false); s.time = 8;
  assert.equal(passiveRepair(p, s, 1), true); assert.equal(p.hp, 23);
  s.enemies = [{ x: 1, z: 0 }]; assert.equal(passiveRepair(p, s, 1), false);
  s.enemies = []; passiveRepair(p, s, 100); assert.equal(p.hp, 60);
  p.hp = 0; assert.equal(passiveRepair(p, s, 1), false);
});
test('capacitor and boots change real abilities and survive checkpoints without granting extra items', () => {
  const profile = freshProfile(); profile.xp = 700; profile.gadgets = ['capacitor', 'boots'];
  const game = new GameSession({ profile, mode: 'coop' }), [a, b] = game.state.players;
  game.addEnergy(a, 20); assert.equal(a.energy, 25);
  game.tick(.016, [{}, { x: 1, dash: true }]); assert.equal(b.dashCooldown, 1.35 * .75);
  assert.equal(dodgeDelay(game.profile, b), 1.0125000000000002);
  const again = new GameSession({ profile: game.profile, mode: 'coop', checkpoint: game.checkpoint() });
  assert.deepEqual(again.state.players.map(p => p.gadget), ['capacitor', 'boots']); assert.equal(again.state.players[0].energy, 25);
});
test('equipment explanations have all six supported translations', () => {
  for (const copy of [...Object.values(EQUIPMENT_COPY), ...GADGETS.flatMap(g => [g.name, g.description])]) for (const lang of ['en', 'es', 'pt', 'fr', 'de', 'it']) assert.ok(copy[lang]?.length > 0);
});
