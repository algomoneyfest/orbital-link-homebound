const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function travelMotion(player, input, dt, mode, speed) {
  if (!['drift', 'courier'].includes(mode)) return { dx: input.x * speed * dt, dz: input.z * speed * dt };
  const throttle = (mode === 'courier' ? 8.2 : 6) * (input.boost ? 1.6 : 1), response = input.brake ? 14 : mode === 'courier' ? 3.8 : 1.8;
  const factor = 1 - Math.exp(-response * dt);
  const oldX = player.vx || 0, oldZ = player.vz || 0;
  const targetX = input.brake ? 0 : input.x * throttle, targetZ = input.brake ? 0 : input.z * throttle;
  player.vx = oldX + (targetX - oldX) * factor;
  player.vz = oldZ + (targetZ - oldZ) * factor;
  player.speed = Math.hypot(player.vx, player.vz);
  // Integrate the same exponential used for velocity over the whole frame.
  // Multiplying only the final velocity by dt changed travel/braking distance
  // on a 30 Hz phone versus a 120 Hz display.
  return { dx: targetX * dt + (oldX - targetX) * factor / response, dz: targetZ * dt + (oldZ - targetZ) * factor / response };
}

export function visitCheckpoints(state, emit) {
  const pads = state.props.filter(p => p.type === 'checkpoint').sort((a, b) => a.order - b.order);
  const next = pads.find(p => !p.active); if (!next) return;
  const living = state.players.filter(p => p.hp > 0);
  // A checkpoint belongs to the team, not only the first player to cross it.
  if (!living.length || !living.every(p => distance(p, next) < 3.4)) return;
  next.active = true; state.visited.push(next.id); emit('checkpoint', next);
}

export function craneControl(state, player, input, dt, emit) {
  const crane = state.props.find(p => p.type === 'crane' && p.id === player.crane);
  if (!crane) { player.crane = null; return false; }
  const zone = crane.workspace;
  const x = clamp(Number(input.x) || 0, -1, 1), z = clamp(Number(input.z) || 0, -1, 1), magnitude = Math.max(1, Math.hypot(x, z));
  crane.hookX = clamp(crane.hookX + x / magnitude * dt * 5, zone.x - zone.w / 2, zone.x + zone.w / 2);
  crane.hookZ = clamp(crane.hookZ + z / magnitude * dt * 5, zone.z - zone.d / 2, zone.z + zone.d / 2);
  player.speed = 0; player.shielding = false;
  const carried = state.props.find(p => p.type === 'freight' && p.id === crane.carryFreight);
  if (carried) { carried.x = crane.hookX; carried.z = crane.hookZ; carried.lifted = true; }
  if (input.fire && !player.craneFireHeld) {
    if (carried) {
      const socket = state.props.find(p => p.type === 'freightSocket' && !p.active && distance(p, carried) < 1.9 && p.colorId === carried.colorId);
      if (socket) { socket.active = true; carried.active = true; carried.x = socket.x; carried.z = socket.z; state.assembled.push(socket.id); emit('repair', socket); }
      carried.lifted = false; crane.carryFreight = null;
      if (!socket) emit('crane-dropped', carried);
    } else {
      const freight = state.props.filter(p => p.type === 'freight' && !p.active && !p.lifted && distance(p, { x: crane.hookX, z: crane.hookZ }) < 1.9).sort((a, b) => distance(a, { x: crane.hookX, z: crane.hookZ }) - distance(b, { x: crane.hookX, z: crane.hookZ }))[0];
      if (freight) { crane.carryFreight = freight.id; freight.lifted = true; emit('crane-grabbed', freight); } else emit('crane-empty', player);
    }
  }
  player.craneFireHeld = Boolean(input.fire);
  if (input.interact && !player.interactionHeld) {
    const heldNow = state.props.find(p => p.id === crane.carryFreight);
    if (heldNow && !heldNow.active) heldNow.lifted = false;
    crane.carryFreight = null; player.crane = null; emit('crane-leave', player);
  }
  player.interactionHeld = Boolean(input.interact);
  return true;
}
