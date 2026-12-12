import test from 'node:test';
import assert from 'node:assert/strict';
import { continuation, newAdventure, validateStory, restartStoryFlags } from '../src/persistence.js';
import { CHAPTERS } from '../src/campaign.js';
import { freshProfile } from '../src/progression.js';
import { DEFAULT_KEYS, validateKeys, validKey } from '../src/controls.js';
import { GameSession } from '../src/engine.js';

test('reload after a chapter reward returns to the workshop without replaying it', () => {
  const p = freshProfile(); p.completed = [0];
  assert.equal(continuation(p, null).screen, 'workshop');
});

test('an expedition resumes its own checkpoint and cannot be mistaken for the old ending', () => {
  const p = freshProfile(); p.completed = [0, 1, 2, 3, 4, 5, 6, 7]; p.chapter = 2; p.replay = { returnChapter: 7 };
  const checkpoint = new GameSession({ profile: p }).checkpoint();
  assert.equal(continuation(p, checkpoint).screen, 'checkpoint');
  assert.equal(continuation(p, null).screen, 'chapter');
  const intro = { schema: 1, chapter: 2, kind: 'intro', lineId: CHAPTERS[2].intro[0].id };
  assert.equal(continuation(p, checkpoint, intro).screen, 'story');
  assert.deepEqual(newAdventure(p).roles, p.roles);
});

test('closing a medal debrief does not skip its dialogue or choice on reload', () => {
  const p = freshProfile(); p.completed = [0];
  const story = { schema: 1, chapter: 0, kind: 'debrief', lineId: 'mission-debrief' };
  assert.deepEqual(validateStory(p, story), story);
  assert.equal(continuation(p, null, story).screen, 'debrief');
  assert.equal(validateStory(freshProfile(), story), null);
});

test('retry keeps an introduction already heard but never skips a new adventure or different chapter', () => {
  const checkpoint = { schema: 2, levelId: 'garden', state: { introductionHeard: true, storyIntroSeen: true } };
  assert.deepEqual(restartStoryFlags('garden', checkpoint), { introductionHeard: true, storyIntroSeen: true });
  assert.deepEqual(restartStoryFlags('garden', null), { introductionHeard: false, storyIntroSeen: false });
  assert.deepEqual(restartStoryFlags('cargo', checkpoint), { introductionHeard: true, storyIntroSeen: false });
  assert.deepEqual(restartStoryFlags('garden', { ...checkpoint, state: {} }), { introductionHeard: false, storyIntroSeen: false });
  assert.deepEqual(restartStoryFlags('cargo', { ...checkpoint, levelId: 'cargo' }), { introductionHeard: true, storyIntroSeen: true });
});
test('reload during a story decision retains the pending choice', () => {
  const p = freshProfile(); p.chapter = CHAPTERS.findIndex(c => c.id === 'greenhouse'); p.completed = Array.from({ length: p.chapter + 1 }, (_, i) => i);
  assert.deepEqual(continuation(p, null), { screen: 'decision', chapter: p.chapter, decision: 'destination' });
  p.choices.destination = 'ship'; assert.equal(continuation(p, null).screen, 'workshop');
});
test('finished games resume their epilogue and new runs keep the ending collection', () => {
  const p = freshProfile(); p.chapter = CHAPTERS.length - 1; p.completed = CHAPTERS.map((_, i) => i); p.endings = ['home-shield-ori']; p.names = ['Luna', 'Sol'];
  assert.equal(continuation(p, null).screen, 'ending');
  const next = newAdventure(p); assert.equal(next.chapter, 0); assert.deepEqual(next.endings, p.endings); assert.deepEqual(next.names, p.names); assert.deepEqual(next.completed, []);
});
test('keyboard maps are complete, safe and have no conflicts between players', () => {
  assert.deepEqual(validateKeys(DEFAULT_KEYS), DEFAULT_KEYS);
  for (const input of [null, [{ up: 'KeyT' }, null], [{ ...DEFAULT_KEYS[0] }, { ...DEFAULT_KEYS[1], up: 'KeyW' }]]) assert.deepEqual(validateKeys(input), DEFAULT_KEYS);
  assert.equal(validKey('Escape'), false); assert.equal(validKey('F5'), false); assert.equal(validKey('AltLeft'), false);
  const custom = structuredClone(DEFAULT_KEYS); custom[0].fire = 'KeyG'; assert.equal(validateKeys(custom)[0].fire, 'KeyG');
});

test('switching from coop to solo returns the departing player’s mission battery', () => {
  const profile = freshProfile(); profile.chapter = 1;
  const game = new GameSession({ profile, mode: 'coop' });
  game.state.players[1].carry = 'cell-a'; game.state.props.find(p => p.id === 'cell-a').taken = true;
  const resumed = new GameSession({ profile, mode: 'solo', checkpoint: game.checkpoint() });
  const cell = resumed.state.props.find(p => p.id === 'cell-a');
  assert.equal(resumed.state.players.length, 1); assert.equal(cell.taken, false);
  assert.equal(cell.x, resumed.state.players[0].x); assert.ok(resumed.walkable(cell.x, cell.z));
  resumed.tick(.016, [{ interact: true }]); assert.equal(resumed.state.players[0].carry, 'cell-a');
});

test('a living partner continues a solo resume if the first player was downed', () => {
  const profile = freshProfile(); profile.chapter = 1;
  const game = new GameSession({ profile, mode: 'coop' }); game.state.players[0].hp = 0;
  game.state.players[1].carry = 'cell-a'; game.state.props.find(p => p.id === 'cell-a').taken = true;
  const resumed = new GameSession({ profile, checkpoint: game.checkpoint() });
  assert.equal(resumed.state.players[0].hp, 100); assert.equal(resumed.state.players[0].id, 'p1'); assert.equal(resumed.state.players[0].carry, 'cell-a');
  resumed.tick(.016, [{}]); assert.equal(resumed.state.phase, 'playing');
});

test('malformed nested checkpoint state is rejected without damaging the fresh session', () => {
  const mutations = [
    s => { s.rescued = null; }, s => { s.players[0].cooldown = NaN; },
    s => { s.props.pop(); }, s => { s.enemies[0].hp = -5; },
    s => { s.time = 'yesterday'; }, s => { s.enemies.push(null); },
    s => { s.encounters[0].pending = [{ remaining: 2 }]; }, s => { s.camera = { broken: Infinity }; },
  ];
  for (const mutate of mutations) {
    const game = new GameSession(), save = game.checkpoint(), before = game.checkpoint(); mutate(save.state);
    assert.equal(game.restore(save), false); assert.deepEqual(game.checkpoint(), before);
  }
});

test('changing to coop restores two complete control states and a shared camera', () => {
  const game = new GameSession(); game.state.camera = 'first'; game.tick(.1, [{}]);
  const resumed = new GameSession({ mode: 'coop', checkpoint: game.checkpoint() });
  assert.equal(resumed.state.camera, 'third'); assert.equal(resumed.state.players.length, 2);
  resumed.tick(.016, [{ x: 1 }, { x: -1 }]); assert.ok(resumed.state.players.every(p => Number.isFinite(p.x)));
});

test('every pending intro and outro line resumes before gameplay, rewards or decisions', () => {
  for (let chapter = 0; chapter < CHAPTERS.length; chapter++) for (const kind of ['intro', 'outro']) {
    const profile = freshProfile(); profile.chapter = chapter;
    if (kind === 'outro') profile.completed.push(chapter);
    for (const [sceneIndex, line] of CHAPTERS[chapter][kind].entries()) {
      const story = { schema: 1, chapter, kind, lineId: line.id };
      assert.deepEqual(continuation(profile, null, story), { screen: 'story', chapter, kind, sceneIndex });
      assert.deepEqual(validateStory(profile, story), story);
    }
  }
});

test('stale or corrupt story cursors cannot skip chapters or resurrect an old ending', () => {
  const profile = freshProfile(), valid = { schema: 1, chapter: 0, kind: 'intro', lineId: CHAPTERS[0].intro[1].id };
  for (const invalid of [null, { ...valid, schema: 99 }, { ...valid, chapter: 7 }, { ...valid, lineId: 'missing' }, { ...valid, kind: 'outro' }, { ...valid, kind: 'other' }]) {
    assert.equal(validateStory(profile, invalid), null);
    assert.equal(continuation(profile, null, invalid).screen, 'chapter');
  }
  profile.completed.push(0);
  assert.equal(validateStory(profile, valid), null, 'completed chapters cannot resume an obsolete intro');
});

test('a completed scene can restore its actual actors but never replay combat or rewards', () => {
  const game = new GameSession(); game.state.enemies[0].dead = true;
  game.state.phase = 'complete'; game.state.goalIndex = game.level.goals.length; game.finishChapter();
  const checkpoint = game.checkpoint();
  const normal = new GameSession({ profile: game.profile });
  assert.equal(normal.restore(checkpoint), false, 'normal gameplay restore still rejects completed scenes');
  const story = new GameSession({ profile: game.profile, checkpoint, restoreCompleted: true });
  assert.equal(story.state.phase, 'complete'); assert.equal(story.state.enemies[0].dead, true);
  const before = story.checkpoint(); story.tick(.05, [{ x: 1, fire: true }]);
  assert.deepEqual(story.checkpoint(), before, 'cinematic snapshot cannot advance the simulation');
  const salvage = story.profile.salvage; story.finishChapter(); assert.equal(story.profile.salvage, salvage);
  assert.equal(new GameSession().restore(checkpoint, { allowComplete: true }), false, 'completed ownership is required');
});

test('finishing the intro before any movement is retained by checkpoint restore', () => {
  const profile = freshProfile(); profile.chapter = 1;
  const game = new GameSession({ profile }); game.state.storyIntroSeen = true;
  const resumed = new GameSession({ profile, checkpoint: game.checkpoint() });
  assert.equal(resumed.state.time, 0); assert.equal(resumed.state.storyIntroSeen, true);
});
