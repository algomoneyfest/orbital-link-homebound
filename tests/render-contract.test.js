import test from 'node:test';
import assert from 'node:assert/strict';
import { cameraFov, companionVisible, crewFraming, crewAnimation, syncEscortDockShield, WorldRenderer } from '../src/renderer.js';
import * as THREE from 'three';

test('first-person mobile framing is wider without changing overhead or story framing', () => {
  assert.equal(cameraFov('first', 390 / 844), 86);
  assert.equal(cameraFov('first', 16 / 9), 70);
  assert.equal(cameraFov('third', 390 / 844), 43);
  assert.equal(cameraFov('first', 390 / 844, true), 43);
});

test('ORI never occludes first-person gameplay and returns in story or overhead view', () => {
  assert.equal(companionVisible('first'), false);
  assert.equal(companionVisible('first', true), true);
  assert.equal(companionVisible('third'), true);
  assert.equal(companionVisible('third', true), true);
});

test('cooperative camera targets the exact midpoint, independently of player order or health', () => {
  const players = [{ x: -11.48, z: -7.53, hp: 100 }, { x: 5.04, z: -14.77, hp: 91 }];
  const frame = crewFraming(players, 844 / 390);
  assert.equal(frame.x, -3.22); assert.equal(frame.z, -11.15); assert.ok(frame.zoom > 1);
  assert.deepEqual(crewFraming([...players].reverse(), 844 / 390), frame);
  assert.deepEqual(crewFraming([players[0], { ...players[1], hp: 0 }], 844 / 390), frame);
  assert.deepEqual(crewFraming([players[0]], 844 / 390), { x: players[0].x, z: players[0].z, zoom: 1 });
});

test('compact cooperative framing reserves room for touch controls without moving the midpoint', () => {
  const players = [{ x: -12.0934, z: -.8856 }, { x: .5591, z: -14.4396, hp: 0 }];
  const wide = crewFraming(players, 844 / 390), compact = crewFraming(players, 844 / 390, true);
  assert.equal(compact.x, wide.x); assert.equal(compact.z, wide.z);
  assert.ok(compact.zoom > wide.zoom);
  assert.deepEqual(crewFraming([players[0]], 844 / 390, true), crewFraming([players[0]], 844 / 390));
});

test('the dock halo is created once and disappears when protection really ends', () => {
  const model = new THREE.Group(), escort = { departed: false, arrived: false };
  syncEscortDockShield(model, escort);
  const shield = model.userData.dockShield; assert.ok(shield.visible);
  syncEscortDockShield(model, escort); assert.equal(model.children.length, 1);
  escort.departed = true; syncEscortDockShield(model, escort); assert.equal(shield.visible, false);
  shield.geometry.dispose(); shield.material.dispose();
});

test('quiet chapters holster the astronaut weapon and use unarmed movement animations', () => {
  for (const level of [{ playMode: 'drift' }, { noCombat: true }]) {
    const model = WorldRenderer.prototype.entityModel.call({ level }, { id: 'p1', kind: 'player' });
    assert.equal(model.userData.gun.visible, false); assert.equal(model.userData.unarmed, true);
    assert.equal(crewAnimation({ hp: 100, speed: 5, cooldown: 1 }, model.userData), 'Walk');
    assert.equal(crewAnimation({ hp: 100, speed: 0 }, model.userData), 'Idle');
  }
  assert.equal(crewAnimation({ hp: 100, speed: 5, cooldown: 1 }), 'Run_Gun_Shoot');
  assert.equal(crewAnimation({ hp: 100, speed: 0 }, { civilian: true }), 'Wave');
  assert.equal(crewAnimation({ hp: 0, speed: 0 }, { unarmed: true }), 'Death');
});
