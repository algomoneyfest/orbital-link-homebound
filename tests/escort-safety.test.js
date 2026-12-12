import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../src/campaign.js';
import { GameSession } from '../src/engine.js';
import { ESCORT_SAFETY_COPY, escortCanBeHit, escortProtectedAtDock, restoreEscortDeparture } from '../src/escort-safety.js';

const evacuation = mode => new GameSession({ level: CHAPTERS.find(c => c.id === 'evacuation'), mode });
const readyToDepart = game => {
  const { players, escort } = game.state;
  game.state.rescued.push('ada');
  for (const player of players) { player.x = escort.x; player.z = escort.z + 1; }
  game.updateEscort(.05);
};
const bulletAt = escort => ({ id: 'test-shot', hostile: true, x: escort.x, z: escort.z, vx: 0, vz: 0, life: 2, damage: 20 });

test('parked transports stay safe during the passenger rescue, in both player modes', () => {
  for (const mode of ['solo', 'coop']) {
    const game = evacuation(mode), { escort, players } = game.state;
    for (const p of players) { p.x = 27; p.z = -10; }
    assert.equal(escortProtectedAtDock(escort), true);
    assert.equal(escortCanBeHit(escort), false);
    game.state.bullets.push(bulletAt(escort)); game.updateBullets(.05);
    game.state.warnings.push({ id: 'test-mortar', type: 'mortar', x: escort.x, z: escort.z, damage: 16, radius: 2, remaining: .01, duration: 2 });
    game.updateHazards(.05); game.damageEscort(100);
    assert.equal(escort.hp, 160, 'stray shots and area attacks cannot punish the rescue detour');
    assert.equal(game.state.escorted, 0);
    assert.equal(escort.departed, false);
  }
});

test('robots do not select the protected cart as an invisible distant combat objective', () => {
  const game = evacuation(), { escort, players } = game.state;
  players[0].x = 27; players[0].z = -10;
  const robot = game.makeEnemy({ id: 'dock-guard', x: escort.x + 2, z: escort.z });
  game.updateEnemy(robot, .05);
  assert.equal(robot.engaged, false, 'cart is close, player is far');
  readyToDepart(game); players[0].x = 27; players[0].z = -10;
  game.updateEnemy(robot, .05);
  assert.equal(robot.engaged, true, 'the moving escort is now a real defense objective');
});

test('rescuing Ada alone does not launch an undefended cart; accompanying it does', () => {
  for (const mode of ['solo', 'coop']) {
    const game = evacuation(mode), { escort, players } = game.state;
    game.state.rescued.push('ada');
    for (const p of players) { p.x = 27; p.z = -10; }
    for (let i = 0; i < 60; i++) game.updateEscort(.05);
    assert.equal(escort.departed, false); assert.equal(escort.waypoint, 0);
    const p = players.at(-1); p.x = escort.x; p.z = escort.z + 1;
    game.updateEscort(.05);
    assert.equal(escort.departed, true); assert.equal(escortCanBeHit(escort), true);
    assert.equal(game.state.events.filter(e => e.type === 'escort-departure').length, 1);
    game.updateEscort(.05);
    assert.equal(game.state.events.filter(e => e.type === 'escort-departure').length, 1);
    game.state.bullets.push(bulletAt(escort)); game.updateBullets(.05);
    assert.equal(escort.hp, 146, 'damage uses the original 70% escort scaling');
    assert.equal(game.damageEscort(20), false, 'one burst cannot bypass the hit cooldown');
  }
});

test('either teammate shields the moving cart from projectiles, charges and warned impacts', () => {
  for (const kind of ['bullet', 'charge', 'mortar']) for (const playerIndex of [0, 1]) {
    const game = evacuation('coop'); readyToDepart(game);
    const { escort, players } = game.state;
    players[0].x = escort.x + 20; players[1].x = escort.x + 20;
    const guard = players[playerIndex]; guard.x = escort.x + 2; guard.z = escort.z;
    guard.shielding = true; guard.shieldEnergy = 100;
    if (kind === 'bullet') { game.state.bullets.push(bulletAt(escort)); game.updateBullets(.05); }
    else if (kind === 'mortar') {
      game.state.warnings.push({ id: 'test-mortar', type: 'mortar', x: escort.x, z: escort.z, damage: 16, radius: 1.5, remaining: .01, duration: 2 });
      game.updateHazards(.05);
    } else {
      const robot = game.makeEnemy({ id: 'rammer', type: 'charger', x: escort.x, z: escort.z });
      Object.assign(robot, { engaged: true, chargeTime: .2, chargeX: 0, chargeZ: 0 }); game.updateEnemy(robot, .05);
    }
    assert.equal(escort.hp, 160, `${kind}/player${playerIndex + 1}`);
    assert.ok(guard.shieldEnergy < 100, 'protection consumes real shield energy');
    guard.shielding = false; escort.invincible = 0;
    assert.equal(game.damageEscort(20), true); assert.equal(escort.hp, 146);
  }
});

test('safe dock status survives saves but never returns after departure, gate waits or arrival', () => {
  for (const mode of ['solo', 'coop']) {
    let game = evacuation(mode);
    game = new GameSession({ level: game.level, mode, checkpoint: game.checkpoint() });
    assert.equal(escortProtectedAtDock(game.state.escort), true);
    readyToDepart(game);
    const checkpoint = game.checkpoint();
    game = new GameSession({ level: game.level, mode, checkpoint });
    assert.equal(escortProtectedAtDock(game.state.escort), false);
    const escort = game.state.escort;
    escort.waypoint = 3; game.updateEscort(.05);
    assert.equal(escortProtectedAtDock(escort), false, 'the later gate is part of the defense challenge');
    escort.arrived = true; escort.invincible = 0;
    assert.equal(escortCanBeHit(escort), false); assert.equal(game.damageEscort(20), false);
  }
  const origin = { x: -10, z: 9 };
  assert.equal(restoreEscortDeparture({ ...origin, waypoint: 0 }, origin), false);
  assert.equal(restoreEscortDeparture({ ...origin, x: -9.5, waypoint: 0 }, origin), true);
  assert.equal(restoreEscortDeparture({ ...origin, waypoint: 1 }, origin), true);
  assert.equal(restoreEscortDeparture({ ...origin, departed: true, waypoint: 0 }, origin), true);
  assert.equal(escortCanBeHit(null), false);
});

test('the dock safety marker and departure explanation cover all six languages', () => {
  for (const [key, copy] of Object.entries(ESCORT_SAFETY_COPY)) for (const locale of ['en', 'es', 'pt', 'fr', 'de', 'it']) assert.ok(copy[locale]?.trim(), `${key}/${locale}`);
});
