import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../src/campaign.js';
import { GameSession } from '../src/engine.js';
import { navigationTargets } from '../src/navigation.js';

test('the dock guides new players to the turret before asking them to aim at rocks', () => {
  const game = new GameSession({ level: CHAPTERS.find(c => c.id === 'salvage') }), p = game.state.players[0];
  const turret = game.state.props.find(t => t.type === 'turret');
  assert.deepEqual(navigationTargets(game, p).map(t => t.id), [turret.id]);
  game.interact(p, turret, 1 / 60, true);
  assert.ok(navigationTargets(game, p).every(t => t.type === 'rock'));
  game.interact(p, game.nearestInteraction(p), 1 / 60, true);
  assert.ok(navigationTargets(game, p).every(t => t.type === 'rock'), 'leaving does not force mounting again');
});

test('a turret has one operator, locks the hand weapon and becomes free when they leave or fall', () => {
  const game = new GameSession({ level: CHAPTERS.find(c => c.id === 'salvage'), mode: 'coop' }), [p, q] = game.state.players;
  const turret = game.state.props.find(t => t.type === 'turret');
  for (const crew of [p, q]) { crew.x = turret.x; crew.z = turret.z + 1; }
  game.interact(q, turret, 1 / 60, true);
  assert.equal(game.nearestInteraction(p)?.type, 'busy-turret', 'occupied stations remain identifiable but cannot be mounted');
  game.interact(p, turret, 1 / 60, true); assert.equal(p.turret, null);
  game.profile.weapons = ['pulse', 'scatter'];
  game.updatePlayer(q, { changeWeapon: true }, 1 / 60); assert.equal(q.weapon, 'pulse');
  game.interact(q, game.nearestInteraction(q), 1 / 60, true);
  assert.equal(game.nearestInteraction(p)?.id, turret.id);
  game.interact(q, turret, 1 / 60, true); game.damagePlayer(q, 1000);
  assert.equal(q.turret, null); assert.equal(game.nearestInteraction(p)?.id, q.id, 'revival takes priority');
});
