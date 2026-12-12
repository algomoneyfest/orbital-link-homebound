import test from 'node:test';
import assert from 'node:assert/strict';
import { capturesGameKey, DEFAULT_KEYS, repeatedMenuKey } from '../src/controls.js';

test('browser shortcuts, Tab and function keys are not consumed by gameplay', () => {
  for (const event of [{ code: 'KeyR', ctrlKey: true }, { code: 'KeyR', metaKey: true }, { code: 'ArrowLeft', altKey: true }, { code: 'Tab' }, { code: 'F5' }, { code: 'F11' }]) assert.equal(capturesGameKey(event), false);
  assert.equal(capturesGameKey({ code: 'KeyR' }), true, 'unmodified Nova key still works');
  assert.equal(capturesGameKey({ code: 'KeyF', shiftKey: true }), true, 'shield + fire remains possible');
});

test('keyboard activation of buttons and text fields retains browser semantics', () => {
  const target = kind => ({ matches: selector => selector.split(',').includes(kind) });
  assert.equal(capturesGameKey({ code: 'Space', target: target('button') }), false);
  assert.equal(capturesGameKey({ code: 'KeyW', target: target('input') }), false);
  assert.equal(capturesGameKey({ code: 'Space', target: target('canvas') }), true);
});

test('only the remapped action key is captured, without losing first-person turning', () => {
  const maps = structuredClone(DEFAULT_KEYS); maps[0].fire = 'KeyG';
  assert.equal(capturesGameKey({ code: 'KeyF' }, maps), false);
  assert.equal(capturesGameKey({ code: 'KeyG' }, maps), true);
  maps[1].left = 'KeyJ';
  assert.equal(capturesGameKey({ code: 'ArrowLeft' }, maps), true);
});

test('holding Enter or Escape never cascades through scenes, choices or pause/resume', () => {
  for (const code of ['Enter', 'Escape']) {
    assert.equal(repeatedMenuKey({ code, repeat: true }), true);
    assert.equal(repeatedMenuKey({ code, repeat: false }), false);
  }
  assert.equal(repeatedMenuKey({ code: 'KeyF', repeat: true }), false, 'held combat controls stay available');
});
