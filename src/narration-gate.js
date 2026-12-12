// A cancelled playback promise may finish after Replay started a new one.
// Only the current request may change Continue/Skip or the speaking portrait.
export function createNarrationGate(connected = () => true) {
  let serial = 0;
  return {
    start() { const token = ++serial; return () => token === serial && connected(); },
    cancel() { serial++; },
  };
}
