// Local guidance only: the player still moves, fights and interacts normally.
// The path follows walkable floor instead of pointing through walls or void.
const caches = new WeakMap();
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function navigationTargets(game, player) {
  const fallen = game.state.players.filter(other => other.id !== player.id && other.hp <= 0);
  if (player.hp > 0 && fallen.length) return fallen;
  if (game.goal().metric === 'assembled') {
    const crane = game.state.props.find(p => p.id === player.crane);
    if (!crane) return game.state.props.filter(p => p.type === 'crane' && !game.state.players.some(other => other.crane === p.id));
    const carried = game.state.props.find(p => p.id === crane.carryFreight);
    return game.state.props.filter(p => !p.active && (carried ? p.type === 'freightSocket' && p.colorId === carried.colorId : p.type === 'freight' && !p.lifted));
  }
  if (game.level.id === 'salvage' && game.goal().id === 'turret' && !game.state.activated.includes('dock-turret') && !game.state.players.some(p => p.turret)) {
    return game.state.props.filter(p => p.id === 'dock-turret');
  }
  const targets = game.goalTargets();
  if (game.goal().metric !== 'delivered') return targets;
  const personalTargets = targets.filter(target => target.type === (player.carry ? 'socket' : 'cell'));
  // If the other player holds the last battery, keep guiding the team to a socket.
  // Empty hands must not make the shared route vanish during a cooperative delivery.
  return personalTargets.length ? personalTargets : targets.filter(target => target.type === 'socket');
}
function rectangleInterval(a, b, bounds) {
  let start = 0, end = 1;
  for (const [axis, low, high] of [['x', bounds.minX, bounds.maxX], ['z', bounds.minZ, bounds.maxZ]]) {
    const delta = b[axis] - a[axis];
    if (Math.abs(delta) < 1e-12) {
      if (a[axis] < low || a[axis] > high) return null;
      continue;
    }
    const first = (low - a[axis]) / delta, last = (high - a[axis]) / delta;
    start = Math.max(start, Math.min(first, last));
    end = Math.min(end, Math.max(first, last));
    if (start > end) return null;
  }
  return [start, end];
}
export function floorLine(game, a, b, radius = .42) {
  // Exact intervals prevent short gaps and clipped corners from disappearing
  // between samples. Match GameSession.walkable's inset floors / expanded props.
  // Do not shrink the floor a second time: normal movement can legitimately
  // stop arbitrarily close to its edge. Such positions still need a way back.
  if (!game.walkable(a.x, a.z, radius) || !game.walkable(b.x, b.z, radius)) return false;
  const floors = game.level.areas.map(area => rectangleInterval(a, b, {
    minX: area.x - area.w / 2 + radius,
    maxX: area.x + area.w / 2 - radius,
    minZ: area.z - area.d / 2 + radius,
    maxZ: area.z + area.d / 2 - radius,
  })).filter(Boolean).sort((left, right) => left[0] - right[0]);
  let covered = 0;
  for (const [start, end] of floors) {
    if (end <= covered) continue;
    // Floors are open rectangles in the collision rules. Merely touching at a
    // single boundary does not create a passage through which the body can fit.
    if (start > covered || (covered > 0 && start === covered)) return false;
    covered = Math.max(covered, end);
    if (covered >= 1) break;
  }
  if (covered < 1) return false;
  return !(game.level.obstacles || []).some(obstacle => {
    const bounds = {
      minX: obstacle.x - obstacle.w / 2 - radius,
      maxX: obstacle.x + obstacle.w / 2 + radius,
      minZ: obstacle.z - obstacle.d / 2 - radius,
      maxZ: obstacle.z + obstacle.d / 2 + radius,
    };
    const interval = rectangleInterval(a, b, bounds);
    if (!interval) return false;
    const t = (interval[0] + interval[1]) / 2;
    const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
    // A tangent on an obstacle's boundary is allowed by collision; entering
    // its interior is not. Sampling the clipped interval cannot skip a corner.
    return x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;
  });
}
export function findRescueRoute(game, player, targets = navigationTargets(game, player)) {
  // New ship interiors should guide a child along a generous corridor, not a
  // mathematically legal line only centimetres away from a wall. Keep the
  // original body-width fallback for narrow passages or a player at an edge.
  if (game.level.voyage && !game.level.flight && game.walkable(player.x,player.z,.85)) {
    const spacious=routeWithClearance(game,player,targets,.85);
    if (spacious.points.length) return spacious;
  }
  return routeWithClearance(game,player,targets,.42);
}
function routeWithClearance(game,player,targets,clearance) {
  if (!targets.length || player.turret) return { target: targets[0] || null, points: [] };
  if(game.level.flight) {
    const target=[...targets].filter(t=>floorLine(game,player,t)).sort((a,b)=>distance(a,player)-distance(b,player))[0];
    if(target) {
      const length=distance(player,target), count=Math.min(24,Math.ceil(length/1.8));
      return {target,points:Array.from({length:count},(_,i)=>({x:player.x+(target.x-player.x)*(i+1)/count,z:player.z+(target.z-player.z)*(i+1)/count}))};
    }
  }
  const step = .5, key = (x, z) => `${x},${z}`;
  const reached = point => targets.find(target => distance(point, target) < (target.kind === 'enemy' ? 6.5 : 2) && game.lineClear(point, target));
  const queue = [{ x: 0, z: 0, parent: -1 }], seen = new Set(['0,0']);
  let found = -1, target;
  for (let index = 0; index < queue.length && index < 18000; index++) {
    const at = queue[index], point = { x: player.x + at.x * step, z: player.z + at.z * step };
    target = reached(point); if (target) { found = index; break; }
    for (const [dx, dz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
      const x = at.x + dx, z = at.z + dz, id = key(x, z);
      if (seen.has(id)) continue;
      const next = { x: player.x + x * step, z: player.z + z * step };
      // Two valid grid points can sit on different sides of a collision seam.
      // Validate the whole edge before admitting it to the route, including
      // adjacent points that the smoothing pass cannot shorten any further.
      if (!game.walkable(next.x, next.z,clearance) || !floorLine(game, point, next,clearance)) continue;
      seen.add(id); queue.push({ x, z, parent: index });
    }
  }
  if (found < 0) return { target: [...targets].sort((a, b) => distance(a, player) - distance(b, player))[0], points: [] };
  const path = [];
  for (let index = found; index >= 0; index = queue[index].parent) path.push({ x: player.x + queue[index].x * step, z: player.z + queue[index].z * step });
  path.reverse();
  const points = [];
  for (let start = 0; start < path.length - 1;) {
    let end = path.length - 1;
    // Movement resolves X then Z in steps up to .25 units. A diagonal shortcut
    // needs that extra clearance; tight turns keep the valid axis-aligned legs.
    while (end > start + 1 && !floorLine(game, path[start], path[end], Math.max(clearance,.68))) end--;
    const a = path[start], b = path[end], length = distance(a, b), steps = Math.max(1, Math.ceil(length / 1.1));
    for (let i = 1; i <= steps && points.length < 24; i++) points.push({ x: a.x + (b.x - a.x) * i / steps, z: a.z + (b.z - a.z) * i / steps });
    if (points.length >= 24) break; start = end;
  }
  return { target, points };
}
export function navigationGuide(game, player, now) {
  const targets = navigationTargets(game, player), signature = `${player.id}/${player.carry}/${player.turret}/${targets.map(t => t.id).join(',')}`;
  let cache = caches.get(game);
  if (!cache || cache.signature !== signature || now - cache.time > 750 || distance(cache.origin, player) > 3) {
    cache = { ...findRescueRoute(game, player, targets), signature, origin: { x: player.x, z: player.z }, time: now }; caches.set(game, cache);
  }
  return cache;
}
