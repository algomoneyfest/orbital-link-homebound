import { CHAPTERS } from '../src/campaign.js';
import { GameSession, distance } from '../src/engine.js';
import { freshProfile, buyUpgrade, makeChoice } from '../src/progression.js';
import { floorLine } from '../src/navigation.js';

// This is an accelerated deterministic INPUT replay, not a visual or human QA.
// No health, position, objective or enemy-state writes are used by the player.
function pathTo(game, player, target, range = 1.8) {
  if(game.level.flight && game.lineClear(player,target)) return [target];
  const step = .5, key = (x, z) => `${x},${z}`;
  const sx = Math.round(player.x / step), sz = Math.round(player.z / step);
  const frontier = [[sx, sz]], visited = new Map([[key(sx, sz), null]]);
  let found = null;
  for (let cursor = 0; cursor < frontier.length && cursor < 18000; cursor++) {
    const [x, z] = frontier[cursor], pos = { x: x * step, z: z * step };
    const clear=game.lineClear(pos,target) && (!game.level.voyage || [[.25,0],[-.25,0],[0,.25],[0,-.25]].every(([dx,dz])=>game.lineClear({x:pos.x+dx,z:pos.z+dz},target)));
    if (distance(pos, target) < range && clear) { found = [x, z]; break; }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz, id = key(nx, nz);
      if (visited.has(id) || !game.walkable(nx * step, nz * step) || !floorLine(game,pos,{x:nx*step,z:nz*step})) continue;
      visited.set(id, [x, z]); frontier.push([nx, nz]);
    }
  }
  if (!found) return null;
  const path = []; let at = found;
  while (at) { path.push({ x: at[0] * step, z: at[1] * step }); at = visited.get(key(at[0], at[1])); }
  return path.reverse();
}
function selectTarget(game, player) {
  const s = game.state, g = game.goal();
  if (g.metric === 'assembled') return s.props.filter(p => p.type === 'crane' && !s.players.some(other => other.crane === p.id)).sort((a, b) => distance(a, player) - distance(b, player))[0];
  const pads = game.goalTargets().filter(p => p.type === 'sync');
  if (pads.length) return pads[player.id === 'p2' ? 1 : 0] || pads[0];
  if (g.metric === 'delivered') return s.props.filter(p => !p.active && !p.taken && p.type === (player.carry ? 'socket' : 'cell')).sort((a, b) => distance(a, player) - distance(b, player))[0];
  if (g.metric === 'escorted') {
    const cart = s.escort;
    if (cart.stopAt && cart.waypoint >= cart.stopAt.index && !s.activated.includes(cart.stopAt.terminal)) return s.props.find(p => p.id === cart.stopAt.terminal);
    return cart.path[cart.waypoint] || cart;
  }
  return game.goalTargets().sort((a, b) => distance(a, player) - distance(b, player))[0];
}
export function inputFor(game, player, frame, pathState) {
  const s = game.state, partner = s.players.find(p => p.id !== player.id);
  if (player.crane) {
    if (game.goal().metric !== 'assembled') return { interact: frame % 4 === 0 };
    const crane = s.props.find(p => p.id === player.crane), cargo = s.props.find(p => p.id === crane.carryFreight);
    const target = s.props.filter(p => !p.active && (cargo ? p.type === 'freightSocket' && p.colorId === cargo.colorId : p.type === 'freight' && !p.lifted)).sort((a, b) => Math.hypot(a.x - crane.hookX, a.z - crane.hookZ) - Math.hypot(b.x - crane.hookX, b.z - crane.hookZ))[0];
    if (!target) return {};
    const dx = target.x - crane.hookX, dz = target.z - crane.hookZ, d = Math.hypot(dx, dz);
    return { x: d > .7 ? dx / d : 0, z: d > .7 ? dz / d : 0, fire: d < 1.2 && frame % 15 === 0 };
  }
  let target = partner && partner.hp <= 0 ? partner : selectTarget(game, player);
  if (!target) return {};
  if (player.id === 'p2' && !player.carry && target.type !== 'sync' && game.goal().metric !== 'delivered' && partner?.hp > 0 && distance(player, partner) > 6) target = partner;
  const range = target.kind === 'enemy' ? game.level.voyage && !game.level.flight ? 4.5 : 7 : game.goal().metric === 'escorted' ? .6 : 1.7;
  if (frame % 24 === 0 || pathState.target !== target.id || !pathState.path) {
    pathState.path = pathTo(game, player, target, range); pathState.target = target.id; pathState.failed = !pathState.path;
  }
  while (pathState.path?.length && distance(player, pathState.path[0]) < .27) pathState.path.shift();
  let next = pathState.path?.[0] || player;
  const warning = s.warnings.find(w => distance(w, player) < w.radius + .6);
  if (warning) {
    const directions = [[1,0],[-1,0],[0,1],[0,-1]].map(([x,z]) => ({x:player.x + x * 3.5,z:player.z + z * 3.5})).filter(p => game.walkable(p.x,p.z)).sort((a,b)=>distance(b,warning)-distance(a,warning));
    if (directions[0]) next = directions[0];
  }
  const d = distance(next, player), input = { x: d > .2 ? (next.x - player.x) / d : 0, z: d > .2 ? (next.z - player.z) / d : 0, autoAim: true };
  const nearbyThreats = s.enemies.filter(e => !e.dead && distance(e,player) < 16 && game.lineClear(player,e));
  input.fire = nearbyThreats.length > 0 && player.heat < 87;
  if(game.level.requiresAmmo) input.reload=player.magazines[player.weapon]===0;
  const nearby = game.nearestInteraction(player);
  input.interact = frame % 24 > 1 && Boolean(nearby && (nearby.id === target.id || nearby.kind === 'player' || (player.turret && game.goal().metric !== 'defeated')));
  input.shield = player.shieldEnergy > 25 && (s.bullets.some(b => b.hostile && distance(b,player) < 3.5) || (!!partner && partner.hp <= 0));
  input.dash = !!warning && player.dashCooldown <= 0;
  input.nova = player.nova > 0 && frame % 15 === 0 && nearbyThreats.filter(e=>distance(e,player)<10 && !game.shielded(e)).length >= 3;
  if (game.goal().metric === 'escorted' && s.escort && distance(player,s.escort)>4.5 && distance(target,s.escort)>5) {
    const back = pathTo(game,player,s.escort,3); if(back?.length>1){const p=back[1],n=distance(p,player); input.x=(p.x-player.x)/n;input.z=(p.z-player.z)/n;}
  }
  return input;
}
export function replay(mode = 'solo', { hz = 60, upgrades = true, starRoute = 'reef' } = {}) {
  if (![30, 60, 120].includes(hz)) throw new Error('Use a supported simulation refresh rate: 30, 60 or 120 Hz');
  if (!['reef','crystal','cloud'].includes(starRoute)) throw new Error('Choose an actual star route');
  let profile = freshProfile(); const results = [];
  for (let chapter = 0; chapter < CHAPTERS.length; chapter++) {
    profile.chapter = chapter;
    const game = new GameSession({ profile, mode }); const paths = [{},{}]; let frame = 0;
    const goalsReached = [];
    for (; frame < hz * 600 && game.state.phase === 'playing'; frame++) {
      // Keep control holds at the same real-time cadence while changing dt.
      game.tick(1/hz, game.state.players.map((p,i) => inputFor(game,p,Math.floor(frame * 60 / hz),paths[i])));
      for (const player of game.state.players) {
        if (![player.x, player.z, player.hp, player.heat, player.shieldEnergy].every(Number.isFinite) || player.hp < 0 || player.hp > player.maxHp || player.heat < 0 || player.heat > 100 || player.shieldEnergy < 0 || player.shieldEnergy > 100 || !game.walkable(player.x, player.z)) throw new Error(`${game.level.id}/${player.id}: invalid player state at ${hz} Hz`);
      }
      for (const event of game.state.events) if (event.type === 'objective-complete') goalsReached.push(event.id);
    }
    const result = { chapter: chapter+1, id: game.level.id, mode, phase: game.state.phase, seconds: Math.round(game.state.time), goal: game.goal().id, progress: game.goalProgress(), required: game.goal().target, hp: game.state.players.map(p=>Math.ceil(p.hp)), position: game.state.players.map(p=>({x:+p.x.toFixed(2),z:+p.z.toFixed(2)})), defeated: game.state.defeated.length, rescued: game.state.rescued.length, goalsReached, routeFailed: paths.map(p=>p.failed), escort: game.state.escort ? {waypoint:game.state.escort.waypoint,x:game.state.escort.x,z:game.state.escort.z,hp:game.state.escort.hp}:null };
    result.simulationHz = hz; results.push(result); console.log(JSON.stringify(result));
    if (game.state.phase !== 'complete') break;
    game.finishChapter(); profile = game.profile;
    if (game.level.decision) makeChoice(profile,game.level.decision,game.level.decision==='destination'?'home':game.level.decision==='legacy'?'shield':game.level.decision==='starRoute'?starRoute:'ori');
    if (upgrades) for (const upgrade of ['hull','damage','cooling','rescue']) buyUpgrade(profile,upgrade);
  }
  return results;
}
if (process.argv[1]?.endsWith('replay-campaign.mjs')) {
  const modes = process.argv.includes('--coop') ? ['coop'] : ['solo'];
  let failed = false;
  for(const mode of modes){const results=replay(mode); if(results.length !== CHAPTERS.length || results.some(r=>r.phase!=='complete')) failed = true;}
  process.exitCode = failed ? 1 : 0;
}
