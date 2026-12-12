import test from 'node:test';
import assert from 'node:assert/strict';
import { Controls } from '../src/controls.js';

function fixture() {
  const previousWindow = globalThis.window, previousDocument = globalThis.document;
  const events = new Map(), canvas = { addEventListener: (type, fn) => events.set(type, fn), setPointerCapture() {} };
  globalThis.window = { addEventListener() {} }; globalThis.document = { addEventListener() {} };
  let controls;
  try { controls = new Controls(canvas, { isPlaying: () => true }); }
  finally { if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow; if (previousDocument === undefined) delete globalThis.document; else globalThis.document = previousDocument; }
  const emit = (type, values = {}) => events.get(type)({ type, preventDefault(){}, pointerId: 1, pointerType: 'mouse', button: 0, clientX: 123, clientY: 456, ...values });
  const read = () => controls.read({ camera: 'third', mode: 'solo', players: [{ angle: 0 }] }, { pointerToWorld: (x, z) => ({ x, z }) }, 1 / 60)[0];
  return { controls, emit, read };
}

test('a real mouse down/up/capture-loss sequence retains exactly one first shot', () => {
  const { emit, read } = fixture();
  emit('pointerdown'); emit('pointerup'); emit('lostpointercapture');
  const frame = read(); assert.equal(frame.fire, true); assert.deepEqual(frame.aim, { x: 123, z: 456 });
  assert.equal(Boolean(read().fire), false);
});

test('holding the mouse continues fire but releasing never queues another shot', () => {
  const { emit, read } = fixture();
  emit('pointerdown'); assert.equal(read().fire, true); assert.equal(read().fire, true);
  emit('pointerup'); assert.equal(Boolean(read().fire), false);
});

test('cancelled mouse input, right-button looking and touch looking never leak a shot', () => {
  const { emit, read } = fixture();
  emit('pointerdown'); emit('pointercancel'); assert.equal(Boolean(read().fire), false);
  emit('pointerdown', { button: 2 }); assert.equal(Boolean(read().fire), false); emit('pointerup');
  emit('pointerdown', { pointerType: 'touch' }); assert.equal(Boolean(read().fire), false);
});

test('right click queues exactly one reload, without cancelling held left-click fire',()=>{
  const {emit,read}=fixture();emit('pointerdown');read();
  emit('pointerdown',{button:2});emit('pointerup',{button:2});
  const next=read();assert.equal(next.reload,true);assert.equal(next.fire,true);
  assert.equal(Boolean(read().reload),false);assert.equal(read().fire,true);
  emit('pointerup');assert.equal(Boolean(read().fire),false);
});
