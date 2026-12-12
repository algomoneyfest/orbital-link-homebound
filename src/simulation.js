export const FIRST_LEVEL = {
  id: 'arrival', theme: 'garden', spawn: { x: 0, z: 13 },
  areas: [{ x: 0, z: 11, w: 14, d: 12 }, { x: 0, z: 0, w: 6, d: 12 }, { x: 0, z: -12, w: 22, d: 16 }, { x: -10, z: -3, w: 10, d: 7 }],
  obstacles: [{ x: -4, z: 10, w: 2.2, d: 3, kind: 'planter' }, { x: 4, z: 8, w: 2, d: 2, kind: 'crate' }, { x: -6, z: -11, w: 3, d: 4, kind: 'planter' }, { x: 5, z: -15, w: 2.4, d: 2, kind: 'crate' }],
  props: [{ x: 0, z: 5, type: 'gate' }, { x: -10, z: -4, type: 'terminal' }, { x: 0, z: -17, type: 'gate' }],
};
const length = (x, z) => Math.hypot(x, z);
export class GameSession {
  constructor({ mode = 'solo', level = FIRST_LEVEL } = {}) {
    this.level = level; this.nextId = 1; this.state = {
      time: 0, mode, camera: 'third', phase: 'playing', events: [], rescued: 0, salvage: 0,
      players: ['p1', ...(mode === 'coop' ? ['p2'] : [])].map((id, i) => ({ id, kind: 'player', x: level.spawn.x + i * 1.5, z: level.spawn.z, angle: 0, hp: 100, maxHp: 100, cooldown: 0, dash: 0, invincible: 0, speed: 0, nova: 0, energy: 0 })),
      enemies: [{ x: 2, z: 1 }, { x: -2, z: -8 }, { x: 4, z: -10 }, { x: 0, z: -15 }].map((p, i) => ({ ...p, id: `e${i}`, kind: 'enemy', type: 'drone', hp: 48, maxHp: 48, angle: 0, cooldown: 1 + i * .3, dead: false })),
      civilians: [{ x: -9, z: -3 }, { x: -2, z: -17 }, { x: 7, z: -17 }].map((p, i) => ({ ...p, id: `c${i}`, kind: 'civilian', rescued: false, following: false, speed: 0 })), bullets: [], pickups: [],
    };
  }
  walkable(x, z, radius = .4) {
    if (!this.level.areas.some(a => x > a.x - a.w / 2 + radius && x < a.x + a.w / 2 - radius && z > a.z - a.d / 2 + radius && z < a.z + a.d / 2 - radius)) return false;
    return !(this.level.obstacles || []).some(o => Math.abs(x - o.x) < o.w / 2 + radius && Math.abs(z - o.z) < o.d / 2 + radius);
  }
  move(entity, dx, dz) {
    if (this.walkable(entity.x + dx, entity.z)) entity.x += dx;
    if (this.walkable(entity.x, entity.z + dz)) entity.z += dz;
  }
  emit(type, entity, extra = {}) { this.state.events.push({ type, x: entity.x, z: entity.z, ...extra }); }
  shoot(entity, hostile = false) {
    const a = entity.angle, speed = hostile ? 6.5 : 24;
    this.state.bullets.push({ id: `b${this.nextId++}`, kind: 'bullet', x: entity.x - Math.sin(a) * .7, z: entity.z - Math.cos(a) * .7, vx: -Math.sin(a) * speed, vz: -Math.cos(a) * speed, angle: a, life: hostile ? 3 : .9, hostile, owner: entity.id });
  }
  tick(dt, inputs = []) {
    const s = this.state; s.events = []; if (s.phase !== 'playing') return;
    dt = Math.max(0, Math.min(dt, .05)); s.time += dt;
    s.players.forEach((p, i) => {
      if (p.hp <= 0) return;
      const input = inputs[i] || {}; p.cooldown -= dt; p.invincible = Math.max(0, p.invincible - dt); p.dash = Math.max(0, p.dash - dt);
      let mx = input.x || 0, mz = input.z || 0, m = length(mx, mz);
      if (m > 1) { mx /= m; mz /= m; }
      const nearest = s.enemies.filter(e => !e.dead && length(e.x - p.x, e.z - p.z) < 14).sort((a, b) => length(a.x - p.x, a.z - p.z) - length(b.x - p.x, b.z - p.z))[0];
      if (input.aim) p.angle = Math.atan2(p.x - input.aim.x, p.z - input.aim.z);
      else if (input.fire && nearest) p.angle = Math.atan2(p.x - nearest.x, p.z - nearest.z);
      else if (m > .05) p.angle = Math.atan2(-mx, -mz);
      const speed = input.dash && p.dash <= 0 ? 21 : p.invincible > .28 ? 18 : 5.5;
      if (input.dash && p.dash <= 0) { p.dash = 1.3; p.invincible = .48; }
      p.speed = Math.min(1, m) * speed; this.move(p, mx * speed * dt, mz * speed * dt);
      if (input.fire && p.cooldown <= 0) { this.shoot(p); p.cooldown = .19; }
      if (input.interact) for (const civilian of s.civilians) {
        if (!civilian.rescued && length(civilian.x - p.x, civilian.z - p.z) < 2.8) { civilian.rescued = true; s.rescued++; this.emit('rescue', civilian); }
      }
      if (input.nova && p.nova > 0) {
        p.nova--; this.emit('nova', p);
        for (const enemy of s.enemies) if (!enemy.dead && length(enemy.x - p.x, enemy.z - p.z) < 11) { enemy.hp -= 90; if (enemy.hp <= 0) this.defeat(enemy, p); }
        s.bullets = s.bullets.filter(b => !b.hostile);
      }
    });
    for (const enemy of s.enemies) {
      if (enemy.dead) continue;
      const p = s.players.filter(p => p.hp > 0).sort((a, b) => length(a.x - enemy.x, a.z - enemy.z) - length(b.x - enemy.x, b.z - enemy.z))[0];
      if (!p) break;
      const d = length(p.x - enemy.x, p.z - enemy.z); enemy.cooldown -= dt;
      if (d < 13) {
        enemy.angle = Math.atan2(enemy.x - p.x, enemy.z - p.z);
        if (d > 5) this.move(enemy, (p.x - enemy.x) / d * dt * 1.5, (p.z - enemy.z) / d * dt * 1.5);
        if (enemy.cooldown <= 0) { this.shoot(enemy, true); enemy.cooldown = 2.2; }
      }
    }
    for (const b of s.bullets) {
      b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
      if (!this.walkable(b.x, b.z, .05)) b.life = 0;
      const targets = b.hostile ? s.players : s.enemies;
      for (const target of targets) {
        if (target.hp <= 0 || b.life <= 0) continue;
        if (length(target.x - b.x, target.z - b.z) < .67) {
          b.life = 0; if (target.invincible > 0) break;
          target.hp -= b.hostile ? 12 : 18; this.emit('hit', target);
          if (b.hostile) target.invincible = .5;
          else if (target.hp <= 0) this.defeat(target, s.players.find(p => p.id === b.owner));
          break;
        }
      }
    }
    s.bullets = s.bullets.filter(b => b.life > 0);
    for (const item of s.pickups) for (const p of s.players) if (!item.collected && length(item.x - p.x, item.z - p.z) < 1.3) { item.collected = true; s.salvage += 5; }
    if (s.players.every(p => p.hp <= 0)) s.phase = 'defeat';
    if (s.rescued === s.civilians.length && s.enemies.every(e => e.dead)) s.phase = 'complete';
  }
  defeat(enemy, player) {
    enemy.dead = true; this.emit('defeat', enemy);
    this.state.pickups.push({ id: `loot${this.nextId++}`, kind: 'pickup', type: 'salvage', x: enemy.x, z: enemy.z });
    if (player) { player.energy += 25; if (player.energy >= 100) { player.energy -= 100; player.nova = Math.min(3, player.nova + 1); } }
  }
}
