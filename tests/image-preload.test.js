import test from 'node:test';
import assert from 'node:assert/strict';
import { createImageWarmer } from '../src/image-preload.js';

test('story images share their in-flight preparation and retain decoded successes', async () => {
  const images = [], warm = createImageWarmer(() => { const image = {}; images.push(image); return image; });
  const entry = warm('/scene.png');
  assert.equal(warm('/scene.png'), entry);
  assert.equal(entry.ready, false);
  assert.equal(images[0].src, '/scene.png');
  images[0].onload();
  assert.equal(await entry.promise, true);
  assert.equal(warm('/scene.png').ready, true);
  assert.equal(images.length, 1);
});

test('failed optional artwork resolves safely and is retried on the next request', async () => {
  const warm = createImageWarmer(() => ({})), first = warm('/scene.png');
  first.image.onerror();
  assert.equal(await first.promise, false);
  const second = warm('/scene.png');
  assert.notEqual(first, second);
  second.image.onload();
  assert.equal(await second.promise, true);
});
