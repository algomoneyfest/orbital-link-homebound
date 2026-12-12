import test from 'node:test';
import assert from 'node:assert/strict';
import { createAdBreakUi } from '../src/ad-break-ui.js';

function fixture() {
  const attributes = new Map(), notices = [];
  const buttons = [{ disabled: false, isConnected: true }, { disabled: true, isConnected: true }];
  const dialog = { setAttribute: (key, value) => attributes.set(key, value), removeAttribute: key => attributes.delete(key), append: element => notices.push(element) };
  const root = { querySelector: () => dialog, querySelectorAll: () => buttons, ownerDocument: { createElement: () => ({ setAttribute() {}, remove() { this.removed = true; } }) } };
  let clears = 0;
  const gate = createAdBreakUi(root, { waiting: 'Preparing', playing: 'Advertisement', clearControls: () => { clears++; } });
  return { gate, buttons, attributes, notices, clears: () => clears };
}
test('ad UI preserves previously disabled controls and removes the waiting notice', () => {
  const f = fixture(); f.gate.setBusy(true);
  assert.equal(f.clears(), 1); assert.equal(f.attributes.get('aria-busy'), 'true');
  assert.deepEqual(f.buttons.map(b => b.disabled), [true, true]);
  assert.equal(f.notices[0].textContent, 'Preparing');
  f.gate.onStarted(); assert.equal(f.notices[0].textContent, 'Advertisement');
  f.gate.setBusy(false); assert.deepEqual(f.buttons.map(b => b.disabled), [false, true]);
  assert.equal(f.attributes.has('aria-busy'), false); assert.equal(f.notices[0].removed, true);
});
test('restoring an ad UI never reactivates buttons from a replaced screen', () => {
  const f = fixture(); f.gate.setBusy(true); f.buttons[0].isConnected = false;
  f.gate.setBusy(false); assert.equal(f.buttons[0].disabled, true);
});
