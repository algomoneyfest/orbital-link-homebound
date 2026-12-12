import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, endingFor } from '../src/campaign.js';
import { GameSession } from '../src/engine.js';
import { freshProfile, validateProfile, makeChoice } from '../src/progression.js';
import { recommendedKeys, validateKeys } from '../src/controls.js';
import { cameraKeyFor, cameraShortcut, cameraAllowed, CAMERA_COPY } from '../src/camera-controls.js';
import { MAGAZINES, beginReload, tickReload, restoreMagazines, AMMO_COPY } from '../src/ammunition.js';
import { COMPUTER_COPY, COMPUTER_ENTRIES, knownComputerEntries, stationReady } from '../src/ship-computer.js';
import { VOYAGE_SYSTEM_COPY, restoreHull, activeBoss, shipLighting, usesShipDrones, voyageGuidance } from '../src/voyage-systems.js';
import { GUIDANCE_COPY } from '../src/guidance.js';
import { BRIDGE_HOME_COPY, BRIDGE_REPORTS, bridgeTopics } from '../src/bridge-home.js';
import { findRescueRoute, floorLine } from '../src/navigation.js';
import { ROUTE_PALETTES, routeScenery } from '../src/route-scenery.js';
import { voyageLevel } from '../src/voyage-systems.js';

const chapter=id=>CHAPTERS.find(c=>c.id===id);
const create=(id,mode='solo')=>new GameSession({level:chapter(id),mode});
const step=(g,seconds,inputs=[])=>{for(let n=0;n<Math.ceil(seconds*60);n++)g.tick(1/60,inputs);};

test('voyage repair instructions explain holding through the completion ring in every language',()=>{
  const holdWords={en:/hold Interact/,es:/mantén Interactuar/,pt:/segure Interagir/,fr:/maintenez Interagir/,de:/halte Interagieren/,it:/tieni premuto Interagisci/};
  for(const id of ['below-deck','lights-awake']) {
    const goals=chapter(id).goals.filter(goal=>goal.metric==='repaired');
    assert.ok(goals.length);
    for(const goal of goals) for(const [locale,word] of Object.entries(holdWords)) {
      assert.match(goal.help[locale],word,`${id}/${locale}`);
      assert.match(goal.help[locale],/100\s*%/,`${id}/${locale}`);
    }
  }
});

test('battery delivery has its own pickup and connection instructions in every language',()=>{
  const goals=chapter('below-deck').goals;
  const delivery=goals.find(goal=>goal.metric==='delivered');
  const repair=goals.find(goal=>goal.metric==='repaired');
  for(const locale of ['en','es','pt','fr','de','it']) {
    assert.notEqual(delivery.help[locale],repair.help[locale]);
    assert.ok(delivery.help[locale].length>100,locale);
  }
});

test('flight scanning names the two beacons instead of an unrelated bridge station',()=>{
  const level=chapter('mist-route');
  for(const locale of ['en','es','pt','fr','de','it']) {
    assert.ok(level.goals[0].label[locale].length>12);
    assert.doesNotMatch(level.goals[0].label[locale],/ORI/);
    for(const beacon of level.props.filter(p=>p.type==='beacon')) assert.doesNotMatch(beacon.label[locale],/ORI/);
  }
  assert.equal(level.goals[0].target,2);
});

test('all twelve positive endings preserve earlier choices and follow the arrival at Aurora',()=>{
  const ids=new Set();
  for(const destination of ['home','planet','ship']) for(const legacy of ['engine','shield']) for(const companion of ['ori','pip']) {
    const ending=endingFor({destination,legacy,companion}); ids.add(ending.id);
    assert.equal(ending.id,`${destination}-${legacy}-${companion}`);
    for(const locale of ['en','es','pt','fr','de','it']) assert.match(ending.paragraphs[0][locale],/Aurora/);
  }
  assert.equal(ids.size,12);
});

test('each exploration world has distinct scenery safely outside every walkable path',()=>{
  const kinds=[];
  for(const starRoute of ['reef','crystal','cloud']) {
    const level=voyageLevel(chapter('three-stars'),{starRoute}), scenery=routeScenery(level);
    assert.equal(ROUTE_PALETTES[level.route].length,3); assert.ok(scenery.length>=10 && scenery.length<=14);
    kinds.push(scenery[0].kind);
    for(const item of scenery) assert.ok(level.areas.every(area => Math.abs(item.x-area.x)>area.w/2+item.width/2+1 || Math.abs(item.z-area.z)>area.d/2+item.width/2+1));
  }
  assert.equal(new Set(kinds).size,3); assert.deepEqual(routeScenery(chapter('garden')),[]);
});

test('Nova becomes ship drones only in powered flight, never while walking inside the big ship',()=>{
  for(const id of ['lights-awake','living-cargo','new-command','uninvited-guests','mist-route']) assert.equal(usesShipDrones(chapter(id)),false,id);
  for(const id of ['answer-call','aurora-crossing']) assert.equal(usesShipDrones(chapter(id)),true,id);
  assert.equal(usesShipDrones(undefined),false);
});

test('drone instructions use complete localized sentences, including cloned mission goal help',()=>{
  for(const [from,to] of [['solo','droneSolo'],['touch','droneTouch'],['engineer','droneEngineer']]) {
    assert.equal(voyageGuidance(structuredClone(VOYAGE_SYSTEM_COPY[from]),chapter('answer-call')),VOYAGE_SYSTEM_COPY[to]);
    assert.equal(voyageGuidance(VOYAGE_SYSTEM_COPY[from],chapter('living-cargo')),VOYAGE_SYSTEM_COPY[from]);
  }
  assert.equal(voyageGuidance(GUIDANCE_COPY.novaCharging,chapter('aurora-crossing')),VOYAGE_SYSTEM_COPY.droneCharging);
  assert.match(VOYAGE_SYSTEM_COPY.droneSolo.en,/Drones clear /);
  assert.match(VOYAGE_SYSTEM_COPY.droneSolo.es,/Los drones despejan/);
});

test('old eleven-chapter profiles retain all awards and now have a next voyage',()=>{
  const old=freshProfile(); old.chapter=10;old.completed=Array.from({length:11},(_,i)=>i);old.names=['Ana','Leo'];old.endings=['home-engine-ori'];
  const updated=validateProfile(old);assert.equal(CHAPTERS.length,22);assert.deepEqual(updated.completed,old.completed);assert.deepEqual(updated.endings,old.endings);assert.deepEqual(updated.names,old.names);
  assert.equal(CHAPTERS[updated.chapter+1].id,'launch-window');
});

test('the first rescue launches, and only the actual arrival awards the big ship',()=>{
  assert.equal(chapter('homebound').goals.at(-1).label.es,'Despega con toda la tripulación');
  for(const locale of ['en','es','pt','fr','de','it'])assert.ok(chapter('homebound').outro[0].text[locale].includes('Aurora'));
  assert.equal(CHAPTERS.filter(c=>c.finalAward).length,1);assert.equal(CHAPTERS.at(-1).id,'aurora-crossing');
  assert.match(CHAPTERS.at(-1).outro[0].text.es,/Elia/);
});

test('all new interface and computer content covers all six languages',()=>{
  const entries=[...Object.values(CAMERA_COPY),...Object.values(AMMO_COPY),...Object.values(COMPUTER_COPY),...Object.values(VOYAGE_SYSTEM_COPY),...Object.values(BRIDGE_HOME_COPY),...COMPUTER_ENTRIES.flatMap(e=>[e.title,e.text]),...Object.values(BRIDGE_REPORTS).flatMap(stations=>Object.values(stations))];
  for(const copy of entries)for(const locale of ['en','es','pt','fr','de','it'])assert.ok(typeof copy[locale]==='string'&&copy[locale].length>0,locale+' '+JSON.stringify(copy));
});

test('computer search never reveals unvisited ship or seed-vault discoveries',()=>{
  const p=freshProfile();assert.equal(knownComputerEntries(p,'story','Noctiluca','es').length,0);
  p.chapter=15;assert.equal(knownComputerEntries(p,'story','Noctiluca','es').length,1);
  assert.equal(knownComputerEntries(p,'story','semillas','es').length,0);
  p.chapter=17;assert.ok(knownComputerEntries(p,'story','semillas','es').some(e=>e.id==='seeds'));
  assert.ok(knownComputerEntries(p,'crew','capitana','es').some(e=>e.id==='sera'));
});

test('bridge crew conversations change with the discoveries',()=>{
  assert.notEqual(bridgeTopics(11)[0].text.es,bridgeTopics(17)[0].text.es);
  assert.notEqual(bridgeTopics(17)[1].text.es,bridgeTopics(19)[1].text.es);
  assert.equal(bridgeTopics(19).length,3);
});

for(const id of ['launch-window','new-command'])test(`${id}: real station commands require the chair, sensors and communications before helm`,()=>{
  const game=create(id),p=game.state.players[0];
  p.x=10;p.z=0;assert.equal(game.orderStation(id+'-sensors'),false);
  const chair=game.state.props.find(prop=>prop.type==='captainChair');p.x=chair.x;p.z=chair.z-.45;
  assert.equal(game.orderStation(id+'-helm'),false);
  assert.equal(game.orderStation(id+'-sensors'),true);assert.equal(game.orderStation(id+'-sensors'),false);
  assert.equal(game.orderStation(id+'-comms'),true);assert.equal(game.orderStation(id+'-helm'),true);
  assert.equal(game.goal().metric,'exit');assert.equal(game.state.phase,'playing','consulting never launches automatically');
  step(game,3);assert.equal(game.state.phase,'playing');
  const exit=game.state.props.find(prop=>prop.type==='exit');p.x=exit.x;p.z=exit.z;game.tick(.016,[{interact:true}]);assert.equal(game.state.phase,'complete');
});

test('bridge spawn and seated view are forward of the chair back, not inside it',()=>{
  for(const level of CHAPTERS.filter(c=>c.bridge)){
    const chair=level.props.find(p=>p.type==='captainChair');assert.ok(level.spawn.z<chair.z);assert.ok(Math.abs(level.spawn.x-chair.x)>1);
    const g=new GameSession({level}),p=g.state.players[0],target=g.state.props.find(p=>p.type==='captainChair');
    g.interact(p,target,.016,true);assert.ok(p.z<target.z);assert.equal(p.angle,0);
  }
});

test('repairing engineering requires the actual battery and retains partial progress',()=>{
  const g=create('below-deck'),p=g.state.players[0],socket=g.state.props.find(x=>x.type==='socket'),conduit=g.state.props.find(x=>x.type==='leak');
  assert.equal(stationReady(g.state,conduit),false);g.interact(p,conduit,1,true);assert.equal(conduit.progress,0);
  const battery=g.state.props.find(x=>x.type==='cell');g.interact(p,battery,.016,true);g.interact(p,socket,.016,true);
  assert.equal(p.carry,null);assert.equal(stationReady(g.state,conduit),true);
  g.interact(p,conduit,.5,true);const progress=conduit.progress;step(g,1);assert.equal(conduit.progress,progress);
});

test('ship guidance prefers a generous route past room corners, with room for imperfect steering',()=>{
  const g=create('uninvited-guests'),p=g.state.players[0];p.x=-15.525;p.z=-4.218;
  const exit=g.state.props.find(prop=>prop.id==='guest-seal');
  const route=findRescueRoute(g,p,[exit]);assert.ok(route.points.length>0);
  let previous=p;
  for(const point of route.points){assert.ok(floorLine(g,previous,point,.85),JSON.stringify(point));previous=point;}
});

test('legacy twenty-key remaps survive the reload addition and camera avoids both players',()=>{
  const maps=recommendedKeys('coop');for(const m of maps)delete m.reload;maps[0].fire='KeyV';
  const upgraded=validateKeys(maps);assert.equal(upgraded[0].fire,'KeyV');assert.equal(new Set(upgraded.flatMap(m=>Object.values(m))).size,22);
  const camera=cameraKeyFor({cameraKey:'KeyV'},upgraded);assert.notEqual(camera,'KeyV');assert.ok(!upgraded.flatMap(m=>Object.values(m)).includes(camera));
  assert.equal(cameraShortcut({code:camera,target:{matches:()=>false}},camera,true),true);
  assert.equal(cameraShortcut({code:camera,target:{matches:()=>true}},camera,true),false);
  assert.equal(cameraAllowed(chapter('below-deck'),'coop'),false);
  assert.equal(cameraAllowed(chapter('below-deck'),'solo'),true);
});

test('reload consumes time, retains other magazines, and cannot repeat on a full weapon',()=>{
  const p={weapon:'pulse',magazines:restoreMagazines({pulse:0,scatter:3}),reloadTime:0};
  assert.equal(beginReload(p),true);assert.equal(beginReload(p),false);assert.equal(tickReload(p,1),false);assert.equal(p.magazines.pulse,0);
  assert.equal(tickReload(p,.36),true);assert.equal(p.magazines.pulse,MAGAZINES.pulse);assert.equal(p.magazines.scatter,3);assert.equal(beginReload(p),false);
});

test('pirate boarding: empty magazines block firing; reload restores normal shots',()=>{
  const g=create('uninvited-guests'),p=g.state.players[0];g.state.enemies=[];p.magazines.pulse=0;
  g.tick(.016,[{fire:true}]);assert.equal(g.state.shots,0);assert.ok(g.state.events.some(e=>e.type==='ammo-empty'));
  g.tick(.016,[{reload:true}]);assert.ok(p.reloadTime>0);const weapon=p.weapon;
  g.tick(.016,[{fire:true,changeWeapon:true}]);assert.equal(g.state.shots,0);assert.equal(p.weapon,weapon);
  step(g,1.5);g.tick(.016,[{fire:true}]);assert.equal(g.state.shots,1);assert.equal(p.magazines.pulse,MAGAZINES.pulse-1);
});

test('old missions do not suddenly require reloading',()=>{
  const g=create('salvage'),p=g.state.players[0];p.magazines.pulse=0;g.state.enemies=[];
  g.tick(.016,[{fire:true}]);assert.equal(g.state.shots,1);
});

test('checkpoint reload cannot refill empty weapons for free and restores the selected route',()=>{
  const g=create('living-cargo'),p=g.state.players[0];p.magazines.pulse=0;p.reloadTime=.7;p.reloadWeapon='pulse';
  const restored=new GameSession({level:g.level,profile:g.profile,checkpoint:g.checkpoint()});
  assert.equal(restored.state.players[0].magazines.pulse,0);assert.equal(restored.state.players[0].reloadTime,0);
  const profile=freshProfile();profile.chapter=20;assert.equal(makeChoice(profile,'starRoute','cloud'),true);
  const cloud=new GameSession({profile});assert.equal(cloud.level.route,'vela');
  const resumed=new GameSession({profile,checkpoint:cloud.checkpoint()});assert.equal(resumed.level.route,'vela');
});

test('reload cover is short, useful, and cannot be spammed into invulnerability',()=>{
  const g=create('living-cargo'),p=g.state.players[0];g.state.enemies=[];p.magazines.pulse=0;
  g.tick(.016,[{reload:true}]);assert.ok(p.invincible>.7);
  step(g,1.5);p.magazines.pulse=0;g.tick(.016,[{reload:true}]);assert.equal(p.invincible,0);
});

test('big ship has real twin blasters, extra hull and better shields than the little ship',()=>{
  const small=create('mist-route'),big=create('answer-call');const a=small.state.players[0],b=big.state.players[0];
  assert.ok(b.maxHp>a.maxHp);small.shoot(a);big.shoot(b);assert.equal(small.state.bullets.length,1);assert.equal(big.state.bullets.length,2);
  assert.ok(big.state.bullets[0].damage>small.state.bullets[0].damage);
  a.shieldEnergy=b.shieldEnergy=50;small.updatePlayer(a,{},.05);big.updatePlayer(b,{},.05);assert.ok(b.shieldEnergy>a.shieldEnergy);
  a.shieldEnergy=b.shieldEnergy=100;a.shielding=b.shielding=true;small.damagePlayer(a,10);big.damagePlayer(b,10);assert.ok(b.shieldEnergy>a.shieldEnergy);
});

test('two crew share one ship: left player flies while the right aims independently',()=>{
  const g=create('answer-call','coop');g.state.enemies=[];const [p,q]=g.state.players;
  const start={x:p.x,z:p.z};g.tick(.05,[{x:1},{x:-1,fire:true,shield:true}]);
  assert.ok(p.x>start.x);assert.equal(p.x,q.x);assert.equal(p.z,q.z);assert.ok(q.angle>0);
  assert.ok(g.state.bullets.some(b=>b.owner==='p2'&&b.vx<0));
  p.invincible=0;const health=p.hp;g.damagePlayer(p,9);assert.equal(p.hp,health,'engineer shield covers the shared ship');
});

test('damage and repairs never produce divergent co-op ship health',()=>{
  const g=create('answer-call','coop');g.state.enemies=[];const [p,q]=g.state.players;p.invincible=q.invincible=0;
  g.damagePlayer(q,25);assert.equal(p.hp,q.hp);assert.equal(p.hp,p.maxHp-25);
  restoreHull(g.state,g.level,q,12);assert.equal(p.hp,q.hp);assert.equal(p.hp,p.maxHp-13);
  g.state.pickups=[{id:'med',type:'health',x:p.x,z:p.z}];g.tick(.016,[{},{}]);assert.equal(p.hp,q.hp);assert.equal(p.hp,p.maxHp);
});

test('the engineer repair kit repairs the shared hull once, including with two kits',()=>{
  for (const pilotKit of ['none','patch']) {
    const g=create('answer-call','coop');g.state.enemies=[];g.state.time=7;
    const [p,q]=g.state.players;p.hp=q.hp=40;p.gadget=pilotKit;q.gadget='patch';
    step(g,1,[{},{}]);assert.ok(Math.abs(p.hp-43)<.001);assert.equal(q.hp,p.hp);
    p.invincible=0;g.damagePlayer(p,5);const hurt=p.hp;step(g,1,[{},{}]);assert.equal(p.hp,hurt);
  }
});

test('final pirate flagship receives boss feedback only during the battle',()=>{
  const g=create('aurora-crossing'),flagship=g.state.enemies.find(e=>e.flagship);
  assert.ok(flagship);assert.equal(activeBoss(g.state),undefined);
  flagship.engaged=true;assert.equal(activeBoss(g.state),flagship);
  flagship.dead=true;assert.equal(activeBoss(g.state),undefined);
  const robot={type:'boss',engaged:true,dead:false};assert.equal(activeBoss({enemies:[robot]}),robot);
});

test('shots hitting the visible flagship hull do not miss an astronaut-sized point',()=>{
  const g=create('aurora-crossing'),captain=g.state.enemies.find(e=>e.flagship);
  g.state.enemies=[captain];captain.x=0;captain.z=0;const health=captain.hp;
  g.state.bullets=[{id:'hull-shot',x:1.7,z:3,vx:0,vz:-30,life:1,hostile:false,owner:'p1',weapon:'pulse',damage:20}];
  g.updateBullets(.2);assert.equal(captain.hp,health-20);
  g.state.bullets=[{id:'clear-miss',x:3,z:3,vx:0,vz:-30,life:1,hostile:false,owner:'p1',weapon:'pulse',damage:20}];
  g.updateBullets(.2);assert.equal(captain.hp,health-20,'a clear shot outside the hull still misses');
});

test('each actual conduit lights the derelict, while other chapters retain their original lighting',()=>{
  const level=chapter('lights-awake'),ids=level.props.filter(p=>p.type==='leak').map(p=>p.id);
  const dark=shipLighting(level),one=shipLighting(level,[ids[0]]),full=shipLighting(level,ids);
  for(const key of ['sun','fill','ambient','exposure'])assert.ok(dark[key]<one[key]&&one[key]<full[key],key);
  assert.ok(dark.ambient>=.8,'emergency lighting must leave the floor readable');
  assert.deepEqual(shipLighting(level,['unrelated-repair']),dark);
  assert.deepEqual(shipLighting({...level,darkShip:false},ids),full);
  assert.equal(shipLighting(chapter('garden')).sun,3.8);
  assert.equal(shipLighting({theme:'interior'}).sun,2.4);
});

test('defensive drones actually intercept a nearby hostile shot and have a cooldown',()=>{
  const g=create('answer-call');g.state.enemies=[];const p=g.state.players[0];
  const projectile=id=>({id,kind:'bullet',x:p.x+5,z:p.z,hostile:true,life:5,vx:0,vz:0,damage:10});
  g.state.bullets=[projectile('first')];g.tick(.016);assert.ok(g.state.events.some(e=>e.type==='drone-intercept'));assert.equal(g.state.bullets.length,0);
  g.state.bullets=[projectile('second')];g.tick(.016);assert.equal(g.state.bullets.length,1);assert.ok(g.state.droneReadyAt>g.state.time);
});

for(const choice of ['reef','crystal','cloud'])test(`optional star route ${choice} is connected and all three samples are reachable`,()=>{
  const profile=freshProfile();profile.chapter=20;makeChoice(profile,'starRoute',choice);const g=new GameSession({profile});
  for(const prop of g.state.props){assert.ok(g.walkable(prop.x,prop.z,.25),prop.id);const route=findRescueRoute(g,g.state.players[0],[prop]);assert.ok(route.points.length>0||Math.hypot(prop.x-g.state.players[0].x,prop.z-g.state.players[0].z)<2.6,prop.id);}
  assert.equal(g.state.props.filter(p=>p.type==='beacon').length,3);
});
