import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSession } from '../src/engine.js';
import { CHAPTERS } from '../src/campaign.js';

test('a nearby occupied turret explains its owner instead of asking P2 to move closer', () => {
  const game = new GameSession({mode:'coop',level:CHAPTERS.find(c => c.id === 'salvage')});
  const [pilot, engineer] = game.state.players;
  const turret = game.state.props.find(p => p.type === 'turret');
  Object.assign(pilot,{x:turret.x,z:turret.z+1});
  Object.assign(engineer,{x:turret.x-.4,z:turret.z+1.6});
  game.interact(pilot,turret,.05,true);
  const target = game.nearestInteraction(engineer);
  assert.equal(target.type,'busy-turret');
  game.state.events=[];
  game.interact(engineer,target,.05,true);
  game.interact(engineer,target,.05,false);
  assert.equal(game.state.events.filter(e => e.type === 'turret-busy').length,1);
  assert.equal(engineer.turret,null);
  assert.equal(pilot.turret,turret.id);
  game.interact(pilot,game.nearestInteraction(pilot),.05,true);
  assert.equal(game.nearestInteraction(engineer).type,'turret');
  game.interact(engineer,game.nearestInteraction(engineer),.05,true);
  assert.equal(engineer.turret,turret.id);
  assert.equal(pilot.turret,null);
});
