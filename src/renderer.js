import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadModels, model as artModel, hasModel, animateModel } from './models.js';
import { storySubject } from './story-shots.js';
import { laserPhase } from './devices.js';
import { createHomePlanet } from './planet.js';
import { escortProtectedAtDock } from './escort-safety.js';
import { distantHangar, overviewOffset } from './exterior-view.js';
import { shipLighting } from './voyage-systems.js';
import { bridgeContacts } from './bridge-command.js';
import { ROUTE_PALETTES, routeScenery } from './route-scenery.js';
import { cinematicCameraDrift } from './cinematic-motion.js';
import { interactionRadius } from './beacon-scan.js';

const C = { hull: 0xe5e8df, dark: 0x163446, teal: 0x52e5dc, orange: 0xffa743, floor: 0x25424e, green: 0x7cd9ac, red: 0xff6b6a };
export const cameraFov = (mode, aspect, presentation = false) => mode === 'first' && !presentation ? aspect < .8 ? 86 : 70 : 43;
export const companionVisible = (mode, presentation = false) => mode !== 'first' || presentation;
export const propVisible = (prop, player, first, presentation = false) => !prop.taken && !(prop.type === 'cache' && prop.active) && !(first && !presentation && prop.type === 'turret' && player.turret === prop.id);
export function firstPersonPose(level, player) {
  const height = player.turret ? 2.4 : level.flight ? 2.1 : 1.78;
  return { position: [player.x, height, player.z], target: [player.x - Math.sin(player.angle) * 10, 1.4, player.z - Math.cos(player.angle) * 10] };
}
export function crewAnimation(entity, { civilian = false, unarmed = false } = {}) {
  if (entity.hp <= 0) return 'Death';
  if (entity.speed > .1) return civilian || unarmed ? 'Walk' : entity.cooldown > 0 ? 'Run_Gun_Shoot' : 'Run_Gun';
  return civilian ? 'Wave' : unarmed ? 'Idle' : 'Idle_Gun';
}
export function syncEscortDockShield(model, escort) {
  let shield = model.userData.dockShield;
  if (!shield && escortProtectedAtDock(escort)) {
    shield = new THREE.Mesh(new THREE.SphereGeometry(2.1, 24, 12), new THREE.MeshBasicMaterial({ color: C.teal, transparent: true, opacity: .1, depthWrite: false }));
    shield.name = 'DockSafetyShield'; shield.position.y = .85; shield.scale.set(1, .75, 1.25);
    model.add(shield); model.userData.dockShield = shield;
  }
  if (shield) shield.visible = escortProtectedAtDock(escort);
}
export function poseCrew(model, entity, time, dt) {
  const data = model.userData, walk = Math.sin(time * 11) * Math.min(.6, (entity.speed || 0) * .13);
  if (data.vehicle) { model.position.y = .06 + Math.sin(time * 7) * Math.min(.025, (entity.speed || 0) * .003); return; }
  if (data.rigged) {
    const moving = entity.speed > .1;
    animateModel(data.body, crewAnimation(entity, data), dt, moving ? Math.max(.5, entity.speed / 4.5) : 1);
  } else {
    if (data.legs?.[0]) data.legs[0].rotation.x = walk; if (data.legs?.[1]) data.legs[1].rotation.x = -walk;
    if (data.arms?.[0]) data.arms[0].rotation.x = -walk * .65; if (data.arms?.[1]) data.arms[1].rotation.x = -.5 + walk * .3;
    if (data.body) data.body.position.y = Math.abs(walk) * .05;
  }
  if (entity.travelMode === 'drift') model.position.y = .32 + Math.sin(time * 1.8 + entity.x) * .08;
}
export function crewFraming(players, aspect = 1, compact = false) {
  // A fallen partner remains part of the frame so the rescuer can find them.
  const count = Math.max(1, players.length);
  const x = players.reduce((sum, p) => sum + p.x, 0) / count;
  const z = players.reduce((sum, p) => sum + p.z, 0) / count;
  const separation = players.length === 2 ? Math.hypot(players[0].x - players[1].x, players[0].z - players[1].z) : 0;
  // A little more breathing room keeps separated crew out of the large
  // two-player touch-button areas on short landscape screens.
  return { x, z, zoom: (aspect < .8 ? 1.4 : 1) * Math.max(1, separation / (compact ? 11 : 13)) };
}
const materialCache = new Map();
function material(color, metalness = .15, roughness = .64, glow = 0) {
  const key = `${color}-${metalness}-${roughness}-${glow}`;
  if (!materialCache.has(key)) materialCache.set(key, new THREE.MeshStandardMaterial({ color, metalness, roughness, emissive: color, emissiveIntensity: glow }));
  return materialCache.get(key);
}
function numberPlate(number, parent, x, y, z) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#0a2435'; ctx.fillRect(0, 0, 128, 128); ctx.fillStyle = '#ffffff'; ctx.font = 'bold 94px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(number), 64, 68);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: true })); sprite.position.set(x, y, z); sprite.scale.set(.8, .8, 1); parent.add(sprite);
}
const shapes = new Map();
function box(w, h, d, color, parent, x = 0, y = 0, z = 0, round = .07, glow = 0) {
  const key = `${w}/${h}/${d}/${round}`;
  if (!shapes.has(key)) shapes.set(key, round ? new RoundedBoxGeometry(w, h, d, 2, round) : new THREE.BoxGeometry(w, h, d));
  const mesh = new THREE.Mesh(shapes.get(key), material(color, .2, .6, glow));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function sphere(r, color, parent, x = 0, y = 0, z = 0, glow = 0) {
  const key = `s${r}`;
  if (!shapes.has(key)) shapes.set(key, new THREE.SphereGeometry(r, 20, 14));
  const mesh = new THREE.Mesh(shapes.get(key), material(color, .25, .43, glow));
  mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh;
}
function cylinder(r, h, color, parent, x, y, z, glow = 0) {
  const key = `c${r}/${h}`;
  if (!shapes.has(key)) shapes.set(key, new THREE.CylinderGeometry(r, r, h, 16));
  const mesh = new THREE.Mesh(shapes.get(key), material(color, .4, .5, glow));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function astronaut(color = C.orange, civilian = false, unarmed = false) {
  if (hasModel('astronaut')) {
    const group = new THREE.Group(), body = artModel(civilian ? 'captain' : 'astronaut', { height: 2.12, accent: color, rotation: Math.PI });
    group.add(body);
    const legs = ['legLeft', 'legRight'].map(name => body.getObjectByName(name));
    const arms = ['armLeft', 'armRight'].map(name => body.getObjectByName(name));
    const gun = body.getObjectByName('Pistol'); if (gun) gun.visible = !civilian && !unarmed;
    const ring = new THREE.Mesh(new THREE.RingGeometry(.6, .68, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .85, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .045; group.add(ring);
    group.userData = { legs, arms, body, gun, ring, authored: true, rigged: Boolean(body.userData.animation), civilian, unarmed }; return group;
  }
  const group = new THREE.Group();
  const body = new THREE.Group(); group.add(body);
  box(.7, .8, .44, civilian ? color : C.hull, body, 0, 1.04, 0, .15);
  box(.5, .5, .06, color, body, 0, 1.1, -.25, .08);
  box(.46, .68, .28, C.dark, body, 0, 1.12, .34, .08);
  for (const x of [-.3, .3]) cylinder(.09, .57, C.teal, body, x, 1.14, .36);
  sphere(.44, C.hull, body, 0, 1.82, 0);
  const visor = sphere(.36, 0x082c43, body, 0, 1.82, -.18); visor.scale.set(1, .7, .78);
  box(.31, .035, .018, C.teal, body, .06, 1.9, -.449, .01, .7);
  const legs = [], arms = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(side * .21, .73, 0); body.add(leg);
    box(.29, .52, .33, C.hull, leg, 0, -.25, 0, .1);
    box(.31, .21, .49, C.dark, leg, 0, -.57, -.055, .07); legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(side * .46, 1.37, 0); body.add(arm);
    box(.26, .54, .29, color, arm, 0, -.22, 0, .09);
    sphere(.14, C.dark, arm, 0, -.48, 0); arms.push(arm);
  }
  const gun = new THREE.Group(); gun.position.set(.49, .91, -.46); body.add(gun);
  box(.23, .22, .65, C.dark, gun, 0, 0, 0);
  box(.13, .12, .26, C.teal, gun, 0, .03, -.35, .035, .6);
  gun.visible = !civilian && !unarmed;
  const ring = new THREE.Mesh(new THREE.RingGeometry(.6, .67, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .7, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .03; group.add(ring);
  group.userData = { legs, arms, body, gun, ring, civilian, unarmed }; return group;
}
function starship(big = false, hostile = false) {
  const group=new THREE.Group(), color=hostile ? C.red : C.orange;
  const hull=artModel(big ? 'rescueShip' : hostile ? 'miner' : 'scout',{width:big ? 4.7 : 2.5,accent:color});
  if (hull) group.add(hull);
  if (big) {
    // The recovered vessel visibly carries gardens, not just bigger guns.
    const garden=sphere(1.25,0x163d48,group,0,1.15,.1,.1); garden.scale.set(.72,.45,2.2);
    for(let i=0;i<4;i++) {
      const leaf=sphere(.28,C.green,group,0,1.62,-1.45+i*.85,.15); leaf.scale.set(1,.7,1);
      box(1.95,.08,.12,C.hull,group,0,1.73,-1.6+i*.95);
    }
    for(const x of [-1.5,1.5]) box(.22,.22,1.6,color,group,x,.75,-1.45,.05,.25);
  }
  const flames=[];
  for(const x of [-.55,.55]) { const flame=sphere(.18,hostile ? C.red : C.teal,group,x,.43,big ? 2.7 : 1.2,2); flame.scale.set(1,1,2.3); flames.push(flame); }
  const drones=[];
  if(big && !hostile) for(const side of [-1,1]) { const drone=artModel('scout',{width:.75,accent:C.teal}); if(drone) { drone.position.set(side*3,1.1,1); group.add(drone); drones.push(drone); } }
  group.userData={vehicle:true,spacecraft:true,flames,drones}; return group;
}
function atlasRobot() {
  // Match Atlas's illustrated identity: a repair robot, not a larger drone.
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  box(1.45, 1.15, .85, C.hull, body, 0, 1.35, 0, .18);
  box(1.14, .32, .18, C.orange, body, 0, 1.72, -.46, .06);
  box(1.12, .75, .16, C.dark, body, 0, 1.25, -.47, .12);
  const core = cylinder(.27, .12, C.red, body, 0, 1.32, -.6, 1.1); core.rotation.x = Math.PI / 2;
  box(1.23, .78, .87, C.hull, body, 0, 2.34, 0, .17);
  box(.99, .46, .12, C.dark, body, 0, 2.34, -.46, .12);
  const eyes = [];
  for (const side of [-1, 1]) {
    eyes.push(box(.2, .095, .04, C.red, body, side * .26, 2.38, -.536, .035, 1));
    box(.21, .39, .43, C.orange, body, side * .7, 2.32, 0, .07);
    cylinder(.18, .43, C.dark, body, side * .43, .68, 0);
    box(.52, .43, .54, C.hull, body, side * .43, .39, 0, .11);
    box(.63, .22, .85, C.dark, body, side * .43, .14, -.16, .08);
  }
  box(.39, .035, .035, C.teal, body, 0, 2.2, -.532, .01, .7);
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(side * .92, 1.68, 0); body.add(arm);
    sphere(.27, C.orange, arm);
    box(.42, .66, .43, C.hull, arm, 0, -.39, 0, .1);
    cylinder(.17, .2, C.dark, arm, 0, -.8, 0);
    box(.46, .37, .52, C.orange, arm, 0, -1.01, -.04, .09);
    for (const dx of [-.12, .12]) box(.12, .17, .18, C.dark, arm, dx, -1.22, -.09, .03);
    arms.push(arm);
  }
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.7, 28, 20), new THREE.MeshStandardMaterial({ color: 0x72cfff, emissive: 0x298dc8, emissiveIntensity: .8, transparent: true, opacity: .16, roughness: .12, depthWrite: false }));
  shield.position.y = 1.25; group.add(shield); shield.visible = false;
  group.userData = { core, shield, arms, eyes, body, atlas: true }; return group;
}
function robot(type = 'drone', entity = {}) {
  if (type === 'boss' && entity.id === 'atlas') return atlasRobot();
  const group = new THREE.Group(); const heavy = type === 'heavy' || type === 'boss';
  if (type === 'rock') {
    const geometry = new THREE.SphereGeometry(1.0, 17, 13), vertices = geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i), k = 1 + .18 * Math.sin(x * 9 + z * 7) * Math.cos(y * 8 - x * 6);
      vertices.setXYZ(i, x * k, y * k * .9, z * k * 1.2);
    }
    geometry.computeVertexNormals(); const mesh = new THREE.Mesh(geometry, material(0x887568, .15, .95)); mesh.position.y = .9; mesh.castShadow = true; group.add(mesh);
    group.userData = { core: mesh }; return group;
  }
  const core = sphere(heavy ? .76 : .49, heavy ? 0x7f8790 : C.dark, group, 0, 1.08, 0);
  sphere(heavy ? .24 : .16, C.red, group, 0, 1.12, heavy ? -.69 : -.45, 1.2);
  for (const side of [-1, 1]) {
    box(heavy ? .56 : .32, .27, .72, 0x344c58, group, side * (heavy ? .83 : .6), .97, .03, .09);
    box(.17, .13, .42, C.red, group, side * (heavy ? .83 : .6), .96, -.46, .03, .3);
    cylinder(.14, .48, C.dark, group, side * .39, .42, .13);
  }
  if (heavy) {
    box(.8, .2, .45, 0xb8c3c8, group, 0, 1.8, -.03, .09);
    for (const side of [-1, 1]) {
      box(.45, .85, .44, 0x576d77, group, side * .58, .48, 0, .1);
      box(.55, .23, .75, 0x263e50, group, side * .58, .15, -.15, .08);
      cylinder(.12, .8, C.orange, group, side * .94, 1.45, .17, .3);
    }
  }
  if (type === 'charger') {
    for (const side of [-1, 1]) {
      const wheel = cylinder(.34, .21, C.dark, group, side * .6, .37, .05); wheel.rotation.z = Math.PI / 2;
      box(.16, .36, .25, C.orange, group, side * .37, 1.3, -.15, .06);
    }
  }
  if (type === 'mender') {
    // Repair equipment and a broad amber canopy distinguish this priority target.
    box(1.5, .18, .95, 0xe7a64b, group, 0, 1.58, .1, .08);
    for (const side of [-1, 1]) {
      const arm = box(.13, .8, .13, C.hull, group, side * .75, .65, -.4, .03); arm.rotation.z = side * .35;
      sphere(.1, C.red, group, side * .88, .25, -.4, 1);
    }
    cylinder(.11, .65, C.orange, group, 0, 1.9, .2, .5);
  }
  if (type === 'bomber') {
    box(1.4, .55, 1.3, 0x6c637f, group, 0, .58, .1, .16);
    for (const side of [-1, 1]) for (const z of [-.4, .4]) {
      const wheel = cylinder(.34, .28, C.dark, group, side * .76, .35, z); wheel.rotation.z = Math.PI / 2;
    }
    const cannon = cylinder(.3, 1.4, 0xd2d8d7, group, 0, 1.55, -.1); cannon.rotation.x = -.4;
    cylinder(.34, .16, C.red, group, 0, 2.18, -.38, 1);
  }
  const shield = new THREE.Mesh(new THREE.SphereGeometry(heavy ? 1.6 : .9, 24, 16), new THREE.MeshStandardMaterial({ color: 0x72cfff, emissive: 0x298dc8, emissiveIntensity: .8, transparent: true, opacity: .18, roughness: .12, metalness: .3, depthWrite: false }));
  shield.position.y = 1; shield.visible = false; group.add(shield);
  group.userData = { core, shield }; if (type === 'boss') group.scale.setScalar(2); return group;
}
function oriRobot() {
  const g = new THREE.Group(); sphere(.35, C.hull, g); const face = sphere(.29, C.dark, g, 0, 0, -.14); face.scale.set(1, .8, .8);
  for (const side of [-1, 1]) sphere(.063, C.teal, g, side * .105, .01, -.35, 1);
  cylinder(.025, .2, C.dark, g, .08, .4, 0); sphere(.064, C.orange, g, .08, .52, 0, .7);
  return g;
}
function cargoRover(large) {
  const g = new THREE.Group();
  box(large ? 2.2 : 1.3, .8, large ? 3.2 : 1.7, C.hull, g, 0, .7, 0, .19);
  box(large ? 1.9 : 1.05, .6, .15, C.dark, g, 0, 1.1, large ? -1.4 : -.7, .1);
  for (const side of [-1, 1]) {
    sphere(.12, C.teal, g, side * .32, 1.12, large ? -1.5 : -.81, .8);
    for (const z of [-.5, .5]) { const wheel = cylinder(.33, .23, C.dark, g, side * (large ? 1.13 : .67), .32, z * (large ? 2 : 1)); wheel.rotation.z = Math.PI / 2; }
  }
  if (large) for (const x of [-.55, .55]) {
    const seat = astronaut(C.green, true); seat.scale.setScalar(.55); seat.position.set(x, .6, .3); g.add(seat);
  }
  else box(.95, .44, .85, C.orange, g, 0, 1.25, .25, .12);
  return g;
}

export class WorldRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.compactDevice = (navigator.deviceMemory && navigator.deviceMemory <= 4) || matchMedia('(pointer:coarse)').matches;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.compactDevice ? 1.3 : 1.75));
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.35;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x0b253d);
    this.scene.fog = new THREE.FogExp2(0x123149, .008);
    this.camera = new THREE.PerspectiveCamera(43, 1, .1, 260);
    this.ambient = new THREE.HemisphereLight(0xc1f7ff, 0x233048, 2.6); this.scene.add(this.ambient);
    const sun = this.sun = new THREE.DirectionalLight(0xffd6a3, 3.8); sun.position.set(-16, 28, 14); sun.castShadow = true;
    sun.shadow.mapSize.set(this.compactDevice ? 1024 : 2048, this.compactDevice ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: .5, far: 90 });
    sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; this.scene.add(sun);
    const fill = this.fill = new THREE.DirectionalLight(0x6bd8ff, 2); fill.position.set(15, 10, -20); this.scene.add(fill);
    this.environment = new THREE.Group(); this.actors = new THREE.Group(); this.scene.add(this.environment, this.actors);
    const guideGeometry = new THREE.RingGeometry(.11, .19, 16); guideGeometry.rotateX(-Math.PI / 2);
    this.guide = new THREE.InstancedMesh(guideGeometry, new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .9, depthWrite: false }), 24);
    this.guide.count = 0; this.guide.frustumCulled = false; this.scene.add(this.guide); this.guidePoints = null;
    this.entities = new Map(); this.propModels = new Map(); this.warningModels = new Map(); this.effects = []; this.focus = new THREE.Vector3();
    this.ready = this.prepareAssets(); this.walls = []; this.presentation = null; this.visualTime = 0; this.aimLines = new Map(); this.healLines = new Map(); this.puddles = []; this.frameTimes = []; this.lastFrameAt = 0;
    this.viewModel = new THREE.Group(); this.viewModel.visible = false; this.camera.add(this.viewModel); this.scene.add(this.camera); this.recoil = 0;
    this.cockpit = new THREE.Group(); this.cockpit.visible = false; this.camera.add(this.cockpit);
    // A real camera-attached dashboard: the centre stays clear for targets,
    // with compact framing that fits narrow phone screens as well as desktop.
    box(.94,.07,.16,C.dark,this.cockpit,0,-.35,-.85,.015);
    box(.6,.018,.1,C.hull,this.cockpit,0,-.305,-.88,.008);
    for(const side of [-1,1]) {
      const rib=box(.026,.72,.026,C.hull,this.cockpit,side*.42,.01,-1.1,.006); rib.rotation.z=-side*.2;
      const panel=box(.17,.011,.095,C.teal,this.cockpit,side*.22,-.292,-.87,.007,.6); panel.rotation.x=.14;
      for(let i=0;i<3;i++) box(.012,.007,.017,C.orange,this.cockpit,side*.32,-.293,-.92+i*.035,.002,.3);
    }
    this.cockpit.traverse(node=>{ if(node.isMesh) { node.castShadow=false; node.receiveShadow=false; node.frustumCulled=false; } });
    this.turretSight = new THREE.Group(); this.turretSight.visible = false; this.camera.add(this.turretSight);
    for (const side of [-1, 1]) {
      box(.12,.15,.32,C.dark,this.turretSight,side*.29,-.29,-.62,.016);
      box(.065,.065,.34,C.hull,this.turretSight,side*.29,-.22,-.83,.01);
      box(.07,.015,.035,C.orange,this.turretSight,side*.29,-.185,-.74,.003,.5);
    }
    this.turretSight.traverse(node=>{if(node.isMesh){node.castShadow=false;node.receiveShadow=false;node.frustumCulled=false;}});
    this.raycaster = new THREE.Raycaster(); this.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.ori = oriRobot(); this.scene.add(this.ori);
    const starPositions = [];
    for (let i = 0; i < 900; i++) {
      const a = i * 2.399963, z = 1 - 2 * (i + .5) / 900, s = Math.sqrt(1 - z * z);
      starPositions.push(Math.cos(a) * s * 140, z * 120, Math.sin(a) * s * 140);
    }
    const starsGeometry = new THREE.BufferGeometry(); starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    this.scene.add(new THREE.Points(starsGeometry, new THREE.PointsMaterial({ color: 0xc0e8ff, size: .35, sizeAttenuation: true })));
    const planet = this.planet = createHomePlanet(); this.scene.add(planet);
    const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(30.2, 40, 24), new THREE.MeshBasicMaterial({ color: 0x79e6ff, transparent: true, opacity: .12, side: THREE.BackSide })); atmosphere.position.copy(planet.position); this.scene.add(atmosphere);
    this.resize(); this.resizeObserver = new ResizeObserver(() => this.resize()); this.resizeObserver.observe(canvas);
  }
  prepareAssets() {
    this.ready = loadModels().then(() => {
      if (this.viewModel.userData.rifle) return;
      const rifle = artModel('rifle', { depth: .38, accent: C.orange, rotation: Math.PI });
      rifle.position.set(.15, -.25, -.57); this.viewModel.add(rifle);
      const arm = cylinder(.044, .22, C.hull, this.viewModel, .17, -.25, -.35); arm.rotation.x = Math.PI / 2;
      const glove = sphere(.055, C.dark, this.viewModel, .14, -.22, -.48);
      const muzzle = sphere(.022, C.teal, this.viewModel, .15, -.095, -.77, 2); muzzle.visible = false;
      this.viewModel.userData = { rifle, arm, glove, muzzle };
      this.viewModel.traverse(node => { if (node.isMesh) node.castShadow = false; });
    });
    return this.ready;
  }
  disposeTree(root) {
    const geometries = new Set(), materials = new Set(), textures = new Set(), cachedShapes = new Set(shapes.values()), cachedMaterials = new Set(materialCache.values());
    root.traverse(node => {
      if (node.userData.animation) { node.userData.animation.mixer.stopAllAction(); node.userData.animation.mixer.uncacheRoot(node.userData.animation.mixer.getRoot()); }
      if (node.isSkinnedMesh) node.skeleton.dispose();
      if (!node.isMesh && !node.isSprite) return;
      if (node.isMesh && node.geometry && !node.geometry.userData.sharedAsset && !cachedShapes.has(node.geometry)) geometries.add(node.geometry);
      for (const m of Array.isArray(node.material) ? node.material : [node.material]) if (!m.userData.sharedAsset && !cachedMaterials.has(m)) { materials.add(m); if (m.map && !m.map.userData.sharedAsset) textures.add(m.map); }
    });
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
  }
  disposeLevel() { this.disposeTree(this.environment); this.disposeTree(this.actors); }
  placeArt(id, x, z, options = {}, y = 0, parent = this.environment) {
    const asset = artModel(id, options); if (!asset) return null;
    asset.position.set(x, y, z); parent.add(asset); return asset;
  }
  batchArchitecture() {
    this.environment.updateMatrixWorld(true);
    const batches = new Map(), remove = [];
    this.environment.traverse(node => {
      if (!node.isMesh || Array.isArray(node.material)) return;
      for (let at = node; at && at !== this.environment; at = at.parent) if (at.userData.dynamic) return;
      const geometry = node.geometry.clone().applyMatrix4(node.matrixWorld);
      const key = `${node.material.uuid}/${Object.keys(geometry.attributes).sort().join(',')}/${!!geometry.index}`;
      if (!batches.has(key)) batches.set(key, { material: node.material, geometries: [] });
      batches.get(key).geometries.push(geometry); remove.push(node);
    });
    const originals = new Set(remove.map(node => node.geometry));
    for (const node of remove) node.removeFromParent();
    for (const geometry of originals) if (!geometry.userData.sharedAsset && !new Set(shapes.values()).has(geometry)) geometry.dispose();
    for (const { material, geometries } of batches.values()) {
      const merged = mergeGeometries(geometries, false);
      if (merged) { merged.userData.sharedAsset = false; const mesh = new THREE.Mesh(merged, material); mesh.castShadow = mesh.receiveShadow = true; this.environment.add(mesh); }
      for (const geometry of geometries) geometry.dispose();
    }
  }
  setPresentation(shot = null) { this.presentation = shot ? { ...shot, elapsed: 0 } : null; }
  setGuide(points = []) {
    if (points === this.guidePoints) return; this.guidePoints = points;
    this.guide.count = Math.min(24, points.length);
    for (let i = 0; i < this.guide.count; i++) this.guide.setMatrixAt(i, new THREE.Matrix4().makeTranslation(points[i].x, .15, points[i].z));
    this.guide.instanceMatrix.needsUpdate = true;
  }
  resize() {
    const { width, height } = this.canvas.getBoundingClientRect(); this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height; this.camera.updateProjectionMatrix();
  }
  load(level) {
    this.disposeLevel();
    this.environment.clear(); this.actors.clear(); this.entities.clear(); this.propModels.clear(); this.warningModels.clear(); this.effects = [];
    this.level = level; this.walls = []; this.aimLines.clear(); this.healLines.clear(); this.puddles = []; this.laserModels = []; this.craneModels = [];
    const theme = level.theme || 'garden';
    const palette = ROUTE_PALETTES[level.route] || ({ space:[0x06132b,0xdbeaff,0x7789ef], garden: [0x0b253d, 0xffe1ae, 0x72d4cd], cargo: [0x211d3c, 0xffbe87, 0x969dff], interior: [0x081926, 0xb8dcff, 0x58d4e2], salvage: [0x1a243d, 0xd5e6ff, 0x62a5ee], reactor: [0x24191f, 0xffb97b, 0x858ddd], evacuation: [0x171c39, 0xffc19a, 0x8994f3], finale: [0x102c43, 0xffe0ac, 0x67d5eb] })[theme] || [0x0b253d,0xffe1ae,0x72d4cd];
    this.scene.background.setHex(palette[0]); this.scene.fog.color.setHex(palette[0]); this.sun.color.setHex(palette[1]); this.fill.color.setHex(palette[2]);
    const initialLighting=shipLighting(level);
    for(const key of ['sun','fill','ambient'])this[key].intensity=initialLighting[key];
    this.renderer.toneMappingExposure=initialLighting.exposure;
    for (const area of level.flight ? [] : level.areas) {
      box(area.w, .75, area.d, 0x102735, this.environment, area.x, -.43, area.z, .24);
      box(area.w - .16, .14, area.d - .16, theme === 'reactor' ? 0x404356 : C.floor, this.environment, area.x, -.02, area.z, .04);
      if (hasModel('floor')) {
        const columns = Math.ceil(area.w / 4), rows = Math.ceil(area.d / 4), tw = area.w / columns, td = area.d / rows;
        for (let ix = 0; ix < columns; ix++) for (let iz = 0; iz < rows; iz++) {
          const tile = this.placeArt('floor', area.x - area.w / 2 + tw * (ix + .5), area.z - area.d / 2 + td * (iz + .5), { width: tw * .99 }, .052);
          tile.scale.z = td / tw;
        }
      }
      for (const side of [-1, 1]) {
        box(.13, .15, area.d - .4, C.teal, this.environment, area.x + side * (area.w / 2 - .25), .07, area.z, .02, .7);
        if (area.w > 8) for (let z = -area.d / 2 + 2; z < area.d / 2; z += 6) {
          box(.25, 1.1, .25, C.hull, this.environment, area.x + side * (area.w / 2 - .3), .58, area.z + z);
          sphere(.095, C.orange, this.environment, area.x + side * (area.w / 2 - .3), 1.2, area.z + z, .7);
        }
      }
      // Functional station architecture: structural beams, windows and ribs.
      if (area.w >= 9 && area.d >= 9) {
        for (const side of [-1, 1]) {
          box(.45, .65, area.d - .4, 0x395764, this.environment, area.x + side * (area.w / 2 - .22), -.8, area.z, .08);
          for (let i = 0; i < 3; i++) {
            const x = area.x + side * (area.w / 2 - .16), z = area.z - area.d / 2 + 1.6 + i * (area.d - 3.2) / 2;
            box(.38, 2.8, .38, 0x416572, this.environment, x, -1.6, z, .07);
            box(.12, 1.2, .14, C.teal, this.environment, x - side * .21, -.7, z, .015, .3);
          }
        }
      }
    }
    for (const obstacle of level.obstacles || []) {
      const g = new THREE.Group(); g.position.set(obstacle.x, 0, obstacle.z); this.environment.add(g);
      if (obstacle.kind === 'planter') {
        box(obstacle.w, .62, obstacle.d, C.hull, g, 0, .3, 0, .13);
        box(obstacle.w - .17, .08, obstacle.d - .17, 0x263c30, g, 0, .64, 0);
        for (let i = 0; i < 7; i++) {
          const x = Math.sin(i * 18.4) * (obstacle.w - .5) / 2, z = Math.cos(i * 13.2) * (obstacle.d - .5) / 2;
          const leaf = sphere(.45, [0x278c74, 0x65b184, 0x539d68][i % 3], g, x, 1 + i % 2 * .24, z);
          leaf.scale.set(.75, 1.7, .8);
          if (i % 3 === 0) sphere(.16, 0xffb974, g, x, 1.78, z);
        }
      } else if (obstacle.kind === 'wall') {
        box(obstacle.w, 2.7, obstacle.d, C.dark, g, 0, 1.35, 0, .1);
        box(obstacle.w + .03, .17, obstacle.d + .03, C.teal, g, 0, 1.9, 0, .03, .2);
      } else {
        const machine = this.placeArt(theme === 'reactor' ? 'generator' : 'barrels', 0, 0, { width: obstacle.w * .94 }, 0, g);
        if (machine) { const size = machine.userData.assetSize; machine.scale.y = 1.35 / size.y; machine.scale.z = obstacle.d * .94 / size.z; }
        else box(obstacle.w, 1.2, obstacle.d, 0xc48141, g, 0, .6, 0, .12);
      }
    }
    // Exposed edges only: walls never cut across the connection between rooms.
    const inside = (x, z) => level.areas.some(a => Math.abs(x - a.x) < a.w / 2 - .02 && Math.abs(z - a.z) < a.d / 2 - .02);
    if (theme === 'interior' && !level.bridge && hasModel('wall')) for (const area of level.areas) {
      for (const side of [-1, 1]) for (const axis of ['x', 'z']) {
        const length = axis === 'x' ? area.d : area.w, pieces = Math.ceil(length / 2), step = length / pieces;
        for (let i = 0; i < pieces; i++) {
          const x = axis === 'x' ? area.x + side * area.w / 2 : area.x - area.w / 2 + (i + .5) * step;
          const z = axis === 'z' ? area.z + side * area.d / 2 : area.z - area.d / 2 + (i + .5) * step;
          if (inside(x + (axis === 'x' ? side * .15 : 0), z + (axis === 'z' ? side * .15 : 0))) continue;
          const wall = this.placeArt(i % 4 === 0 ? 'wallDetail' : 'wall', x + (axis === 'x' ? side * .28 : 0), z + (axis === 'z' ? side * .28 : 0), { width: step, rotation: axis === 'x' ? side * Math.PI / 2 : side > 0 ? 0 : Math.PI });
          wall.scale.y = 3.5 / wall.userData.assetSize.y; wall.userData.dynamic = true; wall.userData.front = side > 0; wall.userData.fullHeight = wall.scale.y; this.walls.push(wall);
        }
      }
    }
    for (const entity of [...level.props || []]) this.propModels.set(entity.id, this.addProp(entity));
    if (theme === 'garden' && !level.route) {
      const mainArea = level.areas.find(a => a.w >= 18) || level.areas[1];
      for (const zOffset of [-mainArea.d / 2 + .5, 0, mainArea.d / 2 - .5]) {
        const curve = new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => {
          const a = Math.PI * i / 16; return new THREE.Vector3(mainArea.x + Math.cos(a) * (mainArea.w / 2 - .6), Math.sin(a) * 6.3 + .3, mainArea.z + zOffset);
        }));
        const rib = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .08, 6, false), material(0x82afaa)); this.environment.add(rib);
      }
    }
    if (!level.flight && !level.bridge && !level.route) {
      this.placeArt('rescueShip', level.spawn.x - 11, level.spawn.z + 5, { width: 7.5, accent: C.orange, rotation: -.35 }, -.65);
      this.placeArt('dish', -22, -16, { height: 6, accent: C.teal, rotation: -.7 }, -2);
      const backdrop = distantHangar(level);
      this.placeArt(theme === 'garden' ? 'dome' : 'hangar', backdrop.x, backdrop.z, { width: backdrop.width, accent: theme === 'reactor' ? C.orange : C.teal, rotation: -.4 }, -5);
    }
    this.bridgeCrew=[]; this.roomLights=[]; this.flightScenery=[];
    if(level.bridge) {
      const width=level.areas[0].w;
      const depth=level.areas[0].d;
      // A broad forward window and low consoles preserve the camera's view.
      box(width,.3,.4,C.hull,this.environment,0,4.8,-level.areas[0].d/2);
      for(const x of [-width/2,-width/4,width/4,width/2]) box(.23,4.8,.23,C.hull,this.environment,x,2.4,-level.areas[0].d/2);
      for(const side of [-1,1]) {
        box(.35,3.7,depth,C.dark,this.environment,side*width/2,1.85,0);
        box(.4,.13,depth-.6,C.teal,this.environment,side*(width/2-.02),2.9,0,.02,.7);
        for(let z=-depth/2+3;z<depth/2-2;z+=5) box(.18,2.4,.45,C.hull,this.environment,side*(width/2-.16),1.3,z,.03);
      }
      box(width,.65,1.2,C.hull,this.environment,0,.38,-depth/2+.4,.15);
      box(width-1,.1,.28,C.teal,this.environment,0,.85,-depth/2+.7,.02,.7);
      // An elevated equipment ring gives the room a ceiling silhouette while
      // keeping the shared camera and first-person sightlines unobstructed.
      for(const side of [-1,1]) box(.6,.35,depth,C.hull,this.environment,side*(width/2-.3),4.8,0,.08);
      for(const x of [-8,8]) { this.placeArt('barrels',x,depth/2-2,{width:1.5,accent:C.green}); const plant=sphere(.65,C.green,this.environment,x,1.7,depth/2-2); plant.scale.set(.7,1.5,.7); }
      for(const contact of bridgeContacts(level)) {
        const crew=astronaut(contact.speaker==='sera' ? C.orange : C.teal,true); crew.userData.dynamic=true; crew.position.set(contact.x,0,contact.z); crew.rotation.y=.3; this.actors.add(crew); this.bridgeCrew.push(crew);
      }
    }
    if(level.darkShip) for(const prop of level.props.filter(p=>p.type==='leak')) {
      const panel=box(3.4,.15,1.2,C.orange,this.environment,prop.x,2.9,prop.z,.03,.2); panel.userData.dynamic=true;
      this.roomLights.push({id:prop.id,panel});
    }
    if(level.route) for(const [i,prop] of level.props.filter(p=>p.type==='beacon').entries()) {
      if(level.route==='prisma') this.placeArt('crystals',prop.x+3,prop.z,{width:3.5,accent:0xcba4ff,rotation:i},.1);
      else for(let j=0;j<5;j++) { const leaf=sphere(.22,level.route==='luma'?C.teal:C.green,this.environment,prop.x+Math.cos(j)*1.3,.8+j*.3,prop.z+Math.sin(j)*1.3,.55); leaf.scale.set(.5,1.7,.7); }
    }
    if(level.route) {
      const surface=new THREE.Mesh(new THREE.CircleGeometry(150,48),material(level.route==='prisma'?0x453356:level.route==='luma'?0x13657a:0xb2cfdb,.1,.18));
      surface.rotation.x=-Math.PI/2; surface.position.y=level.route==='vela'?-9:-1.8; surface.receiveShadow=true; this.environment.add(surface);
      for(const item of routeScenery(level)) {
        if(item.kind==='crystals') this.placeArt('crystals',item.x,item.z,{width:item.width,accent:0xcba4ff,rotation:item.rotation},item.y);
        else if(item.kind==='cloud') for(let j=0;j<3;j++) {
          const cloud=sphere(item.width*.45,0xdae7ed,this.environment,item.x+(j-1)*item.width*.38,-3.8+j%2,item.z,.04);
          cloud.scale.set(1.6,.4,1);
        } else {
          cylinder(item.width*.24,item.width*.35,0x194c63,this.environment,item.x,-.6,item.z);
          for(let j=0;j<5;j++) {
            const reef=sphere(item.width*.13,j%2?0x47d9c3:0xab90e8,this.environment,item.x+Math.sin(j*2.4)*item.width*.26,.2+j%3*.45,item.z+Math.cos(j*2.4)*item.width*.26,.25);
            reef.scale.set(.65,2.8,.7);
          }
        }
      }
    }
    if(level.flight) {
      for(let i=0;i<18;i++) this.placeArt('meteor',Math.sin(i*2.4)*63,-10+Math.cos(i*2.4)*59,{width:1.5+i%4,rotation:i},-2-i%5);
      if(level.derelict) { const ark=starship(true); ark.scale.setScalar(6); ark.position.set(0,-7,-29); ark.rotation.y=Math.PI/2; this.environment.add(ark); }
      if(level.bigShip) {
        const ally=starship(false); ally.userData.dynamic=true; ally.position.set(8,1,-30); this.environment.add(ally); this.flightScenery.push(ally);
      }
      if(level.finalAward) {
        const station=this.placeArt('structure',0,-60,{width:32,accent:C.teal},-5);
        if(station) for(const side of [-1,1]) this.placeArt('dome',side*13,-60,{width:14,accent:C.green},-3);
      }
    }
    if (theme === 'salvage') for (let i = 0; i < 7; i++) this.placeArt(i % 2 ? 'meteor' : 'crystals', -22 + i * 8, -30 - i % 3 * 8, { width: 3 + i % 3 * 2, rotation: i }, -2 - i % 4);
    if (hasModel('floor')) this.batchArchitecture();
    for (const hazard of level.hazards || []) if (hazard.type === 'leak') {
      const water = new THREE.Mesh(new THREE.CircleGeometry(hazard.radius, 40), new THREE.MeshStandardMaterial({ color: 0x57cde9, emissive: 0x2a6da1, emissiveIntensity: .28, transparent: true, opacity: .55, roughness: .16, metalness: .5, depthWrite: false }));
      water.rotation.x = -Math.PI / 2; water.position.set(hazard.x, .18, hazard.z); water.userData.linked = hazard.linked; this.actors.add(water); this.puddles.push(water);
    }
    for (const hazard of level.hazards || []) if (hazard.type === 'laser') {
      const g = new THREE.Group(); g.position.set(hazard.x, .15, hazard.z); this.actors.add(g);
      const glow = new THREE.MeshBasicMaterial({ color: C.orange, transparent: true, opacity: .3, depthWrite: false });
      const floor = new THREE.Mesh(new THREE.BoxGeometry(hazard.w, .035, hazard.d), glow); g.add(floor);
      const beams = new THREE.Group(); g.add(beams);
      const beamMaterial = new THREE.MeshBasicMaterial({ color: C.red, transparent: true, opacity: .8, depthWrite: false });
      for (const y of [.4, .85, 1.3]) { const beam = new THREE.Mesh(new THREE.BoxGeometry(hazard.w, .035, .045), beamMaterial); beam.position.y = y; beams.add(beam); }
      for (const side of [-1, 1]) { cylinder(.17, 1.8, C.dark, g, side * (hazard.w / 2), .8, 0); sphere(.12, C.red, g, side * (hazard.w / 2), 1.3, 0, .7); }
      this.laserModels.push({ g, glow, beams, hazard });
    }
    this.focus.set(level.spawn.x, 0, level.spawn.z); this.camera.position.set(level.spawn.x + 10, 19, level.spawn.z + 20);
  }
  addProp(entity) {
    const g = new THREE.Group(); g.position.set(entity.x, 0, entity.z); this.environment.add(g);
    g.userData.dynamic = true;
    if(this.level.flight && entity.type==='exit') {
      const ring=new THREE.Mesh(new THREE.TorusGeometry(2.1,.14,8,48),material(C.teal,.3,.3,1)); ring.position.y=1.6; g.add(ring);
      for(const side of [-1,1]) { const wing=artModel('beacon',{height:1.8,accent:C.teal}); if(wing) {wing.position.set(side*2.6,.2,0);g.add(wing);} }
    } else if (entity.type === 'captainChair') {
      cylinder(.85,.3,C.dark,g,0,.15,0); cylinder(.22,.75,C.hull,g,0,.55,0);
      box(1.3,.3,1.25,C.dark,g,0,1,0,.16); box(1.3,1.45,.3,C.hull,g,0,1.72,.52,.18);
      box(1.04,1.15,.13,C.dark,g,0,1.76,.32,.12);
      for(const side of [-1,1]) { box(.28,.7,1.15,C.hull,g,side*.72,1.3,0,.12); box(.23,.045,.55,C.teal,g,side*.72,1.67,-.2,.025,.4); }
    } else if (entity.type === 'crane') {
      box(.8, 1.2, .7, C.hull, g, 0, .6, 0, .14); box(.7, .4, .08, C.teal, g, 0, 1.4, -.25, .04, .6);
      const hook = new THREE.Group(); this.actors.add(hook);
      cylinder(.06, 2.8, C.dark, hook, 0, 4.1, 0); cylinder(.38, .2, C.orange, hook, 0, 2.7, 0, .3);
      for (const side of [-1, 1]) box(.1, .48, .13, C.hull, hook, side * .25, 2.42, 0, .03);
      const target = new THREE.Mesh(new THREE.RingGeometry(.65, .73, 32), new THREE.MeshBasicMaterial({ color: entity.id.endsWith('a') ? C.orange : C.teal, transparent: true, opacity: .9, side: THREE.DoubleSide })); target.rotation.x = -Math.PI / 2; target.position.y = .2; hook.add(target);
      this.craneModels.push({ id: entity.id, hook });
      box(.35, 6.5, .35, C.hull, g, 0, 3.25, 0, .05); box(.35, .35, 21, C.hull, g, 0, 6.5, -10, .05);
    } else if (entity.type === 'freight') {
      box(2.9, .4, 2.5, C.hull, g, 0, .45, 0, .14);
      for (const side of [-1, 1]) box(.22, .7, 2.6, entity.colorId === 1 ? C.orange : C.teal, g, side * 1.3, .65, 0, .05);
      numberPlate(entity.colorId, g, 0, 1.4, 0);
    } else if (entity.type === 'freightSocket') {
      box(3.5, .14, 3, C.dark, g, 0, .1, 0, .08);
      for (const side of [-1, 1]) box(.12, .16, 3, entity.colorId === 1 ? C.orange : C.teal, g, side * 1.7, .18, 0, .03, .6);
      numberPlate(entity.colorId, g, 0, .8, 0);
    } else if (entity.type === 'checkpoint') {
      for (const side of [-1, 1]) { cylinder(.18, 3.2, C.hull, g, side * 3.4, 1.6, 0); sphere(.22, C.teal, g, side * 3.4, 3.1, 0, 1); }
      box(7.2, .24, .3, C.hull, g, 0, 3.4, 0, .07); numberPlate(entity.order, g, 0, 3.5, -.15);
    } else if (entity.type === 'relay') {
      cylinder(.62, .2, C.dark, g, 0, .1, 0); cylinder(.12, 1.6, C.hull, g, 0, .9, 0);
      const dish = new THREE.Group(); dish.position.y = 1.9; g.add(dish); g.userData.dial = dish;
      const reflector = new THREE.Mesh(new THREE.SphereGeometry(.72, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), material(C.hull, .6, .3)); reflector.rotation.x = Math.PI / 2; dish.add(reflector);
      const arm = cylinder(.06, .9, C.orange, dish, 0, 0, -.45, .6); arm.rotation.x = Math.PI / 2;
      sphere(.13, C.orange, dish, 0, 0, -.9, 1);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        sphere(.1, i === entity.targetDial ? C.teal : C.hull, g, Math.sin(a) * .65, .25, Math.cos(a) * .65, i === entity.targetDial ? 1 : 0);
      }
    } else if (entity.type === 'beacon') {
      cylinder(.6, .25, C.dark, g, 0, .12, 0); cylinder(.18, 1.8, C.hull, g, 0, 1, 0);
      for (const y of [.6, 1.3, 2]) cylinder(.4, .13, C.orange, g, 0, y, 0, .6);
      const progress = box(.9, .1, .15, C.teal, g, 0, 2.3, 0, .03, 1); g.userData.progress = progress;
      sphere(.18, C.teal, g, 0, 2, 0, 1);
    } else if (entity.type === 'sync') {
      cylinder(1.1, .17, C.dark, g, 0, .09, 0); box(.65, 1.15, .45, C.hull, g, 0, .7, -.45, .12);
      const display = box(.55, .35, .07, C.orange, g, 0, 1.33, -.68, .04, .7); display.rotation.x = -.3;
      const progress = box(.7, .1, .14, C.teal, g, 0, 1.62, -.45, .03, 1); g.userData.progress = progress;
      for (const side of [-1, 1]) box(.11, .3, .8, C.teal, g, side * .75, .2, .08, .04, .5);
    } else if (['terminal', 'sequence'].includes(entity.type)) {
      box(.8, 1.1, .7, C.hull, g, 0, .55, 0);
      const screen = box(.9, .56, .08, C.teal, g, 0, 1.3, -.03, .045, .5); screen.rotation.x = -.45;
      if (entity.type === 'sequence') for (let i = 0; i < entity.order; i++) sphere(.045, C.orange, g, -.2 + i * .2, 1.42, -.16, 1);
    } else if (['gate', 'exit'].includes(entity.type)) {
      for (const x of [-2, 2]) box(.55, 3.5, .8, C.hull, g, x, 1.75, 0, .15);
      box(4.5, .55, .8, C.hull, g, 0, 3.5, 0, .15);
      box(3.5, .1, .4, C.orange, g, 0, 3.15, 0, .03, 1);
      const inner = box(3.5, 2.7, .13, 0x377488, g, 0, 1.6, .25, .02); g.userData.door = inner;
    } else if (['reactor', 'generator'].includes(entity.type)) {
      cylinder(1.3, .36, C.dark, g, 0, .18, 0); cylinder(.7, 2.2, C.teal, g, 0, 1.3, 0, .7);
      for (const y of [.6, 1.5, 2.4]) cylinder(1.05, .17, C.hull, g, 0, y, 0);
    } else if (entity.type === 'cell') {
      cylinder(.32, .65, C.hull, g, 0, .5, 0); cylinder(.34, .38, C.orange, g, 0, .5, 0, .6);
      box(.4, .12, .18, C.dark, g, 0, .9, 0, .04);
    } else if (entity.type === 'socket') {
      cylinder(.9, .24, C.dark, g, 0, .12, 0); cylinder(.55, .12, entity.id==='jump-socket' ? 0x42aaff : C.orange, g, 0, .25, 0, .65);
      for (const side of [-1, 1]) box(.13, .85, .6, C.hull, g, side * .5, .58, 0);
    } else if (entity.type === 'leak') {
      const pipe = cylinder(.25, 1.6, 0x778f94, g, 0, .6, 0); pipe.rotation.x = Math.PI / 2;
      const valve = new THREE.Mesh(new THREE.TorusGeometry(.38, .055, 8, 20), material(C.orange)); valve.position.set(0, 1.15, 0); valve.rotation.x = Math.PI / 2; g.add(valve);
      const steam = sphere(.38, C.teal, g, .1, 1.8, 0, .4); steam.scale.set(.6, 1.6, .6); g.userData.steam = steam;
    } else if (entity.type === 'cache') {
      box(.9, .62, .65, C.hull, g, 0, .35, 0, .12); box(.82, .13, .58, C.orange, g, 0, .62, 0, .05, .4);
    } else if (entity.type === 'turret') {
      cylinder(.9, .4, C.dark, g, 0, .2, 0); cylinder(.38, 1.3, C.hull, g, 0, .9, 0);
      const head = new THREE.Group(); head.position.y = 1.7; g.add(head);
      box(1.15, .6, .9, C.orange, head, 0, 0, 0, .16);
      for (const side of [-1, 1]) box(.25, .25, 1.6, C.dark, head, side * .4, 0, -.65, .07);
      g.userData.head = head;
    }
    const assetId = ({ terminal: 'console', sequence: 'console', generator: 'generator' })[entity.type];
    if (assetId && hasModel(assetId)) {
      g.clear(); this.placeArt(assetId, 0, 0, { height: entity.type === 'generator' ? 2.4 : 1.55, accent: C.teal, rotation: Math.PI }, 0, g);
    }
    const ring = new THREE.Mesh(new THREE.RingGeometry(.82, .9, 36), new THREE.MeshBasicMaterial({ color: C.orange, transparent: true, opacity: .8, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .09; g.add(ring); g.userData.ring = ring;
    if (this.level.flight && entity.type === 'beacon') ring.scale.setScalar(interactionRadius(this.level, entity) / .9);
    return g;
  }
  entityModel(entity) {
    if (this.level.flight && ['player','enemy'].includes(entity.kind)) return starship(entity.kind==='player' ? this.level.bigShip : entity.flagship,entity.kind==='enemy');
    if (entity.kind === 'player' && entity.travelMode === 'courier') {
      const rover = hasModel('rover') ? artModel('rover', { width: 2.5, accent: entity.id === 'p2' ? C.teal : C.orange }) : cargoRover(false);
      const planter = new THREE.Group(); planter.position.set(0, 1.05, .5); rover.add(planter);
      box(1.25, .3, .8, C.hull, planter, 0, 0, 0); box(1.1, .04, .7, 0x274335, planter, 0, .17, 0);
      for (const x of [-.35, 0, .35]) { cylinder(.03, .36, C.green, planter, x, .35, 0); const leaf = sphere(.13, C.green, planter, x + .07, .41, 0); leaf.scale.set(1, .3, .7); }
      rover.userData.vehicle = true; return rover;
    }
    if (entity.kind === 'player') return astronaut(entity.id === 'p2' ? C.teal : C.orange, false, Boolean(this.level?.playMode || this.level?.noCombat));
    if (entity.kind === 'civilian') return astronaut(C.green, true);
    if (entity.kind === 'enemy') {
      if (entity.type === 'pirate') return astronaut(C.red,false,false);
      if (entity.type === 'rock' && hasModel('meteor')) { const meteor = artModel('meteor', { width: 2.4 }); meteor.userData.core = meteor.children[0]; return meteor; }
      return robot(entity.type, entity);
    }
    if (entity.kind === 'escort') return cargoRover(entity.id !== 'pip');
    const group = new THREE.Group();
    if (entity.kind === 'bullet') {
      const bolt = sphere(entity.hostile ? .16 : .12, entity.color || (entity.hostile ? C.red : C.teal), group, 0, 0, 0, 2); bolt.scale.set(1, 1, 3.4);
    } else if (entity.kind === 'pickup') {
      cylinder(.23, .48, C.hull, group, 0, 0, 0); cylinder(.25, .25, entity.type === 'health' ? C.green : C.orange, group, 0, 0, 0, .7);
    }
    return group;
  }
  sync(state, dt) {
    const now = performance.now();
    if (this.lastFrameAt && now - this.lastFrameAt < 500) { this.frameTimes.push(now - this.lastFrameAt); if (this.frameTimes.length > 120) this.frameTimes.shift(); }
    this.lastFrameAt = now;
    this.visualTime += dt;
    const fov = cameraFov(state.camera, this.camera.aspect, Boolean(this.presentation));
    if (this.camera.fov !== fov) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    const alive = new Set();
    for (const entity of [...state.players, ...state.enemies, ...state.civilians, ...state.bullets, ...state.pickups, ...(state.escort ? [state.escort] : [])]) {
      if (entity.dead || entity.rescued || entity.collected) continue;
      alive.add(entity.id);
      let model = this.entities.get(entity.id);
      if (!model) { model = this.entityModel(entity); this.entities.set(entity.id, model); this.actors.add(model); }
      model.position.set(entity.x, entity.kind === 'bullet' ? 1 : entity.kind === 'pickup' ? .65 + Math.sin(state.time * 3 + entity.x) * .12 : 0, entity.z);
      model.rotation.y = entity.angle || 0;
      if (entity.kind === 'player' || entity.kind === 'civilian') {
        const data = model.userData;
        poseCrew(model, entity, state.time, dt);
        // Keep the crew locatable after a hit, dodge or save restoration.
        // The short protection halo replaces the old whole-character flashing.
        model.visible = !(this.level.flight && entity.id === 'p2');
        if(data.spacecraft) {
          model.position.y=.2+Math.sin(state.time*2)*.06;
          for(const flame of data.flames) flame.scale.z=1.4+Math.min(3,entity.speed*.3)+Math.sin(state.time*16)*.2;
          const launch=Math.max(0,Math.min(1,((state.droneBurstUntil||0)-state.time)/2));
          for(const [i,drone] of data.drones.entries()) {
            const radius=3.4+Math.sin(launch*Math.PI)*8;
            drone.position.set(Math.cos(state.time*.7+i*Math.PI)*radius,1.3+launch,Math.sin(state.time*.7+i*Math.PI)*radius*.82);
            drone.rotation.y=state.time*.7+i*Math.PI;
          }
        }
        if (entity.kind === 'player') {
          if (!data.shield) { data.shield = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 16), new THREE.MeshBasicMaterial({ color: C.teal, transparent: true, opacity: .2, depthWrite: false })); data.shield.position.y = 1; model.add(data.shield); }
          const guarding=this.level.flight ? state.players.some(crew=>crew.shielding) : entity.shielding;
          data.shield.visible = !!guarding || (!this.presentation && entity.hp > 0 && entity.invincible > 0);
          data.shield.material.opacity = guarding ? .2 : .1;
          const radius=this.level.flight && this.level.bigShip ? 5 : entity.role === 'vanguard' ? 4 : 3.2;
          data.shield.scale.set(guarding ? radius/1.25 : 1, this.level.flight ? 1.6 : 1, guarding ? radius/1.25 : 1);
          if (!data.cargo) {
            data.cargo = new THREE.Group(); data.cargo.position.set(-.44, 1.12, .3); model.add(data.cargo);
            cylinder(.19, .58, C.orange, data.cargo, 0, 0, 0);
            cylinder(.2, .08, C.dark, data.cargo, 0, .32, 0); cylinder(.2, .08, C.dark, data.cargo, 0, -.32, 0);
            box(.1, .3, .028, C.teal, data.cargo, 0, 0, .192, .02, .6);
          }
          data.cargo.visible = Boolean(entity.carry);
          if (!data.rigged && data.body) { if (entity.hp <= 0) { data.body.rotation.z = -Math.PI / 2; data.body.position.y = .5; } else data.body.rotation.z = 0; }
        }
      } else if (entity.kind === 'enemy') {
        model.position.y = entity.type === 'pirate' && !this.level.flight ? 0 : .1 + Math.sin(state.time * 3 + entity.x) * .13;
        if (entity.type === 'pirate' && !this.level.flight) poseCrew(model,{...entity,speed:entity.engaged?1.1:0},state.time,dt);
        if (model.userData.shield) model.userData.shield.visible = entity.shieldedBy?.some(id => !state.activated?.includes(id)) || entity.phaseGuards?.some(id => state.enemies.some(e => e.id === id && !e.dead)) || false;
        const size = entity.type === 'boss' ? 2 : 1; model.scale.setScalar(size * (entity.hitFlash > 0 ? 1.035 : 1));
        if (model.userData.atlas) {
          const slam = state.warnings.find(w => w.type === 'slam' && w.owner === entity.id);
          const lift = slam ? Math.min(1, (slam.duration - slam.remaining) / .3) : 0;
          for (const arm of model.userData.arms) arm.rotation.x = THREE.MathUtils.damp(arm.rotation.x, -lift * 2.65, slam ? 14 : 24, dt);
          model.userData.body.position.y = slam ? -.08 * Math.sin(lift * Math.PI / 2) : 0;
        }
      }
      else if (entity.kind === 'escort') syncEscortDockShield(model, entity);
      else if (entity.kind === 'pickup') model.rotation.y = state.time * 1.5;
    }
    for (const [id, model] of this.entities) if (!alive.has(id)) { this.disposeTree(model); this.actors.remove(model); this.entities.delete(id); }
    const aiming = new Set();
    for (const enemy of state.enemies) if (!enemy.dead && (enemy.windup > 0 || enemy.aimTime > 0)) {
      aiming.add(enemy.id); let stripe = this.aimLines.get(enemy.id);
      if (!stripe) { stripe = new THREE.Mesh(new THREE.BoxGeometry(.18, .025, 1), new THREE.MeshBasicMaterial({ color: enemy.type === 'charger' ? C.orange : C.red, transparent: true, opacity: .8, depthWrite: false })); this.actors.add(stripe); this.aimLines.set(enemy.id, stripe); }
      const length = enemy.type === 'charger' ? 7 : 17;
      const x = enemy.type === 'charger' ? enemy.chargeX : -Math.sin(enemy.shotAngle), z = enemy.type === 'charger' ? enemy.chargeZ : -Math.cos(enemy.shotAngle);
      stripe.position.set(enemy.x + x * length / 2, .19, enemy.z + z * length / 2); stripe.rotation.y = Math.atan2(x, z); stripe.scale.z = length;
      stripe.material.opacity = .45 + .4 * Math.abs(Math.sin(state.time * 8));
    }
    for (const [id, stripe] of this.aimLines) if (!aiming.has(id)) { stripe.removeFromParent(); stripe.geometry.dispose(); stripe.material.dispose(); this.aimLines.delete(id); }
    // A repair drone's effect must be visible: this beam explains why another
    // robot regains health and gives players a readable priority target.
    const healing = new Set();
    for (const source of state.enemies) {
      if (source.dead || source.stun > 0 || !source.healingTarget) continue;
      const target = state.enemies.find(e => e.id === source.healingTarget && !e.dead); if (!target) continue;
      healing.add(source.id); let beam = this.healLines.get(source.id);
      if (!beam) { beam = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, 1, 8), new THREE.MeshBasicMaterial({ color: C.orange, transparent: true, opacity: .7, depthWrite: false })); this.actors.add(beam); this.healLines.set(source.id, beam); }
      const from = new THREE.Vector3(source.x, 1.3, source.z), to = new THREE.Vector3(target.x, 1.2, target.z), delta = to.clone().sub(from);
      beam.position.copy(from).add(to).multiplyScalar(.5); beam.scale.y = delta.length(); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
      beam.material.opacity = .5 + Math.sin(state.time * 9) * .15;
    }
    for (const [id, beam] of this.healLines) if (!healing.has(id)) { this.disposeTree(beam); beam.removeFromParent(); this.healLines.delete(id); }
    const p = state.players[0];
    this.planet.rotation.y = this.visualTime * .0015;
    // Shadow coverage travels with the crew on the longer exterior routes.
    const lightX = Math.round(this.focus.x * 4) / 4, lightZ = Math.round(this.focus.z * 4) / 4;
    this.sun.position.set(lightX - 16, 28, lightZ + 14); this.sun.target.position.set(lightX, 0, lightZ); this.sun.target.updateMatrixWorld();
    for (const puddle of this.puddles) { puddle.visible = !state.repaired.includes(puddle.userData.linked); puddle.material.opacity = .46 + Math.sin(this.visualTime * 2) * .06; }
    for (const laser of this.laserModels || []) {
      const phase = state.hazardSuppressedUntil > state.time ? 'safe' : laserPhase(laser.hazard, state.time);
      laser.glow.color.setHex(phase === 'safe' ? C.teal : phase === 'warning' ? C.orange : C.red);
      laser.glow.opacity = phase === 'warning' ? .18 + Math.abs(Math.sin(state.time * 6)) * .2 : .23;
      laser.beams.visible = phase === 'active';
    }
    this.viewModel.visible = state.camera === 'first' && !this.presentation && p.hp > 0 && !p.turret && p.travelMode === 'walk' && !this.level.noCombat;
    this.cockpit.visible = Boolean(state.camera === 'first' && !this.presentation && this.level.flight && p.hp > 0);
    this.cockpit.scale.x = Math.min(1,Math.max(.42,this.camera.aspect));
    this.turretSight.visible = Boolean(state.camera === 'first' && !this.presentation && p.hp > 0 && p.turret);
    this.turretSight.scale.x = Math.min(1, Math.max(.42, this.camera.aspect));
    if (state.events.some(e => e.type === 'shot' && e.playerId === p.id)) this.recoil = 1;
    this.recoil = Math.max(0, this.recoil - dt * 8);
    this.viewModel.position.set(Math.sin(state.time * 8) * Math.min(.012, p.speed * .003), Math.abs(Math.sin(state.time * 8)) * Math.min(.009, p.speed * .002)-(p.reloadTime>0?.16:0), this.recoil * .045);
    for(const crew of this.bridgeCrew) poseCrew(crew,{hp:100,speed:0},state.time,dt);
    for(const room of this.roomLights) room.panel.material=material(state.repaired.includes(room.id)?C.teal:C.orange,.2,.6,state.repaired.includes(room.id)?1.2:.15);
    const lighting=shipLighting(this.level,state.repaired), lightingBlend=Math.min(1,dt*2.4);
    for(const key of ['sun','fill','ambient']) this[key].intensity+=(lighting[key]-this[key].intensity)*lightingBlend;
    this.renderer.toneMappingExposure+=(lighting.exposure-this.renderer.toneMappingExposure)*lightingBlend;
    for(const ally of this.flightScenery) { ally.position.x=8+Math.sin(state.time*.15)*3; ally.position.y=1+Math.sin(state.time*.8)*.25; }
    if (this.viewModel.userData.muzzle) { const flash = this.viewModel.userData.muzzle; flash.visible = this.recoil > .7; flash.scale.setScalar(p.weapon === 'scatter' ? 1.8 : 1); flash.material = material(p.weapon === 'scatter' ? C.orange : p.weapon === 'arc' ? 0xbaabff : C.teal, .25, .43, 2); }
    // ORI remains present in story shots and overhead play. In first person
    // she speaks through the radio, never as a near-camera opaque obstruction.
    this.ori.visible = !this.level.flight && companionVisible(state.camera, Boolean(this.presentation));
    this.ori.position.set(p.x - 1.15, 2.1 + Math.sin(state.time * 2) * .17, p.z + .3); this.ori.rotation.y = p.angle * .35;
    const framing = crewFraming(state.players, this.camera.aspect, this.canvas.clientWidth < 900 && this.canvas.clientHeight < 550);
    if (state.players.some(p => p.crane) && !this.presentation) { framing.x = 0; framing.z = 2; framing.zoom = Math.max(framing.zoom, 1.6); }
    // One interpolation toward the shared target. Interpolating toward player
    // 1 first and then the midpoint biased every cooperative camera frame.
    this.focus.lerp(new THREE.Vector3(framing.x, .3, framing.z), Math.min(1, dt * 7));
    if (this.presentation) {
      const shot = this.presentation; shot.elapsed += dt;
      const at = storySubject(state, shot.sceneId), fx = at.x, fz = at.z;
      const drift = cinematicCameraDrift(shot.motion, shot.elapsed);
      const framing = this.camera.aspect < .8 ? 1.45 : 1;
      this.camera.position.set(fx + (8 + drift.x) * framing * drift.zoom, (6.5 + drift.y) * framing, fz + (at.front ? -11 : 11) * framing * drift.zoom); this.camera.lookAt(fx, at.height, fz);
      this.ori.position.set(p.x - 1.15, 2.1 + Math.sin(this.visualTime * 2) * .12, p.z + .3);
    } else if (state.camera === 'first') {
      const pose = firstPersonPose(this.level, p); this.camera.position.set(...pose.position); this.camera.lookAt(...pose.target);
      const own = this.entities.get(p.id); if (own) own.visible = false;
    } else {
      const zoom = framing.zoom;
      const [x, y, z] = overviewOffset(this.level);
      this.camera.position.copy(this.focus).add(new THREE.Vector3(x * zoom, y * zoom, z * zoom)); this.camera.lookAt(this.focus);
    }
    for (const wall of this.walls) wall.scale.y = wall.userData.fullHeight * (state.camera === 'first' && !this.presentation || !wall.userData.front ? 1 : .22);
    for (const prop of state.props || []) {
      const model = this.propModels.get(prop.id); if (!model) continue;
      if (prop.type === 'freight') model.position.set(prop.x, prop.lifted ? 1.9 : 0, prop.z);
      model.visible = propVisible(prop, p, state.camera === 'first', Boolean(this.presentation));
      model.userData.ring.visible = !prop.active;
      if (model.userData.steam) model.userData.steam.visible = !prop.active;
      if (model.userData.dial) model.userData.dial.rotation.y = (prop.dial || 0) * Math.PI / 2;
      if (model.userData.progress) model.userData.progress.scale.x = Math.max(.03, prop.progress || 0);
      if (model.userData.door) model.userData.door.position.y = prop.active ? 4.5 : 1.6;
      if (model.userData.head) { const operator = state.players.find(p => p.turret === prop.id); if (operator) model.userData.head.rotation.y = operator.angle; }
    }
    for (const { id, hook } of this.craneModels || []) { const crane = state.props.find(p => p.id === id); if (crane) hook.position.set(crane.hookX, 0, crane.hookZ); }
    const warnings = new Set();
    for (const warning of state.warnings || []) {
      warnings.add(warning.id); let mesh = this.warningModels.get(warning.id);
      if (!mesh) { mesh = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 48), new THREE.MeshBasicMaterial({ color: C.orange, side: THREE.DoubleSide, transparent: true, opacity: .8, depthWrite: false })); mesh.rotation.x = -Math.PI / 2; this.actors.add(mesh); this.warningModels.set(warning.id, mesh); }
      mesh.position.set(warning.x, .12, warning.z); mesh.scale.setScalar(warning.radius * (.6 + .4 * (1 - warning.remaining / warning.duration)));
      mesh.material.opacity = .45 + .4 * Math.abs(Math.sin(state.time * 9));
    }
    for (const [id, mesh] of this.warningModels) if (!warnings.has(id)) { this.actors.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); this.warningModels.delete(id); }
    for (const event of state.events || []) if (['hit', 'defeat', 'boss-defeat', 'rescue', 'nova', 'impact', 'repair'].includes(event.type)) this.burst(event.x, event.z, event.type);
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i]; e.life -= dt; e.mesh.position.addScaledVector(e.velocity, dt); e.velocity.y -= dt * 4;
      e.mesh.scale.setScalar(Math.max(0, e.life * 2));
      if (e.life <= 0) { this.actors.remove(e.mesh); this.effects.splice(i, 1); }
    }
    this.renderer.render(this.scene, this.camera);
  }
  performanceReport() {
    const total = this.frameTimes.reduce((sum, value) => sum + value, 0), info = this.renderer.info;
    return { recentFps: total ? Math.round(1000 * this.frameTimes.length / total) : null, drawCalls: info.render.calls, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures, pixelRatio: this.renderer.getPixelRatio() };
  }
  burst(x, z, type) {
    const count = type === 'nova' ? 32 : type === 'defeat' ? 12 : 5;
    for (let i = 0; i < count; i++) {
      const mesh = sphere(.08, type === 'rescue' ? C.green : type === 'nova' ? C.teal : C.orange, this.actors, x, 1, z, 1);
      const a = i * 2.3999, speed = type === 'nova' ? 12 : 2.5;
      this.effects.push({ mesh, life: .6 + (i % 4) * .08, velocity: new THREE.Vector3(Math.cos(a) * speed, 1 + i % 3, Math.sin(a) * speed) });
    }
  }
  pointerToWorld(x, y) {
    const rect = this.canvas.getBoundingClientRect();
    this.raycaster.setFromCamera(new THREE.Vector2((x - rect.left) / rect.width * 2 - 1, -(y - rect.top) / rect.height * 2 + 1), this.camera);
    return this.raycaster.ray.intersectPlane(this.floorPlane, new THREE.Vector3());
  }
  project(x, y, z) {
    const p = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: (p.x + 1) * .5 * this.canvas.clientWidth, y: (1 - p.y) * .5 * this.canvas.clientHeight, visible: p.z > -1 && p.z < 1 };
  }
}
