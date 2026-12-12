// Short, non-flashing scene changes. Motion never advances dialogue by itself.
export function cinematicMotion(level, sceneId = '', reduced = false) {
  const outro = sceneId.includes('.outro.');
  const kind = outro ? 'home' : level.flight ? 'voyage' : level.darkShip || ['reactor', 'salvage'].includes(level.theme) || level.id === 'uninvited-guests' ? 'tension' : 'discovery';
  const seed = [...sceneId].reduce((n, c) => n + c.charCodeAt(0), 0);
  return { kind, reduced, direction: seed % 2 ? 1 : -1, duration: reduced ? 0 : 340,
    accent: { home: '#ffc979', voyage: '#9ac6ff', tension: '#f4b288', discovery: '#7df6e2' }[kind] };
}

export function cinematicCameraDrift(motion, elapsed) {
  if (motion?.reduced) return { x: 0, y: 0, zoom: 1 };
  const progress = Math.min(1, Math.max(0, elapsed / 16)), ease = progress * (2 - progress);
  return { x: (motion?.direction || 1) * ease * (motion?.kind === 'voyage' ? 2.1 : 1.15), y: ease * (motion?.kind === 'home' ? .55 : .15), zoom: 1 - ease * .045 };
}

export function createCinematicTransitions({ reducedMotion = () => false, setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  let pending = null;
  const entrances = new Set();
  function cancel() {
    if (pending) { const old = pending; pending = null; clearTimer(old.timer); old.animation?.cancel(); old.element.inert = old.inert; }
    for (const animation of entrances) animation.cancel(); entrances.clear();
  }
  return {
    get busy() { return Boolean(pending); },
    cancel,
    finish() { pending?.complete(); for (const animation of entrances) animation.cancel(); entrances.clear(); },
    enter(element, motion) {
      if (!element) return;
      element.dataset.motion = motion.kind;
      element.style.setProperty('--scene-accent', motion.accent);
      element.style.setProperty('--scene-drift', `${motion.direction * .9}%`);
      if (reducedMotion() || motion.reduced || !element.animate) return;
      const animation = element.animate([{ opacity: .35, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: motion.duration, easing: 'cubic-bezier(.2,.7,.2,1)' });
      entrances.add(animation); animation.finished.then(() => entrances.delete(animation), () => entrances.delete(animation));
    },
    leave(element, commit) {
      if (pending) return false;
      if (!element || reducedMotion() || !element.animate) { commit(); return true; }
      for (const animation of entrances) animation.cancel(); entrances.clear();
      const job = { element, inert: element.inert, animation: null, timer: null }; pending = job; element.inert = true;
      const finish = () => {
        if (pending !== job) return;
        pending = null; clearTimer(job.timer); element.inert = job.inert;
        job.animation?.cancel(); commit();
      };
      job.complete = finish;
      job.animation = element.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-5px)' }], { duration: 160, easing: 'ease-in', fill: 'forwards' });
      // Some embedded browsers stop animation promises on visibility changes.
      // This bounded fallback prevents a permanently disabled Continue button.
      job.timer = setTimer(finish, 240);
      job.animation.finished.then(finish, () => {});
      return true;
    },
  };
}
