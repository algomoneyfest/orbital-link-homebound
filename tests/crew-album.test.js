import test from 'node:test';
import assert from 'node:assert/strict';
import { KEEPSAKES, ALBUM_COPY, findKeepsake, validateAlbum } from '../src/crew-album.js';
import { GameSession } from '../src/engine.js';
import { CHAPTERS } from '../src/campaign.js';
import { validateProfile } from '../src/progression.js';

test('each optional memory belongs to a real reachable cache, never a mandatory objective', () => {
  for (const memory of KEEPSAKES) {
    const chapter = CHAPTERS.find(c => c.id === memory.chapter), prop = chapter.props.find(p => p.id === memory.id);
    assert.equal(prop.type, 'cache'); assert.ok(!chapter.goals.some(g => g.ids?.includes(memory.id)));
    const game = new GameSession({ level: chapter }); game.interact(game.state.players[0], game.state.props.find(p => p.id === memory.id), .016, true);
    assert.ok(game.profile.album.includes(memory.id)); assert.ok(game.state.events.some(e => e.type === 'keepsake' && e.id === memory.id), 'the toast can name the actual discovery');
    const again = new GameSession({ level: chapter, profile: validateProfile(game.profile), checkpoint: game.checkpoint() });
    assert.ok(again.profile.album.includes(memory.id)); assert.equal(findKeepsake(again.profile, memory.id), false);
  }
});
test('memories are localized and a malformed imported album never adds unknown items', () => {
  assert.deepEqual(validateAlbum(['secret', 'crane-keepsake', 'crane-keepsake']), ['crane-keepsake']);
  for (const text of [...Object.values(ALBUM_COPY), ...KEEPSAKES.flatMap(k => [k.title, k.text])]) for (const locale of ['en', 'es', 'pt', 'fr', 'de', 'it']) assert.ok(text[locale]?.trim());
});
