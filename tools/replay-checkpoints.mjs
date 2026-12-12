import assert from 'node:assert/strict';
import { writeFile, mkdir } from 'node:fs/promises';
import { CHAPTERS, endingFor } from '../src/campaign.js';
import { GameSession } from '../src/engine.js';
import { freshProfile, buyUpgrade, makeChoice } from '../src/progression.js';
import { continuation } from '../src/persistence.js';
import { inputFor } from './replay-campaign.mjs';

const results = [];
for (const scenario of ['solo', 'coop', 'switch-crew']) {
  let profile = freshProfile();
  for (let chapter = 0; chapter < CHAPTERS.length; chapter++) {
    profile.chapter = chapter;
    let mode = scenario === 'coop' ? 'coop' : 'solo', game = new GameSession({ profile, mode });
    let paths = [{}, {}], reloadAt = 5, saves = 0, lastGoal = 0, frame = 0;
    const stages = new Set([game.goal().id]);
    for (; frame < 60 * 600 && game.state.phase === 'playing'; frame++) {
      game.tick(1 / 60, game.state.players.map((p, i) => inputFor(game, p, frame, paths[i])));
      if (game.state.phase !== 'playing') break;
      if (game.state.goalIndex !== lastGoal || game.state.time >= reloadAt) {
        const checkpoint = JSON.parse(JSON.stringify(game.checkpoint()));
        const before = { activated: game.state.activated, rescued: game.state.rescued, assembled: game.state.assembled, visited: game.state.visited };
        lastGoal = game.state.goalIndex; stages.add(game.goal().id); reloadAt = game.state.time + 9;
        if (scenario === 'switch-crew') mode = mode === 'solo' ? 'coop' : 'solo';
        game = new GameSession({ profile: game.profile, mode, checkpoint });
        for (const [key, value] of Object.entries(before)) assert.deepEqual(game.state[key], value, `${scenario}/${game.level.id}: ${key} changed on reload`);
        assert.equal(game.state.mode, mode); assert.equal(game.state.players.length, mode === 'coop' ? 2 : 1);
        paths = [{}, {}]; saves++;
      }
    }
    const result = { scenario, chapter: game.level.id, phase: game.state.phase, saves, objectivesVisited: [...stages], seconds: Math.round(game.state.time) };
    results.push(result); console.log(JSON.stringify(result));
    if (game.state.phase !== 'complete') break;
    game.finishChapter(); profile = game.profile;
    const earned = profile.xp, checkpoint = game.checkpoint();
    const debrief = { schema: 1, chapter, kind: 'debrief', lineId: 'mission-debrief' };
    assert.equal(continuation(profile, checkpoint, debrief).screen, 'debrief');
    const resumed = new GameSession({ profile, mode, checkpoint, restoreCompleted: true }); resumed.finishChapter(); assert.equal(resumed.profile.xp, earned);
    for (const [sceneIndex, line] of game.level.outro.entries()) {
      const next = continuation(profile, checkpoint, { schema: 1, chapter, kind: 'outro', lineId: line.id });
      assert.equal(next.screen, 'story'); assert.equal(next.sceneIndex, sceneIndex);
    }
    if (game.level.decision) makeChoice(profile, game.level.decision, game.level.decision === 'destination' ? 'home' : game.level.decision === 'legacy' ? 'shield' : 'ori');
    assert.equal(continuation(profile, checkpoint).screen, chapter === CHAPTERS.length - 1 ? 'ending' : 'workshop');
    for (const upgrade of ['hull', 'damage', 'cooling', 'rescue']) buyUpgrade(profile, upgrade);
  }
}

const finales = [];
for (const mode of ['solo', 'coop']) for (const destination of ['home', 'planet', 'ship']) for (const legacy of ['shield', 'engine']) for (const companion of ['pip', 'ori']) {
  const profile = freshProfile(); profile.chapter = CHAPTERS.length - 1; profile.choices = { destination, legacy, companion };
  // Explicit late-game fixture, not a claim to play every complete route here.
  // It deliberately has no purchased upgrades. Normal controls drive the boss.
  profile.weapons = ['pulse', 'scatter', 'arc'];
  const game = new GameSession({ profile, mode }), paths = [{}, {}];
  for (let frame = 0; frame < 60 * 300 && game.state.phase === 'playing'; frame++) game.tick(1 / 60, game.state.players.map((p, i) => inputFor(game, p, frame, paths[i])));
  const ending = endingFor(profile.choices), result = { mode, choices: profile.choices, ending: ending.id, phase: game.state.phase, hp: game.state.players.map(p => Math.round(p.hp)), seconds: Math.round(game.state.time) };
  finales.push(result); console.log(JSON.stringify(result));
}
await mkdir(new URL('../artifacts/', import.meta.url), { recursive: true });
await writeFile(new URL('../artifacts/reborn-checkpoint-matrix.json', import.meta.url), JSON.stringify({ generatedAt: new Date().toISOString(), method: '33 chapter routes with frequent real save/restore and local player-count changes; then 24 final-chapter choice fixtures. Accelerated normal input, no visual or human claims.', results, finales }, null, 2));
process.exitCode = results.length === CHAPTERS.length * 3 && results.every(r => r.phase === 'complete') && finales.every(r => r.phase === 'complete') ? 0 : 1;
