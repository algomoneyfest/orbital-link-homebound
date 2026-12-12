export const CELEBRATION_COPY = {
  watch: { en:'Watch your homecoming', es:'Ver el regreso a casa', pt:'Ver o regresso a casa', fr:'Voir le retour à la maison', de:'Heimkehr ansehen', it:'Guarda il ritorno a casa' },
  skip: { en:'Continue', es:'Continuar', pt:'Continuar', fr:'Continuer', de:'Weiter', it:'Continua' },
  resume: { en:'Play video', es:'Reproducir video', pt:'Reproduzir vídeo', fr:'Lire la vidéo', de:'Video abspielen', it:'Riproduci video' },
  label: { en:'Homecoming celebration', es:'Celebración del regreso', pt:'Celebração do regresso', fr:'Célébration du retour', de:'Feier der Heimkehr', it:'Celebrazione del ritorno' },
};

// A language-neutral, silent movie. Existing game music/mute remains the only
// audio source. Ownership and callbacks are retired before leaving the screen.
export function createCelebrationPlayer({ video, source, onDone, onBlocked = () => {}, schedule = setTimeout, unschedule = clearTimeout }) {
  let retired = false, hidden = false, request = 0, resumeOnReturn = false;
  const loadingTimer = schedule(() => finish(), 15000);
  const ready = () => unschedule(loadingTimer);
  const detach = () => {
    unschedule(loadingTimer); request++;
    video.removeEventListener('loadeddata', ready); video.removeEventListener('ended', finish); video.removeEventListener('error', finish);
    video.pause(); video.removeAttribute('src'); video.load();
  };
  function finish() { if (retired) return; retired = true; detach(); onDone(); }
  async function play() {
    if (retired || hidden) return;
    const current = ++request;
    try { await video.play(); if (retired || hidden) video.pause(); }
    catch { if (!retired && !hidden && current === request) onBlocked(); }
  }
  video.muted = true; video.loop = false; video.playsInline = true; video.preload = 'none';
  video.addEventListener('loadeddata', ready); video.addEventListener('ended', finish); video.addEventListener('error', finish);
  video.src = source;
  return { play, finish,
    setHidden(value) {
      value = Boolean(value); if (retired || value === hidden) return;
      hidden = value;
      if (value) { resumeOnReturn = !video.paused; request++; video.pause(); }
      else if (resumeOnReturn) { resumeOnReturn = false; play(); }
    },
    cancel() { if (retired) return; retired = true; detach(); },
  };
}
