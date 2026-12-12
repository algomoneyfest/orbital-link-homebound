import test from 'node:test';
import assert from 'node:assert/strict';
import { GamePlatform } from '../src/platform.js';
import { freshProfile } from '../src/progression.js';
import { GameSession } from '../src/engine.js';
import { continuation } from '../src/persistence.js';
import { BRIDGE_QA_BACKUP, BRIDGE_QA_COPY, FIRST_BRIDGE_CHAPTER, bridgeBackup, beginBridgeTest, restoreBridgeTest } from '../src/qa-checkpoint.js';

const key = 'test-save';
function fixture() {
  const entries = new Map(), platform = new GamePlatform({ storage: { getItem: k => entries.get(k) ?? null, setItem: (k, v) => entries.set(k, v) } });
  const profile = freshProfile(); profile.chapter = 14; profile.completed = Array.from({ length: 14 }, (_, i) => i); profile.salvage = 223; profile.upgrades.hull = 1; profile.names = ['Captain', 'Engineer'];
  const session = new GameSession({ profile });
  const save = { schema: 2, profile: session.profile, checkpoint: session.checkpoint(), story: null };
  platform.write(key, save);
  return { platform, save };
}
test('bridge test preserves the exact prior checkpoint and all earned profile fields', () => {
  const { platform, save } = fixture(), before = structuredClone(save);
  const preview = beginBridgeTest(platform, key, save);
  assert.equal(FIRST_BRIDGE_CHAPTER, 11); assert.equal(preview.profile.chapter, 11);
  assert.equal(preview.checkpoint, null); assert.equal(preview.story, null);
  assert.deepEqual(save, before); assert.deepEqual(bridgeBackup(platform).save, before);
  for (const [field, value] of Object.entries(before.profile)) if (field !== 'chapter' && field !== 'replay') assert.deepEqual(preview.profile[field], value, field);
  assert.equal(continuation(preview.profile, null).screen, 'chapter');
  assert.equal(new GameSession({ profile: preview.profile }).level.id, 'launch-window');
  beginBridgeTest(platform, key, preview);
  assert.deepEqual(bridgeBackup(platform).save, before);
  assert.deepEqual(restoreBridgeTest(platform, key), before);
  assert.deepEqual(platform.read(key), before); assert.equal(bridgeBackup(platform), null);
});
test('bridge backup and restore refuse unsafe writes without replacing the original save', () => {
  for (const failedKey of [BRIDGE_QA_BACKUP, key]) {
    const { platform, save } = fixture(), write = platform.write.bind(platform);
    platform.write = (k, v) => k === failedKey ? false : write(k, v);
    assert.equal(beginBridgeTest(platform, key, save), null); assert.deepEqual(platform.read(key), save);
  }
  const { platform, save } = fixture(); beginBridgeTest(platform, key, save);
  const preview = platform.read(key); platform.write = () => false;
  assert.equal(restoreBridgeTest(platform, key), null); assert.deepEqual(platform.read(key), preview); assert.deepEqual(bridgeBackup(platform).save, save);
});
test('private bridge checkpoint copy covers every supported language', () => {
  for (const copy of Object.values(BRIDGE_QA_COPY)) for (const language of ['en', 'es', 'pt', 'fr', 'de', 'it']) assert.ok(copy[language]?.trim());
});
