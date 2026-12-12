import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_KEYS, COOP_KEYS, recommendedKeys, keysForMode, validateKeys, Controls, KEY_BINDING_ORDER } from '../src/controls.js';

test('left player uses WASD, right player arrows, with separate mirrored action blocks', () => {
  assert.deepEqual(new Set(KEY_BINDING_ORDER), new Set(Object.keys(DEFAULT_KEYS[0])));
  assert.deepEqual(['up','left','down','right'].map(key=>COOP_KEYS[0][key]), ['KeyW','KeyA','KeyS','KeyD']);
  assert.deepEqual(['up','left','down','right'].map(key=>COOP_KEYS[1][key]), ['ArrowUp','ArrowLeft','ArrowDown','ArrowRight']);
  assert.equal(new Set(COOP_KEYS.flatMap(map=>Object.values(map))).size, 22);
  assert.deepEqual(validateKeys(COOP_KEYS), COOP_KEYS);
  assert.deepEqual(['fire','shield','interact'].map(key=>COOP_KEYS[0][key]), ['KeyF','KeyG','KeyH']);
  assert.deepEqual(['fire','shield','interact'].map(key=>COOP_KEYS[1][key]), ['KeyL','KeyK','KeyJ']);
});
test('customisations survive migration and solo/co-op mode switches independently', () => {
  assert.deepEqual(keysForMode({},'solo'), DEFAULT_KEYS);
  assert.deepEqual(keysForMode({keys:DEFAULT_KEYS},'coop'), COOP_KEYS);
  const custom=recommendedKeys('solo'); custom[0].fire='KeyV';
  assert.equal(keysForMode({keys:custom},'coop')[0].fire,'KeyV','do not erase a legacy personal choice');
  const options={keysByMode:{solo:custom,coop:recommendedKeys('coop')}};
  options.keysByMode.coop[1].fire='KeyZ';
  assert.equal(keysForMode(options,'solo')[0].fire,'KeyV');
  assert.equal(keysForMode(options,'coop')[1].fire,'KeyZ');
  assert.equal(recommendedKeys('coop')[1].fire,'KeyL','presets cannot mutate shared defaults');
});
test('both players can move, fire and shield in the same software frame', () => {
  const input=Object.create(Controls.prototype);
  Object.assign(input,{maps:recommendedKeys('coop'),keys:new Set(['KeyW','KeyF','KeyG','ArrowUp','KeyL','KeyK']),pressedKeys:new Set(),touch:[{},{}],touchPressed:[new Set(),new Set()],pointer:{look:0},scripted:null});
  const out=input.read({camera:'third',mode:'coop',players:[{angle:0},{angle:0}]},{},1/60);
  for(const player of out){assert.ok(player.z<0);assert.equal(player.fire,true);assert.equal(player.shield,true);}
});
