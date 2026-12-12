import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GameSession, distance } from '../src/engine.js';
import { CHAPTERS } from '../src/campaign.js';

for (const level of CHAPTERS.filter(chapter=>chapter.bridge)) for (const mode of ['solo','coop']) test(`${level.id}/${mode}: leave chair before and after orders, then walk/resit/restore without advancing the story`,()=>{
  const game=new GameSession({level,mode}), chair=game.state.props.find(prop=>prop.type==='captainChair');
  const sit=()=>game.state.players.forEach(player=>{player.x=chair.x;player.z=chair.z-.45;});
  for (const afterOrders of [false,true]) {
    sit();
    if(afterOrders) for(const station of game.state.props.filter(prop=>prop.station)) game.orderStation(station.id);
    const goal=game.state.goalIndex, activated=[...game.state.activated], profile=structuredClone(game.profile);
    assert.equal(game.leaveCaptainChair(),game.state.players.length);
    for(const player of game.state.players) {
      assert.ok(game.walkable(player.x,player.z));
      assert.ok(distance(player,chair)>3.2);
      assert.notEqual(game.nearestInteraction(player)?.type,'captainChair');
    }
    if(mode==='coop')assert.ok(distance(...game.state.players)>1);
    const before=game.state.players.map(p=>({x:p.x,z:p.z}));
    for(let i=0;i<30;i++)game.tick(1/60,game.state.players.map(()=>({z:-1})));
    game.state.players.forEach((player,i)=>assert.ok(distance(player,before[i])>2));
    assert.equal(game.state.goalIndex,goal);assert.deepEqual(game.state.activated,activated);assert.deepEqual(game.profile,profile);
    const saved=game.checkpoint(), restored=new GameSession({level,mode,profile:game.profile,checkpoint:saved});
    restored.state.players.forEach((p,i)=>assert.equal(p.x,saved.state.players[i].x));
    game.interact(game.state.players[0],chair,.016,true);
    assert.equal(game.state.events.at(-1).type,'captain-chair');
  }
});

test('getting up only moves living players near a chair and never moves a distant teammate',()=>{
  const game=new GameSession({level:CHAPTERS.find(l=>l.id==='new-command'),mode:'coop'}),p=game.state.players[1];
  p.x=8;p.z=0;const before={x:p.x,z:p.z};
  assert.equal(game.leaveCaptainChair(),1);assert.equal(p.x,before.x);assert.equal(p.z,before.z);
  game.state.players[0].hp=0;assert.equal(game.leaveCaptainChair(),0);
  assert.equal(new GameSession({level:CHAPTERS[0]}).leaveCaptainChair(),0);
});

test('a blocked default dismount uses another clear aisle instead of moving inside an obstacle',()=>{
  const level=structuredClone(CHAPTERS.find(l=>l.id==='new-command'));
  level.obstacles.push({x:3.6,z:3,w:1,d:1});
  const game=new GameSession({level}),chair=game.state.props.find(p=>p.type==='captainChair'),p=game.state.players[0];
  p.x=chair.x;p.z=chair.z-.45;
  assert.equal(game.leaveCaptainChair(),1);assert.ok(p.x<chair.x);assert.ok(game.walkable(p.x,p.z));
});

test('command exit is visible at the top, sticky, keyboard accessible and shares the Esc/footer action',()=>{
  const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8'), css=readFileSync(new URL('../src/app.css',import.meta.url),'utf8');
  assert.match(app,/screen==='command'\) leaveCommand\(\)/);
  assert.match(app,/text:T\(BRIDGE_COPY\.walk\),action:leaveCommand/);
  assert.match(app,/exit\.id='leave-captain-chair'/);
  assert.match(app,/byId\('dialog-title'\)\.after\(exitBar\)/);
  assert.match(css,/\.command-exit-bar \{ position:sticky; top:0;/);
});
