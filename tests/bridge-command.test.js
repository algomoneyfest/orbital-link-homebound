import test from 'node:test';
import assert from 'node:assert/strict';
import {BRIDGE_COPY,STATION_ORDERS,BRIDGE_CREW,crewDialogue,bridgeContacts,createBridgeCruise,resumeBridgeCruise,CRUISE_BEACONS} from '../src/bridge-command.js';
import {GameSession} from '../src/engine.js';
import {CHAPTERS} from '../src/campaign.js';
import {freshProfile} from '../src/progression.js';
import {LANGUAGES} from '../src/localization.js';

test('asking what happens next gives mission instructions instead of a morale anecdote',()=>{
  const next=CHAPTERS[12],current=CHAPTERS[11].intro[0].text;
  for(const person of BRIDGE_CREW) {
    const rest=crewDialogue(person,11,next);
    assert.equal(rest.find(line=>line.id==='next').text,next.goals[0].help);
    assert.notEqual(rest.find(line=>line.id==='next').text,rest.find(line=>line.id==='morale').text);
    const active=crewDialogue(person,11,next,current);
    assert.equal(active.find(line=>line.id==='next').text,current);
  }
});

test('command labels and twelve named dialogue choices are complete in all six languages',()=>{
  const copy=[...Object.values(BRIDGE_COPY),...Object.values(STATION_ORDERS),...CRUISE_BEACONS.map(b=>b.label)];
  for(const chapter of [11,16,18,20])for(const person of BRIDGE_CREW){const lines=crewDialogue(person,chapter,CHAPTERS[chapter+1]);assert.equal(lines.length,3);assert.equal(new Set(lines.map(l=>l.id)).size,3);for(const line of lines)copy.push(line.question,line.text);}
  for(const text of copy)for(const {id} of LANGUAGES)assert.ok(text[id]?.trim(),`Missing ${id}`);
});
for(const id of ['launch-window','new-command'])for(const mode of ['solo','coop'])test(`${id}/${mode}: contacts, independent flight, station progression and save compatibility`,()=>{
  const level=CHAPTERS.find(l=>l.id===id),profile=freshProfile();profile.chapter=CHAPTERS.indexOf(level);
  const game=new GameSession({profile,level,mode}), originalIds=game.state.props.map(p=>p.id);
  for(const contact of bridgeContacts(level)) {assert.ok(game.walkable(contact.x,contact.z));const p=game.state.players[0];p.x=contact.x;p.z=contact.z+.7;assert.equal(game.nearestInteraction(p).kind,'crew');game.interact(p,game.nearestInteraction(p),.05,true);assert.equal(game.state.events.at(-1).speaker,contact.speaker);}
  assert.deepEqual(game.state.props.map(p=>p.id),originalIds);
  const before=game.checkpoint(),journey=structuredClone(game.profile);
  const flight=new GameSession({profile:game.profile,mode,level:createBridgeCruise(level)});
  assert.equal(flight.level.noCombat,true);assert.equal(flight.level.flight,true);assert.equal(flight.level.bridge,false);
  for(const beacon of [...flight.state.props.filter(p=>p.type==='beacon')].reverse()){const p=flight.state.players[0];p.x=beacon.x;p.z=beacon.z+.5;for(let i=0;i<55;i++)flight.tick(.05,[{interact:true},...(mode==='coop'?[{}]:[])]);assert.equal(beacon.active,true);}
  assert.equal(flight.goal().metric,'exit');assert.equal(flight.state.phase,'playing');
  const dock=flight.state.props.find(p=>p.type==='exit');flight.interact(flight.state.players[0],dock,.05,true);flight.advanceGoals();assert.equal(flight.state.phase,'complete');
  resumeBridgeCruise(flight);flight.tick(.05,[]);assert.equal(flight.state.phase,'playing');assert.equal(flight.state.activated.length,3);assert.equal(flight.state.exit,0);
  assert.deepEqual(game.checkpoint(),before);assert.deepEqual(game.profile,journey);
  const restored=new GameSession({profile:game.profile,level,mode,checkpoint:before});assert.equal(restored.state.players[0].x,before.state.players[0].x);
  const chair=game.state.props.find(p=>p.type==='captainChair');game.state.players[0].x=chair.x;game.state.players[0].z=chair.z-.45;
  assert.equal(game.orderStation(id+'-helm'),false);assert.equal(game.orderStation(id+'-sensors'),true);assert.equal(game.orderStation(id+'-comms'),true);assert.equal(game.orderStation(id+'-helm'),true);assert.equal(game.goal().metric,'exit');
});
