export const rectsOverlap = (a, b, gap = 5) => a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;

export const aimClearance = (width, height) => ({ left: width / 2 - 48, right: width / 2 + 48, top: height / 2 - 40, bottom: height / 2 + 40 });

// A marker is optional: floor lights still guide the player when the HUD fills a small screen.
export function placeWaypoint(point, size, bounds, exclusions) {
  const half = size.width / 2, tall = size.height / 2;
  const clampX = x => Math.max(bounds.left + half, Math.min(bounds.right - half, x));
  const clampY = y => Math.max(bounds.top + tall, Math.min(bounds.bottom - tall, y));
  const xs = [clampX(point.x), (bounds.left + bounds.right) / 2, bounds.left + half, bounds.right - half];
  const ys = [clampY(point.y), ...exclusions.flatMap(r => [r.bottom + tall + 8, r.top - tall - 8]), bounds.bottom - tall];
  if (bounds.right - bounds.left < size.width || bounds.bottom - bounds.top < size.height) return null;
  for (const y of ys) for (const x of xs) {
    const rect = { left: x - half, right: x + half, top: y - tall, bottom: y + tall };
    if (rect.top < bounds.top || rect.bottom > bounds.bottom || exclusions.some(r => rectsOverlap(rect, r))) continue;
    return { x, y };
  }
  return null;
}
