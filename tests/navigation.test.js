import test from 'node:test';
import { CHAPTERS } from '../src/campaign.js';
import assert from 'node:assert/strict';
import { GameSession } from '../src/engine.js';
import { freshProfile } from '../src/progression.js';
import { findRescueRoute, floorLine, navigationTargets } from '../src/navigation.js';
test('delivery guidance chooses a battery first, then a free socket', () => {
  const profile = freshProfile(); profile.chapter = 1; const game = new GameSession({ profile }), p = game.state.players[0];
  assert.ok(navigationTargets(game, p).every(t => t.type === 'cell'));
  p.carry = 'cell-a'; assert.ok(navigationTargets(game, p).every(t => t.type === 'socket'));
});
test('a fallen teammate becomes the living player’s first guidance target', () => {
  const game = new GameSession({ mode: 'coop' }), [p, q] = game.state.players;
  q.hp = 0;
  assert.deepEqual(navigationTargets(game, p).map(t => t.id), [q.id]);
  q.hp = 45;
  assert.notEqual(navigationTargets(game, p)[0]?.id, q.id);
});
test('the shared delivery route stays visible when the second player carries the last battery', () => {
  const profile = freshProfile(); profile.chapter = 1;
  const game = new GameSession({ profile, mode: 'coop' }), [p, q] = game.state.players;
  const cells = game.state.props.filter(t => t.type === 'cell');
  for (const cell of cells) cell.taken = true;
  q.carry = cells.at(-1).id;
  const targets = navigationTargets(game, p);
  assert.ok(targets.length > 0); assert.ok(targets.every(t => t.type === 'socket'));
});
test('floor guidance goes around crates and never cuts across a missing platform', () => {
  for (let chapter = 0; chapter < CHAPTERS.length; chapter++) {
    const profile = freshProfile(); profile.chapter = chapter; const game = new GameSession({ profile }), player = game.state.players[0];
    const route = findRescueRoute(game, player); assert.ok(route.target, `chapter ${chapter + 1}`);
    let previous = player;
    for (const point of route.points) { assert.equal(floorLine(game, previous, point), true, `chapter ${chapter + 1}`); previous = point; }
  }
});

test('cargo airlock guidance does not join valid endpoints across an impassable seam', () => {
  const game = new GameSession({ level: CHAPTERS.find(c => c.id === 'cargo') });
  const player = { ...game.state.players[0], x: 3.4321279128733218, z: -16.075570298752616 };
  const across = { x: player.x - .5, z: player.z };
  assert.ok(game.walkable(player.x, player.z));
  assert.ok(game.walkable(across.x, across.z));
  assert.equal(floorLine(game, player, across), false, 'the body cannot cross this seam directly');
  const route = findRescueRoute(game, player, game.state.props.filter(p => p.type === 'sync'));
  assert.ok(route.points.length, 'a route through the central junction exists');
  let previous = player;
  for (const point of route.points) {
    assert.ok(floorLine(game, previous, point), `unwalkable segment ${JSON.stringify({ previous, point })}`);
    previous = point;
  }
  assert.ok(route.points.some(point => point.z > player.z + 1.5), 'guide returns toward the junction before crossing');
  const actor = { x: player.x, z: player.z };
  for (const point of route.points) {
    const steps = Math.max(1, Math.ceil(Math.hypot(point.x - actor.x, point.z - actor.z) / .09));
    const dx = (point.x - actor.x) / steps, dz = (point.z - actor.z) / steps;
    for (let i = 0; i < steps; i++) game.move(actor, dx, dz);
    assert.ok(Math.hypot(point.x - actor.x, point.z - actor.z) < .001, 'normal collision movement follows each leg');
  }
});

test('guidance never draws a hop between disconnected pieces of floor', () => {
  const game = new GameSession({ level: {
    id: 'split-floor-test', spawn: { x: 0, z: 0 },
    areas: [{ x: 0, z: 0, w: 4, d: 6 }, { x: 3.5, z: 0, w: 4, d: 6 }],
    obstacles: [], props: [], enemies: [], civilians: [],
    goals: [{ metric: 'exit', target: 1 }],
  } });
  // A 0.5 grid can land on each platform while skipping the forbidden gap.
  const player = { ...game.state.players[0], x: 1.45, z: .13 };
  const route = findRescueRoute(game, player, [{ id: 'unreachable', x: 5, z: 0, kind: 'prop' }]);
  assert.equal(route.target.id, 'unreachable');
  assert.deepEqual(route.points, [], 'unreachable destinations must not draw false floor lights');
});

test('a short diagonal clip of a planter corner is rejected in both directions', () => {
  const game = new GameSession({ level: CHAPTERS.find(c => c.id === 'garden') });
  const a = { x: 3.583333333333334, z: -6.333333333333334 };
  const b = { x: 4.625, z: -6.5 };
  assert.ok(game.walkable(a.x, a.z) && game.walkable(b.x, b.z));
  assert.equal(floorLine(game, a, b), false);
  assert.equal(floorLine(game, b, a), false);
});

test('courier floor lights recover along a valid collision boundary after braking into a bend', () => {
  const game = new GameSession({ level: CHAPTERS.find(c => c.id === 'courier') });
  // Observed during browser QA: the rover was inside the floor by 3.5e-12.
  // An artificial navigation inset hid every route even though it could move.
  const actor = { x: 4.047218070470512, z: -38.579999999996474 };
  const target = game.state.props.find(prop => prop.id === 'courier-b');
  assert.ok(game.walkable(actor.x, actor.z));
  const route = findRescueRoute(game, { ...game.state.players[0], ...actor }, [target]);
  assert.ok(route.points.length > 0, 'show the turn along the floor, not only an unreachable straight-arrow target');
  for (const point of route.points) {
    assert.ok(floorLine(game, actor, point));
    const count = Math.max(1, Math.ceil(Math.hypot(point.x - actor.x, point.z - actor.z) / .09));
    const dx = (point.x - actor.x) / count, dz = (point.z - actor.z) / count;
    for (let step = 0; step < count; step++) game.move(actor, dx, dz);
    assert.ok(Math.hypot(point.x - actor.x, point.z - actor.z) < .001);
  }
});

test('touching floor boundaries are not a passage but an obstacle tangent remains walkable', () => {
  const split = new GameSession({ level: {
    id: 'touching-floor-test', spawn: { x: 0, z: 0 },
    areas: [{ x: 0, z: 0, w: 4, d: 6 }, { x: 3.16, z: 0, w: 4, d: 6 }],
    obstacles: [], props: [], enemies: [], civilians: [], goals: [{ metric: 'exit', target: 1 }],
  } });
  assert.ok(split.walkable(1.45, 0) && split.walkable(1.7, 0));
  assert.equal(split.walkable(1.58, 0), false);
  assert.equal(floorLine(split, { x: 1.45, z: 0 }, { x: 1.7, z: 0 }), false);
  const room = new GameSession({ level: {
    id: 'obstacle-tangent-test', spawn: { x: -3, z: -1.42 },
    areas: [{ x: 0, z: 0, w: 12, d: 12 }], obstacles: [{ x: 0, z: 0, w: 2, d: 2 }],
    props: [], enemies: [], civilians: [], goals: [{ metric: 'exit', target: 1 }],
  } });
  assert.equal(floorLine(room, { x: -3, z: -1.42 }, { x: 3, z: -1.42 }), true);
  assert.equal(floorLine(room, { x: -3, z: -1.419 }, { x: 3, z: -1.419 }), false);
});

test('a stopped evacuation transport guides the player to its gate, not back to the cart', () => {
  const profile = freshProfile(); profile.chapter = CHAPTERS.findIndex(c => c.id === 'evacuation'); const game = new GameSession({ profile });
  game.state.goalIndex = game.level.goals.findIndex(g => g.metric === 'escorted'); game.state.rescued.push('ada');
  game.state.escort.waypoint = 3;
  assert.deepEqual(game.goalTargets().map(t => t.id), ['evac-door']);
  game.state.activated.push('evac-door');
  assert.deepEqual(game.goalTargets().map(t => t.id), ['shuttle']);
});

test('the salvage dock has a forgiving passage south of the crate, not a pixel-precise gap', () => {
  const profile = freshProfile(); profile.chapter = CHAPTERS.findIndex(c => c.id === 'salvage');
  const game = new GameSession({ profile });
  // Reproduced in browser while walking from the eastern part to the western one.
  // The old floor ended at -12, leaving just 0.16 units for a 0.84-wide astronaut.
  for (const z of [-11.5, -11.75, -12, -12.4]) {
    assert.equal(floorLine(game, { x: 7, z }, { x: 0, z }), true, `clear passage at ${z}`);
    const actor = { x: 7, z };
    game.move(actor, -7, 0);
    assert.ok(Math.abs(actor.x) < .01, 'normal collision movement crosses the passage');
  }
});
