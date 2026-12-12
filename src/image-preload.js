// Optional story art is warmed one chapter at a time. Loading errors never
// block a rescue, and a failed image can be retried at the next story beat.
export function createImageWarmer(createImage = () => new Image()) {
  const cache = new Map();
  return url => {
    if (cache.has(url)) return cache.get(url);
    const image = createImage(), entry = { image, ready: false, promise: null };
    cache.set(url, entry);
    entry.promise = new Promise(resolve => {
      let settled = false;
      const finish = ready => {
        if (settled) return;
        settled = true; entry.ready = ready;
        if (!ready) cache.delete(url);
        resolve(ready);
      };
      image.onload = () => finish(true);
      image.onerror = () => finish(false);
      image.decoding = 'async'; image.src = url;
    });
    return entry;
  };
}
