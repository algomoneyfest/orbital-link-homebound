// Match the usable scan envelope to the ship, not the astronaut's arm reach.
// Ground consoles and people keep their existing interaction distances.
export const interactionRadius = (level, prop) => level?.flight && prop?.type === 'beacon' ? level.bigShip ? 7 : 5 : 2.6;

export function beaconScanState(game, selectedId) {
  const beacons = game.state.props.filter(prop => prop.type === 'beacon');
  const completed = beacons.filter(prop => prop.active).length;
  const player = game.state.players[0];
  const nearby = game.nearestInteraction(player);
  const target = nearby?.type === 'beacon' ? nearby : beacons.find(prop => prop.id === selectedId) || beacons.find(prop => !prop.active);
  const ready = Boolean(target && !target.active && nearby?.id === target.id);
  return { completed, total: beacons.length, target, ready, percent: Math.floor((target?.progress || 0) * 100), distance: target ? Math.round(Math.hypot(player.x - target.x, player.z - target.z)) : 0 };
}
import { placeWaypoint, aimClearance } from './hud-layout.js';


// Keep the callout attached to an on-screen beacon, without covering the
// steering/scan buttons, route panel or first-person aiming zone.
export function beaconPromptPosition(point, size, viewport, exclusions, firstPerson = false) {
  const { width, height } = viewport;
  if (!point.visible || point.x < 0 || point.x > width || point.y < 0 || point.y > height) return null;
  return placeWaypoint({ x: point.x, y: point.y - size.height / 2 - 18 }, size,
    { left: 8, right: width - 8, top: 8, bottom: height - 8 },
    [...exclusions, ...(firstPerson ? [aimClearance(width, height)] : [])]);
}
