import test from 'node:test';
import assert from 'node:assert/strict';
import { createHomePlanet } from '../src/planet.js';
import { WorldRenderer } from '../src/renderer.js';
import { Group, Sprite, SpriteMaterial, Texture } from 'three';

test('the home planet has deterministic bounded land/cloud vertex colours without extra downloads', () => {
  const a = createHomePlanet(), b = createHomePlanet();
  const colors = a.geometry.attributes.color.array;
  assert.ok(colors.every(v => Number.isFinite(v) && v >= 0 && v <= 1));
  assert.ok(new Set([...colors].map(n => n.toFixed(2))).size > 50);
  assert.deepEqual(colors, b.geometry.attributes.color.array); assert.equal(a.material.map, null);
  a.geometry.dispose(); b.geometry.dispose(); a.material.dispose(); b.material.dispose();
});
test('leaving crane scenes releases their numbered sprite textures as well as meshes', () => {
  const group = new Group(), texture = new Texture(), material = new SpriteMaterial({ map: texture });
  let textures = 0, materials = 0; texture.addEventListener('dispose', () => textures++); material.addEventListener('dispose', () => materials++);
  group.add(new Sprite(material)); group.add(new Sprite(material));
  WorldRenderer.prototype.disposeTree(group); assert.equal(textures, 1); assert.equal(materials, 1);
});
