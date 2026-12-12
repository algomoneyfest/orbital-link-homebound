import test from 'node:test';
import assert from 'node:assert/strict';
import { Controls, DEFAULT_KEYS, horizontalLookDelta } from '../src/controls.js';

function fixture(action = 'interact') {
  const input = Object.create(Controls.prototype);
  Object.assign(input, { maps: structuredClone(DEFAULT_KEYS), keys: new Set(), pressedKeys: new Set(), touch: [{}, {}], touchPressed: [new Set(), new Set()], pointer: { fire: false, drag: false, id: null, look: 0 }, scripted: null });
  const button = { dataset: { touch: action, player: '0' }, setPointerCapture() {} };
  input.attachTouch({ querySelectorAll: selector => selector === '[data-touch]' ? [button] : [] });
  const state = { camera: 'first', mode: 'solo', players: [{ angle: 0 }] };
  return { input, button, read: () => input.read(state, {}, 1 / 60)[0] };
}
const down = { pointerId: 1, preventDefault() {} };
test('a quick mobile tap survives pointer release before the next game frame', () => {
  const { button, read } = fixture(); button.onpointerdown(down); button.onpointerup();
  assert.equal(read().interact, true); assert.equal(read().interact, false);
});
test('held touch controls stay held but do not fire again on pointer release', () => {
  const { button, read } = fixture('nova'); button.onpointerdown(down);
  assert.equal(read().nova, true); assert.equal(read().nova, true);
  button.onpointerup(); button.onclick({ detail: 1 }); assert.equal(read().nova, false);
});
test('cancelled gestures are cleared; keyboard activation of a touch button works', () => {
  const { button, read } = fixture(); button.onpointerdown(down); button.onpointercancel();
  assert.equal(read().interact, false); button.onclick({ detail: 0 }); assert.equal(read().interact, true);
});
test('short fire taps retain forward aim assistance and pending keyboard actions reset', () => {
  const { input, button, read } = fixture('fire'); button.onpointerdown(down); button.onpointerup();
  const shot = read(); assert.equal(shot.fire, true); assert.equal(shot.aimAssist, true);
  input.pressedKeys.add('KeyE'); assert.equal(read().interact, true); assert.equal(read().interact, false);
  input.pressedKeys.add('KeyE'); input.clear(); assert.equal(read().interact, false);
});

test('rightward dragging and the right arrow both turn the first-person camera right', () => {
  const { input, read } = fixture();
  input.pointer.look = horizontalLookDelta(40);
  assert.ok(-Math.sin(read().look) > 0, 'the camera now faces positive world X');
  input.keys.add('ArrowRight');
  assert.ok(-Math.sin(read().look) > 0);
  input.keys.clear(); input.keys.add('ArrowLeft');
  assert.ok(-Math.sin(read().look) < 0);
  input.keys.clear(); input.pointer.look = horizontalLookDelta(-40);
  assert.ok(-Math.sin(read().look) < 0);
});

test('remapping an arrow to a solo action does not secretly turn the camera too', () => {
  const { input, read } = fixture();
  input.maps[0].fire = 'ArrowRight'; input.keys.add('ArrowRight');
  const fire = read(); assert.equal(fire.fire, true); assert.equal(fire.look, 0);
  input.keys.clear(); input.maps[0].left = 'ArrowLeft'; input.keys.add('ArrowLeft');
  const move = read(); assert.equal(move.x, -1); assert.equal(move.look, 0);
});

test('two sticks and two action fingers remain independent for local cooperation', () => {
  const { input } = fixture();
  const sticks = [0, 1].map(index => ({ dataset: { stick: String(index) }, knob: { style: {} }, querySelector() { return this.knob; }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), setPointerCapture() {} }));
  const buttons = ['fire', 'shield'].map((action, index) => ({ dataset: { touch: action, player: String(index) }, setPointerCapture() {} }));
  input.attachTouch({ querySelectorAll: selector => selector === '[data-stick]' ? sticks : buttons });
  const event = (pointerId, clientX = 50, clientY = 50) => ({ pointerId, clientX, clientY, preventDefault() {} });
  sticks[0].onpointerdown(event(11, 81, 50)); sticks[1].onpointerdown(event(21, 19, 50));
  buttons[0].onpointerdown(event(12)); buttons[1].onpointerdown(event(22));
  const read = () => input.read({ camera: 'first', mode: 'coop', players: [{ angle: 0 }, { angle: 0 }] }, {}, 1 / 60);
  let frame = read(); assert.equal(frame[0].x, 1); assert.equal(frame[1].x, -1); assert.equal(frame[0].fire, true); assert.equal(frame[1].shield, true);
  // A second finger cannot steal a joystick, nor can its release cancel it.
  sticks[0].onpointerdown(event(99, 19, 50)); sticks[0].onpointermove(event(99, 19, 50)); sticks[0].onpointerup(event(99));
  frame = read(); assert.equal(frame[0].x, 1); assert.equal(frame[1].shield, true);
  sticks[0].onpointercancel(event(11)); buttons[1].onpointerup(event(22));
  frame = read(); assert.equal(frame[0].x, 0); assert.equal(frame[0].fire, true); assert.equal(frame[1].x, -1); assert.equal(frame[1].shield, false);
  input.clear(); frame = read();
  assert.ok(frame.every(p => p.x === 0 && p.z === 0 && !p.fire && !p.shield));
  assert.ok(sticks.every(s => s.knob.style.transform === ''));
  sticks[1].onpointermove(event(21, 81, 50)); assert.equal(read()[1].x, 0, 'a stale finger cannot move after pausing');
});

test('releasing one of two fingers on Fire keeps the other finger active', () => {
  const { button, read } = fixture('fire');
  button.onpointerdown(down); button.onpointerdown({ ...down, pointerId: 2 });
  assert.equal(read().fire, true); button.onpointerup(down); assert.equal(read().fire, true);
  button.onlostpointercapture(down); assert.equal(read().fire, true);
  button.onpointercancel({ pointerId: 2 }); assert.equal(read().fire, false);
});

test('automatic capture loss after a quick tap does not erase its pending action', () => {
  const { button, read } = fixture();
  button.onpointerdown(down); button.onpointerup(down); button.onlostpointercapture(down);
  assert.equal(read().interact, true); assert.equal(read().interact, false);
});

test('a short mouse click survives release, belongs only to P1, and is cleared after one frame', () => {
  const { input } = fixture('fire');
  input.pointer.pressed = true; input.pointer.x = 123; input.pointer.y = 456;
  const state = { camera: 'third', mode: 'coop', players: [{ angle: 0 }, { angle: 0 }] };
  const renderer = { pointerToWorld: (x, y) => ({ x, z: y }) };
  let frame = input.read(state, renderer, 1 / 60);
  assert.equal(frame[0].fire, true); assert.deepEqual(frame[0].aim, { x: 123, z: 456 }); assert.equal(Boolean(frame[1].fire), false);
  frame = input.read(state, renderer, 1 / 60); assert.equal(Boolean(frame[0].fire), false);
  input.pointer.pressed = true; input.clear(); frame = input.read(state, renderer, 1 / 60);
  assert.equal(Boolean(frame[0].fire), false);
});
