// CrazyGames v3 adapter. The private build never loads this external SDK.
// API source: https://docs.crazygames.com/sdk/intro/ (checked 2026-09-05).
import { MidgameAds } from './monetization.js';
export class GamePlatform {
  constructor({ sdk = null, storage = null, enabled = false, initTimeoutMs = 8000, clock } = {}) {
    this.sdk = sdk; this.storage = storage; this.enabled = enabled;
    this.environment = 'private'; this.playing = false; this.reportedPlaying = false; this.foreground = true; this.loading = false;
    this.muted = false; this.locale = null; this.ready = false; this.initTimeoutMs = initTimeoutMs;
    this.ads = new MidgameAds({ sdk: () => this.sdk, clock,
      available: () => this.enabled && this.ready && this.foreground && !this.playing && ['crazygames', 'local'].includes(this.environment) && typeof this.sdk?.ad?.requestAd === 'function' });
  }
  async initialize() {
    if (!this.enabled) { this.ready = true; return this; }
    if (!this.sdk) { this.environment = 'unavailable'; this.storage = null; this.ready = true; return this; }
    let timeout;
    try {
      await Promise.race([this.sdk.init(), new Promise((_, reject) => { timeout = setTimeout(() => reject(Error('SDK initialization timed out')), this.initTimeoutMs); })]);
      this.environment = this.sdk.environment;
      if (['crazygames', 'local'].includes(this.environment)) {
        this.storage = this.sdk.data;
        this.locale = this.sdk.user?.systemInfo?.locale || null;
        this.settingsListener = settings => { this.muted = settings?.muteAudio === true; this.onMute?.(this.muted); };
        this.settingsListener(this.sdk.game.settings);
        this.sdk.game.addSettingsChangeListener?.(this.settingsListener);
      }
    } catch { this.environment = 'unavailable'; this.storage = null; }
    finally { clearTimeout(timeout); }
    this.ready = true; return this;
  }
  call(method, ...args) {
    if (!this.ready || !['crazygames', 'local'].includes(this.environment)) return;
    try { this.sdk.game[method]?.(...args); } catch { /* An unavailable portal cannot break gameplay. */ }
  }
  setPlaying(value) {
    if (value) this.ads.gameplayStarted();
    this.playing = Boolean(value); this.reportPlaying();
  }
  setForeground(value) {
    this.foreground = Boolean(value); this.reportPlaying();
  }
  reportPlaying() {
    // The portal handles focus loss itself. When focus returns, reconcile the
    // actual paused screen before any deliberate resume by the player.
    if (!this.foreground || this.playing === this.reportedPlaying) return;
    this.reportedPlaying = this.playing; this.call(this.playing ? 'gameplayStart' : 'gameplayStop');
  }
  setLoading(value) {
    value = Boolean(value); if (this.loading === value) return;
    this.loading = value; this.call(value ? 'loadingStart' : 'loadingStop');
  }
  read(key) { if (!this.storage) return null; try { return JSON.parse(this.storage.getItem(key)); } catch { return null; } }
  write(key, value) {
    if (!this.storage) return false;
    const text = JSON.stringify(value); if (text.length > 500000) return false;
    try { this.storage.setItem(key, text); return true; } catch { return false; }
  }
  dispose() { this.sdk?.game?.removeSettingsChangeListener?.(this.settingsListener); }
}

export async function createPlatform(enabled = false) {
  let storage; try { storage = window.localStorage; } catch { storage = null; }
  if (!enabled) return new GamePlatform({ storage }).initialize();
  try {
    if (!window.CrazyGames?.SDK) await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timeout = setTimeout(() => { script.remove(); reject(Error('SDK loading timed out')); }, 8000);
      script.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js'; script.async = true;
      script.onload = () => { clearTimeout(timeout); resolve(); };
      script.onerror = () => { clearTimeout(timeout); script.remove(); reject(Error('SDK unavailable')); };
      document.head.append(script);
    });
  } catch { return new GamePlatform({ enabled: true }).initialize(); }
  return new GamePlatform({ sdk: window.CrazyGames?.SDK, storage, enabled: true }).initialize();
}
