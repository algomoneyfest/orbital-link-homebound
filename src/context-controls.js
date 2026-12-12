// One action contract for briefings, keyboard hints and both touch panels.
// Meanings can change (Shield -> Brake) without changing a saved key binding.
export function supplementaryGuide(primary, guide) {
  const normalize = text => String(text || '').replace(/\s+/g, ' ').trim();
  return normalize(primary) === normalize(guide) ? '' : String(guide || '');
}

export function contextActions(level = {}, player = {}) {
  if (player.crane) return [{ id: 'fire', meaning: 'craneGrab' }, { id: 'interact', meaning: 'craneLeave' }];
  if (level.playMode) return [{ id: 'shield', meaning: 'brake' }, { id: 'dash', meaning: 'boost' }, { id: 'interact', meaning: 'interact' }];
  if (level.noCombat) return [{ id: 'interact', meaning: 'interact' }];
  return ['fire', 'shield', 'dash', 'interact', 'nova', 'changeWeapon', ...(level.requiresAmmo ? ['reload'] : [])].filter(id=>!(level.flight && player.id==='p2' && id==='dash')).map(id => ({ id, meaning: level.flight && id === 'dash' ? 'boost' : id }));
}

export function checkpointWaiting(state) {
  const next = state.props.filter(p => p.type === 'checkpoint' && !p.active).sort((a, b) => a.order - b.order)[0];
  const alive = state.players.filter(p => p.hp > 0);
  if (!next || alive.length < 2) return null;
  const close = player => Math.hypot(player.x - next.x, player.z - next.z) < 3.4;
  if (!alive.some(close) || alive.every(close)) return null;
  return { checkpoint: next.id, order: next.order, names: alive.filter(p => !close(p)).map(p => p.name) };
}
