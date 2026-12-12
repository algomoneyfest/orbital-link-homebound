import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CELEBRATION_COPY, createCelebrationPlayer } from '../src/celebration-video.js';
class Video {
  constructor() { this.events = new Map(); this.paused = true; this.loads = 0; this.plays = 0; }
  addEventListener(name, fn) { this.events.set(name, fn); }
  removeEventListener(name, fn) { if (this.events.get(name) === fn) this.events.delete(name); }
  emit(name) { this.events.get(name)?.(); }
  play() { this.paused = false; this.plays++; return this.promise || Promise.resolve(); }
  pause() { this.paused = true; }
  removeAttribute(name) { delete this[name]; }
  load() { this.loads++; }
}
function setup() { const video = new Video(), calls = { done: 0, blocked: 0, timer: null, cancelled: [] };
  const player = createCelebrationPlayer({ video, source:'./assets/video/homecoming-celebration-v1.mp4', onDone:()=>calls.done++, onBlocked:()=>calls.blocked++, schedule:(fn,delay)=>{ calls.timer={fn,delay}; return 5; }, unschedule:id=>calls.cancelled.push(id) }); return { video, calls, player }; }
test('celebration controls have six complete translations and the same language-neutral movie',()=>{ for(const copy of Object.values(CELEBRATION_COPY)) for(const locale of ['en','es','pt','fr','de','it']) assert.ok(copy[locale]?.length); });
test('the reward movie attaches lazily, is silent and non-looping',async()=>{ const {video,player}=setup(); assert.equal(video.muted,true);assert.equal(video.preload,'none');assert.equal(video.loop,false);assert.equal(video.playsInline,true);assert.equal(video.plays,0); await player.play();assert.equal(video.plays,1); });
test('ended or skip finishes exactly once and releases the decoder and source',()=>{ const {video,calls,player}=setup();video.emit('ended');player.finish();video.emit('error');assert.equal(calls.done,1);assert.equal(video.src,undefined);assert.equal(video.loads,1);assert.equal(video.events.size,0); });
test('cancelling a replaced screen cannot invoke a stale ending callback',async()=>{ const {video,calls,player}=setup();player.cancel();player.finish();video.emit('ended');await player.play();assert.equal(calls.done,0);assert.equal(video.plays,0); });
test('decode errors and loading timeout return to the saved ending instead of blocking completion',()=>{ for(const path of ['error','timeout']) { const {video,calls}=setup();assert.equal(calls.timer.delay,15000);if(path==='error')video.emit('error');else calls.timer.fn();assert.equal(calls.done,1);assert.equal(video.src,undefined); } });
test('an autoplay rejection presents a user-gesture retry, without losing the prize',async()=>{ const {video,calls,player}=setup();video.promise=Promise.reject(Error('NotAllowedError'));await player.play();assert.equal(calls.blocked,1);assert.equal(calls.done,0);video.promise=Promise.resolve();await player.play();assert.equal(video.plays,2); });
test('backgrounding pauses playback and resumes only if it was playing',async()=>{ const {video,calls,player}=setup();await player.play();player.setHidden(true);assert.equal(video.paused,true);await player.play();assert.equal(video.plays,1);player.setHidden(false);await Promise.resolve();assert.equal(video.plays,2);assert.equal(calls.done,0); });
test('a late play promise cannot restart a retired movie',async()=>{ const {video,player}=setup();let release;video.promise=new Promise(resolve=>release=resolve);const pending=player.play();player.cancel();release();await pending;assert.equal(video.paused,true);assert.equal(video.src,undefined); });
test('completion is saved before the movie and the portal has no extra fullscreen/ad action',()=>{ const source=fs.readFileSync(new URL('../src/app.js',import.meta.url),'utf8');const body=source.slice(source.indexOf('function ending('),source.indexOf('function revivalHelp'));assert.ok(body.indexOf('save(null)')<body.indexOf('showCelebration'));assert.match(source,/ending\(\{ celebrate: true \}\)/);const show=source.slice(source.indexOf('function showCelebration'),source.indexOf('function ending('));assert.doesNotMatch(show,/requestAd|requestFullscreen/);assert.doesNotMatch(show,/autoplay/); });
