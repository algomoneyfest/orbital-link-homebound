import test from 'node:test';
import assert from 'node:assert/strict';
import { createNarrationGate } from '../src/narration-gate.js';

test('an older cancelled narration cannot unlock Continue while Replay is loading', async () => {
  const gate = createNarrationGate(); let finishOld, continueEnabled = false;
  const oldIsCurrent = gate.start();
  const oldResult = new Promise(resolve => { finishOld = resolve; }).then(() => { if (oldIsCurrent()) continueEnabled = true; });
  const replayIsCurrent = gate.start();
  finishOld(); await oldResult;
  assert.equal(continueEnabled, false);
  assert.equal(replayIsCurrent(), true);
});

test('Skip and leaving the scene invalidate even a delayed playback callback', () => {
  let connected = true; const gate = createNarrationGate(() => connected);
  const skipped = gate.start(); gate.cancel(); assert.equal(skipped(), false);
  const replay = gate.start(); assert.equal(replay(), true);
  connected = false; assert.equal(replay(), false);
});
