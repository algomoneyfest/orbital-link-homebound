import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, DECISIONS, endingFor } from '../src/campaign.js';
import { GameSession, distance } from '../src/engine.js';
import { freshProfile, validateProfile, buyUpgrade, makeChoice } from '../src/progression.js';

const run = (game, seconds, inputs = [{}]) => { for (let n = 0; n < Math.ceil(seconds * 60); n++) game.tick(1 / 60, inputs); };

test('an out-of-reach interaction explains proximity once per press, without advancing anything', () => {
  const game = new GameSession();
  game.tick(1 / 60, [{ interact: true }]);
  assert.equal(game.state.events.filter(event => event.type === 'interact-empty').length, 1);
  run(game, .2, [{ interact: true }]);
  assert.ok(!game.state.events.some(event => event.type === 'interact-empty'));
  game.tick(1 / 60, [{}]);
  game.tick(1 / 60, [{ interact: true }]);
  assert.equal(game.state.events.filter(event => event.type === 'interact-empty').length, 1);
  assert.deepEqual(game.state.activated, []);
  assert.equal(game.state.goalIndex, 0);
});
test('boarding has a clear central route from its last console to Sera, and walls block shots', () => {
  const profile = freshProfile(); profile.chapter = 2; const game = new GameSession({ profile });
  for (let z = -7; z >= -16; z -= .1) assert.equal(game.walkable(0, z), true, `central corridor ${z}`);
  assert.equal(game.lineClear({ x: 0, z: -7 }, { x: 0, z: -15 }), true);
  assert.equal(game.lineClear({ x: -7, z: 0 }, { x: -2, z: -14 }), false);
  assert.equal(game.lineClear({ x: -10.99, z: 0 }, { x: -11.05, z: 0 }), false, 'a sub-frame edge crossing is still blocked');
});
test('the arrival platform stays safe while a new player learns the controls', () => {
  const game = new GameSession(); run(game, 120);
  assert.equal(game.state.players[0].hp, 100); assert.equal(game.state.phase, 'playing');
});
test('the first garden radio interaction introduces the crew exactly once', () => {
  const game = new GameSession(), p = game.state.players[0];
  p.x = 0; p.z = 2; run(game, 12);
  assert.equal(p.hp, 100, 'no combat before the bridge radio');
  p.x = -1.7; p.z = 7;
  game.tick(1 / 60, [{ interact: true }]);
  assert.equal(game.state.events.filter(e => e.type === 'first-contact').length, 1);
  game.state.introductionHeard = true;
  run(game, .1, [{}]); game.tick(1 / 60, [{ interact: true }]);
  assert.ok(!game.state.events.some(e => e.type === 'first-contact'));
  const restored = new GameSession({ checkpoint: game.checkpoint() });
  assert.equal(restored.state.introductionHeard, true);
});
test('pause freezes positions, enemy projectiles, objective progress and meteor clocks', () => {
  const game = new GameSession({ level: CHAPTERS.find(c => c.id === 'salvage') }); game.state.phase = 'paused'; const before = structuredClone(game.state);
  run(game, 8, [{ x: 1, fire: true, interact: true }]); assert.deepEqual(game.state, before);
});
test('swept player collision prevents dodging through cargo or off a platform', () => {
  const game = new GameSession(), p = game.state.players[0]; run(game, 20, [{ x: 1, dash: true }]);
  assert.ok(game.walkable(p.x, p.z)); assert.ok(p.x < 7); assert.ok(distance(p, game.level.spawn) < 8);
});
test('actual projectile collision disables robots and never harms green crew', () => {
  const game = new GameSession(); const p = game.state.players[0]; p.x = 0; p.z = 3;
  run(game, 5, [{ fire: true, autoAim: true }]);
  assert.ok(game.state.defeated.length >= 1); assert.ok(game.state.hits >= 3);
  assert.ok(game.state.civilians.every(c => !c.rescued && !('hp' in c)));
});
test('holding Nova uses a single charge, not every charge in consecutive frames', () => {
  const game = new GameSession(); const p = game.state.players[0]; p.nova = 3;
  run(game, 1, [{ nova: true }]); assert.equal(p.nova, 2);
  run(game, .1, [{}]); run(game, .2, [{ nova: true }]); assert.equal(p.nova, 1);
});

test('an empty Nova gives one charging explanation per press and cannot spend a negative charge', () => {
  const game = new GameSession(), p = game.state.players[0]; p.nova = 0;
  game.tick(1 / 60, [{ nova: true }]);
  assert.equal(game.state.events.filter(e => e.type === 'nova-empty').length, 1);
  game.tick(1 / 60, [{ nova: true }]);
  assert.equal(game.state.events.filter(e => e.type === 'nova-empty').length, 0);
  assert.equal(p.nova, 0);
  game.tick(1 / 60, [{}]); game.addEnergy(p, 100);
  assert.equal(p.nova, 1);
  game.tick(1 / 60, [{ nova: true }]);
  assert.equal(game.state.events.filter(e => e.type === 'nova').length, 1);
  assert.equal(p.nova, 0);
});

test('mobile first-person aim assist helps forward shots without turning the camera', () => {
  const game = new GameSession(), p = game.state.players[0]; game.state.camera = 'first';
  game.state.enemies = [game.makeEnemy({ id: 'front', x: 1.5, z: 8 }), game.makeEnemy({ id: 'behind', x: 0, z: 17 })];
  p.angle = 0;
  game.updatePlayer(p, { fire: true, aimAssist: true }, 1 / 60);
  assert.equal(p.angle, 0); assert.ok(game.state.bullets[0].vx > 0); assert.ok(game.state.bullets[0].vz < 0);
  game.state.enemies[0].dead = true; p.cooldown = 0; game.state.bullets = [];
  game.updatePlayer(p, { fire: true, aimAssist: true }, 1 / 60);
  assert.equal(p.angle, 0); assert.ok(Math.abs(game.state.bullets[0].vx) < 1e-8); assert.ok(game.state.bullets[0].vz < 0);
});
test('shields absorb a nearby teammate hit and consume finite energy', () => {
  const game = new GameSession({ mode: 'coop' }), [a, b] = game.state.players;
  run(game, .1, [{ shield: true }, {}]); const energy = a.shieldEnergy;
  assert.equal(game.damagePlayer(b, 12), false); assert.equal(b.hp, 100); assert.ok(a.shieldEnergy < energy);
  run(game, 10, [{ shield: true }, {}]); assert.ok(a.shieldEnergy < 10);
});
test('a downed coop partner can be revived with the normal interaction action', () => {
  const game = new GameSession({ mode: 'coop' }), [a, b] = game.state.players; b.hp = 0;
  run(game, 2.3, [{ interact: true }, {}]); assert.equal(b.hp, 45); assert.ok(a.hp > 0); assert.equal(game.state.phase, 'playing');
});
test('overheating stops sustained fire and cooling restores it', () => {
  const game = new GameSession(); run(game, 18, [{ fire: true }]); const p = game.state.players[0];
  assert.ok(game.state.shots > 10 && game.state.shots < 75);
  run(game, 8); assert.equal(p.overheated, false); assert.equal(p.heat, 0);
});
test('required progress never depends on optional kills or salvage', () => {
  const game = new GameSession(); game.state.activated.push('garden-power', 'garden-signal'); game.state.rescued.push('mina', 'noel', 'teo');
  run(game, .05); assert.equal(game.goal().metric, 'exit'); assert.equal(game.state.defeated.length, 0);
  assert.equal(game.state.phase, 'playing'); // Completion requires the player's explicit exit action.
});
test('wrong sequence nodes do not remove solved steps or cause damage', () => {
  const game = new GameSession({ level: CHAPTERS[2] }); const p = game.state.players[0];
  const one = game.state.props.find(p => p.order === 1), three = game.state.props.find(p => p.order === 3);
  game.interact(p, one, .02, true); game.interact(p, three, .02, true);
  assert.equal(game.state.sequence, 1); assert.equal(p.hp, 100); assert.equal(three.active, false);
});
test('boss shields cannot be bypassed by weapons or Nova', () => {
  const game = new GameSession({ level: CHAPTERS.find(c => c.id === 'foundry') }), boss = game.state.enemies.find(e => e.type === 'boss'); const before = boss.hp;
  game.hitEnemy(boss, 1000, game.state.players[0], 'arc'); assert.equal(boss.hp, before);
  game.state.activated.push('gen-a', 'gen-b', 'gen-c'); game.hitEnemy(boss, 50, game.state.players[0]); assert.equal(boss.hp, before - 50);
});
test('saving and restoring retains actual objective, equipment and carried-cell state', () => {
  const profile = freshProfile(); profile.chapter = 1;
  const game = new GameSession({ profile }); game.state.players[0].carry = 'cell-a'; game.state.props.find(p => p.id === 'cell-a').taken = true;
  game.state.activated.push('dock-a'); game.state.delivered.push('dock-a'); run(game, .1);
  const save = JSON.parse(JSON.stringify(game.checkpoint()));
  const restored = new GameSession({ profile: save.profile, checkpoint: save, mode: 'coop' });
  assert.equal(restored.state.players.length, 2); assert.equal(restored.state.players[0].carry, 'cell-a'); assert.deepEqual(restored.state.delivered, ['dock-a']); assert.equal(restored.state.time, game.state.time);
  assert.equal(new GameSession({ profile, checkpoint: { ...save, levelId: 'wrong' } }).state.time, 0);
});
test('profile validation rejects corrupt saves and bounds upgrades and names', () => {
  assert.equal(validateProfile({ schema: 2, chapter: -1 }), null);
  const p = validateProfile({ ...freshProfile(), upgrades: { hull: 999 }, names: ['<hello>', 'b'], salvage: Infinity });
  assert.equal(p.upgrades.hull, 3); assert.equal(p.names[0], 'hello'); assert.equal(p.salvage, 0);
});
test('upgrades spend earned salvage and stop at the maximum level', () => {
  const p = freshProfile(); assert.equal(buyUpgrade(p, 'hull'), false); p.salvage = 500;
  assert.equal(buyUpgrade(p, 'hull'), true); assert.equal(p.salvage, 475); buyUpgrade(p, 'hull'); buyUpgrade(p, 'hull');
  assert.equal(buyUpgrade(p, 'hull'), false); assert.equal(p.upgrades.hull, 3);
});

test('earned Nova charges and selected weapons carry into the next chapter', () => {
  const profile = freshProfile(); profile.chapter = 2; profile.weapons = ['pulse', 'scatter'];
  const game = new GameSession({ profile, mode: 'coop' });
  game.state.players[0].weapon = 'scatter'; game.state.players[0].nova = 2;
  game.state.players[1].weapon = 'pulse'; game.state.players[1].nova = 1;
  game.state.phase = 'complete'; assert.equal(game.finishChapter(), true);
  game.profile.chapter++;
  const next = new GameSession({ profile: game.profile, mode: 'coop' });
  assert.deepEqual(next.state.players.map(p => p.nova), [2, 1]);
  assert.deepEqual(next.state.players.map(p => p.weapon), ['scatter', 'pulse']);
  const bounded = validateProfile({ ...game.profile, novaBank: [999, NaN], loadout: ['unknown', 'arc'] });
  assert.deepEqual(bounded.novaBank, [3, 0]); assert.deepEqual(bounded.loadout, ['pulse', 'arc']);
});

test('Atlas telegraphs a stomp long enough to animate raised arms before impact', () => {
  const game = new GameSession({ level: CHAPTERS.find(c => c.id === 'foundry') }), atlas = game.state.enemies.find(e => e.id === 'atlas');
  atlas.engaged = true; atlas.cooldown = 0;
  game.state.players[0].x = 0; game.state.players[0].z = -1;
  game.updateEnemy(atlas, 1 / 60);
  const warning = game.state.warnings.find(w => w.owner === 'atlas');
  assert.equal(warning.type, 'slam'); assert.equal(warning.duration, 1.6);
  assert.equal(warning.remaining, 1.6);
});
test('the authored decisions produce twelve distinct, positive, complete epilogues', () => {
  const ids = new Set();
  for (const d of DECISIONS.destination.options) for (const l of DECISIONS.legacy.options) for (const c of DECISIONS.companion.options) {
    const p = freshProfile(); makeChoice(p, 'destination', d.id); makeChoice(p, 'legacy', l.id); makeChoice(p, 'companion', c.id);
    const ending = endingFor(p.choices); ids.add(ending.id);
    for (const locale of ['en', 'es']) assert.ok(ending.paragraphs.every(t => t[locale].length > 40));
  }
  assert.equal(ids.size, 12);
});
test('the two eleven-chapter arcs have explicit goals, handoffs and unchanged original journeys', () => {
  assert.equal(CHAPTERS.length, 22); assert.equal(new Set(CHAPTERS.map(c => c.id)).size, 22);
  assert.deepEqual(CHAPTERS.slice(0,11).filter(c => c.enemies.length === 0).map(c => c.id), ['spacewalk', 'courier', 'crane']);
  for (const chapter of CHAPTERS) {
    assert.ok(chapter.intro.length >= (chapter.voyage ? 1 : 2) && chapter.outro.length >= 1);
    assert.equal(chapter.goals.at(-1).metric, 'exit'); assert.ok(chapter.props.some(p => p.type === 'exit'));
    const game = new GameSession({ level: chapter });
    for (const obj of [...game.state.players, ...game.state.props, ...game.state.civilians, ...(game.state.escort ? [game.state.escort] : [])]) assert.ok(game.walkable(obj.x, obj.z), `${chapter.id} ${obj.id} starts inside geometry`);
  }
});

test('authored transport routes go around scenery, not diagonally through crates', () => {
  for (const level of CHAPTERS.filter(c => c.escort)) {
    const game = new GameSession({ level }); let previous = level.escort;
    for (const next of level.escort.path) {
      const steps = Math.ceil(distance(previous, next) / .1);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, x = previous.x + (next.x - previous.x) * t, z = previous.z + (next.z - previous.z) * t;
        assert.ok(game.walkable(x, z), `${level.id} transport route crosses blocked scenery at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      }
      previous = next;
    }
  }
});
