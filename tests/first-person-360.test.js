import test from 'node:test';
import assert from 'node:assert/strict';
import {Controls, edgeLookDelta} from '../src/controls.js';
import {GameSession} from '../src/engine.js';
import {CHAPTERS} from '../src/campaign.js';
import {cameraAllowed} from '../src/camera-controls.js';

function fixture(t) {
  const oldWindow=globalThis.window,oldDocument=globalThis.document;
  const events=new Map(),docEvents=new Map(),keyEvents=new Map();
  let playing=true,pauses=0,requests=0;
  const document={addEventListener:(type,fn)=>docEvents.set(type,fn),pointerLockElement:null,exitPointerLock(){this.pointerLockElement=null;docEvents.get('pointerlockchange')();}};
  const canvas={addEventListener:(type,fn)=>events.set(type,fn),setPointerCapture(){},getBoundingClientRect:()=>({left:0,width:1000}),requestPointerLock(){requests++;document.pointerLockElement=canvas;docEvents.get('pointerlockchange')();}};
  globalThis.document=document;globalThis.window={addEventListener:(type,fn)=>keyEvents.set(type,fn)};
  t.after(()=>{if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;});
  const controls=new Controls(canvas,{isPlaying:()=>playing,isFirstPerson:()=>true,escape(){pauses++;playing=false;},background(){playing=false;}});
  const emit=(type,values={})=>events.get(type)({type,pointerType:'mouse',pointerId:1,clientX:500,clientY:200,button:0,preventDefault(){},...values});
  const move=dx=>docEvents.get('mousemove')({movementX:dx,clientX:500});
  const read=(state={camera:'first',mode:'solo',players:[{angle:0}]})=>controls.read(state,{},.05)[0];
  return {controls,emit,move,read,canvas,document,docEvents,keyEvents,setPlaying:value=>playing=value,get pauses(){return pauses;},get requests(){return requests;}};
}
test('captured mouse supports multiple complete turns to BOTH sides in every first-person activity',t=>{
  const f=fixture(t);f.controls.requestMouse();assert.equal(f.requests,1);
  for(const level of CHAPTERS.filter(level=>cameraAllowed(level,'solo'))) {
    const game=new GameSession({level});game.state.camera='first';
    for(const direction of [1,-1]) {
      game.state.players[0].angle=0;
      for(let i=0;i<100;i++){f.move(direction*30);game.updatePlayer(game.state.players[0],f.read(game.state),.05);}
      assert.ok(direction*game.state.players[0].angle < -Math.PI*4,`${level.id}: direction ${direction}`);
    }
  }
});
test('captured pointer events do not double count mousemove; zero movement does not jump',t=>{
  const f=fixture(t);f.controls.requestMouse();f.emit('pointermove',{movementX:20});f.move(20);assert.equal(f.read().look,-.12);
  f.emit('pointermove',{movementX:0,clientX:900});f.move(0);assert.equal(f.read().look,0);
});
test('fallback edge turning is symmetrical, continuous and never follows the mouse into UI',t=>{
  const f=fixture(t);f.emit('pointerenter',{clientX:0});const left=f.read().look;assert.ok(left>0);
  f.emit('pointerenter',{clientX:1000});const right=f.read().look;assert.equal(right,-left);
  let turn=0;for(let i=0;i<120;i++)turn+=f.read().look;assert.ok(turn < -Math.PI*4);
  f.emit('pointerleave');assert.equal(f.read().look,0);
  assert.equal(edgeLookDelta(500,{left:0,width:1000},.05),0);
});
test('mobile repeated swipes work both ways without capture, edge spin or shots',t=>{
  const f=fixture(t);
  for(const direction of [1,-1]) {let total=0;for(let i=0;i<12;i++){f.emit('pointerdown',{pointerType:'touch',clientX:500});f.emit('pointermove',{pointerType:'touch',clientX:500+direction*150,movementX:0});const input=f.read();assert.equal(Boolean(input.fire),false);total+=input.look;f.emit('pointerup',{pointerType:'touch'});}assert.ok(direction*total < -6.28);}
  assert.equal(f.requests,0);assert.equal(f.read().look,0);
});
test('Esc unlock pauses once, explicit menu release never toggles resume, and no ghost fire survives',t=>{
  const f=fixture(t);f.controls.requestMouse();f.emit('pointerdown');f.document.pointerLockElement=null;f.docEvents.get('pointerlockchange')();assert.equal(f.pauses,1);
  f.keyEvents.get('keydown')({code:'Escape',preventDefault(){}});assert.equal(f.pauses,1);
  f.setPlaying(true);f.controls.requestMouse();f.controls.clear();assert.equal(f.document.pointerLockElement,null);assert.equal(f.pauses,1);assert.equal(Boolean(f.read().fire),false);
});
test('unsupported or rejected mouse capture leaves fallback usable without an unhandled rejection',async t=>{
  const f=fixture(t);f.canvas.requestPointerLock=()=>Promise.reject(new Error('unsupported'));f.controls.requestMouse();await Promise.resolve();assert.equal(f.controls.lockPending,false);
  f.emit('pointerenter',{clientX:1000});assert.ok(f.read().look<0);
  f.canvas.requestPointerLock=undefined;f.controls.requestMouse();assert.equal(f.controls.lockPending,false);
});

test('a normal first-person world click captures once, keeps one shot, and releases cleanly on pause',t=>{
  const f=fixture(t);f.emit('pointerdown');assert.equal(f.requests,1);assert.equal(f.controls.mouseLocked,true);assert.equal(f.read().fire,true);
  f.emit('pointerup');f.emit('pointerdown');assert.equal(f.requests,1);
  f.controls.clear();assert.equal(f.document.pointerLockElement,null);assert.equal(Boolean(f.read().fire),false);assert.equal(f.pauses,0);
  f.setPlaying(false);f.emit('pointerdown');assert.equal(f.requests,1);
});

test('right-click reload and touch input never request mouse capture',t=>{
  const f=fixture(t);f.emit('pointerdown',{button:2});assert.equal(f.requests,0);assert.equal(f.read().reload,true);
  f.emit('pointerdown',{pointerType:'touch'});assert.equal(f.requests,0);
});

test('retired pointer capture does not abort a click or leave a held shot',t=>{
  const f=fixture(t);f.canvas.requestPointerLock=undefined;
  f.canvas.setPointerCapture=()=>{throw new DOMException('No active pointer','InvalidStateError');};
  assert.doesNotThrow(()=>f.emit('pointerdown'));
  assert.equal(f.read().fire,true);
  f.emit('pointerup');assert.equal(Boolean(f.read().fire),false);
});
