import test from 'node:test';
import assert from 'node:assert/strict';
import { retryableLoad, createLoadRequestGate, gameplayEntryScreen } from '../src/load-gate.js';

test('concurrent asset requests share one operation and reuse its success', async () => {
  let calls = 0;
  const load = retryableLoad(async () => { calls++; return 'ready'; });
  const first = load();
  assert.equal(first, load());
  assert.equal(await first, 'ready');
  assert.equal(await load(), 'ready');
  assert.equal(calls, 1);
});

test('a failed or synchronously throwing asset operation can be retried', async () => {
  let calls = 0;
  const load = retryableLoad(() => { if (++calls < 3) throw new Error('temporary network failure'); return 'ready'; });
  await assert.rejects(load(), /temporary/);
  await assert.rejects(load(), /temporary/);
  assert.equal(await load(), 'ready');
  assert.equal(calls, 3);
});

test('late asset success or failure cannot navigate after leaving the loading screen', async () => {
  const gate = createLoadRequestGate();
  for (const fail of [false, true]) {
    let settle; const events = [], isCurrent = gate.start();
    const request = new Promise((resolve, reject) => { settle = fail ? reject : resolve; });
    const finish = request.then(() => { if (isCurrent()) events.push('play'); }, () => { if (isCurrent()) events.push('error'); }).finally(() => { if (isCurrent()) events.push('loaded'); });
    gate.cancel(); settle(); await finish;
    assert.deepEqual(events, []);
  }
});

test('only the latest start owns navigation and the loading indicator', async () => {
  const gate = createLoadRequestGate(), first = gate.start(), second = gate.start();
  await Promise.resolve();
  assert.equal(first(), false); assert.equal(second(), true);
  gate.cancel(); assert.equal(second(), false);
});

test('finishing a load in another tab or window opens paused, never active combat', () => {
  assert.equal(gameplayEntryScreen({ hidden: false, focused: true }), 'playing');
  for (const state of [{ hidden: true, focused: true }, { hidden: false, focused: false }, { hidden: true, focused: false }]) assert.equal(gameplayEntryScreen(state), 'paused');
});
