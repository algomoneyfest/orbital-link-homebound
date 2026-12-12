import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import { retryableLoad } from './load-gate.js';

// Authored Kenney meshes, used under CC0. Originals and licenses are retained.
const catalogue = {
  astronaut: ['quaternius', 'Astronaut_FinnTheFrog'], captain: ['quaternius', 'Astronaut_FinnTheFrog'],
  rescueShip: ['space', 'craft_cargoB'], scout: ['space', 'craft_speederA'], miner: ['space', 'craft_miner'],
  console: ['space', 'desk_computerScreen'], generator: ['space', 'machine_generatorLarge'],
  beacon: ['space', 'machine_wireless'], tank: ['space', 'machine_barrelLarge'],
  meteor: ['space', 'meteor_detailed'], pipeBend: ['space', 'pipe_cornerRound'], pipe: ['space', 'pipe_straight'],
  dish: ['space', 'satelliteDish_large'], hangar: ['space', 'hangar_largeB'], dome: ['space', 'hangar_roundA'],
  barrels: ['space', 'barrels'], rover: ['space', 'rover'], rifle: ['space', 'weapon_rifle'], turret: ['space', 'turret_double'],
  gate: ['space', 'gate_complex'], structure: ['space', 'structure_detailed'], crystals: ['space', 'rock_crystalsLargeA'], rail: ['space', 'rail_middle'],
  floor: ['modular', 'template-floor-detail'], wall: ['modular', 'template-wall'], wallDetail: ['modular', 'template-wall-detail-a'],
  airlock: ['modular', 'gate-door'], cables: ['modular', 'cables'],
};
const meshes = new Map(), recoloured = new Map();
const loader = new GLTFLoader();
function rescueHelmet(root) {
  // Adapt the licensed suit to our human rescue crew: remove only head-weighted
  // faces, then attach an opaque helmet to the animated head joint.
  root.updateMatrixWorld(true);
  let head;
  root.traverse(node => {
    if (!node.isSkinnedMesh) return;
    head ||= node.skeleton.bones.find(bone => bone.name === 'Head');
    const headIndex = node.skeleton.bones.findIndex(bone => bone.name === 'Head');
    if (headIndex < 0) return;
    const geometry = node.geometry.clone(), weights = geometry.attributes.skinWeight, joints = geometry.attributes.skinIndex;
    const isHead = vertex => [0, 1, 2, 3].some(i => joints.array[vertex * 4 + i] === headIndex && weights.array[vertex * 4 + i] > .35);
    const indices = geometry.index.array, remaining = [];
    for (let i = 0; i < indices.length; i += 3) if (![indices[i], indices[i + 1], indices[i + 2]].some(isHead)) remaining.push(indices[i], indices[i + 1], indices[i + 2]);
    geometry.setIndex(remaining); node.geometry = geometry;
  });
  if (!head) return;
  const helmet = new THREE.Group(); helmet.name = 'RescueHelmet';
  const shellMaterial = new THREE.MeshStandardMaterial({ color: 0xe8eee7, metalness: .3, roughness: .4 });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(.49, 28, 20), shellMaterial); helmet.add(shell);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(.435, 28, 20), new THREE.MeshStandardMaterial({ color: 0x072d40, metalness: .65, roughness: .19 }));
  visor.scale.set(1, .72, .72); visor.position.set(0, .015, .22); helmet.add(visor);
  const accent = new THREE.MeshStandardMaterial({ color: 0xffad54, metalness: .2, roughness: .4 }); accent.name = 'metalRed';
  for (const x of [-.46, .46]) { const pod = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .11, 20), accent); pod.rotation.z = Math.PI / 2; pod.position.set(x, 0, 0); helmet.add(pod); }
  const light = new THREE.Mesh(new THREE.BoxGeometry(.28, .025, .025), new THREE.MeshStandardMaterial({ color: 0x9affed, emissive: 0x70fff0, emissiveIntensity: .6 })); light.position.set(-.045, .12, .526); helmet.add(light);
  helmet.position.copy(head.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(0, .18, 0));
  root.attach(helmet); head.attach(helmet);
}
const loadCatalogue = retryableLoad(async () => {
  const results = await Promise.allSettled(Object.entries(catalogue).map(async ([id, [pack, name]]) => {
    if (meshes.has(id)) return;
    const gltf = await loader.loadAsync(`${import.meta.env.BASE_URL}assets/models/${pack}/${name}.glb`);
    const root = gltf.scene;
    if (pack === 'quaternius' && name.startsWith('Astronaut')) rescueHelmet(root);
    const initialClip = gltf.animations.find(clip => clip.name === (id === 'captain' ? 'Idle' : 'Idle_Gun'));
    if (initialClip) { const pose = new THREE.AnimationMixer(root); pose.clipAction(initialClip).play(); pose.update(0); root.updateMatrixWorld(true); }
    const bounds = new THREE.Box3().setFromObject(root), size = bounds.getSize(new THREE.Vector3());
    const centered = new THREE.Group(); root.position.sub(new THREE.Vector3((bounds.min.x + bounds.max.x) / 2, bounds.min.y, (bounds.min.z + bounds.max.z) / 2)); centered.add(root);
    centered.traverse(node => {
      if (!node.isMesh) return;
      node.castShadow = node.receiveShadow = true;
      // Every material/geometry in the library lives for the entire game.
      node.geometry.userData.sharedAsset = true;
      for (const mat of Array.isArray(node.material) ? node.material : [node.material]) { mat.userData.sharedAsset = true; mat.roughness = .68; mat.metalness = .2; }
    });
    meshes.set(id, { root: centered, size, animations: gltf.animations });
  }));
  const failures = results.filter(result => result.status === 'rejected');
  if (failures.length) throw new AggregateError(failures.map(result => result.reason), 'Some rescue models did not load');
});
export function loadModels() { return loadCatalogue(); }
export function model(id, { height, width, depth, scale, accent, rotation = 0 } = {}) {
  const asset = meshes.get(id); if (!asset) return null;
  const instance = cloneRig(asset.root), group = new THREE.Group(); group.add(instance);
  const k = scale ?? (height ? height / asset.size.y : width ? width / asset.size.x : depth ? depth / asset.size.z : 1);
  instance.scale.setScalar(k); group.rotation.y = rotation;
  if (accent !== undefined) instance.traverse(node => {
    if (!node.isMesh) return;
    const remap = source => {
      const suit = ['captain', 'astronaut'].includes(id) && source.name === 'Atlas';
      if (source.name !== 'metalRed' && !suit) return source;
      const key = `${source.uuid}/${accent}/${suit ? 'rescue-suit' : 'accent'}`;
      if (!recoloured.has(key)) { const mat = source.clone(); mat.color.setHex(accent); mat.userData.sharedAsset = true; recoloured.set(key, mat); }
      return recoloured.get(key);
    };
    node.material = Array.isArray(node.material) ? node.material.map(remap) : remap(node.material);
  });
  group.userData.assetId = id; group.userData.assetScale = k;
  group.userData.assetSize = asset.size.clone().multiplyScalar(k);
  if (asset.animations.length) {
    const mixer = new THREE.AnimationMixer(instance), actions = new Map();
    for (const clip of asset.animations) {
      const action = mixer.clipAction(clip);
      if (clip.name === 'Death') { action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; }
      actions.set(clip.name, action);
    }
    group.userData.animation = { mixer, actions, current: null };
  }
  return group;
}
export function hasModel(id) { return meshes.has(id); }
export function animateModel(group, name, dt, speed = 1) {
  const animation = group.userData.animation; if (!animation) return;
  const next = animation.actions.get(name) || animation.actions.get('Idle');
  if (!next) return;
  if (animation.current !== next) { animation.current?.fadeOut(.16); next.reset().fadeIn(.16).play(); animation.current = next; }
  next.timeScale = speed; animation.mixer.update(Math.max(0, Math.min(.05, dt)));
}
