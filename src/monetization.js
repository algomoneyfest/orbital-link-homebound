import { localizedText } from './localization.js';

// Only CrazyGames serves ads. Basic Launch rejects requests with
// adsDisabledBasicLaunch; that is a normal, non-blocking outcome, not revenue.
// Official contract: https://docs.crazygames.com/sdk/video-ads/
export const MIDGAME_INTERVAL_MS = 180000;
export const AD_BREAK_COPY = {
  waiting: localizedText('Preparing the next mission…', 'Preparando la próxima misión…', 'Preparando a próxima missão…', 'Préparation de la prochaine mission…', 'Die nächste Mission wird vorbereitet…', 'Preparazione della prossima missione…'),
  playing: localizedText('Advertisement · the rescue is paused', 'Anuncio · el rescate está en pausa', 'Anúncio · o resgate está pausado', 'Publicité · le sauvetage est en pause', 'Werbung · die Rettung ist pausiert', 'Pubblicità · il salvataggio è in pausa'),
};

export class MidgameAds {
  constructor({ available = () => false, sdk = () => null, clock = () => performance.now() } = {}) {
    this.available = available; this.sdk = sdk; this.clock = clock;
    this.firstGameplayAt = null; this.lastRequestAt = null; this.pending = false;
    this.disabledBasic = false; this.lastOutcome = 'not-requested';
  }
  gameplayStarted() { this.firstGameplayAt ??= this.clock(); }
  canRequest({ stage, chapterNumber, replay = false } = {}) {
    const now = this.clock();
    // No ads on menu/settings/shop navigation, in combat, on the first chapter
    // or when replaying a chapter. The SDK additionally enforces its own cap.
    return this.available() && !this.pending && !this.disabledBasic &&
      stage === 'chapter-complete' && Number.isInteger(chapterNumber) && chapterNumber >= 2 && !replay &&
      this.firstGameplayAt !== null && now - this.firstGameplayAt >= MIDGAME_INTERVAL_MS &&
      (this.lastRequestAt === null || now - this.lastRequestAt >= MIDGAME_INTERVAL_MS);
  }
  request(opportunity, { onRequested, onStarted } = {}) {
    if (!this.canRequest(opportunity)) return Promise.resolve({ status: 'skipped' });
    this.pending = true; this.lastRequestAt = this.clock();
    return new Promise(resolve => {
      let settled = false, started = false;
      const finish = (status, error) => {
        if (settled) return;
        settled = true; this.pending = false; this.lastOutcome = status;
        const code = typeof error?.code === 'string' ? error.code : undefined;
        if (code === 'adsDisabledBasicLaunch') this.disabledBasic = true;
        resolve({ status, ...(code ? { code } : {}) });
      };
      try {
        onRequested?.(); // Block interaction before starting the auction.
        const returned = this.sdk().ad.requestAd('midgame', {
          adStarted: () => { if (!settled && !started) { started = true; onStarted?.(); } },
          adFinished: () => finish('finished'),
          adError: error => finish('error', error),
        });
        // HTML5 uses callbacks; also tolerate a rejected promise from a wrapper.
        returned?.catch?.(error => finish('error', error));
      } catch (error) { finish('error', error); }
      // Do not auto-resume on a timer while an SDK ad may still be visible.
      // adFinished/adError are the authoritative release of the interaction gate.
    });
  }
}

export async function withMidgameBreak({ ads, opportunity, setBusy, setMuted, onStarted }) {
  let requested = false, started = false;
  try {
    return await ads.request(opportunity, {
      onRequested: () => { requested = true; setBusy(true); },
      onStarted: () => { started = true; setMuted(true); onStarted?.(); },
    });
  } finally {
    // Preserve user mute and SDK mute: the audio director owns separate flags.
    if (started) setMuted(false);
    if (requested) setBusy(false);
  }
}
