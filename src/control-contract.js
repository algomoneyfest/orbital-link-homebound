const booleans = ['fire', 'shield', 'dash', 'interact', 'nova', 'changeWeapon', 'reload', 'autoAim'];
const controlKeys = ['x', 'z', ...booleans];
export const controlSchema = { type: 'object', properties: Object.fromEntries([['x', { type: 'number', minimum: -1, maximum: 1 }], ['z', { type: 'number', minimum: -1, maximum: 1 }], ...booleans.map(k => [k, { type: 'boolean' }])]), additionalProperties: false };
export function validateControlHold(input, team = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid control values');
  const allowed = team ? ['milliseconds', 'players', 'pauseAfter'] : ['milliseconds', 'player', 'pauseAfter', ...controlKeys];
  if (Object.keys(input).some(k => !allowed.includes(k)) || !Number.isInteger(input.milliseconds) || input.milliseconds < 50 || input.milliseconds > 2000 || input.pauseAfter !== undefined && typeof input.pauseAfter !== 'boolean') throw new Error('Invalid control values');
  if (!team && input.player !== undefined && ![1, 2].includes(input.player)) throw new Error('Invalid player');
  if (team && (!Array.isArray(input.players) || input.players.length !== 2)) throw new Error('Provide the two players’ controls');
  const controls = team ? input.players : [Object.fromEntries(Object.entries(input).filter(([k]) => controlKeys.includes(k)))];
  for (const value of controls) if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(k => !controlKeys.includes(k)) || ['x', 'z'].some(k => value[k] !== undefined && (!Number.isFinite(value[k]) || Math.abs(value[k]) > 1)) || booleans.some(k => value[k] !== undefined && typeof value[k] !== 'boolean')) throw new Error('Invalid control values');
  return controls.map(value => ({ ...value, autoAim: value.autoAim !== false }));
}
