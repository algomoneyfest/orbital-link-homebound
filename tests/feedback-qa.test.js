import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GameSession } from '../src/engine.js';
import { CHAPTERS } from '../src/campaign.js';
import { createBridgeCruise, BRIDGE_COPY } from '../src/bridge-command.js';
import { interactionRadius, beaconScanState, beaconPromptPosition } from '../src/beacon-scan.js';
import { rectsOverlap, aimClearance } from '../src/hud-layout.js';
import { firstPersonPose, propVisible } from '../src/renderer.js';

const chapter = id => CHAPTERS.find(level => level.id === id);
const hold = (game, seconds, inputs) => { for (let i=0; i<Math.ceil(seconds*60); i++) game.tick(1/60, inputs); };

for (const mode of ['solo','coop']) for (const id of ['launch-window','new-command']) {
  test(`${id}/${mode}: all free-flight beacons scan from a visible ship-sized approach without changing the campaign`, () => {
    const level = chapter(id), campaign = new GameSession({ level, mode }), before = campaign.checkpoint();
    const game = new GameSession({ level:createBridgeCruise(level), profile:campaign.profile, mode });
    const beacons = game.state.props.filter(prop=>prop.type==='beacon');
    for (const beacon of beacons) {
      const p = game.state.players[0]; p.x=beacon.x; p.z=beacon.z+4;
      assert.equal(game.nearestInteraction(p)?.id,beacon.id);
      assert.equal(beaconScanState(game,beacon.id).ready,true);
      const inputs = mode==='coop' ? [{},{interact:true}] : [{interact:true}];
      hold(game,1,inputs);
      assert.ok(beacon.progress>.35 && beacon.progress<.5);
      assert.ok(beaconScanState(game,beacon.id).percent>35);
      hold(game,1.7,inputs);
      assert.equal(beacon.active,true); assert.equal(game.state.activated.filter(id=>id===beacon.id).length,1);
    }
    assert.equal(beaconScanState(game,beacons[0].id).completed,3);
    assert.equal(game.goal().metric,'exit');
    assert.deepEqual(campaign.checkpoint(),before);
  });
}

test('only flight beacons get larger scan envelopes; outside and ground interactions remain out of reach', () => {
  const game=new GameSession({level:createBridgeCruise(chapter('new-command'))});
  const beacon=game.state.props.find(prop=>prop.type==='beacon'),p=game.state.players[0];
  assert.equal(interactionRadius(game.level,beacon),7);
  assert.equal(interactionRadius({flight:true},beacon),5);
  assert.equal(interactionRadius({},beacon),2.6);
  assert.equal(interactionRadius(game.level,{type:'exit'}),2.6);
  p.x=beacon.x;p.z=beacon.z+7.1;hold(game,3,[{interact:true}]);
  assert.equal(beacon.progress,0);assert.equal(beaconScanState(game,beacon.id).ready,false);
});

test('scan progress survives leaving the ring and resuming; a tap cannot falsely finish a scan', () => {
  const game=new GameSession({level:createBridgeCruise(chapter('new-command'))});
  const beacon=game.state.props.find(prop=>prop.type==='beacon'),p=game.state.players[0];
  p.x=beacon.x;p.z=beacon.z+4;game.tick(1/60,[{interact:true}]);game.tick(1/60,[{}]);
  assert.equal(beacon.active,false);assert.ok(beacon.progress>0);
  hold(game,1,[{interact:true}]);const progress=beacon.progress;
  p.z=beacon.z+8;hold(game,.5,[{interact:true}]);assert.equal(beacon.progress,progress);
  p.z=beacon.z+4;hold(game,1.7,[{interact:true}]);assert.equal(beacon.active,true);
});

for(const id of ['answer-call','aurora-crossing']) test(`${id}: wider scan range never bypasses the blockade`,()=>{
  const game=new GameSession({level:chapter(id)}),beacon=game.state.props.find(prop=>prop.type==='beacon'),p=game.state.players[0];
  p.x=beacon.x;p.z=beacon.z+4;assert.equal(game.nearestInteraction(p)?.id,beacon.id);
  hold(game,3,[{interact:true}]);assert.equal(beacon.active,false);assert.equal(beacon.progress,0);
  // This is a prerequisite unit test, not a playthrough or a combat QA claim.
  for(const enemy of game.state.enemies) { enemy.dead=true;game.state.defeated.push(enemy.id); }
  hold(game,2.6,[{interact:true}]);assert.equal(beacon.active,true);
});

test('first-person turret hides only its own opaque world model and returns it after exit or for story/coop shots',()=>{
  const turret={id:'dock-turret',type:'turret',active:true},operator={x:0,z:0,angle:0,turret:turret.id};
  assert.equal(propVisible(turret,operator,true),false);
  assert.equal(propVisible(turret,operator,false),true);
  assert.equal(propVisible(turret,operator,true,true),true);
  assert.equal(propVisible(turret,{...operator,turret:null},true),true);
  assert.equal(propVisible({...turret,id:'other-turret'},operator,true),true);
  const frame=firstPersonPose({},operator);assert.ok(frame.position[1]>2);
  for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]) {
    const pose=firstPersonPose({}, {...operator,angle});
    assert.ok(Math.abs(pose.target[0]+Math.sin(angle)*10)<1e-8);
    assert.ok(Math.abs(pose.target[2]+Math.cos(angle)*10)<1e-8);
  }
  assert.equal(firstPersonPose({}, {...operator,turret:null}).position[1],1.78);
  assert.equal(firstPersonPose({flight:true},{...operator,turret:null}).position[1],2.1);
});

test('scan instructions are complete in six languages and live cursor hiding never targets menus or HUD buttons',()=>{
  for(const key of ['approachScan','holdScan','scanButton','scanDone']) for(const locale of ['en','es','pt','fr','de','it']) assert.ok(BRIDGE_COPY[key][locale]?.length>5,`${key}/${locale}`);
  const css=readFileSync(new URL('../src/reborn.css',import.meta.url),'utf8');
  assert.match(css,/body\.first-person\[data-screen="playing"\] #world/);
  assert.match(css,/body\.first-person\[data-screen="helm"\] #world \{ cursor:none;/);
  assert.match(css,/\.crosshair\[hidden\]/);
});

test('landscape helm navigation reserves space for both scan action banks',()=>{
  const css=readFileSync(new URL('../src/app.css',import.meta.url),'utf8');
  assert.match(css,/\.helm-navigation \{ left:140px;right:190px;/);
  assert.match(css,/\.coop \.helm-navigation \{ left:280px;right:190px;/);
});

for (const viewport of [{width:1280,height:720},{width:800,height:450},{width:390,height:844}]) test(`beacon callout ${viewport.width}x${viewport.height}: attached, readable and outside controls/aim`,()=>{
  const {width,height}=viewport, size={width:220,height:76};
  const exclusions=[{left:8,right:width-8,top:8,bottom:130},{left:width-180,right:width-8,top:height-160,bottom:height-8}];
  const point={x:width/2,y:height/2,visible:true};
  const pos=beaconPromptPosition(point,size,viewport,exclusions,true);
  assert.ok(pos);
  const rect={left:pos.x-110,right:pos.x+110,top:pos.y-38,bottom:pos.y+38};
  assert.ok([...exclusions,aimClearance(width,height)].every(other=>!rectsOverlap(rect,other)));
  assert.ok(rect.left>=8 && rect.right<=width-8 && rect.top>=8 && rect.bottom<=height-8);
});

test('beacon callout does not point at off-screen/behind-camera targets or cover a crowded HUD',()=>{
  const viewport={width:390,height:844},size={width:220,height:76};
  for(const point of [{x:200,y:300,visible:false},{x:-1,y:300,visible:true},{x:400,y:300,visible:true},{x:200,y:900,visible:true}]) assert.equal(beaconPromptPosition(point,size,viewport,[]),null);
  assert.equal(beaconPromptPosition({x:200,y:300,visible:true},size,viewport,[{left:0,right:390,top:0,bottom:844}]),null);
});
