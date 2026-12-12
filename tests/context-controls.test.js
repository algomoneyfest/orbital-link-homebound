import test from 'node:test';
import assert from 'node:assert/strict';
import { contextActions, checkpointWaiting, supplementaryGuide } from '../src/context-controls.js';
import { CHAPTERS } from '../src/campaign.js';
import { GameSession } from '../src/engine.js';
import { MODE_COPY } from '../src/playmode-copy.js';

test('the supplementary flight guide does not repeat the mission instruction in any locale', () => {
  for (const chapter of CHAPTERS.filter(chapter => chapter.flight)) {
    const guide = chapter.goals.find(goal => goal.metric === 'activated')?.help;
    if (!guide) continue;
    for (const locale of ['en', 'es', 'pt', 'fr', 'de', 'it']) {
      assert.equal(supplementaryGuide(guide[locale], ` ${guide[locale]} `), '');
    }
  }
  assert.equal(supplementaryGuide('Hold Interact.', '  Hold\nInteract. '), '');
  assert.equal(supplementaryGuide('Stop the pirates.', 'Follow the lights.'), 'Follow the lights.');
  assert.equal(supplementaryGuide('Instruction', undefined), '');
});

test('activity controls expose only meaningful actions for either player and input device', () => {
  const crane = CHAPTERS.find(c => c.id === 'crane');
  assert.deepEqual(contextActions(crane), [{ id: 'interact', meaning: 'interact' }]);
  assert.deepEqual(contextActions(crane, { crane: 'crane-b' }).map(a => a.meaning), ['craneGrab', 'craneLeave']);
  for (const id of ['courier', 'spacewalk']) {
    const actions = contextActions(CHAPTERS.find(c => c.id === id));
    assert.ok(actions.every(a => !['fire', 'nova', 'changeWeapon'].includes(a.id)));
    assert.equal(actions.find(a => a.id === 'shield').meaning, 'brake');
  }
  assert.ok(contextActions().some(a => a.id === 'changeWeapon'));
  for (const line of Object.values(MODE_COPY)) for (const locale of ['en', 'es', 'pt', 'fr', 'de', 'it']) assert.ok(line[locale]?.trim());
});

test('the checkpoint names the missing partner only when someone is actually waiting', () => {
  const game = new GameSession({ level: CHAPTERS.find(c => c.id === 'courier'), mode: 'coop' }), s = game.state;
  assert.equal(checkpointWaiting(s), null);
  const pad = s.props.find(p => p.type === 'checkpoint'); Object.assign(s.players[1], { x: pad.x, z: pad.z });
  assert.deepEqual(checkpointWaiting(s).names, ['Pilot']);
  Object.assign(s.players[0], { x: pad.x, z: pad.z }); assert.equal(checkpointWaiting(s), null);
  game.tick(.016, [{}, {}]); assert.equal(s.visited.length, 1);
});

test('braking is not an invisible shield and non-combat keys cannot waste a saved Nova', () => {
  for (const id of ['courier', 'spacewalk', 'crane']) {
    const game = new GameSession({ level: CHAPTERS.find(c => c.id === id) }), p = game.state.players[0];
    p.nova = 2; game.tick(.05, [{ shield: true, nova: true, fire: true }]);
    assert.equal(p.nova, 2); assert.equal(p.shielding, false); assert.equal(p.shieldEnergy, 100); assert.equal(game.state.shots, 0);
  }
});
