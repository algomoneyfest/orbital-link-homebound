import test from 'node:test';
import assert from 'node:assert/strict';
import { MidgameAds, withMidgameBreak, MIDGAME_INTERVAL_MS, AD_BREAK_COPY } from '../src/monetization.js';
import { GamePlatform } from '../src/platform.js';
import { SoundDirector } from '../src/audio.js';

const opportunity = { stage: 'chapter-complete', chapterNumber: 2 };
function fixture(requestAd) {
  let time = 0, callbacks, requests = 0;
  const ads = new MidgameAds({ available: () => true, clock: () => time, sdk: () => ({ ad: { requestAd: (type, handlers) => {
    assert.equal(type, 'midgame'); requests++; callbacks = handlers; return requestAd?.(handlers);
  } } }) });
  ads.gameplayStarted(); time = MIDGAME_INTERVAL_MS;
  return { ads, callbacks: () => callbacks, requests: () => requests, advance: amount => { time += amount; } };
}

test('ads only occur at completed chapter boundaries after the opening experience', async () => {
  const f = fixture();
  assert.equal(f.ads.canRequest(opportunity), true);
  for (const stage of ['playing', 'helm', 'menu', 'settings', 'workshop', 'defeat', 'computer', undefined]) {
    assert.equal(f.ads.canRequest({ ...opportunity, stage }), false);
  }
  for (const chapterNumber of [0, 1, 1.5, NaN, undefined]) assert.equal(f.ads.canRequest({ ...opportunity, chapterNumber }), false);
  assert.equal(f.ads.canRequest({ ...opportunity, replay: true }), false);
  const early = new MidgameAds({ available: () => true, clock: () => 0 });
  assert.equal(early.canRequest(opportunity), false); early.gameplayStarted(); assert.equal(early.canRequest(opportunity), false);
  assert.deepEqual(await early.request(opportunity), { status: 'skipped' });
});

test('request gates interaction immediately and mutes only at adStarted', async () => {
  const f = fixture(), events = [];
  const result = withMidgameBreak({ ads: f.ads, opportunity,
    setBusy: value => events.push(['busy', value]), setMuted: value => events.push(['mute', value]), onStarted: () => events.push(['started']) });
  assert.deepEqual(events, [['busy', true]]);
  assert.equal(f.ads.pending, true);
  f.callbacks().adStarted(); f.callbacks().adStarted();
  assert.deepEqual(events, [['busy', true], ['mute', true], ['started']]);
  f.callbacks().adFinished();
  assert.deepEqual(await result, { status: 'finished' });
  assert.deepEqual(events, [['busy', true], ['mute', true], ['started'], ['mute', false], ['busy', false]]);
  assert.equal(f.ads.pending, false);
  f.callbacks().adError({ code: 'late' }); f.callbacks().adStarted();
  assert.equal(events.length, 5, 'late and duplicate callbacks cannot mute a resumed game');
});

for (const code of ['adsDisabledBasicLaunch', 'unfilled', 'adblock', 'adCooldown', 'other']) {
  test(`${code} continues without rewarding, locking or flickering the audio`, async () => {
    const f = fixture(callbacks => callbacks.adError({ code })), events = [];
    const result = await withMidgameBreak({ ads: f.ads, opportunity,
      setBusy: value => events.push(['busy', value]), setMuted: value => events.push(['mute', value]) });
    assert.deepEqual(result, { status: 'error', code });
    assert.deepEqual(events, [['busy', true], ['busy', false]]);
    assert.equal(f.ads.pending, false);
    f.advance(MIDGAME_INTERVAL_MS);
    assert.equal(f.ads.canRequest(opportunity), code !== 'adsDisabledBasicLaunch');
  });
}

test('error after an actual ad start unmutes and releases the gate', async () => {
  const f = fixture(callbacks => { callbacks.adStarted(); callbacks.adError({ code: 'other' }); }), events = [];
  await withMidgameBreak({ ads: f.ads, opportunity, setBusy: b => events.push(['busy', b]), setMuted: m => events.push(['mute', m]) });
  assert.deepEqual(events, [['busy', true], ['mute', true], ['mute', false], ['busy', false]]);
});

test('Basic Launch disables future requests for the page, without penalizing gameplay', async () => {
  const f = fixture(callbacks => callbacks.adError({ code: 'adsDisabledBasicLaunch' }));
  await f.ads.request(opportunity); f.advance(MIDGAME_INTERVAL_MS * 10);
  assert.deepEqual(await f.ads.request({ ...opportunity, chapterNumber: 9 }), { status: 'skipped' });
  assert.equal(f.requests(), 1);
});

test('duplicate requests and cooldowns cannot chain two ads', async () => {
  const f = fixture(); const first = f.ads.request(opportunity);
  assert.deepEqual(await f.ads.request(opportunity), { status: 'skipped' });
  assert.equal(f.requests(), 1); f.callbacks().adFinished(); await first;
  assert.equal(f.ads.canRequest(opportunity), false); f.advance(MIDGAME_INTERVAL_MS);
  assert.equal(f.ads.canRequest(opportunity), true);
});

for (const promiseFailure of [false, true]) {
  test(`SDK ${promiseFailure ? 'promise rejection' : 'exception'} restores the UI`, async () => {
    const f = fixture(() => { const error = Error('SDK unavailable'); if (promiseFailure) return Promise.reject(error); throw error; });
    const events = [];
    const result = await withMidgameBreak({ ads: f.ads, opportunity, setBusy: value => events.push(value), setMuted: () => assert.fail('no actual ad') });
    assert.deepEqual(result, { status: 'error' }); assert.deepEqual(events, [true, false]); assert.equal(f.ads.pending, false);
  });
}

test('private, unavailable, unfocused and unsupported portal sessions never request ads', async () => {
  let time = 0;
  const sdk = { init: async () => {}, environment: 'crazygames', data: {}, game: {}, ad: { requestAd: () => assert.fail('must not contact ads') } };
  const privateGame = await new GamePlatform({ sdk, clock: () => time }).initialize();
  privateGame.setPlaying(true); time = MIDGAME_INTERVAL_MS;
  assert.deepEqual(await privateGame.ads.request(opportunity), { status: 'skipped' });
  const portal = await new GamePlatform({ sdk, enabled: true, clock: () => time }).initialize();
  portal.setPlaying(true); time += MIDGAME_INTERVAL_MS; portal.setForeground(false);
  assert.deepEqual(await portal.ads.request(opportunity), { status: 'skipped' });
  portal.setForeground(true); delete sdk.ad;
  assert.deepEqual(await portal.ads.request(opportunity), { status: 'skipped' });
  portal.environment = 'unavailable'; assert.deepEqual(await portal.ads.request(opportunity), { status: 'skipped' });
});

test('removing ad mute does not override player mute or platform mute', () => {
  for (const playerMute of [true, false]) for (const portalMute of [true, false]) {
    const sound = { options: { muted: playerMute }, platformMuted: portalMute, adMuted: false, configure() {} };
    SoundDirector.prototype.setAdMuted.call(sound, true);
    assert.equal(SoundDirector.prototype.isMuted.call(sound), true);
    SoundDirector.prototype.setAdMuted.call(sound, false);
    assert.equal(SoundDirector.prototype.isMuted.call(sound), playerMute || portalMute);
    assert.equal(sound.options.muted, playerMute); assert.equal(sound.platformMuted, portalMute);
  }
});

test('platform never admits an ad while its actual gameplay state is active', async () => {
  let time = 0, requests = 0;
  const sdk = { init: async () => {}, environment: 'crazygames', data: {}, game: {}, ad: { requestAd: (type, callbacks) => { requests++; callbacks.adFinished(); } } };
  const platform = await new GamePlatform({ sdk, enabled: true, clock: () => time }).initialize();
  platform.setPlaying(true); time = MIDGAME_INTERVAL_MS;
  assert.deepEqual(await platform.ads.request(opportunity), { status: 'skipped' });
  platform.setPlaying(false);
  assert.deepEqual(await platform.ads.request(opportunity), { status: 'finished' });
  assert.equal(requests, 1);
});

test('ad status is translated in every supported locale', () => {
  for (const locale of ['en', 'es', 'pt', 'fr', 'de', 'it']) for (const copy of Object.values(AD_BREAK_COPY)) {
    assert.equal(typeof copy[locale], 'string'); assert.ok(copy[locale].length > 10);
  }
});
