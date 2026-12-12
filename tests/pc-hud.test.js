import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_KEYS, keyboardHints } from '../src/controls.js';

test('PC cooperative hints use each player’s remapped keys, including shield and interaction', () => {
  const pilot = keyboardHints({ ...DEFAULT_KEYS[0], fire: 'KeyB', changeWeapon: 'KeyZ' });
  const engineer = keyboardHints(DEFAULT_KEYS[1]);
  assert.deepEqual(pilot.find(h => h.action === 'Fire').codes, ['KeyB']);
  assert.deepEqual(engineer.find(h => h.action === 'Fire').codes, ['KeyN']);
  assert.deepEqual(engineer.find(h => h.action === 'Move').codes, ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);
  assert.deepEqual(engineer.find(h => h.action === 'Interact').codes, ['Comma']);
  assert.deepEqual(engineer.find(h => h.action === 'Shield').codes, ['KeyH']);
  assert.deepEqual(pilot.map(h => h.action), ['Move', 'Fire', 'Shield', 'Dodge', 'Interact', 'Nova']);
});
