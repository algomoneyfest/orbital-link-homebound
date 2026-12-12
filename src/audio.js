// Original procedural soundtrack and effects. Spoken dialogue is produced offline.
// Nothing opens a local service or sends the player's text to a speech provider.
import { mixLevel, scoreFrame } from './score.js';
export class SoundDirector {
  constructor(options, { catalogVersion = '' } = {}) {
    this.options = options; this.context = null; this.voice = null; this.serial = 0; this.platformMuted = false; this.adMuted = false;
    this.stage = 'menu'; this.step = 0; this.nextBeat = 0; this.manifest = null; this.lastManifest = 0; this.lastEffects = new Map(); this.hidden = document.hidden;
    this.warmVoices = new Map(); this.manifestRequest = null; this.voiceStartMs = null; this.voiceStatus = 'idle'; this.voiceError = null;
    this.catalogVersion = catalogVersion; this.cacheLocale = null; this.voiceFile = null; this.voiceCacheHits = 0; this.voiceWasPreloaded = false; this.catalogRequests = 0;
    this.timer = setInterval(() => this.schedule(), 80);
    document.addEventListener('visibilitychange', () => this.suspend(document.hidden || !document.hasFocus()));
    window.addEventListener('blur', () => this.suspend(true));
    window.addEventListener('focus', () => this.suspend(false));
    window.addEventListener('pagehide', () => { this.stopVoice(); this.clearWarmVoices(); this.suspend(true); clearInterval(this.timer); this.timer = null; });
    window.addEventListener('pageshow', () => { if (!this.timer) this.timer = setInterval(() => this.schedule(), 80); this.suspend(document.hidden || !document.hasFocus()); });
    // iOS interruptions and keyboard-only returns need a trusted gesture too.
    // Never create an audio context from an unrelated tap on an unopened game.
    const recover = event => { if (event?.repeat || event?.ctrlKey || event?.metaKey || event?.altKey || document.hidden || this.isMuted() || !this.context) return; this.hidden = false; if (this.context.state !== 'running') this.unlock(); };
    for (const gesture of ['pointerup', 'touchend', 'keydown']) document.addEventListener(gesture, recover);
  }
  isMuted() { return this.options.muted || this.platformMuted || this.adMuted; }
  setAdMuted(value) {
    value = Boolean(value); if (this.adMuted === value) return;
    this.adMuted = value; this.configure();
  }
  volume() { return mixLevel(this.options, 'volume'); }
  musicLevel(duck = false) { return this.options.music === false ? 0 : mixLevel(this.options, 'musicVolume') * (duck ? .22 : 2.1); }
  voiceLevel() { return this.volume() * mixLevel(this.options, 'voiceVolume'); }
  setPlatformMuted(value) {
    const wasMuted = this.platformMuted; this.platformMuted = Boolean(value);
    // Resume an already activated soundtrack when the portal releases its mute.
    // An initial settings event must never unlock audio on an unopened game.
    if (this.platformMuted || (wasMuted && this.context)) this.configure();
  }
  async unlock() {
    if (this.isMuted() || this.hidden) return false;
    if (!this.context) {
      const Context = window.AudioContext || window.webkitAudioContext; if (!Context) return false;
      this.context = new Context();
      this.master = this.context.createGain(); this.master.gain.value = .65 * this.volume();
      const limiter = this.context.createDynamicsCompressor(); limiter.threshold.value = -14; limiter.knee.value = 20; limiter.ratio.value = 5;
      this.master.connect(limiter); limiter.connect(this.context.destination);
      this.musicBus = this.context.createGain(); this.musicBus.gain.value = this.musicLevel();
      this.musicMeter = this.context.createAnalyser(); this.musicMeter.fftSize = 512;
      this.musicBus.connect(this.musicMeter); this.musicMeter.connect(this.master);
      this.scoreBus = this.context.createGain(); this.scoreBus.connect(this.musicBus);
      this.effectsBus = this.context.createGain(); this.effectsBus.gain.value = mixLevel(this.options, 'effectsVolume'); this.effectsBus.connect(this.master);
      const length = this.context.sampleRate * .25; this.noise = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = this.noise.getChannelData(0); let seed = 673;
      for (let i = 0; i < length; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; data[i] = (seed / 2147483648 - 1) * Math.exp(-i / length * 8); }
    }
    try { await this.context.resume(); this.nextBeat = Math.max(this.nextBeat, this.context.currentTime + .03); return true; } catch { return false; }
  }
  configure() {
    if (this.isMuted()) { this.stopVoice(); this.context?.suspend().catch(() => {}); }
    else this.unlock();
    if (this.options.voices === false) { this.stopVoice(); this.clearWarmVoices(); }
    if (this.context && this.master) this.master.gain.setTargetAtTime(.65 * this.volume(), this.context.currentTime, .03);
    if (this.effectsBus && this.context) this.effectsBus.gain.setTargetAtTime(mixLevel(this.options, 'effectsVolume'), this.context.currentTime, .03);
    if (this.voice) this.voice.volume = this.voiceLevel();
    if (this.musicBus && this.context) this.musicBus.gain.setTargetAtTime(this.musicLevel(this.voice && !this.voice.paused), this.context.currentTime, .12);
  }
  suspend(value) {
    this.hidden = value;
    if (value) { this.voice?.pause(); this.context?.suspend().catch(() => {}); }
    else if (!this.isMuted()) { if (this.context) this.unlock(); if (this.options.voices === false) this.stopVoice(); else if (this.voice && !this.voice.ended) this.voice.play().catch(() => this.finishVoice?.('unavailable')); }
  }
  setStage(stage) {
    if (this.stage === stage) return;
    this.stage = stage; this.step = 0; this.nextBeat = (this.context?.currentTime || 0) + .08;
    // Fade the previous arrangement, not the master volume. Voice and effects
    // keep their own sliders and no old combat notes spill into a quiet bridge.
    if (this.context?.createGain && this.musicBus) {
      const old = this.scoreBus, now = this.context.currentTime;
      const next = this.context.createGain(); next.gain.setValueAtTime(0, now);
      next.gain.setTargetAtTime(1, now, .22); next.connect(this.musicBus); this.scoreBus = next;
      if (old) { old.gain.cancelScheduledValues(now); old.gain.setTargetAtTime(0, now, .15); setTimeout(() => old.disconnect(), 1600); }
    }
  }
  report() {
    let rms = 0;
    if (this.musicMeter && this.context?.state === 'running') { const data = new Float32Array(this.musicMeter.fftSize); this.musicMeter.getFloatTimeDomainData(data); rms = Math.sqrt(data.reduce((sum, n) => sum + n * n, 0) / data.length); }
    return { context: this.context?.state || 'not-started', stage: this.stage, musicEnabled: this.options.music !== false, muted: this.isMuted(), hidden: this.hidden, masterVolume: this.volume(), musicVolume: mixLevel(this.options, 'musicVolume'), musicGain: this.musicBus?.gain.value || 0, musicRmsBeforeMaster: +rms.toFixed(6), scheduledSteps: this.step, voiceStartMs: this.voiceStartMs, voiceStatus:this.voiceStatus, voiceError:this.voiceError, preloadedVoices: this.warmVoices.size, voiceWasPreloaded: this.voiceWasPreloaded, voiceCacheHits: this.voiceCacheHits, catalogRequests: this.catalogRequests };
  }
  tone(frequency, duration, gain, type = 'triangle', when = this.context?.currentTime, bus = this.effectsBus, endFrequency) {
    const ctx = this.context; if (!ctx || ctx.state !== 'running') return;
    const osc = ctx.createOscillator(), envelope = ctx.createGain(), filter = ctx.createBiquadFilter();
    osc.type = type; osc.frequency.setValueAtTime(frequency, when); if (endFrequency) osc.frequency.exponentialRampToValueAtTime(endFrequency, when + duration);
    filter.type = 'lowpass'; filter.frequency.value = type === 'sawtooth' ? 1800 : 9000;
    envelope.gain.setValueAtTime(.0001, when); envelope.gain.exponentialRampToValueAtTime(Math.max(.0002, gain), when + (duration > 1 ? .35 : .008)); envelope.gain.exponentialRampToValueAtTime(.0001, when + duration);
    osc.connect(filter); filter.connect(envelope); envelope.connect(bus); osc.start(when); osc.stop(when + duration + .02);
    osc.onended = () => { osc.disconnect(); filter.disconnect(); envelope.disconnect(); };
  }
  percussion(when, gain = .045) {
    if (!this.context || this.context.state !== 'running') return;
    const source = this.context.createBufferSource(), filter = this.context.createBiquadFilter(), volume = this.context.createGain();
    source.buffer = this.noise; filter.type = 'highpass'; filter.frequency.value = 4200; volume.gain.value = gain;
    source.connect(filter); filter.connect(volume); volume.connect(this.scoreBus || this.musicBus); source.start(when);
    source.onended = () => { source.disconnect(); filter.disconnect(); volume.disconnect(); };
  }
  schedule() {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running' || this.isMuted() || this.options.music === false || this.hidden) return;
    if (this.nextBeat < ctx.currentTime - .2) this.nextBeat = ctx.currentTime + .02;
    while (this.nextBeat < ctx.currentTime + .18) {
      const frame = scoreFrame(this.stage, this.step++);
      for (const note of frame.notes) this.tone(440 * 2 ** ((note.midi - 69) / 12), note.duration, note.gain, note.shape, this.nextBeat, this.scoreBus || this.musicBus);
      if (frame.kick) this.tone(115, .2, .24 * frame.drumGain, 'sine', this.nextBeat, this.scoreBus || this.musicBus, 35);
      if (frame.snare) { this.percussion(this.nextBeat, .11 * frame.drumGain); this.tone(170, .11, .06 * frame.drumGain, 'triangle', this.nextBeat, this.scoreBus || this.musicBus, 65); }
      if (frame.hat) this.percussion(this.nextBeat, .025 * frame.drumGain);
      this.nextBeat += frame.beat;
    }
  }
  effect(type) {
    const ctx = this.context; if (!ctx || ctx.state !== 'running' || this.isMuted() || this.hidden) return;
    if (ctx.currentTime - (this.lastEffects.get(type) || -10) < .055) return; this.lastEffects.set(type, ctx.currentTime);
    if (['chapter-complete', 'mission-award'].includes(type)) { for (const [i, frequency] of [392, 523, 659, 784, 1047].entries()) this.tone(frequency, i === 4 ? 1.6 : .35, .095, 'triangle', ctx.currentTime + i * .16); }
    else if (type === 'shot') this.tone(770, .065, .075, 'triangle', ctx.currentTime, this.effectsBus, 210);
    else if (type === 'hit') this.tone(160, .08, .11, 'triangle', ctx.currentTime, this.effectsBus, 70);
    else if (['defeat', 'impact', 'boss-defeat'].includes(type)) this.tone(92, type === 'boss-defeat' ? .55 : .18, .2, 'sawtooth', ctx.currentTime, this.effectsBus, 25);
    else if (type === 'nova') { this.tone(75, .7, .23, 'sawtooth', ctx.currentTime, this.effectsBus, 23); this.tone(180, .48, .14, 'triangle', ctx.currentTime, this.effectsBus, 880); }
    else if (['rescue', 'repair', 'encounter-clear', 'nova-ready'].includes(type)) for (const [i, frequency] of [523, 659, 784].entries()) this.tone(frequency, .18, .075, 'sine', ctx.currentTime + i * .08);
    else if (type === 'shield') this.tone(430, .12, .065, 'sine', ctx.currentTime, this.effectsBus, 820);
    else if (type === 'reload') { this.tone(210,.08,.06,'triangle'); this.tone(440,.1,.055,'triangle',ctx.currentTime+.15); }
    else if (type === 'reloaded') this.tone(660,.09,.045,'sine');
    else if (type === 'drone-intercept') this.tone(1300,.09,.045,'sine',ctx.currentTime,this.effectsBus,420);
    else if (type === 'hurt') this.tone(85, .2, .12, 'triangle', ctx.currentTime, this.effectsBus, 52);
    else if (['enemy-alert', 'aim-warning'].includes(type)) this.tone(560, .1, .04, 'sine');
  }
  stopVoice() {
    this.serial++;
    const finish = this.finishVoice; this.finishVoice = null; finish?.('cancelled');
    this.voice = null; this.voiceFile = null;
    if (this.musicBus && this.context) this.musicBus.gain.setTargetAtTime(this.musicLevel(), this.context.currentTime, .1);
  }
  releaseVoice(voice) { voice.onended = voice.onerror = voice.onplaying = null; voice.pause(); voice.removeAttribute('src'); voice.load(); }
  clearWarmVoices() { for (const voice of this.warmVoices.values()) this.releaseVoice(voice); this.warmVoices.clear(); }
  selectVoiceLocale(locale) {
    if (this.cacheLocale === locale) return;
    this.clearWarmVoices(); this.cacheLocale = locale;
  }
  rememberVoice(file, voice, locale) {
    voice.pause();
    if (this.cacheLocale !== locale || this.options.voices === false || voice.error) { this.releaseVoice(voice); return; }
    try { voice.currentTime = 0; } catch { /* An unbuffered element can still be reused. */ }
    this.warmVoices.delete(file); this.warmVoices.set(file, voice);
    while (this.warmVoices.size > 4) { const key = this.warmVoices.keys().next().value; this.releaseVoice(this.warmVoices.get(key)); this.warmVoices.delete(key); }
  }
  async loadManifest() {
    // A versioned catalogue stays valid for this running release. It must not
    // block every later chapter on another network revalidation.
    if (this.manifest) return this.manifest;
    if (!this.manifestRequest) this.manifestRequest = (async () => {
      this.catalogRequests++;
      const version = this.catalogVersion ? '?v=' + encodeURIComponent(this.catalogVersion) : '';
      const response = await fetch((import.meta.env?.BASE_URL || './') + 'assets/voices/manifest.json' + version, { cache: 'force-cache', signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error('Voice catalogue unavailable');
      this.manifest = await response.json(); this.lastManifest = performance.now(); return this.manifest;
    })().finally(() => { this.manifestRequest = null; });
    return this.manifestRequest;
  }
  async warmLines(lines, locale) {
    if (this.options.voices === false) return;
    this.selectVoiceLocale(locale);
    try {
      const manifest = await this.loadManifest();
      if (this.cacheLocale !== locale || this.options.voices === false) return;
      const connection = globalThis.navigator?.connection;
      const count = connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType) ? 1 : 3;
      for (const line of lines.slice(0, count)) {
        const clip = manifest.clips?.[locale + '/' + line.id];
        if (!clip || clip.text !== line.text[locale] || !/^[a-z0-9.-]+\.mp3$/.test(clip.file) || this.warmVoices.has(clip.file) || this.voiceFile === clip.file) continue;
        const voice = new Audio((import.meta.env?.BASE_URL || './') + 'assets/voices/' + clip.file); voice.preload = 'auto';
        voice.onerror = () => { if (this.warmVoices.get(clip.file) === voice) this.warmVoices.delete(clip.file); this.releaseVoice(voice); };
        this.rememberVoice(clip.file, voice, locale); voice.load();
      }
    } catch { /* Preloading is optional; subtitles and manual continuation work. */ }
  }
  async speak(line, locale, onState = () => {}) {
    this.stopVoice(); const serial = this.serial, requested = performance.now();
    this.voiceStartMs=null; this.voiceError=null; this.voiceWasPreloaded=false;
    if (this.isMuted() || this.options.voices === false || this.hidden) { this.voiceStatus='silent'; return 'silent'; }
    this.voiceStatus='loading';
    this.selectVoiceLocale(locale);
    onState('loading');
    try {
      await this.loadManifest();
      const clip = this.manifest.clips?.[locale + '/' + line.id];
      if (serial !== this.serial) return 'cancelled';
      // The tab or voice switch can change while the manifest is downloading.
      // Recheck at the playback boundary, not only when speech was requested.
      if (this.isMuted() || this.options.voices === false || this.hidden) { this.voiceStatus='silent'; return 'silent'; }
      if (!clip || clip.text !== line.text[locale] || !/^[a-z0-9.-]+\.mp3$/.test(clip.file)) { this.voiceStatus='unavailable'; this.voiceError='recording-unavailable'; return 'unavailable'; }
      this.voiceWasPreloaded = this.warmVoices.has(clip.file); if (this.voiceWasPreloaded) this.voiceCacheHits++;
      const voice = this.warmVoices.get(clip.file) || new Audio((import.meta.env?.BASE_URL || './') + 'assets/voices/' + clip.file); this.warmVoices.delete(clip.file); this.voice = voice; this.voiceFile = clip.file; voice.volume = this.voiceLevel();
      return await new Promise(resolve => {
        let done = false;
        const finish = status => { if (done) return; done = true; clearTimeout(loadTimeout); voice.onended = voice.onerror = voice.onplaying = null; if (status === 'unavailable') this.releaseVoice(voice); else this.rememberVoice(clip.file, voice, locale); if (serial === this.serial) { this.voiceStatus=status; this.voice = null; this.voiceFile = null; this.finishVoice = null; if (this.musicBus && this.context) this.musicBus.gain.setTargetAtTime(this.musicLevel(), this.context.currentTime, .1); onState(status); } resolve(status); };
        const loadTimeout = setTimeout(() => { this.voiceError='load-timeout'; finish('unavailable'); }, 12000);
        this.finishVoice = finish; voice.onended = () => finish('ended'); voice.onerror = () => { this.voiceError='media-'+(voice.error?.code || 'unknown'); finish('unavailable'); };
        voice.onplaying = () => { clearTimeout(loadTimeout); if (serial !== this.serial || this.hidden || this.isMuted() || this.options.voices === false) { voice.pause(); return; } this.voiceStatus='playing'; this.voiceStartMs = Math.round(performance.now() - requested); if (this.musicBus && this.context) this.musicBus.gain.setTargetAtTime(this.musicLevel(true), this.context.currentTime, .1); onState('playing'); };
        voice.play().catch(error => { this.voiceError=error?.name || 'playback-failed'; finish('unavailable'); });
      });
    } catch { if (serial !== this.serial) return 'cancelled'; this.voiceStatus='unavailable'; this.voiceError='catalogue-unavailable'; return 'unavailable'; }
  }
}
