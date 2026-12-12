// Original, lightweight planet scenery. All landmarks stay outside the paths;
// these decorative objects never introduce invisible gameplay collisions.
export const ROUTE_PALETTES = {
  luma: [0x092f40, 0xbaffed, 0x479de8],
  prisma: [0x251b49, 0xffd5f3, 0x74c7f8],
  vela: [0x6c95ac, 0xffefd5, 0xb0d8f1],
};

export function routeScenery(level) {
  if (!ROUTE_PALETTES[level?.route]) return [];
  const result = [];
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
    const item = { x: side * (29 + i % 2 * 6), z: 23 - i * 9, y: -1.4,
      width: 5 + i % 3 * 2, rotation: i * .73, kind: level.route === 'prisma' ? 'crystals' : level.route === 'luma' ? 'reef' : 'cloud' };
    if (level.areas.every(area => Math.abs(item.x-area.x) > area.w/2+item.width/2+1 || Math.abs(item.z-area.z) > area.d/2+item.width/2+1)) result.push(item);
  }
  return result;
}
