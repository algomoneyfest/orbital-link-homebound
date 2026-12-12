import test from 'node:test';
import assert from 'node:assert/strict';
import { SCORES, scoreFrame, musicScene, mixLevel, cinematicMusic } from '../src/score.js';
test('fourteen distinct original arrangements are finite, musical and bounded', () => {
  assert.equal(Object.keys(SCORES).length, 14);
  assert.equal(new Set(Object.values(SCORES).map(s => JSON.stringify(s))).size, 14);
  for (const stage of Object.keys(SCORES)) for (let step = 0; step < 128; step++) {
    const f = scoreFrame(stage, step);
    assert.ok(f.beat > .1 && f.beat < .3);
    assert.ok(f.notes.length <= 6);
    for (const n of f.notes) { assert.ok(n.midi >= 30 && n.midi < 100); assert.ok(n.duration > 0 && n.duration < 8); assert.ok(n.gain > 0 && n.gain <= .12); }
  }
});

test('Word feedback: curiosity, bridge, combat, departures and happy arrival have suitable music', () => {
  assert.equal(cinematicMusic({derelict:true}),'discovery');
  assert.equal(cinematicMusic({bridge:true}),'bridge');
  assert.equal(musicScene({requiresAmmo:true}),'pirates');
  assert.equal(cinematicMusic({id:'homebound'},'outro'),'transit');
  assert.equal(cinematicMusic({id:'answer-call'},'outro'),'transit');
  assert.equal(cinematicMusic({finalAward:true},'outro'),'arrival');
  assert.equal(cinematicMusic({darkShip:true},'outro'),'victory');
  assert.equal(musicScene({requiresAmmo:true},false,false),'exploration','rescuing passengers after the fight should feel calmer');
  assert.equal(musicScene({flight:true,enemies:[{}]},false,false),'navigation','the safe final docking is no longer battle music');
});
test('mix controls are independent, zero is respected, damaged settings stay safe', () => {
  const mix = { volume: 0, musicVolume: 1, effectsVolume: .2, voiceVolume: .9 };
  for (const [key, value] of Object.entries(mix)) assert.equal(mixLevel(mix, key), value);
  assert.equal(mixLevel({ musicVolume: -10 }, 'musicVolume'), 0);
  assert.equal(mixLevel({ musicVolume: Infinity }, 'musicVolume'), .72);
  assert.equal(mixLevel({ voiceVolume: 20 }, 'voiceVolume'), 1);
});
test('music follows situation, with a distinct boss and calm exploration', () => {
  assert.equal(musicScene({ theme: 'garden' }), 'garden');
  assert.equal(musicScene({ theme: 'interior' }), 'interior');
  assert.equal(musicScene({ theme: 'evacuation' }), 'convoy');
  assert.equal(musicScene({ theme: 'garden' }, true), 'boss');
});
