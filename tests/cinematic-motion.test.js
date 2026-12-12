import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../src/campaign.js';
import { cinematicMotion, cinematicCameraDrift, createCinematicTransitions } from '../src/cinematic-motion.js';

function fixture(reduced = false) {
  let finishAnimation; const timers = new Set();
  const animation = { finished: new Promise(resolve => { finishAnimation = resolve; }), cancel() {} };
  const element = { inert: false, dataset: {}, style: { setProperty() {} }, animate: () => animation };
  const transitions = createCinematicTransitions({ reducedMotion: () => reduced, setTimer: fn => { timers.add(fn); return fn; }, clearTimer: fn => timers.delete(fn) });
  return { element, transitions, finishAnimation, timers };
}
test('all chapter scenes receive bounded motion, with no movement when reduced motion is requested', () => {
  const kinds = new Set();
  for (const chapter of CHAPTERS) for (const scene of [...chapter.intro, ...chapter.outro]) {
    const motion = cinematicMotion(chapter, scene.id); kinds.add(motion.kind);
    assert.equal(motion.duration, 340);
    for (const time of [0, 1, 8, 16, 10000]) {
      const at = cinematicCameraDrift(motion, time); assert.ok(Math.abs(at.x) <= 2.1); assert.ok(at.zoom >= .95 && at.zoom <= 1);
      assert.deepEqual(cinematicCameraDrift(cinematicMotion(chapter, scene.id, true), time), { x: 0, y: 0, zoom: 1 });
    }
  }
  assert.deepEqual([...kinds].sort(), ['discovery', 'home', 'tension', 'voyage']);
});
test('a double click advances once, after a short exit, and restores input', async () => {
  const { element, transitions, finishAnimation, timers } = fixture(); let next = 0;
  assert.equal(transitions.leave(element, () => next++), true); assert.equal(element.inert, true);
  assert.equal(transitions.leave(element, () => next++), false); assert.equal(next, 0);
  finishAnimation(); await Promise.resolve(); assert.equal(next, 1); assert.equal(element.inert, false); assert.equal(timers.size, 0);
});
test('leaving for the menu cancels a pending scene and no late animation can resurrect it', async () => {
  const { element, transitions, finishAnimation, timers } = fixture(); let next = 0;
  transitions.leave(element, () => next++); transitions.cancel(); finishAnimation(); await Promise.resolve();
  assert.equal(next, 0); assert.equal(element.inert, false); assert.equal(timers.size, 0);
});
test('animation timeout and an OS reduced-motion change cannot trap Continue or advance twice', async () => {
  for (const method of ['timeout', 'finish']) {
    const { element, transitions, finishAnimation, timers } = fixture(); let next = 0;
    transitions.leave(element, () => next++);
    if (method === 'timeout') [...timers][0](); else transitions.finish();
    finishAnimation(); await Promise.resolve(); assert.equal(next, 1); assert.equal(transitions.busy, false);
  }
  const { element, transitions } = fixture(true); let next = 0; transitions.leave(element, () => next++); assert.equal(next, 1);
});
