import test from 'node:test';
import assert from 'node:assert/strict';
import { rotateRelay, updateSyncPads, laserPhase, insideLaser } from '../src/devices.js';
import { GameSession } from '../src/engine.js';
test('every antenna dial is solvable in at most four presses, no timer or damage', () => {
  for (let start = 0; start < 4; start++) for (let target = 0; target < 4; target++) {
    const p = { type: 'relay', dial: start, targetDial: target, active: false };
    for (let i = 0; i < 4 && !p.active; i++) rotateRelay(p);
    assert.equal(p.active, true); assert.equal(p.dial, target); assert.equal(rotateRelay(p), false);
  }
});
const syncState = count => ({ players: [{ id: 'p1', x: -4, z: 0, hp: 100 }, ...(count === 2 ? [{ id: 'p2', x: 4, z: 0, hp: 100 }] : [])], props: [{ id: 'a', type: 'sync', group: 'door', x: -4, z: 0, heldBy: ['p1'], progress: 0 }, { id: 'b', type: 'sync', group: 'door', x: 4, z: 0, heldBy: count === 2 ? ['p2'] : [], progress: 0 }] });
test('sync stations need two independent players in co-op and ORI helps solo', () => {
  for (const mode of [1, 2]) { const s = syncState(mode), activated = []; for (let i = 0; i < 50; i++) updateSyncPads(s, .05, pad => activated.push(pad.id)); assert.deepEqual(activated, ['a', 'b']); }
  const waiting = syncState(2); waiting.props[1].heldBy = []; updateSyncPads(waiting, 2.5, () => assert.fail('cannot activate one side in coop')); assert.equal(waiting.props[0].progress, 0);
  waiting.players[1].hp = 0; updateSyncPads(waiting, 2.5, () => {}); assert.ok(waiting.props.every(p => p.active), 'a downed partner cannot softlock the puzzle');
});
test('laser lanes have readable warning, limited active time, and a safe crossing window', () => {
  const lane = { x: 0, z: 1, w: 6, d: 1, period: 7 };
  assert.equal(laserPhase(lane, 1), 'warning'); assert.equal(laserPhase(lane, 2), 'active'); assert.equal(laserPhase(lane, 5), 'safe');
  assert.equal(insideLaser({ x: 0, z: 1 }, lane), true); assert.equal(insideLaser({ x: 5, z: 1 }, lane), false);
});
test('Nova suppresses lasers and a saved relay retains its chosen orientation', () => {
  const s = new GameSession(); const p = s.state.players[0]; p.nova = 1; s.tick(.05, [{ nova: true }]); assert.equal(s.state.hazardSuppressedUntil, 3.05);
  const level = structuredClone(s.level); level.props.push({ id: 'relay-test', type: 'relay', x: 1, z: 12, targetDial: 3 });
  const game = new GameSession({ level }); const relay = game.state.props.find(p => p.id === 'relay-test'); rotateRelay(relay); rotateRelay(relay);
  const restored = new GameSession({ level, checkpoint: game.checkpoint() }); assert.equal(restored.state.props.find(p => p.id === relay.id).dial, 2);
});
