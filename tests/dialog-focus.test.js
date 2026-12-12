import test from 'node:test';
import assert from 'node:assert/strict';
import { modalTabTarget, trapDialogFocus, dismissesMenuOverlay } from '../src/dialog-focus.js';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { RESTART_COPY } from '../src/mission-restart.js';

test('returning from pause options does not briefly report active gameplay', () => {
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const pauseSource = app.slice(app.indexOf('function showPause()'), app.indexOf('function settings('));
  const screens = [], buttons = [], bodies = []; let returnTo;
  const context = {
    setScreen: screen => screens.push(screen), save: () => true,
    session: { checkpoint: () => ({}), goal: () => ({ label: 'Fixture goal', help: 'Fixture help' }) },
    L: text => text, T: value => value, RESTART_COPY, safe: value => value, recoveryNotice: () => '', goalHelp: () => 'Contextual input guidance',
    modal: (_title, body) => { bodies.push(body); }, play: () => { screens.push('playing'); }, menu: () => {}, startChapter: () => {},
    settings: (_message, callback) => { screens.push('settings'); returnTo = callback; },
    document: { createElement: () => ({}) }, ui: { querySelector: () => ({ append: button => buttons.push(button) }) },
  };
  runInNewContext(pauseSource, context); context.showPause(); buttons[0].onclick(); returnTo();
  assert.deepEqual(screens, ['paused', 'settings', 'paused']);
  assert.equal(bodies.length, 2);
  assert.ok(bodies.every(body => body.includes('Contextual input guidance') && !body.includes('Fixture help')));
});

test('Escape dismisses only menu overlays and never confirms reset or resumes gameplay', () => {
  assert.equal(dismissesMenuOverlay('menu', true), true);
  assert.equal(dismissesMenuOverlay('menu', null), false);
  for (const screen of ['playing', 'paused', 'settings', 'cinematic', 'rotate']) assert.equal(dismissesMenuOverlay(screen, true), false);
});

test('modal Tab wraps only at boundaries, including focus on the dialog itself', () => {
  const first = {}, middle = {}, last = {}, items = [first, middle, last];
  assert.equal(modalTabTarget(items, last), first);
  assert.equal(modalTabTarget(items, first, true), last);
  assert.equal(modalTabTarget(items, middle), null);
  assert.equal(modalTabTarget(items, middle, true), null);
  assert.equal(modalTabTarget(items, {}), first);
  assert.equal(modalTabTarget(items, {}, true), last);
  assert.equal(modalTabTarget([first], first), first);
  assert.equal(modalTabTarget([], first), null);
});

test('modal focus ignores hidden/disabled controls and leaves browser shortcuts and remapping alone', () => {
  let listener, focused, prevented = 0, remapping = false;
  const button = (id, visible = true, disabled = false) => ({ id, disabled, tabIndex: 0, getClientRects: () => visible ? [{}] : [], focus() { focused = this.id; } });
  const first = button('first'), last = button('last'), hidden = button('hidden', false), disabled = button('disabled', true, true);
  const dialog = { ownerDocument: { activeElement: last }, addEventListener: (_name, fn) => { listener = fn; }, querySelectorAll: () => [first, hidden, disabled, last], focus: () => { focused = 'dialog'; } };
  trapDialogFocus(dialog, () => remapping);
  const key = extra => ({ key: 'Tab', preventDefault: () => { prevented++; }, ...extra });
  listener(key()); assert.equal(focused, 'first'); assert.equal(prevented, 1);
  focused = null;
  for (const modifier of ['ctrlKey', 'altKey', 'metaKey']) listener(key({ [modifier]: true }));
  remapping = true; listener(key());
  assert.equal(focused, null); assert.equal(prevented, 1);
  remapping = false; dialog.querySelectorAll = () => [hidden, disabled]; listener(key());
  assert.equal(focused, 'dialog'); assert.equal(prevented, 2);
});
