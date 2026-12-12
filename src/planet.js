import * as THREE from 'three';

// Vertex-coloured scenery: no texture download and no custom GPU shader.
// All samples are deterministic, keeping the same home planet on every device.
const smooth = x => x * x * (3 - 2 * x);
const hash = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = smooth(x - ix), fy = smooth(y - iy), fz = smooth(z - iz);
  const mix = (a, b, t) => a + (b - a) * t;
  return mix(mix(mix(hash(ix, iy, iz), hash(ix + 1, iy, iz), fx), mix(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), fx), fy), mix(mix(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), fx), mix(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), fx), fy), fz);
}
function terrain(x, y, z) {
  return noise(x * 3.5 + 4, y * 3.5 + 8, z * 3.5) * .65 + noise(x * 8, y * 8, z * 8) * .25 + noise(x * 17, y * 17, z * 17) * .1;
}
export function createHomePlanet() {
  const geometry = new THREE.SphereGeometry(29, 80, 48), colors = [];
  const ocean = new THREE.Color('#176fa8'), shallow = new THREE.Color('#43b8ba'), forest = new THREE.Color('#458b69'), sand = new THREE.Color('#cbb789'), snow = new THREE.Color('#e4f3ef'), color = new THREE.Color();
  for (let i = 0; i < geometry.attributes.position.count; i++) {
    const x = geometry.attributes.position.getX(i) / 29, y = geometry.attributes.position.getY(i) / 29, z = geometry.attributes.position.getZ(i) / 29;
    const height = terrain(x, y, z);
    color.copy(height > .54 ? forest : ocean);
    if (height > .52 && height < .55) color.lerp(height > .54 ? sand : shallow, .8);
    if (Math.abs(y) > .82 + noise(x * 8, y * 8, z * 8) * .1) color.lerp(snow, .94);
    const cloud = noise(x * 11 + 5, y * 5, z * 11 + 9) * .7 + noise(x * 29, y * 15, z * 29) * .3;
    color.lerp(snow, Math.max(0, Math.min(.9, (cloud - .59) * 4)));
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const globe = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .05, emissive: 0x061320, emissiveIntensity: .2 }));
  globe.position.set(-44, -28, -62); globe.rotation.z = .28; return globe;
}
