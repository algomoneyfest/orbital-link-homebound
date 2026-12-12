import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../src/campaign.js';
import { GameSession } from '../src/engine.js';
import { freshProfile } from '../src/progression.js';
import { travelMotion, craneControl } from '../src/playmodes.js';
import { poseCrew } from '../src/renderer.js';
import { Group } from 'three';
const session = (id, mode = 'solo') => { const profile = freshProfile(); profile.chapter = CHAPTERS.findIndex(c => c.id === id); return new GameSession({ profile, mode }); };

test('space drift eases in, coasts on release and has an effective brake without frame-rate dependence', () => {
  const results = [];
  for (const hz of [30, 60, 120]) {
    const p = {}; for (let i = 0; i < hz; i++) travelMotion(p, { x: 1, z: 0 }, 1 / hz, 'drift', 5);
    const moving = p.vx; travelMotion(p, { x: 0, z: 0 }, 1 / hz, 'drift', 5); assert.ok(p.vx > 0 && p.vx < moving);
    for (let i = 0; i < hz / 2; i++) travelMotion(p, { x: 0, z: 0, brake: true }, 1 / hz, 'drift', 5);
    assert.ok(p.vx < .01); results.push(moving);
  }
  assert.ok(Math.max(...results) - Math.min(...results) < .000001);
});

test('travel covers the same distance at 30, 60 and 120 Hz, including coasting and braking', () => {
  for (const mode of ['drift', 'courier']) {
    const results = [30, 60, 120].map(hz => {
      const p = {}; let x = 0, z = 0;
      for (const input of [{ x: .8, z: -.6 }, { x: 0, z: 0 }, { x: .8, z: -.6, boost: true }, { x: 0, z: 0, brake: true }]) {
        for (let i = 0; i < hz; i++) { const motion = travelMotion(p, input, 1 / hz, mode, 5); x += motion.dx; z += motion.dz; }
      }
      return { x, z };
    });
    for (const point of results) assert.ok(Math.hypot(point.x - results[0].x, point.z - results[0].z) < 1e-9, `${mode} displacement, not only velocity, is refresh-independent`);
  }
});

test('a keyboard diagonal cannot move a crane faster than the touch stick', () => {
  const game = session('crane'), p = game.state.players[0]; p.crane = 'crane-a';
  const crane = game.state.props.find(c => c.id === p.crane), start = { x: crane.hookX, z: crane.hookZ };
  craneControl(game.state, p, { x: 1, z: 1 }, .05, () => {});
  assert.ok(Math.abs(Math.hypot(crane.hookX - start.x, crane.hookZ - start.z) - .25) < 1e-9);
});

test('courier checkpoints require the living team together and cannot be farmed or skipped', () => {
  const game = session('courier', 'coop'), pad = game.state.props.find(p => p.id === 'courier-a');
  Object.assign(game.state.players[0], { x: pad.x, z: pad.z }); game.tick(.05, [{}, {}]); assert.equal(game.state.visited.length, 0);
  Object.assign(game.state.players[1], { x: pad.x + 1, z: pad.z }); game.tick(.05, [{}, {}]); assert.deepEqual(game.state.visited, [pad.id]);
  game.tick(.05, [{}, {}]); assert.equal(game.state.visited.length, 1);
  const last = game.state.props.find(p => p.id === 'courier-c'); for (const p of game.state.players) { p.x = last.x; p.z = last.z; } game.tick(.05, [{}, {}]); assert.equal(game.state.visited.length, 1);
});

test('two cranes carry separate numbered pieces, wrong sockets do not solve the bridge, and dropped pieces remain usable', () => {
  const game = session('crane', 'coop'), [a, b] = game.state.players;
  const cranes = game.state.props.filter(p => p.type === 'crane');
  a.crane = cranes[0].id; b.crane = cranes[1].id;
  for (const player of [a, b]) craneControl(game.state, player, { fire: true }, .016, () => {});
  assert.equal(new Set(cranes.map(c => c.carryFreight)).size, 2);
  for (const player of [a, b]) craneControl(game.state, player, {}, .016, () => {});
  cranes[0].hookX = 5; cranes[0].hookZ = -7;
  craneControl(game.state, a, { fire: true }, .016, () => {}); assert.equal(game.state.assembled.length, 0);
  craneControl(game.state, a, {}, .016, () => {}); craneControl(game.state, a, { fire: true }, .016, () => {});
  craneControl(game.state, a, {}, .016, () => {}); cranes[0].hookX = -5;
  craneControl(game.state, a, { fire: true }, .016, () => {}); assert.deepEqual(game.state.assembled, ['bridge-socket-a']);
  cranes[1].hookX = 5; cranes[1].hookZ = -7; craneControl(game.state, b, { fire: true }, .016, () => {});
  assert.equal(game.state.assembled.length, 2);
});

test('reloading or changing player count safely lowers any carried crane part, preserving completed work', () => {
  const game = session('crane', 'coop'), p = game.state.players[1]; p.crane = 'crane-b';
  craneControl(game.state, p, { fire: true, x: .2 }, .05, () => {});
  const reloaded = new GameSession({ profile: game.profile, mode: 'solo', checkpoint: game.checkpoint() });
  assert.equal(reloaded.state.players[0].crane, null);
  assert.ok(reloaded.state.props.filter(p => p.type === 'freight').every(p => !p.lifted && reloaded.walkable(p.x, p.z)));
  assert.ok(reloaded.state.props.filter(p => p.type === 'crane').every(p => !p.carryFreight));
});

test('the three breathers are genuinely non-combat, not robot waves with different text', () => {
  for (const id of ['spacewalk', 'courier', 'crane']) {
    const game = session(id);
    for (let frame = 0; frame < 600; frame++) game.tick(1 / 60, [{ fire: true }]);
    assert.equal(game.state.enemies.length, 0); assert.equal(game.state.shots, 0); assert.equal(game.state.phase, 'playing');
  }
});

test('vehicle and astronaut poses never assume that a rover has arms or a rigged body', () => {
  const rover = new Group(); rover.userData.vehicle = true;
  assert.doesNotThrow(() => poseCrew(rover, { speed: 8, hp: 100 }, 1, .016));
  const astronaut = new Group(); poseCrew(astronaut, { speed: 1, hp: 100, travelMode: 'drift', x: 0 }, 1, .016);
  assert.ok(astronaut.position.y > .2); assert.ok(Number.isFinite(rover.position.y));
});
