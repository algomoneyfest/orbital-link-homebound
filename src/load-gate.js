// Share successful/in-flight asset preparation, but never cache a failed load.
// A connection hiccup must be recoverable without clearing a player's save.
export function retryableLoad(factory) {
  let pending;
  return () => {
    if (!pending) {
      pending = Promise.resolve().then(factory);
      pending.catch(() => { pending = undefined; });
    }
    return pending;
  };
}

// Assets may finish after the user leaves the loading screen or starts another
// request. Their cache is still useful; their old navigation is not.
export function createLoadRequestGate() {
  let serial = 0;
  return {
    start() { const id = ++serial; return () => id === serial; },
    cancel() { serial++; },
  };
}

export const gameplayEntryScreen = ({ hidden, focused }) => hidden || !focused ? 'paused' : 'playing';
