import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHAPTERS } from '../src/campaign.js';
import { CHAPTER_ART, storyArtClass, chapterArtKeys } from '../src/story-art.js';

test('all eleven chapters have distinct arrival and completed-story illustrations', () => {
  assert.equal(CHAPTERS.slice(0,11).filter(c=>CHAPTER_ART[c.id]).length, 11);
  assert.equal(new Set(CHAPTERS.slice(0,11).flatMap(c=>CHAPTER_ART[c.id])).size, 22);
  for (const chapter of CHAPTERS.slice(0,11)) for (const phase of ['intro', 'outro']) for (const line of chapter[phase]) {
    assert.equal(storyArtClass(line.id), CHAPTER_ART[chapter.id][phase === 'outro' ? 1 : 0]);
  }
  assert.equal(storyArtClass(), ''); assert.equal(storyArtClass('unknown.intro.0'), '');
  assert.equal(storyArtClass('garden.invalid.0'), '');
  assert.equal(storyArtClass('boarding.intro.0'), 'boarding-consoles-art', 'Sera is not rescued yet');
  assert.equal(storyArtClass('boarding.outro.0'), 'reunion-art');
  assert.equal(storyArtClass('greenhouse.outro.0'), 'greenhouse-vault-art', 'completed repairs cannot show leaking pipes');
});

test('every selected story image is a real WebP under the per-image budget', () => {
  const source = fs.readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  for (const key of Object.values(CHAPTER_ART).flat().filter(Boolean)) {
    const line = source.split('\n').find(line => line.includes(key + "': new URL") || line.includes(key + ": new URL"));
    assert.ok(line, 'explicit Vite asset import for ' + key);
    const filename = line.split('../assets/')[1].split("'")[0];
    const bytes = fs.readFileSync(new URL('../assets/' + filename, import.meta.url));
    assert.equal(bytes.subarray(0, 4).toString(), 'RIFF'); assert.equal(bytes.subarray(8, 12).toString(), 'WEBP');
    assert.ok(bytes.length > 10000 && bytes.length < 650000, key + ' fits the per-image budget');
  }
});

test('each chapter preloads only its own two scenes and necessary portraits', () => {
  for (const chapter of CHAPTERS) {
    const keys = chapterArtKeys(chapter);
    for (const key of (CHAPTER_ART[chapter.id] || []).filter(Boolean)) assert.ok(keys.includes(key));
    assert.ok(keys.length <= 4); assert.ok(keys.includes('portraits'));
    for (const other of CHAPTERS.filter(other => other.id !== chapter.id)) for (const key of (CHAPTER_ART[other.id] || []).filter(Boolean)) assert.ok(!keys.includes(key));
  }
});
