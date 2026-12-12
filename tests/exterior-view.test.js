import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../src/campaign.js';
import { GameSession } from '../src/engine.js';
import { distantHangar, overviewOffset, startingCamera, EXTERIOR_COPY } from '../src/exterior-view.js';
const hull = CHAPTERS.find(level => level.id === 'spacewalk');

test('temporary solo helmet view never locks local co-op to player one', () => {
  assert.equal(new GameSession({ level: hull }).state.camera, 'first');
  assert.equal(new GameSession({ level: hull, mode: 'coop' }).state.camera, 'third');
  const next = CHAPTERS[CHAPTERS.indexOf(hull) + 1];
  assert.equal(startingCamera(next, 'solo'), next.camera || 'third');
  const session = new GameSession({ level: hull }); session.state.camera = 'third';
  assert.equal(new GameSession({ level: hull, checkpoint: session.checkpoint() }).state.camera, 'third', 'chosen overview survives reload');
  const old = session.checkpoint(); delete old.state.exteriorViewRevision;
  assert.equal(new GameSession({level:hull,checkpoint:old}).state.camera,'first','older hull checkpoints receive the visibility correction once');
});
test('the decorative hangar cannot cover any outer hull path', () => {
  const art = distantHangar(hull);
  for (const area of hull.areas) assert.ok(art.x - art.width > area.x + area.w / 2, 'even a rotated hangar footprint stays clear');
  const offset = overviewOffset(hull);
  assert.ok(offset[1] > overviewOffset({})[1]);
  assert.equal(offset[0] / offset[2], 7.7 / 15.4, 'shared-camera movement compass unchanged');
});
test('helmet, touch and two-player instructions cover every supported language', () => {
  for (const entry of Object.values(EXTERIOR_COPY)) for (const lang of ['en', 'es', 'pt', 'fr', 'de', 'it']) assert.ok(entry[lang]?.length > 3);
});
