import test from 'node:test';
import assert from 'node:assert/strict';
import { forbiddenReleaseFiles, developmentPagesToOmit, requiredLegalNotices } from '../src/release-content.js';
import { readFileSync } from 'node:fs';

test('only private QA keeps the voice samples, never the CrazyGames submission', () => {
  const files = ['index.html', 'release.json', 'voice-samples.html', 'assets/game.js', 'qa-guide.html'];
  assert.deepEqual(forbiddenReleaseFiles(files, 'dist'), []);
  assert.deepEqual(forbiddenReleaseFiles(files, 'dist-crazygames'), ['voice-samples.html', 'qa-guide.html']);
  assert.deepEqual(developmentPagesToOmit('dist-crazygames'), ['voice-samples.html', 'voice-samples.js', 'voice-sample-data.js', 'voice-review.json', 'qa-guide.html']);
  assert.deepEqual(forbiddenReleaseFiles(['voice-sample-data.js', 'voice-review.json'], 'dist-crazygames'), ['voice-sample-data.js', 'voice-review.json']);
  assert.deepEqual(developmentPagesToOmit('dist-qa'), []);
});

test('QA builds cannot leak environment files, maps or a producer lock either', () => {
  const files = ['index.html', 'qa-frame.html', '.env', 'sub/.env.production', 'assets/game.js.map', 'assets/voices/.production.lock', 'assets/voices/manifest.pending.json'];
  assert.deepEqual(forbiddenReleaseFiles(files, 'dist-qa'), files.slice(2));
  assert.deepEqual(forbiddenReleaseFiles(files, 'dist-crazygames'), files.slice(1));
});

test('runtime notices remain distributed, including the complete Three.js MIT notice', () => {
  for (const file of requiredLegalNotices) assert.ok(readFileSync(new URL(`../public/${file}`, import.meta.url)).length > 100, file);
  const bundled = readFileSync(new URL('../public/third-party-notices.txt', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  const installed = readFileSync(new URL('../node_modules/three/LICENSE', import.meta.url), 'utf8').replaceAll('\r\n', '\n').trim();
  assert.ok(bundled.includes(installed), 'retain the full installed copyright and permission notice');
  assert.deepEqual(forbiddenReleaseFiles(requiredLegalNotices, 'dist-crazygames'), []);
});
