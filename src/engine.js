import { CHAPTERS, WEAPONS } from './campaign.js';
import { bridgeContacts } from './bridge-command.js';
import { freshProfile, validateProfile, finite, clamp } from './progression.js';
import { ENCOUNTERS } from './encounters.js';
import { contextualGoal, encounterMessage, escortHasCompany } from './guidance.js';
import { roleFor, awardMission } from './rpg.js';
import { rotateRelay, updateSyncPads, laserPhase, insideLaser } from './devices.js';
import { travelMotion, visitCheckpoints, craneControl } from './playmodes.js';
import { gadgetFor, passiveRepair, dodgeDelay } from './equipment.js';
import { findKeepsake } from './crew-album.js';
import { escortCanBeHit, restoreEscortDeparture } from './escort-safety.js';
import { startingCamera } from './exterior-view.js';
import { stationReady } from './ship-computer.js';
import { interactionRadius } from './beacon-scan.js';
import { MAGAZINES, beginReload, tickReload, restoreMagazines } from './ammunition.js';
import { voyageLevel, shipDamageFactor, shipSpeed, shieldRates, restoreHull, projectileRadius } from './voyage-systems.js';
export const FIRST_LEVEL = CHAPTERS[0];
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clone = value => structuredClone(value);
function segmentHit(ax, az, bx, bz, x, z, radius) {
  const dx = bx - ax, dz = bz - az, denom = dx * dx + dz * dz;
  const t = denom ? clamp(((x - ax) * dx + (z - az) * dz) / denom, 0, 1) : 0;
  return Math.hypot(ax + dx * t - x, az + dz * t - z) <= radius ? t : null;
}
export class GameSession {
  constructor({ mode = 'solo', level, profile = freshProfile(), checkpoint, restoreCompleted = false } = {}) {
    this.profile = validateProfile(profile) || freshProfile();
    this.level = voyageLevel(level || CHAPTERS[this.profile.chapter], this.profile.choices); this.nextId = 1;
    const maxHp = 100 + this.profile.upgrades.hull * 25 + (this.profile.choices.destination === 'home' ? 15 : 0) + (this.level.flight && this.level.bigShip ? 55 : 0);
    this.state = {
      schema: 2, levelId: this.level.id, time: 0, mode: mode === 'coop' ? 'coop' : 'solo', camera: startingCamera(this.level, mode), phase: 'playing', events: [], goalIndex: 0,
      rescued: [], defeated: [], activated: [], delivered: [], repaired: [], caches: [], cleared: [], visited: [], assembled: [], sequence: 0, escorted: 0, exit: 0,
      exteriorViewRevision: 1,
      salvage: 0, shots: 0, hits: 0, damageTaken: 0, meteorClock: 0, warnings: [], combo: 0,
      players: ['p1', ...(mode === 'coop' ? ['p2'] : [])].map((id, i) => ({ id, kind: 'player', name: this.profile.names[i], x: this.level.spawn.x + i * 1.4, z: this.level.spawn.z, angle: 0, hp: maxHp, maxHp, cooldown: 0, dashCooldown: 0, dashTime: 0, invincible: 0, shieldEnergy: 100, shielding: false, speed: 0, nova: this.level.startNova || 0, energy: 0, heat: 0, overheated: false, weapon: this.profile.weapons[0], carry: null, turret: null, interactionHeld: false, novaHeld: false, changeHeld: false, reviveProgress: 0 })),
      enemies: (this.level.enemies || []).map(e => this.makeEnemy(e)),
      civilians: (this.level.civilians || []).map(p => ({ ...p, kind: 'civilian', rescued: false, speed: 0 })),
      props: (this.level.props || []).map(p => ({ ...clone(p), kind: 'prop', active: false, taken: false, progress: 0, dial: p.initialDial || 0 })),
      escort: this.level.escort ? { ...clone(this.level.escort), kind: 'escort', name: this.level.escort.id === 'pip' ? 'Pip' : 'Crew', hp: 160, maxHp: 160, waypoint: 0, arrived: false, departed: false, angle: 0, speed: 0, invincible: 0 } : null,
      bullets: [], pickups: [], encounters: (ENCOUNTERS[this.level.id] || []).map(e => ({ id: e.id, phase: 'waiting', wave: -1, robots: [], pending: [], wavesTotal: e.waves.length })),
      firstAid: this.profile.choices.companion === 'ori' ? 1 : 0, introductionHeard: this.level.id !== 'garden', storyIntroSeen: false,
    };
    for (const [i, p] of this.state.players.entries()) {
      p.role = roleFor(this.profile.roles[i]);
      p.gadget = gadgetFor(this.profile, i); p.lastHurtAt = 0;
      p.travelMode = this.level.flight ? 'flight' : this.level.playMode || 'walk'; p.vx = 0; p.vz = 0; p.crane = null; p.craneFireHeld = false;
      p.magazines = restoreMagazines(); p.reloadTime = 0; p.reloadWeapon = null; p.reloadHeld = false;
      // Restore carried inventory before applying the promised chapter bonus.
      // A checkpoint below replaces this initial state, never granting it twice.
      const bonus = Number(this.profile.choices.destination === 'ship') + Number(this.profile.choices.companion === 'pip');
      p.nova = Math.min(3, Math.max(p.nova, this.profile.novaBank[i]) + bonus);
      p.energy = this.profile.choices.companion === 'pip' ? 35 : 0;
      p.weapon = this.profile.loadout[i];
    }
    if (checkpoint) this.restore(checkpoint, { allowComplete: restoreCompleted });
  }
  makeEnemy(raw) {
    const hp = raw.hp || (raw.type === 'boss' ? raw.final ? 850 : 600 : raw.type === 'heavy' ? 145 : raw.type === 'rock' ? 130 : raw.type === 'charger' ? 72 : raw.type === 'sentry' ? 90 : raw.type === 'mender' ? 58 : raw.type === 'bomber' ? 105 : 76);
    return { ...raw, kind: 'enemy', type: raw.type || 'drone', hp, maxHp: hp, angle: 0, cooldown: 1.2, dead: false, engaged: false, stun: 0, windup: 0, chargeTime: 0, bossPhase: 0, attackCount: 0, aimTime: 0, shotAngle: 0, hitFlash: 0 };
  }
  walkable(x, z, radius = .42) {
    if (!finite(x) || !finite(z)) return false;
    if (!this.level.areas.some(a => x > a.x - a.w / 2 + radius && x < a.x + a.w / 2 - radius && z > a.z - a.d / 2 + radius && z < a.z + a.d / 2 - radius)) return false;
    return !(this.level.obstacles || []).some(o => Math.abs(x - o.x) < o.w / 2 + radius && Math.abs(z - o.z) < o.d / 2 + radius);
  }
  lineClear(a, b) {
    const steps = Math.max(1, Math.ceil(distance(a, b) / .3));
    for (let i = 1; i <= steps; i++) {
      const x = a.x + (b.x - a.x) * i / steps, z = a.z + (b.z - a.z) * i / steps;
      if (this.level.theme === 'interior' && !this.level.areas.some(area => Math.abs(x - area.x) < area.w / 2 && Math.abs(z - area.z) < area.d / 2)) return false;
      if ((this.level.obstacles || []).some(o => Math.abs(x - o.x) < o.w / 2 + .05 && Math.abs(z - o.z) < o.d / 2 + .05)) return false;
    }
    return true;
  }
  move(entity, dx, dz) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .25));
    for (let i = 0; i < steps; i++) {
      if (this.walkable(entity.x + dx / steps, entity.z)) entity.x += dx / steps;
      if (this.walkable(entity.x, entity.z + dz / steps)) entity.z += dz / steps;
    }
  }
  emit(type, entity = this.state.players[0], extra = {}) { this.state.events.push({ type, x: entity.x, z: entity.z, ...(entity.kind === 'player' ? { playerId: entity.id } : {}), ...extra }); }
  goal() {
    const goal = this.level.goals[this.state.goalIndex] || this.level.goals.at(-1);
    const blockade = goal.metric === 'escorted' ? this.activeEscortEncounter() : null;
    const definition = blockade && (ENCOUNTERS[this.level.id] || []).find(e => e.id === blockade.id);
    return contextualGoal(goal, this.state, definition);
  }
  goalProgress(goal = this.goal()) {
    const value = this.state[goal.metric];
    return Array.isArray(value) ? goal.ids ? value.filter(id => goal.ids.includes(id)).length : value.length : Number(value) || 0;
  }
  goalTargets() {
    const g = this.goal(), s = this.state;
    const escortBlock = this.activeEscortEncounter();
    if (g.metric === 'escorted' && escortBlock) return s.enemies.filter(e => !e.dead && escortBlock.robots.includes(e.id));
    if (g.metric === 'rescued') return s.civilians.filter(c => !c.rescued && (!g.ids || g.ids.includes(c.id)));
    if (g.metric === 'visited') return s.props.filter(p => p.type === 'checkpoint' && !p.active).sort((a, b) => a.order - b.order).slice(0, 1);
    if (g.metric === 'assembled') return s.props.filter(p => ['freight', 'freightSocket'].includes(p.type) && !p.active);
    if (g.metric === 'defeated') {
      const targets = s.enemies.filter(e => !e.dead && (!g.ids || g.ids.includes(e.id)));
      const guardians = targets.flatMap(e => e.phaseGuards || []).filter(id => s.enemies.some(e => e.id === id && !e.dead));
      return guardians.length ? s.enemies.filter(e => guardians.includes(e.id) && !e.dead) : targets;
    }
    if (g.metric === 'escorted') {
      const stop = s.escort?.stopAt;
      if (stop && s.escort.waypoint >= stop.index && !s.activated.includes(stop.terminal)) return s.props.filter(p => p.id === stop.terminal);
      return s.escort ? [s.escort] : [];
    }
    if (g.metric === 'exit') return s.props.filter(p => p.type === 'exit');
    if (g.metric === 'sequence') return s.props.filter(p => p.type === 'sequence' && p.order === s.sequence + 1);
    if (g.metric === 'delivered') return s.props.filter(p => ['cell', 'socket'].includes(p.type) && !p.taken && !p.active);
    return s.props.filter(p => !p.active && (!g.ids || g.ids.includes(p.id)) && (g.metric !== 'repaired' || p.type === 'leak') && (g.metric !== 'caches' || p.type === 'cache'));
  }
  rescueThreat(person) { return this.state.enemies.find(e => !e.dead && e.type !== 'rock' && distance(e, person) < 4.4 && this.lineClear(e, person)); }
  nearestInteraction(player) {
    const s = this.state;
    if (player.crane) return { id: player.crane, kind: 'prop', type: 'leave-crane', x: player.x, z: player.z };
    if (player.turret) return { id: player.turret, kind: 'prop', type: 'leave-turret', x: player.x, z: player.z };
    const downed = s.players.find(p => p.id !== player.id && p.hp <= 0 && distance(p, player) < 2.8); if (downed) return downed;
    const contact = bridgeContacts(this.level).filter(c => distance(c,player)<1.9 && this.lineClear(player,c)).sort((a,b)=>distance(a,player)-distance(b,player))[0];
    if (contact) return contact;
    const people = s.civilians.filter(c => !c.rescued && distance(c, player) < 2.7 && this.lineClear(player, c)).sort((a, b) => distance(a, player) - distance(b, player));
    if (people.length && (this.level.id !== 'boarding' || s.sequence === 3)) return people[0];
    const props = s.props.filter(p => !p.active && !p.taken && !['freight', 'freightSocket', 'checkpoint'].includes(p.type) && distance(p, player) < interactionRadius(this.level, p) && this.lineClear(player, p) && (p.type !== 'cell' || !player.carry) && (p.type !== 'socket' || player.carry) && (p.type !== 'turret' || !s.players.some(other => other.turret === p.id)) && (p.type !== 'crane' || !s.players.some(other => other.crane === p.id)));
    // A locked exit must not steal Repair/Pick up simply because it is nearer.
    // Reviving and rescuing retain their higher priority above this selection.
    const goal = this.goal(), goalIds = new Set(this.goalTargets().map(target => target.id));
    const priority = prop => prop.type === 'exit' && goal.metric !== 'exit' ? 2 : goalIds.has(prop.id) ? 0 : 1;
    props.sort((a, b) => priority(a) - priority(b) || distance(a, player) - distance(b, player));
    if (props.length && priority(props[0]) < 2) return props[0];
    if (s.escort && s.escort.hp < s.escort.maxHp && distance(s.escort, player) < 2.8) return s.escort;
    const occupied = s.props.find(p => p.type === 'turret' && distance(p, player) < 2.6 && this.lineClear(player, p) && s.players.some(other => other.id !== player.id && other.turret === p.id));
    if (occupied) return { ...occupied, type: 'busy-turret' };
    return props[0] || null;
  }
  interact(player, target, dt, fresh) {
    const s = this.state;
    if (!target) { if (fresh) this.emit('interact-empty', player); return; }
    if (target.kind === 'crew') { if (fresh) this.emit('crew-call',target,{speaker:target.speaker}); return; }
    if (target.kind === 'player') {
      target.reviveProgress += dt * (player.role === 'engineer' ? 1.25 : 1); if (target.reviveProgress >= 2) { target.hp = Math.ceil(target.maxHp * .45); target.reviveProgress = 0; target.invincible = 2; this.emit('revive', target); }
      return;
    }
    if (target.kind === 'escort') { target.hp = Math.min(target.maxHp, target.hp + dt * (this.profile.choices.legacy === 'shield' ? 32 : 23)); return; }
    if (target.kind === 'civilian' && fresh) {
      if (this.rescueThreat(target)) { this.emit('rescue-threat', target); return; }
      target.rescued = true; s.rescued.push(target.id); this.emit('rescue', target, { name: target.name });
      const heal = 12 + this.profile.upgrades.rescue * 12 + (this.profile.choices.destination === 'planet' ? 12 : 0);
      for (const p of s.players) if (p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + heal);
      this.addEnergy(player, 30); return;
    }
    if (target.kind !== 'prop') return;
    if (!stationReady(s,target)) { if (fresh) this.emit('system-locked',target); return; }
    if (target.type === 'captainChair') { if (fresh) { player.x=target.x; player.z=target.z-.45; player.angle=0; this.emit('captain-chair',target); } return; }
    if (target.type === 'sync') { (target.heldBy ||= []).push(player.id); return; }
    if (target.type === 'relay') { if (fresh) { if (rotateRelay(target)) { s.activated.push(target.id); this.emit('repair', target); } else this.emit('relay-turn', target); } return; }
    if (target.type === 'beacon') {
      if (this.rescueThreat(target)) { if (fresh) this.emit('beacon-threat', target); return; }
      target.progress = Math.min(1, (target.progress || 0) + dt / 2.5);
      if (target.progress >= 1) { target.active = true; s.activated.push(target.id); this.emit('repair', target); }
      return;
    }
    if (['leak', 'generator'].includes(target.type)) {
      target.progress = Math.min(1, target.progress + dt * (player.role === 'engineer' ? 1.25 : 1) / (s.mode === 'coop' ? 2.2 : 1.7));
      if (target.progress >= 1) { target.active = true; s[target.type === 'leak' ? 'repaired' : 'activated'].push(target.id); this.emit('repair', target); }
      return;
    }
    if (!fresh) return;
    if (target.type === 'crane') { if (!s.players.some(other => other.crane === target.id)) { player.crane = target.id; player.craneFireHeld = false; this.emit('crane-enter', player); } return; }
    if (target.type === 'busy-turret') { this.emit('turret-busy', target); return; }
    if (target.type === 'cell') { target.taken = true; player.carry = target.id; this.emit('pickup', target); }
    else if (target.type === 'socket' && player.carry) { target.active = true; s.delivered.push(target.id); s.activated.push(target.id); player.carry = null; this.emit('repair', target); }
    else if (target.type === 'terminal') { target.active = true; s.activated.push(target.id); this.emit('repair', target); if (target.id === 'garden-power' && !s.introductionHeard) this.emit('first-contact', target); }
    else if (target.type === 'sequence') {
      if (target.order === s.sequence + 1) { target.active = true; s.sequence++; this.emit('repair', target); }
      else this.emit('sequence-hint', target, { next: s.sequence + 1 });
    } else if (target.type === 'cache') { target.active = true; s.caches.push(target.id); s.salvage += target.quest ? 8 : 18; this.emit('pickup', target); if (findKeepsake(this.profile, target.id)) this.emit('keepsake', target, { id: target.id }); }
    else if (target.type === 'turret') {
      if (s.players.some(other => other.id !== player.id && other.turret === target.id)) { this.emit('turret-busy', target); return; }
      player.turret = target.id; player.x = target.x; player.z = target.z + .7;
      if (!s.activated.includes(target.id)) s.activated.push(target.id);
      this.emit('turret', target);
    }
    else if (target.type === 'leave-turret') player.turret = null;
    else if (target.type === 'exit') {
      if (this.goal().metric === 'exit') { target.active = true; s.exit = 1; }
      else this.emit('exit-locked', target);
    }
  }
  leaveCaptainChair() {
    if (!this.level.bridge) return 0;
    const chair = this.state.props.find(prop => prop.type === 'captainChair');
    if (!chair) return 0;
    let moved = 0;
    for (const [index, player] of this.state.players.entries()) {
      if (player.hp <= 0 || distance(player, chair) >= 3.2) continue;
      const side = index === 0 ? 1 : -1;
      const candidates = [
        [side * 3.6, -1], [-side * 3.6, -1], [side * 3.6, 1], [0, -3.6],
        [side * 4.5, -2], [-side * 4.5, -2], [0, 3.6],
      ].map(([dx,dz]) => ({x:chair.x+dx,z:chair.z+dz}));
      const spot = candidates.find(point => this.walkable(point.x, point.z) && this.lineClear(player, point) && this.state.players.every(other => other===player || other.hp<=0 || distance(other, point) > 1));
      if (!spot) continue;
      player.x = spot.x; player.z = spot.z; player.angle = 0;
      player.interactionHeld = true;
      moved++;
    }
    return moved;
  }
  orderStation(id) {
    if (!this.level.bridge || this.state.phase !== 'playing') return false;
    const chair=this.state.props.find(p=>p.type==='captainChair');
    const operator=this.state.players.find(p=>p.hp>0 && chair && distance(p,chair)<3.2);
    const station=this.state.props.find(p=>p.id===id && p.station && !p.active);
    if (!operator || !station || !stationReady(this.state,station)) return false;
    this.interact(operator,station,.05,true);
    this.advanceGoals();
    return Boolean(station.active);
  }
  shielded(enemy) { return enemy.shieldedBy?.some(id => !this.state.activated.includes(id)) || enemy.phaseGuards?.some(id => this.state.enemies.some(e => e.id === id && !e.dead)) || false; }
  shoot(entity, hostile = false, offsets = [0], aimAngle = entity.angle) {
    const weapon = WEAPONS.find(w => w.id === entity.weapon) || WEAPONS[0];
    const speed = hostile ? entity.type === 'boss' ? 7 : this.level.flight ? 10 : 6 : entity.turret ? 33 : this.level.flight ? weapon.speed * 1.3 : weapon.speed;
    const spread = hostile ? entity.flagship ? [-.18,0,.18] : offsets : entity.turret || this.level.flight && this.level.bigShip ? [-.035, .035] : weapon.spread;
    for (const offset of spread) {
      const a = aimAngle + offset;
      this.state.bullets.push({ id: `b${this.nextId++}`, kind: 'bullet', x: entity.x - Math.sin(a) * .75, z: entity.z - Math.cos(a) * .75, vx: -Math.sin(a) * speed, vz: -Math.cos(a) * speed, angle: a, life: hostile ? 3.5 : entity.turret ? 1.3 : weapon.range * (this.level.flight ? 2 : 1) / speed, hostile, owner: entity.id, weapon: weapon.id, color: hostile ? 0xff776b : entity.turret ? 0xffcf84 : weapon.color, damage: hostile ? entity.type === 'boss' ? 12 : entity.type === 'sentry' ? 17 : 9 : (entity.turret ? 34 : weapon.damage) * (1 + this.profile.upgrades.damage * .2) * shipDamageFactor(this.level) });
    }
    if (!hostile) { this.state.shots += spread.length; this.emit('shot', entity, { weapon: weapon.id }); }
  }
  addEnergy(player, amount) {
    if (!player) return; player.energy += amount * (player.role === 'scout' ? 1.2 : 1) * (player.gadget === 'capacitor' ? 1.25 : 1);
    if (player.energy >= 100) { player.energy %= 100; if (player.nova < 3) { player.nova++; this.emit('nova-ready', player); } }
  }
  damagePlayer(player, damage) {
    if (this.level.flight) player = this.state.players[0];
    if (player.hp <= 0 || player.invincible > 0) return false;
    const shield = this.state.players.find(p => p.shielding && p.shieldEnergy >= damage && distance(p, player) < (p.role === 'vanguard' ? 4 : 3.2));
    // A held laser/charge contact is one hit, not a fresh bill every frame.
    if (shield) { shield.shieldEnergy = Math.max(0, shield.shieldEnergy - damage * shieldRates(this.level).hitCost); player.invincible = .25; this.emit('shield', player); return false; }
    const actual = damage * (this.profile.choices.legacy === 'shield' ? .75 : 1); player.hp = Math.max(0, player.hp - actual); player.invincible = .6;
    this.state.damageTaken += actual; this.state.combo = 0; this.emit('hurt', player);
    player.lastHurtAt = this.state.time;
    if (player.hp <= 0) { player.shielding = false; player.turret = null; this.emit('downed', player); }
    if (this.level.flight) for (const crew of this.state.players) { crew.hp = player.hp; crew.invincible = player.invincible; }
    return true;
  }
  damageEscort(damage) {
    const escort = this.state.escort;
    if (!escortCanBeHit(escort) || escort.invincible > 0) return false;
    const shield = this.state.players.find(p => p.hp > 0 && p.shielding && distance(p, escort) < (p.role === 'vanguard' ? 4 : 3.2) && p.shieldEnergy >= damage);
    if (shield) { shield.shieldEnergy = Math.max(0, shield.shieldEnergy - damage * 1.7); escort.invincible = .25; this.emit('shield', escort); return false; }
    escort.hp = Math.max(0, escort.hp - damage * .7); escort.invincible = .6; this.emit('hurt', escort);
    return true;
  }
  hitEnemy(enemy, damage, player, weapon = 'pulse') {
    if (enemy.dead) return;
    if (!enemy.engaged) enemy.cooldown = Math.min(enemy.cooldown, .65);
    enemy.engaged = true;
    if (this.shielded(enemy)) { this.emit('armored', enemy); return; }
    enemy.hp = Math.max(0, enemy.hp - damage); enemy.hitFlash = .12; this.emit('hit', enemy); this.state.hits++; this.state.combo++;
    this.addEnergy(player, 4 + (this.state.combo % 5 === 0 ? 8 : 0));
    if (weapon === 'arc') {
      enemy.stun = enemy.type === 'boss' ? .12 : 1.1;
      const other = this.state.enemies.find(e => e.id !== enemy.id && !e.dead && distance(e, enemy) < 3.5 && !this.shielded(e));
      if (other) { other.hp = Math.max(0, other.hp - damage * .65); other.stun = .7; this.emit('arc', other); if (other.hp <= 0) this.defeat(other, player); }
    }
    if (enemy.hp <= 0) this.defeat(enemy, player);
  }
  defeat(enemy, player) {
    if (enemy.dead) return; enemy.dead = true; this.state.defeated.push(enemy.id); this.emit(enemy.type === 'boss' ? 'boss-defeat' : 'defeat', enemy);
    const lootPosition = this.walkable(enemy.x, enemy.z) ? enemy : player || this.state.players[0];
    this.state.pickups.push({ id: `loot${this.nextId++}`, kind: 'pickup', type: this.state.defeated.length % 3 === 0 ? 'health' : 'salvage', x: lootPosition.x, z: lootPosition.z, collected: false });
    this.addEnergy(player, enemy.type === 'boss' ? 45 : 8);
  }
  activeEscortEncounter() {
    return this.state.encounters?.find(e => e.phase === 'active' && (ENCOUNTERS[this.level.id] || []).find(def => def.id === e.id)?.holdEscort);
  }
  updateEncounters(dt) {
    const s = this.state;
    for (const encounter of s.encounters || []) {
      const def = (ENCOUNTERS[this.level.id] || []).find(e => e.id === encounter.id); if (!def || encounter.phase === 'complete') continue;
      if (encounter.phase === 'waiting') {
        const trigger = def.trigger, metric = s[trigger.metric];
        const count = Array.isArray(metric) ? metric.filter(id => !trigger.ids || trigger.ids.includes(id)).length : Number(metric) || 0;
        const ready = trigger.escortWaypoint !== undefined ? s.escort?.waypoint >= trigger.escortWaypoint : count >= trigger.at;
        if (!ready) continue;
        encounter.phase = 'active'; this.emit('encounter', s.players[0], { message: encounterMessage(def, s.mode), label: def.label });
      }
      for (const arrival of encounter.pending) {
        arrival.remaining -= dt;
        if (arrival.remaining <= 0 && !arrival.done) { arrival.done = true; const enemy = this.makeEnemy(arrival.robot); enemy.engaged = true; enemy.cooldown = 1.1; s.enemies.push(enemy); encounter.robots.push(enemy.id); this.emit('arrival', enemy); }
      }
      encounter.pending = encounter.pending.filter(a => !a.done);
      if (encounter.pending.length || encounter.robots.some(id => s.enemies.some(e => e.id === id && !e.dead))) continue;
      encounter.wave++;
      if (encounter.wave >= def.waves.length) {
        encounter.phase = 'complete'; s.cleared.push(encounter.id);
        const recovery = this.profile.upgrades.rescue * 6 + (this.profile.choices.destination === 'planet' ? 15 : 0);
        for (const p of s.players) if (p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + recovery);
        this.emit('encounter-clear', s.players[0], { label: def.label }); continue;
      }
      for (const raw of def.waves[encounter.wave]) {
        if (!this.walkable(raw.x, raw.z)) { this.emit('invalid-arrival', raw, { id: raw.id }); continue; }
        encounter.pending.push({ robot: clone(raw), remaining: 1.8, done: false });
        s.warnings.push({ id: `arrival-${raw.id}`, x: raw.x, z: raw.z, radius: 1.1, remaining: 1.8, duration: 1.8, damage: 0, type: 'arrival' });
      }
    }
  }
  tick(dt, inputs = []) {
    const s = this.state; s.events = []; if (s.phase !== 'playing') return;
    dt = clamp(finite(dt) ? dt : 0, 0, .05); s.time += dt;
    this.updateEncounters(dt);
    for (const prop of s.props) if (prop.type === 'sync') prop.heldBy = [];
    s.players.forEach((p, i) => this.updatePlayer(p, inputs[i] || {}, dt));
    if (this.level.flight) {
      const ship=s.players[0];
      // One hull repairs once per frame. The engineer's repair kit must work
      // too, without two kits doubling healing or undoing the last hit.
      if (s.players.some(crew => crew.gadget === 'patch')) {
        const repair = {...ship, gadget:'patch'};
        const repairing = passiveRepair(repair, s, dt);
        if (repairing) restoreHull(s, this.level, ship, repair.hp - ship.hp);
        for (const crew of s.players) crew.repairing = repairing;
      }
      for(const crew of s.players.slice(1)) { crew.x=ship.x; crew.z=ship.z; crew.hp=ship.hp; }
      if (this.level.bigShip && s.time >= (s.droneReadyAt || 0)) {
        const threat=s.bullets.find(b=>b.hostile && distance(b,ship)<9);
        if(threat) { threat.life=0; s.droneReadyAt=s.time+2.6; this.emit('drone-intercept',threat); }
      }
    }
    updateSyncPads(s, dt, pad => { if (!s.activated.includes(pad.id)) s.activated.push(pad.id); this.emit('repair', pad); });
    visitCheckpoints(s, (type, entity) => this.emit(type, entity));
    this.updateEscort(dt);
    for (const enemy of s.enemies) this.updateEnemy(enemy, dt);
    this.updateBullets(dt); this.updateHazards(dt);
    for (const item of s.pickups) for (const p of s.players) if (p.hp > 0 && !item.collected && distance(item, p) < 1.4) {
      item.collected = true;
      if (item.type === 'health') restoreHull(s, this.level, p, 24); else s.salvage += 5;
      this.emit('pickup', item);
    }
    s.pickups = s.pickups.filter(p => !p.collected);
    if (s.firstAid && s.players.some(p => p.hp < p.maxHp * .3)) { s.firstAid = 0; for (const p of s.players) { p.hp = Math.min(p.maxHp, p.hp + 45); p.invincible = Math.max(p.invincible, 1.5); } this.emit('first-aid'); }
    if (s.players.every(p => p.hp <= 0) || (s.escort && s.escort.hp <= 0)) { s.phase = 'defeat'; return; }
    this.advanceGoals();
  }
  advanceGoals() {
    const s=this.state;
    while (s.goalIndex < this.level.goals.length && this.goalProgress(this.level.goals[s.goalIndex]) >= this.level.goals[s.goalIndex].target) {
      const previous = this.level.goals[s.goalIndex]; s.goalIndex++;
      this.emit('objective-complete', s.players[0], { id: previous.id, next: this.goal()?.id });
    }
    if (s.goalIndex >= this.level.goals.length) { s.phase = 'complete'; this.emit('chapter-complete'); }
  }
  updatePlayer(p, input, dt) {
    const s = this.state; if (p.hp <= 0) return;
    const gunner = this.level.flight && s.mode === 'coop' && p.id === 'p2';
    if (gunner) {
      const ship=s.players[0]; p.x=ship.x; p.z=ship.z;
      const aiming=Math.hypot(input.x || 0,input.z || 0)>.1;
      input={...input, x:0,z:0,dash:false,...(aiming ? {aim:{x:p.x+(input.x||0)*10,z:p.z+(input.z||0)*10}} : {})};
    }
    if (this.level.requiresAmmo) {
      if (tickReload(p,dt)) this.emit('reloaded',p);
      if (input.reload && !p.reloadHeld && beginReload(p)) {
        if(s.time >= (p.oriCoverReadyAt || 0)) { p.invincible=Math.max(p.invincible,.8); p.oriCoverReadyAt=s.time+8; }
        this.emit('reload',p);
      }
      p.reloadHeld=Boolean(input.reload);
    }
    p.repairing = this.level.flight ? false : passiveRepair(p, s, dt);
    p.cooldown = Math.max(0, p.cooldown - dt); p.invincible = Math.max(0, p.invincible - dt); p.dashCooldown = Math.max(0, p.dashCooldown - dt); p.dashTime = Math.max(0, p.dashTime - dt);
    p.heat = Math.max(0, p.heat - dt * (15 + this.profile.upgrades.cooling * 6)); if (p.heat < 35) p.overheated = false;
    if (p.crane && craneControl(s, p, input, dt, (type, entity) => this.emit(type, entity))) return;
    p.shielding = Boolean(input.shield && p.shieldEnergy > 2 && !p.turret && !this.level.playMode && !this.level.noCombat);
    const rates = shieldRates(this.level);
    p.shieldEnergy = clamp(p.shieldEnergy + dt * (p.shielding ? -rates.drain : rates.recovery), 0, 100);
    let mx = clamp(Number(input.x) || 0, -1, 1), mz = clamp(Number(input.z) || 0, -1, 1), m = Math.hypot(mx, mz);
    if (m > 1) { mx /= m; mz /= m; }
    if (input.look && finite(input.look)) p.angle += clamp(input.look, -.5, .5);
    const nearest = s.enemies.filter(e => !e.dead && distance(e, p) < (p.turret || this.level.flight ? 35 : 16) && this.lineClear(p, e)).sort((a, b) => Number(this.shielded(a)) - Number(this.shielded(b)) || distance(a, p) - distance(b, p))[0];
    if (input.aim && finite(input.aim.x) && finite(input.aim.z)) p.angle = Math.atan2(p.x - input.aim.x, p.z - input.aim.z);
    else if (input.fire && nearest && (s.camera !== 'first' || input.autoAim)) p.angle = Math.atan2(p.x - nearest.x, p.z - nearest.z);
    else if (m > .05 && s.camera !== 'first') p.angle = Math.atan2(-mx, -mz);
    if (input.dash && !p.dashHeld && p.dashCooldown <= 0 && !p.turret) {
      p.dashTime = .22; p.dashCooldown = dodgeDelay(this.profile, p); p.invincible = .32;
      const directionLength = Math.hypot(mx, mz);
      p.dashX = directionLength > .05 ? mx / directionLength : -Math.sin(p.angle);
      p.dashZ = directionLength > .05 ? mz / directionLength : -Math.cos(p.angle);
      this.emit('dodge', p);
    }
    p.dashHeld = Boolean(input.dash);
    // A quick touch completes one short burst instead of stopping on release.
    // Swept collision below still prevents passing through walls or ledges.
    if (p.dashTime > 0 && finite(p.dashX) && finite(p.dashZ)) { mx = p.dashX; mz = p.dashZ; m = 1; }
    p.inWater = (this.level.hazards || []).some(h => h.type === 'leak' && !s.repaired.includes(h.linked) && distance(h, p) < h.radius);
    const speed = (p.dashTime > 0 ? 17 : this.level.flight ? shipSpeed(this.level) : 5.4 + (this.profile.choices.legacy === 'engine' ? .7 : 0)) * (p.shielding ? .65 : 1) * (p.carry ? .85 : 1) * (p.inWater ? .72 : 1);
    p.speed = p.turret ? 0 : Math.min(1, m) * speed;
    if (!p.turret) { const motion = travelMotion(p, { x: mx, z: mz, brake: input.shield, boost: p.dashTime > 0 }, dt, this.level.playMode, speed); this.move(p, motion.dx, motion.dz); }
    if (input.changeWeapon && !p.changeHeld && !p.turret && !p.reloadTime && !this.level.playMode && !this.level.noCombat) { const available = this.profile.weapons; p.weapon = available[(available.indexOf(p.weapon) + 1) % available.length]; this.emit('weapon', p, { weapon: p.weapon }); }
    p.changeHeld = Boolean(input.changeWeapon);
    if (this.level.requiresAmmo && input.fire && !p.reloadTime && p.magazines[p.weapon] <= 0 && p.cooldown <= 0) { this.emit('ammo-empty',p); p.cooldown=.8; }
    if (input.fire && p.cooldown <= 0 && !p.overheated && !p.reloadTime && (!this.level.requiresAmmo || p.magazines[p.weapon] > 0) && !this.level.playMode && !this.level.noCombat) {
      const weapon = WEAPONS.find(w => w.id === p.weapon) || WEAPONS[0];
      let aimAngle = p.angle;
      if (s.camera === 'first' && input.aimAssist) {
        // Touch assistance bends the shot slightly toward a visible front
        // target. It must never yank the camera toward a robot behind you.
        const target = s.enemies.filter(e => {
          const angle = Math.atan2(p.x - e.x, p.z - e.z), delta = Math.atan2(Math.sin(angle - p.angle), Math.cos(angle - p.angle));
          return !e.dead && Math.abs(delta) < .42 && distance(e, p) < (p.turret ? 35 : 16) && this.lineClear(p, e);
        }).sort((a, b) => Number(this.shielded(a)) - Number(this.shielded(b)) || distance(a, p) - distance(b, p))[0];
        if (target) aimAngle = Math.atan2(p.x - target.x, p.z - target.z);
      }
      this.shoot(p, false, [0], aimAngle);
      if (this.level.requiresAmmo) p.magazines[p.weapon]--;
      p.cooldown = p.turret ? .14 : weapon.cooldown; p.heat = Math.min(100, p.heat + (p.turret ? 4 : weapon.heat));
      if (p.heat >= 100) { p.overheated = true; this.emit('overheat', p); }
    }
    if (input.interact) this.interact(p, this.nearestInteraction(p), dt, !p.interactionHeld);
    p.interactionHeld = Boolean(input.interact);
    const canNova = !this.level.playMode && !this.level.noCombat;
    if (canNova && input.nova && !p.novaHeld && p.nova <= 0) this.emit('nova-empty', p);
    if (canNova && input.nova && !p.novaHeld && p.nova > 0) {
      p.nova--; p.invincible = .7; this.emit('nova', p);
      if(this.level.flight && this.level.bigShip) s.droneBurstUntil=s.time+2;
      s.hazardSuppressedUntil = s.time + 3;
      for (const e of [...s.enemies]) if (!e.dead && distance(e, p) < 12) this.hitEnemy(e, e.type === 'boss' ? 95 : 150, null, 'arc');
      s.bullets = s.bullets.filter(b => !b.hostile || distance(b, p) > 16);
    }
    p.novaHeld = Boolean(input.nova);
  }
  updateEscort(dt) {
    const s = this.state, e = s.escort; if (!e || e.arrived || e.hp <= 0) return;
    e.invincible = Math.max(0, e.invincible - dt); e.speed = 0;
    if (this.activeEscortEncounter()) return;
    if ((e.requires || []).some(id => !s.activated.includes(id))) return;
    if ((e.rescueRequired || []).some(id => !s.rescued.includes(id))) return;
    if (e.stopAt && e.waypoint >= e.stopAt.index && !s.activated.includes(e.stopAt.terminal)) return;
    if (!escortHasCompany(s)) return;
    const point = e.path[e.waypoint]; if (!point) { e.arrived = true; s.escorted = 1; this.emit('escort-arrived', e); return; }
    const d = distance(e, point); if (d < .4) { e.waypoint++; return; }
    const before = { x: e.x, z: e.z };
    e.angle = Math.atan2(e.x - point.x, e.z - point.z); e.speed = 2.3; this.move(e, (point.x - e.x) / d * dt * e.speed, (point.z - e.z) / d * dt * e.speed);
    if (!e.departed && distance(before, e) > 0) { e.departed = true; this.emit('escort-departure', e); }
  }
  updateEnemy(enemy, dt) {
    if (this.level.id === 'garden' && !this.state.activated.includes('garden-power')) return;
    const s = this.state; if (enemy.dead || enemy.type === 'rock') return;
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    enemy.stun = Math.max(0, enemy.stun - dt); if (enemy.stun > 0) return;
    const candidates = s.players.filter(p => p.hp > 0); if (escortCanBeHit(s.escort)) candidates.push(s.escort);
    const target = candidates.sort((a, b) => distance(a, enemy) - distance(b, enemy))[0]; if (!target) return;
    const d = distance(target, enemy);
    if (!enemy.engaged && d < (this.level.flight ? 32 : enemy.type === 'boss' ? 14 : enemy.type === 'sentry' ? 13 : 10.5) && this.lineClear(enemy, target)) { enemy.engaged = true; enemy.cooldown = 1.1; this.emit('enemy-alert', enemy); }
    if (!enemy.engaged) return;
    enemy.angle = Math.atan2(enemy.x - target.x, enemy.z - target.z); enemy.cooldown -= dt;
    if (this.level.flight) {
      if (d > 12) this.move(enemy,(target.x-enemy.x)/d*dt*3.7,(target.z-enemy.z)/d*dt*3.7);
      else if (d < 7) this.move(enemy,(enemy.x-target.x)/Math.max(1,d)*dt*2,(enemy.z-target.z)/Math.max(1,d)*dt*2);
      if (enemy.cooldown <= 0 && d < 30) { this.shoot(enemy,true); enemy.cooldown=enemy.flagship ? 1.9 : 2.7; }
      return;
    }
    if (enemy.type === 'mender') {
      const ally = s.enemies.filter(e => !e.dead && e.id !== enemy.id && !['rock', 'mender', 'boss'].includes(e.type) && e.hp < e.maxHp && distance(e, enemy) < 9).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      enemy.healingTarget = ally && this.lineClear(enemy, ally) ? ally.id : null;
      if (enemy.healingTarget) ally.hp = Math.min(ally.maxHp, ally.hp + 7 * dt);
      if (d < 5) this.move(enemy, (enemy.x - target.x) / Math.max(1, d) * dt * 2, (enemy.z - target.z) / Math.max(1, d) * dt * 2);
      else if (d > 9) this.move(enemy, (target.x - enemy.x) / d * dt * 1.8, (target.z - enemy.z) / d * dt * 1.8);
      if (enemy.cooldown <= 0 && this.lineClear(enemy, target)) { this.shoot(enemy, true); enemy.cooldown = 3.4; }
      return;
    }
    if (enemy.type === 'bomber') {
      if (enemy.cooldown <= 0 && d < 19) { s.warnings.push({ id: `mortar${this.nextId++}`, owner: enemy.id, x: target.x, z: target.z, radius: 2.2, remaining: 2, duration: 2, damage: 16, type: 'mortar' }); enemy.cooldown = 3.8; }
      if (d > 11) this.move(enemy, (target.x - enemy.x) / d * dt * 1.2, (target.z - enemy.z) / d * dt * 1.2);
      return;
    }
    if (enemy.type === 'charger') {
      if (enemy.chargeTime > 0) {
        enemy.chargeTime -= dt; this.move(enemy, enemy.chargeX * 11 * dt, enemy.chargeZ * 11 * dt);
        for (const p of s.players) if (distance(enemy, p) < 1.15) this.damagePlayer(p, 17);
        if (s.escort && distance(enemy, s.escort) < 1.15) this.damageEscort(17);
      } else if (enemy.windup > 0) {
        enemy.windup -= dt; if (enemy.windup <= 0) { enemy.chargeTime = .65; enemy.cooldown = 2.8; }
      } else if (enemy.cooldown <= 0 && d < 9) {
        enemy.windup = 1.1; enemy.chargeX = (target.x - enemy.x) / Math.max(.1, d); enemy.chargeZ = (target.z - enemy.z) / Math.max(.1, d); this.emit('charge-warning', enemy);
      } else if (d > 5) this.move(enemy, (target.x - enemy.x) / d * 1.6 * dt, (target.z - enemy.z) / d * 1.6 * dt);
      return;
    }
    if (enemy.type === 'sentry') {
      if (enemy.aimTime > 0) {
        enemy.aimTime = Math.max(0, enemy.aimTime - dt); enemy.angle = enemy.shotAngle;
        if (enemy.aimTime === 0) { this.shoot(enemy, true, [-.035, .035]); enemy.cooldown = 2.3; }
      } else if (enemy.cooldown <= 0 && d < 18 && this.lineClear(enemy, target)) {
        enemy.aimTime = 1.25; enemy.shotAngle = enemy.angle; this.emit('aim-warning', enemy);
      } else if (d > 10 || !this.lineClear(enemy, target)) this.move(enemy, (target.x - enemy.x) / Math.max(.1, d) * 1.4 * dt, (target.z - enemy.z) / Math.max(.1, d) * 1.4 * dt);
      return;
    }
    if (enemy.type === 'boss') {
      const phase = enemy.hp / enemy.maxHp < .34 ? 2 : enemy.hp / enemy.maxHp < .68 ? 1 : 0;
      if (phase > enemy.bossPhase) {
        enemy.bossPhase = phase;
        enemy.phaseGuards = [];
        for (let i = 0; i < 3; i++) {
          const angle = i * Math.PI * 2 / 3, x = enemy.x + Math.cos(angle) * 4, z = enemy.z + Math.sin(angle) * 4;
          if (this.walkable(x, z)) { const id = `summon${this.nextId++}`; const guard = this.makeEnemy({ id, type: i === 0 ? 'charger' : i === 2 ? 'sentry' : 'drone', x, z }); guard.engaged = true; guard.cooldown = 1.4; s.enemies.push(guard); enemy.phaseGuards.push(id); }
        }
        this.emit('boss-phase', enemy, { phase });
      }
      if (enemy.cooldown <= 0) {
        enemy.attackCount++;
        if (enemy.attackCount % 2) s.warnings.push({ id: `w${this.nextId++}`, owner: enemy.id, x: target.x, z: target.z, radius: enemy.final ? 3.1 : 2.7, remaining: 1.6, duration: 1.6, damage: 24, type: 'slam' });
        else this.shoot(enemy, true, [-.48, -.24, 0, .24, .48]);
        enemy.cooldown = 3.2 - phase * .35;
      }
      return;
    }
    if (d > 6.2) this.move(enemy, (target.x - enemy.x) / d * dt * (enemy.type === 'heavy' ? 1.1 : 1.7), (target.z - enemy.z) / d * dt * (enemy.type === 'heavy' ? 1.1 : 1.7));
    if (enemy.cooldown <= 0 && d < 15 && this.lineClear(enemy, target)) { this.shoot(enemy, true, enemy.type === 'heavy' ? [-.18, 0, .18] : [0]); enemy.cooldown = enemy.type === 'heavy' ? 2.8 : 2.4; }
  }
  updateBullets(dt) {
    const s = this.state;
    for (const b of s.bullets) {
      const old = { x: b.x, z: b.z }; b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
      if (!this.lineClear(old, b)) { b.life = 0; continue; }
      const targets = b.hostile ? [...s.players, ...(escortCanBeHit(s.escort) ? [s.escort] : [])] : s.enemies;
      const collisions = targets.filter(t => t.hp > 0 && !t.dead).map(target => ({ target, t: segmentHit(old.x, old.z, b.x, b.z, target.x, target.z, projectileRadius(this.level, target)) })).filter(hit => hit.t !== null).sort((a, b) => a.t - b.t);
      if (b.life <= 0 || !collisions.length) continue;
      const target = collisions[0].target; b.life = 0;
      if (b.hostile && target.kind === 'player') this.damagePlayer(target, b.damage);
      else if (b.hostile && target.kind === 'escort') this.damageEscort(b.damage);
      else if (!b.hostile) this.hitEnemy(target, b.damage, s.players.find(p => p.id === b.owner), b.weapon);
    }
    s.bullets = s.bullets.filter(b => b.life > 0).slice(-160);
  }
  updateHazards(dt) {
    const s = this.state;
    for (const laser of [...this.level.lasers || [], ...(this.level.hazards || []).filter(h => h.type === 'laser')]) if (s.time >= (s.hazardSuppressedUntil || 0) && laserPhase(laser, s.time) === 'active') for (const p of s.players) if (insideLaser(p, laser)) this.damagePlayer(p, 8);
    if (this.level.meteor) {
      s.meteorClock += dt;
      if (s.meteorClock >= this.level.meteor.every) {
        s.meteorClock = 0; const p = s.players.find(p => p.hp > 0);
        if (p) s.warnings.push({ id: `meteor${this.nextId++}`, x: p.x, z: p.z, radius: 2.3, remaining: this.level.meteor.warning, duration: this.level.meteor.warning, damage: 18, type: 'meteor' });
      }
    }
    for (const warning of s.warnings) {
      warning.remaining -= dt;
      if (warning.remaining <= 0 && !warning.done) {
        warning.done = true; if (warning.type !== 'arrival') this.emit('impact', warning);
        for (const p of s.players) if (warning.damage > 0 && distance(p, warning) < warning.radius) this.damagePlayer(p, warning.damage);
        if (warning.damage > 0 && s.escort && distance(s.escort, warning) < warning.radius) this.damageEscort(warning.damage);
        for (const e of s.enemies) if (!e.dead && distance(e, warning) < warning.radius && warning.type === 'meteor') this.hitEnemy(e, 45, null);
      }
    }
    s.warnings = s.warnings.filter(w => w.remaining > 0);
  }
  finishChapter() {
    if (this.state.phase !== 'complete') return false;
    if (!this.state.awardRecorded) { this.state.awardRecorded = true; this.state.missionAward = awardMission(this.profile, this.state, this.level); }
    const index = CHAPTERS.findIndex(c => c.id === this.level.id);
    if (!this.profile.completed.includes(index)) { this.profile.salvage += this.level.reward + this.state.salvage; this.profile.completed.push(index); }
    for (const id of this.state.rescued) if (!this.profile.rescued.includes(id)) this.profile.rescued.push(id);
    if (this.level.unlock && !this.profile.weapons.includes(this.level.unlock)) this.profile.weapons.push(this.level.unlock);
    for (const [i, p] of this.state.players.entries()) { this.profile.novaBank[i] = p.nova; this.profile.loadout[i] = p.weapon; }
    return true;
  }
  checkpoint() { return { schema: 2, levelId: this.level.id, nextId: this.nextId, profile: clone(this.profile), state: { ...clone(this.state), events: [], bullets: [] } }; }
  restore(save, { allowComplete = false } = {}) {
    if (!save || save.schema !== 2 || save.levelId !== this.level.id || !save.state || save.state.phase === 'defeat') return false;
    const state = save.state;
    const completedScene = allowComplete && state.phase === 'complete' && this.profile.completed.includes(CHAPTERS.findIndex(c => c.id === this.level.id));
    if (state.phase === 'complete' && !completedScene) return false;
    const safeTree = (value, depth = 0) => {
      if (depth > 12) return false;
      if (typeof value === 'number') return finite(value);
      if (typeof value === 'string') return value.length <= 10000;
      if (value === null || typeof value === 'boolean') return true;
      if (typeof value !== 'object') return false;
      const entries = Object.values(value);
      return entries.length <= 300 && entries.every(v => safeTree(v, depth + 1));
    };
    if (!safeTree(state) || !finite(state.time) || state.time < 0) return false;
    if (!Array.isArray(state.players) || state.players.length < 1 || state.players.length > 2 || !state.players.every(p => finite(p.x) && finite(p.z) && this.walkable(p.x, p.z) && finite(p.hp) && p.hp >= 0 && p.hp <= 250)) return false;
    if (!['enemies', 'civilians', 'props', 'pickups', 'warnings'].every(k => Array.isArray(state[k]) && state[k].length <= 150)) return false;
    const ids = values => Array.isArray(values) && values.length <= 150 && values.every(v => typeof v === 'string' && v.length < 80) && new Set(values).size === values.length;
    if (!['rescued', 'defeated', 'activated', 'delivered', 'repaired', 'caches', 'visited', 'assembled'].every(k => ids(state[k]))) return false;
    if (!['sequence', 'escorted', 'exit', 'salvage', 'shots', 'hits', 'damageTaken', 'meteorClock', 'combo'].every(k => finite(state[k]) && state[k] >= 0)) return false;
    const sameEntities = (saved, base) => saved.length === base.length && new Set(saved.map(e => e?.id)).size === base.length && base.every(e => saved.some(s => s?.id === e.id && finite(s.x) && finite(s.z)));
    if (!sameEntities(state.props, this.state.props) || !sameEntities(state.civilians, this.state.civilians)) return false;
    const positions = values => values.every(e => e && typeof e.id === 'string' && e.id.length < 80 && finite(e.x) && finite(e.z));
    if (!positions(state.enemies) || !positions(state.pickups) || !positions(state.warnings)) return false;
    if (new Set(state.enemies.map(e => e.id)).size !== state.enemies.length || !state.enemies.every(e => ['drone', 'charger', 'sentry', 'heavy', 'boss', 'rock', 'mender', 'bomber', 'pirate'].includes(e.type) && finite(e.hp) && e.hp >= 0 && finite(e.maxHp) && e.maxHp > 0 && e.hp <= e.maxHp)) return false;
    if (!state.warnings.every(w => finite(w.remaining) && finite(w.duration) && w.duration > 0 && finite(w.radius) && finite(w.damage))) return false;
    if (this.state.escort && (!state.escort || !finite(state.escort.hp) || !this.walkable(state.escort.x, state.escort.z) || !Number.isInteger(state.escort.waypoint) || state.escort.waypoint < 0 || state.escort.waypoint > this.level.escort.path.length)) return false;
    if (!Number.isInteger(state.goalIndex) || state.goalIndex < 0 || (completedScene ? state.goalIndex !== this.level.goals.length : state.goalIndex >= this.level.goals.length)) return false;
    const selectedMode = this.state.mode, oldPlayers = this.state.players;
    const defaults = this.state, restored = { ...defaults, ...clone(state), events: [], bullets: [], phase: completedScene ? 'complete' : 'playing', mode: selectedMode };
    restored.cleared = ids(state.cleared) ? clone(state.cleared) : [];
    if (state.encounters && (!Array.isArray(state.encounters) || !state.encounters.every(e => defaults.encounters.some(d => d.id === e.id) && ['waiting', 'active', 'complete'].includes(e.phase) && Number.isInteger(e.wave) && ids(e.robots) && Array.isArray(e.pending) && e.pending.every(p => p.robot && finite(p.robot.x) && finite(p.robot.z) && finite(p.remaining))))) return false;
    restored.encounters = defaults.encounters.map(e => ({ ...e, ...clone(state.encounters?.find(s => s.id === e.id) || {}), ...(restored.cleared.includes(e.id) ? { phase: 'complete' } : {}) }));
    restored.firstAid = state.firstAid === 0 ? 0 : defaults.firstAid;
    restored.camera = selectedMode === 'coop' ? 'third' : this.level.playMode === 'drift' && !state.exteriorViewRevision ? 'first' : state.camera === 'first' ? 'first' : 'third';
    restored.exteriorViewRevision = 1;
    // Restore authored fields from the campaign, never from a damaged checkpoint.
    restored.props = defaults.props.map(p => {
      const s = state.props.find(e => e.id === p.id), result = { ...p, active: Boolean(s.active), taken: Boolean(s.taken), progress: clamp(Number(s.progress) || 0, 0, 1), ...(['cell', 'freight'].includes(p.type) && this.walkable(s.x, s.z) ? { x: s.x, z: s.z } : {}) };
      if (p.type === 'freight') result.lifted = false;
      if (p.type === 'crane') { result.hookX = clamp(Number(s.hookX) || 0, p.workspace.x - p.workspace.w / 2, p.workspace.x + p.workspace.w / 2); result.hookZ = clamp(Number(s.hookZ) || 0, p.workspace.z - p.workspace.d / 2, p.workspace.z + p.workspace.d / 2); result.carryFreight = null; }
      return result;
    });
    for (const prop of restored.props) { prop.heldBy = []; if (prop.type === 'relay') prop.dial = prop.active ? prop.targetDial : clamp(Math.floor(Number(state.props.find(p => p.id === prop.id)?.dial) || 0), 0, 3); }
    restored.civilians = defaults.civilians.map(p => ({ ...p, rescued: Boolean(state.civilians.find(e => e.id === p.id).rescued) }));
    restored.enemies = state.enemies.map(e => ({ ...this.makeEnemy(e), ...clone(e) }));
    if (defaults.escort) restored.escort = { ...defaults.escort, hp: clamp(state.escort.hp, 0, defaults.escort.maxHp), x: state.escort.x, z: state.escort.z, waypoint: state.escort.waypoint, arrived: Boolean(state.escort.arrived), departed: restoreEscortDeparture(state.escort, defaults.escort), invincible: 1 };
    const chosen = selectedMode === 'solo' ? [state.players.find(p => p.hp > 0) || state.players[0]] : state.players;
    restored.players = chosen.map((p, i) => ({ ...oldPlayers[i], ...clone(p), id: i ? 'p2' : 'p1', kind: 'player', name: this.profile.names[i], maxHp: oldPlayers[i].maxHp, hp: Math.min(oldPlayers[i].maxHp, p.hp), weapon: this.profile.weapons.includes(p.weapon) ? p.weapon : this.profile.weapons[0], angle: finite(p.angle) ? p.angle : 0, carry: restored.props.some(e => e.id === p.carry && e.type === 'cell' && e.taken) ? p.carry : null, nova: clamp(Math.floor(Number(p.nova) || 0), 0, 3), energy: clamp(Number(p.energy) || 0, 0, 100), heat: clamp(Number(p.heat) || 0, 0, 100), shieldEnergy: clamp(Number(p.shieldEnergy) || 0, 0, 100), interactionHeld: false, novaHeld: false, changeHeld: false, dashHeld: false, dashTime: 0, dashX: 0, dashZ: -1, dashCooldown: clamp(Number(p.dashCooldown) || 0, 0, 1.35), shielding: false, turret: null, invincible: 1 }));
    if (selectedMode === 'coop' && restored.players.length === 1) { const second = oldPlayers[1]; second.x = restored.players[0].x; second.z = restored.players[0].z; restored.players.push(second); }
    restored.players.forEach((player, i) => { player.role = roleFor(this.profile.roles[i]); player.gadget = gadgetFor(this.profile, i); player.lastHurtAt = clamp(Number(player.lastHurtAt) || 0, 0, restored.time); player.travelMode = this.level.flight ? 'flight' : this.level.playMode || 'walk'; player.vx = 0; player.vz = 0; player.crane = null; player.craneFireHeld = false; player.magazines=restoreMagazines(player.magazines); player.reloadTime=0; player.reloadWeapon=null; player.reloadHeld=false; });
    // A departing second player cannot take an essential battery out of the game.
    for (const removed of state.players.filter(p => !chosen.includes(p))) if (removed.carry && !restored.players.some(p => p.carry === removed.carry)) {
      const cell = restored.props.find(p => p.type === 'cell' && p.id === removed.carry);
      if (cell) { cell.taken = false; cell.x = restored.players[0].x; cell.z = restored.players[0].z; }
    }
    this.state = restored;
    this.nextId = Number.isInteger(save.nextId) && save.nextId > 0 ? save.nextId : 10000;
    return true;
  }
}
