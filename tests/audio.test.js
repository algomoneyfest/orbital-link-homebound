import test from 'node:test';
import assert from 'node:assert/strict';
import { SoundDirector } from '../src/audio.js';

const line = { id: 'garden.intro.0', text: { en: 'Welcome aboard.', es: 'Bienvenido a bordo.' } };
class MockAudio {
  static instances = [];
  constructor(src) { this.src = src; this.paused = true; this.ended = false; MockAudio.instances.push(this); }
  play() { this.paused = false; queueMicrotask(() => this.onplaying?.()); return Promise.resolve(); }
  pause() { this.paused = true; }
  removeAttribute() {}
  load() {}
  end() { this.ended = true; this.paused = true; this.onended?.(); }
}
function environment(options = {}) {
  const previous = { document: globalThis.document, window: globalThis.window, Audio: globalThis.Audio, fetch: globalThis.fetch };
  const listeners = new Map();
  globalThis.document = { hidden: false, hasFocus: () => true, addEventListener: (name, cb) => listeners.set(name, cb) };
  globalThis.window = { addEventListener: (name, cb) => listeners.set(name, cb) };
  globalThis.Audio = MockAudio; MockAudio.instances = [];
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ clips: { 'en/garden.intro.0': { file: 'en-garden.intro.0-test.mp3', text: line.text.en } } }) });
  const settings = { muted: false, ...options }, sound = new SoundDirector(settings);
  return { sound, settings, listeners, dispose: () => { sound.stopVoice(); clearInterval(sound.timer); Object.assign(globalThis, previous); } };
}
const settled = () => new Promise(resolve => setImmediate(resolve));

test('no audio or audio context is created by opening the game', () => {
  const env = environment();
  try { assert.equal(env.sound.context, null); assert.equal(MockAudio.instances.length, 0); let unlocks = 0; env.sound.unlock = () => { unlocks++; }; env.listeners.get('pointerup')(); env.listeners.get('blur')(); env.listeners.get('focus')(); env.listeners.get('pageshow')(); assert.equal(unlocks, 0, 'menu taps and refocusing an unopened game must not start sound'); }
  finally { env.dispose(); }
});

test('completed and skipped voices can be replayed without discarding their buffered element', async () => {
  const env = environment();
  try {
    const first = env.sound.speak(line, 'en'); await settled(); const audio = env.sound.voice;
    audio.end(); assert.equal(await first, 'ended'); assert.equal(audio.currentTime, 0);
    const replay = env.sound.speak(line, 'en'); await settled();
    assert.equal(env.sound.voice, audio); assert.equal(env.sound.report().voiceWasPreloaded, true);
    env.sound.stopVoice(); assert.equal(await replay, 'cancelled');
    const third = env.sound.speak(line, 'en'); await settled();
    assert.equal(env.sound.voice, audio); assert.equal(MockAudio.instances.length, 1); audio.end(); await third;
    assert.equal(env.sound.report().voiceCacheHits, 2);
  } finally { env.dispose(); }
});

test('the catalogue is versioned and fetched once per running release, not every 30 seconds', async () => {
  const env = environment(); let request;
  const fetchCatalogue = globalThis.fetch;
  globalThis.fetch = (...args) => { request = args; return fetchCatalogue(...args); };
  try {
    env.sound.catalogVersion = '3.0.0-alpha.6'; await env.sound.loadManifest();
    env.sound.lastManifest = -1000000; await env.sound.loadManifest();
    assert.equal(env.sound.report().catalogRequests, 1); assert.equal(request[1].cache, 'force-cache');
    assert.ok(request[0].endsWith('manifest.json?v=3.0.0-alpha.6'));
  } finally { env.dispose(); }
});

test('changing language while catalogue loading discards stale prefetches and never plays an old language', async () => {
  const env = environment(); let deliver;
  globalThis.fetch = () => new Promise(resolve => { deliver = resolve; });
  try {
    const english = env.sound.warmLines([line], 'en'), spanish = env.sound.warmLines([line], 'es');
    deliver({ ok: true, json: async () => ({ clips: {
      'en/garden.intro.0': { file: 'en-welcome.mp3', text: line.text.en },
      'es/garden.intro.0': { file: 'es-welcome.mp3', text: line.text.es },
    } }) });
    await Promise.all([english, spanish]);
    assert.equal(MockAudio.instances.length, 1); assert.ok(MockAudio.instances[0].src.endsWith('/es-welcome.mp3'));
    const result = env.sound.speak(line, 'es'); await settled(); MockAudio.instances[0].end(); assert.equal(await result, 'ended');
  } finally { env.dispose(); }
});

test('disabling voices releases the preloaded cache and a media failure can be retried', async () => {
  const env = environment();
  try {
    await env.sound.warmLines([line], 'en'); const failed = MockAudio.instances[0]; failed.onerror();
    assert.equal(env.sound.warmVoices.size, 0);
    const result = env.sound.speak(line, 'en'); await settled(); assert.notEqual(env.sound.voice, failed);
    env.sound.voice.end(); await result; assert.equal(env.sound.warmVoices.size, 1);
    env.settings.voices = false; env.sound.configure(); assert.equal(env.sound.warmVoices.size, 0);
  } finally { env.dispose(); }
});
test('muting avoids fetching or playing a dialogue line', async () => {
  const env = environment({ muted: true });
  try { assert.equal(await env.sound.speak(line, 'en'), 'silent'); assert.equal(MockAudio.instances.length, 0); }
  finally { env.dispose(); }
});
test('spoken lines expose loading and playing states before ending, never an automatic next scene', async () => {
  const env = environment(), states = [];
  try {
    const result = env.sound.speak(line, 'en', state => states.push(state));
    assert.deepEqual(states, ['loading']); await settled();
    assert.deepEqual(states, ['loading', 'playing']); MockAudio.instances[0].end();
    assert.equal(await result, 'ended'); assert.deepEqual(states, ['loading', 'playing', 'ended']);
  } finally { env.dispose(); }
});
test('a changed script or missing language never plays a contradictory old recording', async () => {
  const env = environment();
  try {
    assert.equal(await env.sound.speak({ ...line, text: { en: 'A new rescue.' } }, 'en'), 'unavailable');
    assert.equal(await env.sound.speak(line, 'pt'), 'unavailable'); assert.equal(MockAudio.instances.length, 0);
  } finally { env.dispose(); }
});
test('skip cancels a pending voice and does not let it speak over the next scene', async () => {
  const env = environment();
  try {
    const result = env.sound.speak(line, 'en'); await settled(); const audio = MockAudio.instances[0];
    env.sound.stopVoice(); assert.equal(await result, 'cancelled'); assert.equal(audio.paused, true); assert.equal(audio.onplaying, null);
  } finally { env.dispose(); }
});
test('hidden tabs pause narration and disabled voices remain silent', async () => {
  const env = environment();
  try {
    const result = env.sound.speak(line, 'en'); await settled(); env.sound.suspend(true);
    assert.equal(MockAudio.instances[0].paused, true); env.sound.stopVoice(); await result;
    env.sound.suspend(false); env.settings.voices = false;
    assert.equal(await env.sound.speak(line, 'en'), 'silent'); assert.equal(MockAudio.instances.length, 1);
  } finally { env.dispose(); }
});
test('platform mute overrides the in-game switch and cancels narration', async () => {
  const env = environment();
  try {
    const result = env.sound.speak(line, 'en'); await settled();
    env.sound.setPlatformMuted(true); assert.equal(await result, 'cancelled');
    env.settings.muted = false; env.sound.configure();
    assert.equal(await env.sound.speak(line, 'en'), 'silent');
    assert.equal(MockAudio.instances.length, 1); assert.equal(env.sound.context, null);
  } finally { env.dispose(); }
});

test('portal unmute resumes only previously activated audio and respects the player mute', async () => {
  const env = environment(); let resumes = 0;
  try {
    const context = { state: 'running', currentTime: 0, resume: async () => { resumes++; context.state = 'running'; }, suspend: async () => { context.state = 'suspended'; } };
    env.sound.context = context;
    env.sound.setPlatformMuted(true); assert.equal(context.state, 'suspended');
    env.sound.setPlatformMuted(false); await settled(); assert.equal(context.state, 'running'); assert.equal(resumes, 1);
    env.settings.muted = true; env.sound.setPlatformMuted(true); env.sound.setPlatformMuted(false); await settled();
    assert.equal(context.state, 'suspended'); assert.equal(resumes, 1, 'the portal cannot override the player’s mute');
  } finally { env.dispose(); }
});

test('initial portal mute settings cannot start music on an unopened game', () => {
  const env = environment(); let unlocks = 0; env.sound.unlock = () => { unlocks++; };
  try {
    env.sound.setPlatformMuted(true); env.sound.setPlatformMuted(false);
    assert.equal(unlocks, 0); assert.equal(env.sound.context, null);
  } finally { env.dispose(); }
});
test('a restored page restarts the scheduler without duplicating timers', () => {
  const env = environment({ muted: true });
  try {
    env.listeners.get('pagehide')(); assert.equal(env.sound.timer, null);
    env.listeners.get('pageshow')(); const timer = env.sound.timer; assert.ok(timer);
    env.listeners.get('pageshow')(); assert.equal(env.sound.timer, timer);
  } finally { env.dispose(); }
});
test('volume zero allows real narration timing tests without audible output', async () => {
  const env = environment({ volume: 0 });
  try {
    const result = env.sound.speak(line, 'en'); await settled();
    assert.equal(MockAudio.instances[0].volume, 0); MockAudio.instances[0].end();
    assert.equal(await result, 'ended');
  } finally { env.dispose(); }
});

test('hiding the tab while a voice manifest loads cannot start background narration', async () => {
  const env = environment(); let deliver;
  globalThis.fetch = () => new Promise(resolve => { deliver = resolve; });
  try {
    const result = env.sound.speak(line, 'en'); env.sound.suspend(true);
    deliver({ ok: true, json: async () => ({ clips: { 'en/garden.intro.0': { file: 'en-garden.intro.0-test.mp3', text: line.text.en } } }) });
    assert.equal(await result, 'silent'); assert.equal(MockAudio.instances.length, 0);
    env.sound.suspend(false); assert.equal(MockAudio.instances.length, 0, 'refocusing does not replay a stale request');
  } finally { env.dispose(); }
});

test('changing the voice or mute switch during a download cancels that pending line', async () => {
  for (const setting of ['muted', 'voices']) {
    const env = environment(); let deliver;
    globalThis.fetch = () => new Promise(resolve => { deliver = resolve; });
    try {
      const result = env.sound.speak(line, 'en');
      env.settings[setting] = setting === 'muted'; env.sound.configure();
      deliver({ ok: true, json: async () => ({ clips: { 'en/garden.intro.0': { file: 'en-garden.intro.0-test.mp3', text: line.text.en } } }) });
      assert.equal(await result, 'cancelled'); assert.equal(MockAudio.instances.length, 0);
    } finally { env.dispose(); }
  }
});

test('turning voices off stops the current line and focus cannot restart it', async () => {
  const env = environment();
  try {
    const result = env.sound.speak(line, 'en'); await settled(); const audio = MockAudio.instances[0];
    env.settings.voices = false; env.sound.configure();
    assert.equal(await result, 'cancelled'); assert.equal(audio.paused, true);
    env.sound.suspend(true); env.sound.suspend(false); assert.equal(audio.paused, true);
    assert.equal(env.sound.voice, null);
  } finally { env.dispose(); }
});

test('a late media playing event obeys tab visibility without advancing the story', async () => {
  const env = environment(), states = [];
  try {
    const result = env.sound.speak(line, 'en', state => states.push(state)); await settled();
    const audio = MockAudio.instances[0]; env.sound.suspend(true);
    audio.paused = false; audio.onplaying();
    assert.equal(audio.paused, true); assert.equal(states.filter(s => s === 'playing').length, 1);
    env.sound.suspend(false); await settled(); assert.equal(audio.paused, false);
    audio.end(); assert.equal(await result, 'ended');
  } finally { env.dispose(); }
});

test('master, music, effects and voice gains stay independently adjustable', async () => {
  const env = environment({ volume: .5, musicVolume: .4, effectsVolume: .7, voiceVolume: .8 });
  const param = () => ({ value: 0, setTargetAtTime(value) { this.value = value; } });
  try {
    env.sound.context = { currentTime: 0, state: 'running', resume: async () => {}, suspend: async () => {} };
    env.sound.master = { gain: param() }; env.sound.effectsBus = { gain: param() }; env.sound.musicBus = { gain: param() };
    const result = env.sound.speak(line, 'en'); await settled();
    env.sound.configure();
    assert.equal(MockAudio.instances[0].volume, .4);
    assert.equal(env.sound.master.gain.value, .325); assert.equal(env.sound.effectsBus.gain.value, .7);
    assert.equal(env.sound.musicBus.gain.value, .4 * .22, 'music ducks while dialogue is playing');
    env.settings.musicVolume = 0; env.sound.configure();
    assert.equal(env.sound.musicBus.gain.value, 0); assert.equal(MockAudio.instances[0].volume, .4);
    env.settings.voiceVolume = 0; env.sound.configure(); assert.equal(MockAudio.instances[0].volume, 0);
    MockAudio.instances[0].end(); assert.equal(await result, 'ended');
  } finally { env.dispose(); }
});

test('keyboard, touch and pointer gestures recover an interrupted active soundtrack', async () => {
  for (const gesture of ['keydown', 'touchend', 'pointerup']) {
    const env = environment(); let resumes = 0;
    try {
      const context = { state: 'interrupted', currentTime: 0, resume: async () => { resumes++; context.state = 'running'; } };
      env.sound.context = context; env.sound.hidden = true;
      env.listeners.get(gesture)({}); await settled();
      assert.equal(resumes, 1); assert.equal(env.sound.hidden, false);
      env.settings.muted = true; context.state = 'interrupted'; env.listeners.get(gesture)({}); await settled();
      assert.equal(resumes, 1, 'never override the mute preference');
      env.settings.muted = false; document.hidden = true; env.listeners.get(gesture)({}); await settled(); assert.equal(resumes, 1);
    } finally { env.dispose(); }
  }
});
test('music returns to an audible mix after a voice, while a zero slider remains zero', async () => {
  const env = environment({ musicVolume: .72 });
  const gain = { value: 0, setTargetAtTime(value) { this.value = value; } };
  try {
    env.sound.context = { state: 'running', currentTime: 0, resume: async () => {} }; env.sound.musicBus = { gain };
    const result = env.sound.speak(line, 'en'); await settled();
    assert.equal(gain.value, .72 * .22);
    MockAudio.instances[0].end(); await result; assert.equal(gain.value, .72 * 2.1);
    env.settings.musicVolume = 0; env.sound.configure(); assert.equal(gain.value, 0);
    env.settings.musicVolume = 1; env.settings.music = false; env.sound.configure(); assert.equal(gain.value, 0);
  } finally { env.dispose(); }
});

test('scene preloading reuses one downloaded recording when narration starts', async () => {
  const env=environment(); let requests=0;
  const fetchVoice=globalThis.fetch; globalThis.fetch=(...args)=>{requests++;return fetchVoice(...args);};
  try {
    await env.sound.warmLines([line], 'en');
    assert.equal(MockAudio.instances.length,1); assert.equal(MockAudio.instances[0].paused,true);
    const warmed=MockAudio.instances[0];
    const result=env.sound.speak(line,'en'); await settled();
    assert.equal(env.sound.voice,warmed); assert.equal(MockAudio.instances.length,1);
    assert.equal(requests,1,'one shared manifest download');
    assert.ok(Number.isFinite(env.sound.report().voiceStartMs));
    warmed.end(); assert.equal(await result,'ended');
  } finally {env.dispose();}
});

test('preloading never substitutes an English voice for Spanish or creates more than four audio objects in its cache', async () => {
  const env=environment();
  try {
    await env.sound.warmLines([line],'es'); assert.equal(MockAudio.instances.length,0);
    const lines=Array.from({length:9},(_,i)=>({id:`test.intro.${i}`,text:{es:`Frase ${i}`}}));
    env.sound.manifest={clips:Object.fromEntries(lines.map(l=>['es/'+l.id,{file:`es-${l.id}.mp3`,text:l.text.es}]))};
    env.sound.lastManifest=performance.now();
    for(let i=0;i<9;i+=3) await env.sound.warmLines(lines.slice(i),'es');
    assert.equal(env.sound.warmVoices.size,4); assert.ok(MockAudio.instances.every(a=>a.paused));
    env.settings.voices=false; const before=MockAudio.instances.length;
    await env.sound.warmLines([line],'en'); assert.equal(MockAudio.instances.length,before);
  } finally {env.dispose();}
});

test('changing soundtrack fades only music, preserving independent voice and effect settings', () => {
  const env=environment({volume:0,voiceVolume:.8,effectsVolume:.4});
  const gains=[];
  try {
    env.sound.context={currentTime:10,state:'running',createGain:()=>{const node={gain:{value:1,setValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;},cancelScheduledValues(){}},connect(){},disconnect(){}};gains.push(node);return node;}};
    env.sound.musicBus={};
    env.sound.setStage('pirates'); const battle=env.sound.scoreBus;
    env.sound.setStage('bridge'); assert.equal(battle.gain.value,0); assert.equal(env.sound.scoreBus.gain.value,1);
    assert.equal(env.sound.volume(),0); assert.equal(env.settings.effectsVolume,.4); assert.equal(env.settings.voiceVolume,.8);
    const count=gains.length; env.sound.setStage('bridge'); assert.equal(gains.length,count);
    env.sound.context=null;
  } finally {env.dispose();}
});
