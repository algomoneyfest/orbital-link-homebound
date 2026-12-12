import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { CHAPTERS } from '../src/campaign.js';
import { GameSession } from '../src/engine.js';
import { freshProfile } from '../src/progression.js';
import { restartStoryFlags } from '../src/persistence.js';
import { RESTART_COPY } from '../src/mission-restart.js';
import { LANGUAGES } from '../src/localization.js';

const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const restartSource=app.slice(app.indexOf('function confirmRestartMission('),app.indexOf('function settings('));
const startSource=app.slice(app.indexOf('async function startChapter('),app.indexOf('function firstContact('));
const copy=value=>structuredClone(value);

test('restart keeps all prior progress in every chapter and mode, but resets the current challenge and saves a fresh checkpoint',async()=>{
  for(let chapter=0;chapter<CHAPTERS.length;chapter++)for(const mode of ['solo','coop']){
    const profile=freshProfile(); Object.assign(profile,{chapter,completed:Array.from({length:chapter},(_,i)=>i),salvage:113,names:['Aurora','Pip'],weapons:['pulse','scatter'],loadout:['scatter','pulse'],choices:{destination:'home',companion:'ori'},upgrades:{hull:1,damage:1,cooling:1,rescue:1},xp:1000});
    const prior=new GameSession({profile,mode});
    prior.state.time=55;prior.state.storyIntroSeen=true;prior.state.introductionHeard=true;
    prior.state.goalIndex=Math.min(1,prior.level.goals.length-1);prior.state.salvage=17;
    prior.state.players.forEach(p=>{p.hp=15;p.heat=85;p.x+=2;});
    if(prior.state.enemies[0]){prior.state.enemies[0].hp=1;prior.state.enemies[0].dead=true;}
    const expected=new GameSession({profile:prior.profile,mode}), savedProfile=copy(prior.profile), checkpoint=prior.checkpoint();
    const ctx={profile:prior.profile,session:prior,savedCheckpoint:checkpoint,savedStory:{kind:'intro'},options:{mode,locale:'en'},CHAPTERS,GameSession,restartStoryFlags,
      bridgeBackdrop:{},sound:{unlock(){},warmLines(){}},warmChapterArt(){},prepareRescue:async()=>true,renderer:{load(){}},saveClock:9,
      T:v=>v.en,showToast(){},play(){this.savedCheckpoint=this.session.checkpoint();},briefing(){this.savedCheckpoint=this.session.checkpoint();},showScenes(){throw new Error('Heard intro must not repeat');}};
    // Bind app callbacks to their test context; the actual app function remains unchanged.
    ctx.play=()=>{ctx.savedCheckpoint=ctx.session.checkpoint();};ctx.briefing=ctx.play;
    runInNewContext(startSource,ctx);await ctx.startChapter(false);
    const next=ctx.session;assert.notEqual(next,prior);assert.deepEqual(next.profile,savedProfile);assert.equal(next.state.time,0);
    assert.equal(next.state.goalIndex,0);assert.equal(next.state.salvage,0);assert.equal(next.state.storyIntroSeen,true);assert.equal(next.state.introductionHeard,true);
    assert.deepEqual(next.state.players,expected.state.players);assert.deepEqual(next.state.enemies,expected.state.enemies);
    assert.deepEqual(next.state.props,expected.state.props);assert.deepEqual(next.state.activated,[]);assert.deepEqual(next.state.defeated,[]);
    assert.equal(ctx.savedStory,null);assert.equal(ctx.saveClock,0);
    const restored=new GameSession({profile:next.profile,mode});assert.equal(restored.restore(ctx.savedCheckpoint),true);
    assert.deepEqual(restored.profile,next.profile);assert.equal(restored.state.goalIndex,0);assert.equal(restored.state.time,0);
    restored.state.players.forEach((p,i)=>{assert.equal(p.x,next.state.players[i].x);assert.equal(p.hp,next.state.players[i].maxHp);});
    assert.ok(restored.state.props.every(p=>!p.active && !p.taken));
  }
});

function confirmationContext(){
  const profile=freshProfile();profile.chapter=18;const session=new GameSession({profile}), calls=[];
  const ctx={profile,session,RESTART_COPY,CHAPTERS,CRUISE_BEACONS:[{id:'origin'}],cruise:{scanned:['one']},cruiseOwner:session,cruiseTarget:'old-target',adPending:false,
    T:v=>v.en,safe:v=>v,showPause(){calls.push('pause');},save(){calls.push('save');},setScreen:v=>calls.push(v),startChapter:v=>calls.push(['start',v]),
    modal:(title,body,actions)=>{ctx.modalResult={title,body,actions};}};
  runInNewContext(restartSource,ctx);return {ctx,calls};
}

test('opening the restart confirmation or cancelling cannot reset the mission, player health or cruise scans',()=>{
  const {ctx,calls}=confirmationContext(), before=ctx.session.checkpoint(),cruise=ctx.cruise;
  let returned=0;const returnTo=()=>returned++;
  ctx.confirmRestartMission(returnTo);assert.deepEqual(calls,['save','restart-confirm']);
  assert.equal(ctx.restartReturn,returnTo);assert.match(ctx.modalResult.body,/19 \/ 22/);assert.equal(ctx.modalResult.actions[0].text,RESTART_COPY.cancel.en);
  ctx.modalResult.actions[0].action();assert.equal(returned,1);assert.deepEqual(ctx.session.checkpoint(),before);assert.equal(ctx.cruise,cruise);
  ctx.restartReturn();assert.equal(returned,2);assert.ok(!calls.some(Array.isArray));
});

test('only explicit confirmation discards the temporary cruise and starts the same chapter without resuming the old checkpoint',()=>{
  const {ctx,calls}=confirmationContext(), before=copy(ctx.profile);
  ctx.confirmRestartMission();ctx.modalResult.actions[1].action();
  assert.equal(ctx.cruise,null);assert.equal(ctx.cruiseOwner,null);assert.equal(ctx.cruiseTarget,'origin');
  assert.deepEqual(calls.at(-1),['start',false]);assert.deepEqual(ctx.profile,before);
});

test('restarts are blocked while an ad is pending and all normal entry points require confirmation',()=>{
  const {ctx,calls}=confirmationContext();ctx.adPending=true;ctx.confirmRestartMission();assert.deepEqual(calls,[]);
  ctx.adPending=false;ctx.session=null;ctx.confirmRestartMission();assert.deepEqual(calls,[]);
  assert.match(app,/screen==='restart-confirm'\) restartReturn\(\)/);
  assert.match(app,/confirmRestartMission\(showPause\)/);
  assert.match(app,/confirmRestartMission\(pauseHelm\)/);
  assert.match(app,/restart\.id='restart-command-mission'/);
  assert.match(app,/confirmRestartMission\(\(\)=>openCommand\(\)\)/);
  assert.match(app,/renderer\.sync\(isCruiseScreen\(\) && cruise \? cruise\.state/);
});

test('all restart controls, confirmation and preservation guidance are translated into all six existing languages',()=>{
  for(const [key,value] of Object.entries(RESTART_COPY))for(const {id} of LANGUAGES){assert.ok(typeof value[id]==='string' && value[id].length>3,`${key}/${id}`);if(id!=='en')assert.notEqual(value[id],value.en);}
});
