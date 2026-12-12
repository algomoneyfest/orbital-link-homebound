import test from 'node:test';
import assert from 'node:assert/strict';
import { GamePlatform } from '../src/platform.js';
const memory = () => { const data = new Map(); return { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }; };
function portal(environment = 'crazygames') {
  const events = [], data = memory(); let listener;
  return { events, data, environment, init: async () => {}, user: { systemInfo: { locale: 'pt-BR' } }, game: { settings: { muteAudio: true }, addSettingsChangeListener: callback => { listener = callback; }, removeSettingsChangeListener: () => {}, gameplayStart: () => events.push('start'), gameplayStop: () => events.push('stop'), loadingStart: () => events.push('loading'), loadingStop: () => events.push('loaded') }, changeSettings: settings => listener(settings) };
}
test('private previews use local progress without contacting a portal', async () => {
  const sdk = portal(); sdk.init = () => assert.fail('Private builds must not initialize the SDK');
  const platform = await new GamePlatform({ sdk, storage: memory() }).initialize();
  assert.ok(platform.write('save', { chapter: 2 })); assert.deepEqual(platform.read('save'), { chapter: 2 });
  platform.setPlaying(true); platform.setPlaying(false); assert.deepEqual(sdk.events, []);
});
test('portal saves use only the SDK data and preserve existing cloud progress', async () => {
  const sdk = portal(), local = memory(); sdk.data.setItem('save', '{"chapter":5}'); local.setItem('save', '{"chapter":1}');
  const platform = await new GamePlatform({ sdk, storage: local, enabled: true }).initialize();
  assert.equal(platform.read('save').chapter, 5); platform.write('save', { chapter: 6 });
  assert.equal(JSON.parse(sdk.data.getItem('save')).chapter, 6); assert.equal(JSON.parse(local.getItem('save')).chapter, 1);
  assert.equal(platform.locale, 'pt-BR');
});
test('gameplay and loading events reflect state changes, not frames', async () => {
  const sdk = portal(), platform = await new GamePlatform({ sdk, enabled: true }).initialize();
  platform.setLoading(true); platform.setLoading(true); platform.setLoading(false);
  platform.setPlaying(true); platform.setPlaying(true); platform.setPlaying(false); platform.setPlaying(false);
  assert.deepEqual(sdk.events, ['loading', 'loaded', 'start', 'stop']);
});

test('focus loss is left to the portal; returning to a paused game reports a stop', async () => {
  const sdk = portal(), platform = await new GamePlatform({ sdk, enabled: true }).initialize();
  platform.setPlaying(true); platform.setForeground(false); platform.setPlaying(false);
  assert.deepEqual(sdk.events, ['start']);
  platform.setForeground(true); platform.setForeground(true);
  assert.deepEqual(sdk.events, ['start', 'stop']);
  platform.setPlaying(true); assert.deepEqual(sdk.events, ['start', 'stop', 'start']);
});
test('SDK audio settings are applied initially and when the portal changes them', async () => {
  const sdk = portal(), platform = await new GamePlatform({ sdk, enabled: true }).initialize();
  assert.equal(platform.muted, true); let updated; platform.onMute = value => { updated = value; };
  sdk.changeSettings({ muteAudio: false }); assert.equal(platform.muted, false); assert.equal(updated, false);
});
test('unavailable cloud storage does not silently overwrite a local or cloud save', async () => {
  const sdk = portal(); sdk.init = async () => { throw Error('offline'); };
  const local = memory(); local.setItem('save', '{"chapter":7}');
  const platform = await new GamePlatform({ sdk, storage: local, enabled: true }).initialize();
  assert.equal(platform.write('save', { chapter: 0 }), false); assert.equal(JSON.parse(local.getItem('save')).chapter, 7);
  assert.equal(platform.environment, 'unavailable');
});
test('a hung SDK cannot leave the game loading forever', async () => {
  const sdk = portal(); sdk.init = () => new Promise(() => {});
  const platform = await new GamePlatform({ sdk, enabled: true, initTimeoutMs: 10 }).initialize();
  assert.equal(platform.environment, 'unavailable'); assert.equal(platform.ready, true);
});
