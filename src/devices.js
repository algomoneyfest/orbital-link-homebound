// Spatial challenges use the same movement + Interact verbs as the adventure.
// No separate mouse minigame, memorised code or sub-second timing requirement.
const near = (a, b, radius) => Math.hypot(a.x - b.x, a.z - b.z) < radius;
export function rotateRelay(target) {
  if (target.active || target.type !== 'relay') return false;
  target.dial = ((target.dial || 0) + 1) % 4;
  target.active = target.dial === target.targetDial;
  return target.active;
}
export function updateSyncPads(state, dt, activate) {
  const groups = new Map();
  for (const p of state.props.filter(p => p.type === 'sync')) {
    if (!groups.has(p.group)) groups.set(p.group, []); groups.get(p.group).push(p);
  }
  for (const pads of groups.values()) {
    if (pads.every(p => p.active)) continue;
    const living = state.players.filter(p => p.hp > 0);
    const inputs = pads.map(p => (p.heldBy || []).filter(id => living.some(player => player.id === id && near(player, p, 2.6))));
    // ORI fills the other console in solo, or while a partner is down.
    const occupied = living.length < 2 ? inputs.some(ids => ids.length) : inputs.length === 2 && inputs[0].some(id => inputs[1].some(other => other !== id));
    const progress = Math.min(1, Math.max(0, Math.min(...pads.map(p => p.progress || 0)) + dt * (occupied ? 1 / 2.2 : -.35)));
    for (const pad of pads) { pad.progress = progress; pad.assisted = occupied && living.length < 2; if (progress >= 1 && !pad.active) { pad.active = true; activate(pad); } }
  }
}
export function laserPhase(laser, seconds) {
  const period = Math.max(5, laser.period || 7), active = Math.min(2.5, laser.activeSeconds || 2), warning = 1.6;
  const phase = ((seconds + (laser.offset || 0)) % period + period) % period;
  return phase < warning ? 'warning' : phase < warning + active ? 'active' : 'safe';
}
export function insideLaser(player, laser) {
  return Math.abs(player.x - laser.x) < laser.w / 2 + .2 && Math.abs(player.z - laser.z) < laser.d / 2 + .2;
}

