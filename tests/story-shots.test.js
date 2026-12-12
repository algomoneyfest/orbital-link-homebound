import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../src/campaign.js';
import { GameSession } from '../src/engine.js';
import { freshProfile } from '../src/progression.js';
import { storySubject } from '../src/story-shots.js';
test('every dialogue shot has a finite authored subject and Atlas is shown when introduced', () => {
  for (let chapter = 0; chapter < CHAPTERS.length; chapter++) {
    const profile = freshProfile(); profile.chapter = chapter; const game = new GameSession({ profile });
    for (const line of [...game.level.intro, ...game.level.outro]) {
      const subject = storySubject(game.state, line.id);
      assert.ok([subject.x, subject.z, subject.height].every(Number.isFinite), line.id);
      if (line.id.startsWith('foundry.intro')) { assert.equal(subject.id, 'atlas'); assert.equal(subject.front, true); }
      if (line.id.startsWith('evacuation.intro')) assert.equal(subject.id, 'shuttle');
    }
  }
});
