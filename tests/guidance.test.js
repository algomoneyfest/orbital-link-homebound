import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../src/campaign.js';
import { GameSession } from '../src/engine.js';
import { ENCOUNTERS } from '../src/encounters.js';
import { GUIDANCE_COPY, bossProtection, encounterMessage, escortThreatCounts, shieldRobotCount, escortHasCompany } from '../src/guidance.js';

test('new contextual instructions are present in all six languages', () => {
  for (const [key, copy] of Object.entries(GUIDANCE_COPY)) {
    for (const locale of ['en', 'es', 'pt', 'fr', 'de', 'it']) assert.ok(copy[locale]?.trim(), `${key}/${locale}`);
  }
});

test('solo ambush and launch events do not ask for a nonexistent teammate', () => {
  for (const [chapter, id] of [['cargo', 'pip-crossing'], ['homebound', 'launch-patrol']]) {
    const definition = ENCOUNTERS[chapter].find(e => e.id === id);
    assert.equal(encounterMessage(definition, 'solo'), definition.messageSolo);
    assert.equal(encounterMessage(definition, 'coop'), definition.message);
    const game = new GameSession({ level: CHAPTERS.find(c => c.id === chapter) });
    if (game.state.escort) game.state.escort.waypoint = 1;
    else game.state.delivered.push('socket-a');
    game.updateEncounters(.016);
    assert.equal(game.state.events.find(e => e.type === 'encounter').message, definition.messageSolo);
  }
});

test('battery help follows the active solo or coop mode without mutating the chapter', () => {
  const level = CHAPTERS.find(c => c.id === 'homebound'), original = level.goals[0].help;
  const solo = new GameSession({ level }), coop = new GameSession({ level, mode: 'coop' });
  assert.equal(solo.goal().help, GUIDANCE_COPY.batterySolo);
  assert.equal(coop.goal().help, original);
  assert.equal(level.goals[0].help, original);
  assert.deepEqual(solo.goal().target, coop.goal().target);
});

for (const chapter of ['foundry', 'homebound']) {
  test(`${chapter}: help follows initial shield, exposed core, protective robots and recovery`, () => {
    for (const mode of ['solo', 'coop']) {
      const game = new GameSession({ level: CHAPTERS.find(c => c.id === chapter), mode });
      const boss = game.state.enemies.find(e => e.type === 'boss');
      assert.equal(bossProtection(game.state, boss), 'generators');
      game.state.activated.push(...boss.shieldedBy);
      game.state.goalIndex = 1;
      const original = game.goal().help;
      assert.equal(bossProtection(game.state, boss), 'exposed');
      const guard = game.makeEnemy({ id: `${chapter}-guard`, x: 0, z: 0 });
      game.state.enemies.push(guard); boss.phaseGuards = [guard.id];
      assert.equal(bossProtection(game.state, boss), 'robots');
      assert.equal(shieldRobotCount(game.state, boss), 1);
      assert.equal(game.goal().help, GUIDANCE_COPY.shieldRobots);
      assert.equal(game.goal().metric, 'defeated');
      assert.equal(game.goal().target, 1, 'boss completion still requires the boss, not one guard');
      guard.dead = true;
      assert.equal(bossProtection(game.state, boss), 'exposed');
      assert.equal(shieldRobotCount(game.state, boss), 0);
      assert.equal(game.goal().help, original, 'instructions recover as soon as protection disappears');
      boss.dead = true;
      assert.equal(bossProtection(game.state, boss), 'none');
    }
  });
}

test('the main greenhouse pipe wins over a nearer locked exit for both players', () => {
  const game = new GameSession({ level: CHAPTERS.find(c => c.id === 'greenhouse'), mode: 'coop' });
  // Deliberately put a locked exit beside the work for this priority regression.
  Object.assign(game.state.props.find(p => p.type === 'exit'), { x: .5, z: -14.4 });
  game.state.goalIndex = 1;
  for (const player of game.state.players) {
    player.x = .3904; player.z = -14.4324;
    const target = game.nearestInteraction(player);
    assert.equal(target.type, 'leak');
    game.interact(player, target, .5, true);
    assert.ok(target.progress > 0);
  }
  game.state.goalIndex = game.level.goals.findIndex(g => g.metric === 'exit');
  assert.equal(game.nearestInteraction(game.state.players[0]).type, 'exit', 'once the exit is the objective it has priority');
});

test('revival keeps priority over nearby goal interactions', () => {
  const game = new GameSession({ level: CHAPTERS.find(c => c.id === 'greenhouse'), mode: 'coop' });
  game.state.goalIndex = 1;
  const [a, b] = game.state.players;
  a.x = b.x = .3904; a.z = b.z = -14.4324; b.hp = 0;
  assert.equal(game.nearestInteraction(a), b);
});

test('escort repair wins over a locked exit but does not skip the exit condition', () => {
  const game = new GameSession({ level: CHAPTERS.find(c => c.id === 'cargo') });
  const exit = game.state.props.find(p => p.type === 'exit'), player = game.state.players[0];
  player.x = game.state.escort.x = exit.x; player.z = game.state.escort.z = exit.z;
  game.state.escort.hp = 70;
  assert.equal(game.nearestInteraction(player), game.state.escort);
  game.interact(player, exit, .1, true);
  assert.equal(game.state.exit, 0);
  assert.equal(game.state.events.at(-1).type, 'exit-locked');
});

test('escort progress separates visible enemies from incoming reinforcements', () => {
  const state = { enemies: [{ id: 'live', dead: false }, { id: 'dead', dead: true }] };
  const encounter = { robots: ['live', 'dead'], pending: [{ done: false }, { done: true }] };
  assert.deepEqual(escortThreatCounts(state, encounter), { active: 1, incoming: 1 });
  state.enemies[0].dead = true;
  assert.deepEqual(escortThreatCounts(state, encounter), { active: 0, incoming: 1 });
});

test('escort title and persistent help describe the blockade, then return to walking', () => {
  for (const chapter of ['cargo', 'evacuation']) for (const mode of ['solo', 'coop']) {
    const game = new GameSession({ level: CHAPTERS.find(c => c.id === chapter), mode });
    game.state.goalIndex = game.level.goals.findIndex(g => g.metric === 'escorted');
    const base = game.goal(), block = game.state.encounters[0];
    block.phase = 'active';
    const definition = ENCOUNTERS[chapter].find(e => e.id === block.id);
    assert.equal(game.goal().label, definition.label);
    assert.equal(game.goal().help, GUIDANCE_COPY.escortBlocked);
    assert.equal(game.goal().metric, base.metric);
    assert.equal(game.goal().target, base.target);
    block.phase = 'complete';
    assert.equal(game.goal().label, base.label);
    assert.equal(game.goal().help, base.help);
  }
});

test('the evacuation gate becomes the explicit instruction while the cart waits', () => {
  for (const mode of ['solo', 'coop']) {
    const game = new GameSession({ level: CHAPTERS.find(c => c.id === 'evacuation'), mode });
    game.state.goalIndex = game.level.goals.findIndex(g => g.metric === 'escorted'); game.state.rescued.push('ada');
    const original = game.goal(), gate = game.state.props.find(p => p.id === 'evac-door');
    game.state.escort.waypoint = 3;
    assert.equal(game.goal().label, gate.label);
    assert.equal(game.goal().help, GUIDANCE_COPY.openEscortGate);
    assert.equal(game.goal().target, original.target);
    assert.equal(game.goal().metric, 'escorted');
    game.state.activated.push(gate.id);
    assert.equal(game.goal().label, original.label);
    assert.equal(game.goal().help, original.help);
  }
});

test('a distant transport explains waiting, and either living teammate restores normal escort guidance', () => {
  for (const chapter of ['cargo', 'evacuation']) for (const mode of ['solo', 'coop']) {
    const game = new GameSession({ level: CHAPTERS.find(c => c.id === chapter), mode });
    game.state.goalIndex = game.level.goals.findIndex(g => g.metric === 'escorted');
    const original = game.goal(), cart = game.state.escort;
    for (const p of game.state.players) { p.x = cart.x + 8; p.z = cart.z; }
    assert.equal(escortHasCompany(game.state), false);
    assert.equal(game.goal().label, GUIDANCE_COPY.escortWaitingTitle);
    assert.equal(game.goal().help, GUIDANCE_COPY.escortWaiting);
    assert.equal(game.goal().metric, original.metric);
    const companion = game.state.players.at(-1);
    companion.x = cart.x + 5.49;
    assert.equal(escortHasCompany(game.state), true);
    assert.equal(game.goal().label, original.label);
    companion.hp = 0;
    assert.equal(escortHasCompany(game.state), false, 'a fallen player cannot move the transport');
    assert.equal(game.goal().label, GUIDANCE_COPY.escortWaitingTitle);
    if (chapter === 'evacuation') {
      cart.waypoint = 3;
      assert.equal(game.goal().help, GUIDANCE_COPY.openEscortGate, 'the gate takes priority over distance');
    }
    const block = game.state.encounters[0]; block.phase = 'active';
    assert.equal(game.goal().help, GUIDANCE_COPY.escortBlocked, 'a real blockade takes priority over distance');
  }
});
