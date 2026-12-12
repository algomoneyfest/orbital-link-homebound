import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../src/campaign.js';
import { GameSession } from '../src/engine.js';
import { findRescueRoute } from '../src/navigation.js';
import { freshProfile } from '../src/progression.js';

test('the radio presentation follows bridge activation and acknowledges it before giving rescue directions', () => {
  const game = new GameSession(), power = game.state.props.find(prop => prop.id === 'garden-power');
  Object.assign(game.state.players[0], { x: power.x, z: power.z });
  game.tick(.016, [{ interact: true }]);
  assert.ok(game.state.events.some(event => event.type === 'first-contact'));
  assert.ok(game.state.activated.includes(power.id)); assert.equal(game.goal().id, 'crew');
  const directions = game.level.intro.find(line => line.id === 'garden.intro.2').text;
  for (const [locale, opening] of Object.entries({ en: 'Bridge online!', es: '¡Puente encendido!', pt: 'Ponte ligada!', fr: 'Le pont est allumé !', de: 'Die Brücke ist eingeschaltet!', it: 'Ponte acceso!' })) assert.ok(directions[locale].startsWith(opening), `${locale}: acknowledge the completed action, do not request it again`);
});

test('all new optional and required devices occupy reachable walkable rooms', () => {
  for (const level of CHAPTERS) {
    const game = new GameSession({ level }), player = game.state.players[0];
    assert.ok(level.props.some(p => p.type === 'cache'), level.id + ' has an exploration reward');
    for (const prop of game.state.props) {
      assert.ok(game.walkable(prop.x, prop.z, .25), `${level.id}/${prop.id} is on usable floor`);
      const route = findRescueRoute(game, player, [prop]);
      assert.ok(route.points.length > 0 || Math.hypot(prop.x - player.x, prop.z - player.z) < 2.6, `${level.id}/${prop.id} is connected`);
    }
    for (const e of level.enemies.filter(e => e.type !== 'rock')) assert.ok(game.walkable(e.x, e.z, .25), `${level.id}/${e.id} is not inside scenery`);
    for (const g of level.goals) for (const id of g.ids || []) assert.ok([...level.props, ...level.enemies, ...level.civilians].some(e => e.id === id), `${level.id}/${g.id} has real targets`);
  }
});

test('each paired-console challenge has exactly two separated pads and never exceeds two campaign appearances', () => {
  let appearances = 0;
  for (const level of CHAPTERS) {
    const pads = level.props.filter(p => p.type === 'sync'); if (!pads.length) continue;
    appearances++; assert.equal(pads.length, 2); assert.equal(pads[0].group, pads[1].group);
    assert.ok(Math.hypot(pads[0].x - pads[1].x, pads[0].z - pads[1].z) > 5.2, 'one player cannot hold both');
  }
  assert.equal(appearances, 2);
});

test('the transport waits for the missing passenger and a scan does not erase progress while taking cover', () => {
  const p = freshProfile(); p.chapter = CHAPTERS.findIndex(c => c.id === 'evacuation'); const game = new GameSession({ profile: p });
  const start = { x: game.state.escort.x, z: game.state.escort.z };
  for (let i = 0; i < 120; i++) game.tick(1 / 60, [{}]);
  assert.equal(game.state.escort.x, start.x); assert.equal(game.state.escort.z, start.z);
  p.chapter = CHAPTERS.findIndex(c => c.id === 'salvage'); const scanGame = new GameSession({ profile: p });
  const scan = scanGame.state.props.find(p => p.type === 'beacon');
  scan.progress = .4; scanGame.tick(.05, [{}]); assert.equal(scan.progress, .4);
});

test('authored laser floors cause damage only while active and a shield prevents it', () => {
  const game = new GameSession({ level: CHAPTERS[2] }), p = game.state.players[0], beam = game.level.hazards.find(h => h.type === 'laser');
  p.x = beam.x; p.z = beam.z; game.state.time = 2; p.invincible = 0;
  game.updateHazards(.016); assert.equal(p.hp, 92);
  p.invincible = 0; p.shielding = true; game.updateHazards(.016); assert.equal(p.hp, 92);
  p.shielding = false; game.state.time = 5; game.updateHazards(.016); assert.equal(p.hp, 92);
});

test('one continuous laser contact cannot drain a shield once per render frame', () => {
  for (const hz of [30, 60, 120]) {
    const game = new GameSession({ level: CHAPTERS.find(c => c.id === 'boarding') }), player = game.state.players[0];
    game.state.enemies = [];
    const beam = game.level.hazards.find(h => h.type === 'laser');
    player.x = beam.x; player.z = beam.z; game.state.time = 2;
    for (let frame = 0; frame < hz / 5; frame++) game.tick(1 / hz, [{ shield: true }]);
    assert.equal(player.hp, 100, `${hz} Hz: charged shield protects a brief laser crossing`);
    assert.ok(player.shieldEnergy > 70, `${hz} Hz: contact drains per blocked hit, not per frame`);
  }
});
