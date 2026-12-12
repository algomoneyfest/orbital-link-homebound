import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSession, distance } from '../src/engine.js';
const run = (game, seconds, inputs = [{}]) => { for (let i = 0; i < Math.ceil(seconds * 60); i++) game.tick(1 / 60, inputs); };

test('a one-frame dodge tap completes the burst after releasing movement', () => {
  const game = new GameSession(), player = game.state.players[0], start = { ...player };
  game.tick(1 / 60, [{ x: 1, dash: true }]);
  const afterTap = player.x;
  run(game, .25);
  assert.ok(player.x > afterTap + 2.5);
  assert.ok(distance(player, start) >= 3.3 && distance(player, start) < 4.1);
  const stopped = player.x; run(game, .2); assert.equal(player.x, stopped);
});

test('a stationary dodge goes forward and cannot repeat while held', () => {
  const game = new GameSession(), player = game.state.players[0], start = { ...player };
  player.angle = -Math.PI / 2;
  let dodges = 0;
  for (let i = 0; i < 120; i++) { game.tick(1 / 60, [{ dash: true }]); dodges += game.state.events.filter(e => e.type === 'dodge').length; }
  assert.equal(dodges, 1);
  assert.ok(player.x > start.x + 3);
  assert.ok(Math.abs(player.z - start.z) < .001);
});

test('two players keep independent dodge directions and cooldowns', () => {
  const game = new GameSession({ mode: 'coop' }), [a, b] = game.state.players;
  const starts = [{ ...a }, { ...b }];
  game.tick(1 / 60, [{ x: -1, dash: true }, { z: -1, dash: true }]);
  run(game, .25, [{}, {}]);
  assert.ok(a.x < starts[0].x - 3); assert.equal(a.z, starts[0].z);
  assert.ok(b.z < starts[1].z - 3); assert.equal(b.x, starts[1].x);
  assert.ok(a.dashCooldown > 0 && b.dashCooldown > 0);
});

test('reloading mid-dodge keeps the cooldown but never moves without a new input', () => {
  const game = new GameSession(); game.tick(1 / 60, [{ x: 1, dash: true }]);
  const save = game.checkpoint(), restored = new GameSession({ checkpoint: save });
  const player = restored.state.players[0], before = { ...player };
  assert.ok(player.dashCooldown > 0); assert.equal(player.dashTime, 0);
  run(restored, .4); assert.equal(player.x, before.x); assert.equal(player.z, before.z);
});
