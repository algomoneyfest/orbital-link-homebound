import test from 'node:test';
import assert from 'node:assert/strict';
import { validateControlHold } from '../src/control-contract.js';
test('agent control contracts allow only normal bounded player input', () => {
  assert.deepEqual(validateControlHold({ milliseconds: 200, x: .5, fire: true }), [{ x: .5, fire: true, autoAim: true }]);
  assert.deepEqual(validateControlHold({ milliseconds: 1000, players: [{ x: 1, shield: true }, { z: -1, fire: true }] }, true), [{ x: 1, shield: true, autoAim: true }, { z: -1, fire: true, autoAim: true }]);
  for (const input of [null, [], { milliseconds: 2001 }, { milliseconds: 50, x: NaN }, { milliseconds: 50, nova: 'yes' }, { milliseconds: 50, teleport: true }, { milliseconds: 50, player: 3 }, { milliseconds: 50, pauseAfter: 0 }]) assert.throws(() => validateControlHold(input));
  for (const players of [[], [{}], [{}, {}, {}], [{ x: 2 }, {}], [{}, { hp: 100 }], [null, {}]]) assert.throws(() => validateControlHold({ milliseconds: 100, players }, true));
});
