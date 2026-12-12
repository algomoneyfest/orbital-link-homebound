import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../src/campaign.js';
import { ENCOUNTERS } from '../src/encounters.js';
import { GameSession } from '../src/engine.js';
import { freshProfile } from '../src/progression.js';
const run = (game, seconds, input = []) => { for (let i = 0; i < Math.ceil(seconds * 60); i++) game.tick(1/60, input); };

test('every authored reinforcement has a unique id and a valid arrival position', () => {
  const seen = new Set();
  for (const level of CHAPTERS) {
    const game = new GameSession({ level });
    for (const encounter of ENCOUNTERS[level.id] || []) for (const wave of encounter.waves) for (const enemy of wave) {
      assert.ok(!seen.has(enemy.id)); seen.add(enemy.id);
      assert.ok(game.walkable(enemy.x, enemy.z), level.id + '/' + enemy.id + ' is inside geometry');
    }
  }
});
test('reinforcements wait for actual progress and show a harmless warning first', () => {
  const game = new GameSession(), initial = game.level.enemies.length; run(game, 10);
  assert.equal(game.state.enemies.length, initial);
  game.state.activated.push('garden-power'); run(game, .1);
  assert.equal(game.state.enemies.length, initial); assert.equal(game.state.warnings.length, 2);
  run(game, 1.9); assert.equal(game.state.enemies.length, initial + 2); assert.equal(game.state.players[0].hp, 100);
});
test('finite encounters finish once and never respawn after completion or reload', () => {
  const game = new GameSession(); game.state.activated.push('garden-power'); run(game, 2);
  for (const enemy of game.state.enemies.filter(e => e.id.startsWith('bridge-'))) game.defeat(enemy, game.state.players[0]);
  run(game, 2);
  for (const enemy of game.state.enemies.filter(e => e.id.startsWith('bridge-'))) game.defeat(enemy, game.state.players[0]);
  run(game, .1);
  assert.deepEqual(game.state.cleared, ['bridge-rescue']); const count = game.state.enemies.length;
  const save = game.checkpoint(), restored = new GameSession({ checkpoint: save, profile: save.profile }); run(restored, 5);
  assert.equal(restored.state.enemies.length, count); assert.equal(restored.state.encounters[0].phase, 'complete');
});
test('the planet choice has a usable benefit even after the last civilian rescue', () => {
  const profile = freshProfile(); profile.choices.destination = 'planet'; profile.upgrades.rescue = 1;
  const game = new GameSession({ profile }); const player = game.state.players[0]; player.hp = 50;
  game.state.activated.push('garden-power'); run(game, 2);
  for (const enemy of game.state.enemies.filter(e => e.id.startsWith('bridge-'))) game.defeat(enemy, player);
  run(game, 2);
  for (const enemy of game.state.enemies.filter(e => e.id.startsWith('bridge-'))) game.defeat(enemy, player);
  run(game, .1); assert.equal(player.hp, 71); run(game, 1); assert.equal(player.hp, 71);
});
test('rescuing a friend asks players to stop nearby robots without damaging the friend', () => {
  const game = new GameSession(), person = game.state.civilians.find(c => c.id === 'noel'), player = game.state.players[0];
  assert.ok(game.rescueThreat(person)); game.interact(player, person, .1, true); assert.equal(person.rescued, false);
  for (const enemy of game.state.enemies) game.defeat(enemy, player);
  game.interact(player, person, .1, true); assert.equal(person.rescued, true);
});
test('Pip and ORI companion choices grant different real final-rescue assistance', () => {
  const p = freshProfile(); p.chapter = CHAPTERS.findIndex(c => c.id === 'homebound'); p.choices.companion = 'pip';
  const cargo = new GameSession({ profile: p }); assert.equal(cargo.state.players[0].nova, 2);
  p.choices.companion = 'ori'; const aid = new GameSession({ profile: p }); aid.state.players[0].hp = 10; run(aid, .1);
  assert.equal(aid.state.firstAid, 0); assert.equal(aid.state.players[0].hp, 55);
});
test('Nova choice bonuses add to carried charges, stay capped, and never refill on checkpoint reload', () => {
  for (const mode of ['solo', 'coop']) for (const bank of [0, 1, 2, 3]) {
    for (const choices of [{ companion: 'pip' }, { destination: 'ship' }, { companion: 'pip', destination: 'ship' }]) {
      const profile = freshProfile(); profile.chapter = CHAPTERS.findIndex(c => c.id === 'homebound'); profile.novaBank = [bank, bank]; profile.choices = choices;
      const game = new GameSession({ profile, mode });
      const bonus = Number(choices.companion === 'pip') + Number(choices.destination === 'ship');
      for (const player of game.state.players) {
        assert.equal(player.nova, Math.min(3, Math.max(1, bank) + bonus));
        assert.equal(player.energy, choices.companion === 'pip' ? 35 : 0);
        player.nova--; player.energy = 12;
      }
      const checkpoint = game.checkpoint();
      const restored = new GameSession({ profile, mode, checkpoint });
      assert.deepEqual(restored.state.players.map(p => [p.nova, p.energy]), game.state.players.map(p => [p.nova, p.energy]));
    }
  }
});
test('sentry aiming is telegraphed before a shot and locks its aim instead of tracking forever', () => {
  const game = new GameSession(); const e = game.makeEnemy({ id: 'test', type: 'sentry', x: 0, z: 10 }); game.state.enemies = [e];
  game.state.activated.push('garden-power');
  run(game, 1.2); assert.ok(e.aimTime > 0); assert.equal(game.state.bullets.length, 0);
  const angle = e.shotAngle; game.state.players[0].x = 2; run(game, .4); assert.equal(e.shotAngle, angle);
  run(game, 1); assert.ok(e.cooldown > 0);
});
