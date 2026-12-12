import './style.css';
import './app.css';
import './reborn.css';
import './cinematic-motion.css';
import './celebration-video.css';
import { version as VERSION } from '../package.json';
import { WorldRenderer } from './renderer.js';
import { GameSession, distance } from './engine.js';
import { CHAPTERS, WEAPONS, UPGRADES, DECISIONS, endingFor } from './campaign.js';
import { freshProfile, validateProfile, buyUpgrade, upgradeCost, makeChoice } from './progression.js';
import { Controls, keyLabel, validKey, keysForMode, recommendedKeys, KEY_BINDING_ORDER } from './controls.js';
import { continuation, newAdventure, validateStory, restartStoryFlags } from './persistence.js';
import { LANGUAGES, localeFor, initialLocale, localizedText } from './localization.js';
import { SoundDirector } from './audio.js';
import { flagIcon } from './flags.js';
import { controlSchema, validateControlHold } from './control-contract.js';
import { createPlatform } from './platform.js';
import { navigationGuide } from './navigation.js';
import { placeWaypoint, aimClearance } from './hud-layout.js';
import { GUIDANCE_COPY, bossProtection, escortThreatCounts, shieldRobotCount } from './guidance.js';
import { mayReplaceToast, toastReadingTime, interactionPercent, objectiveToast } from './feedback.js';
import { storyArtClass, chapterArtKeys } from './story-art.js';
import { createImageWarmer } from './image-preload.js';
import { createNarrationGate } from './narration-gate.js';
import { createLoadRequestGate, gameplayEntryScreen } from './load-gate.js';
import { trapDialogFocus, dismissesMenuOverlay } from './dialog-focus.js';
import { REBORN_COPY } from './reborn-copy.js';
import { ROLES, rankFor, sanitizeName } from './rpg.js';
import { mixLevel, musicScene, cinematicMusic } from './score.js';
import { DEVICE_COPY } from './device-copy.js';
import { MODE_COPY } from './playmode-copy.js';
import { EXTERIOR_COPY } from './exterior-view.js';
import { CAMERA_COPY, cameraKeyFor, cameraAllowed, cameraIcon } from './camera-controls.js';
import { COMPUTER_COPY, knownComputerEntries, stationReady } from './ship-computer.js';
import { AMMO_COPY, MAGAZINES, RELOAD_SECONDS } from './ammunition.js';
import { VOYAGE_SYSTEM_COPY, activeBoss, usesShipDrones, voyageGuidance } from './voyage-systems.js';
import { BRIDGE_HOME_COPY, BRIDGE_REPORTS, bridgeTopics } from './bridge-home.js';
import { BRIDGE_COPY, STATION_ORDERS, BRIDGE_CREW, crewDialogue, bridgeContacts, CRUISE_BEACONS, createBridgeCruise, resumeBridgeCruise } from './bridge-command.js';
import { KEYBOARD_COPY } from './keyboard-copy.js';
import { contextActions, checkpointWaiting, supplementaryGuide } from './context-controls.js';
import { GADGETS, EQUIPMENT_COPY, equipGadget, gadgetFor, dodgeDelay } from './equipment.js';
import { ALBUM_COPY, KEEPSAKES } from './crew-album.js';
import { escortProtectedAtDock, ESCORT_SAFETY_COPY } from './escort-safety.js';
import { BRIDGE_QA_COPY, bridgeBackup, beginBridgeTest, restoreBridgeTest } from './qa-checkpoint.js';
import { cinematicMotion, createCinematicTransitions } from './cinematic-motion.js';
import { AD_BREAK_COPY, withMidgameBreak } from './monetization.js';
import { createAdBreakUi } from './ad-break-ui.js';
import { beaconScanState, beaconPromptPosition } from './beacon-scan.js';
import { RESTART_COPY } from './mission-restart.js';
import { CELEBRATION_COPY, createCelebrationPlayer } from './celebration-video.js';

// Keep voluntary crypto support in the standalone/private game. The portal
// build excludes this module pending explicit acceptance of that payment flow.
const studioDonations = import.meta.env.MODE === 'crazygames' ? null : await import('./studio-donations.js');

const ui = document.querySelector('#interface'), canvas = document.querySelector('#world');
const SAVE_KEY = 'orbital-link-homebound-save-v3', OPTIONS_KEY = 'orbital-link-homebound-settings-v3';
const warmImage = createImageWarmer();
const rescueLoad = createLoadRequestGate();
const storyArtUrls = {
  'aurora-giant-art': new URL('../assets/aurora-sleeping-giant-v1.webp', import.meta.url).href,
  'aurora-bridge-art': new URL('../assets/aurora-new-bridge-v1.webp', import.meta.url).href,
  'aurora-award-art': new URL('../assets/aurora-happy-award-v1.webp', import.meta.url).href,
  'garden-distress-art': new URL('../assets/garden-distress-v1.webp', import.meta.url).href,
  'garden-safe-art': new URL('../assets/garden-safe-v1.webp', import.meta.url).href,
  'cargo-airlock-art': new URL('../assets/cargo-airlock-v2.webp', import.meta.url).href,
  'boarding-consoles-art': new URL('../assets/boarding-consoles-v1.webp', import.meta.url).href,
  'spacewalk-rui-safe-art': new URL('../assets/spacewalk-rui-safe-v1.webp', import.meta.url).href,
  'greenhouse-vault-art': new URL('../assets/greenhouse-vault-v1.webp', import.meta.url).href,
  'courier-delivery-art': new URL('../assets/courier-delivery-v1.webp', import.meta.url).href,
  'salvage-meteors-art': new URL('../assets/salvage-meteors-v1.webp', import.meta.url).href,
  'salvage-route-art': new URL('../assets/salvage-route-v1.webp', import.meta.url).href,
  'foundry-danger-art': new URL('../assets/foundry-danger-v1.webp', import.meta.url).href,
  'crane-restored-art': new URL('../assets/crane-restored-v1.webp', import.meta.url).href,
  'evacuation-ada-art': new URL('../assets/evacuation-ada-v1.webp', import.meta.url).href,
  'evacuation-aboard-art': new URL('../assets/evacuation-aboard-v1.webp', import.meta.url).href,
  'homebound-guardian-art': new URL('../assets/homebound-guardian-v1.webp', import.meta.url).href,
  portraits: new URL('../assets/homebound-portraits-optimized-v1.webp', import.meta.url).href,
  'atlas-portrait': new URL('../assets/atlas-portrait-optimized-v1.webp', import.meta.url).href,
  'sera-portrait': new URL('../assets/sera-captain-v3.webp', import.meta.url).href,
  'spacewalk-art': new URL('../assets/spacewalk-story-v1.webp', import.meta.url).href,
  'courier-art': new URL('../assets/courier-story-v1.webp', import.meta.url).href,
  'crane-art': new URL('../assets/crane-story-v2.webp', import.meta.url).href,
  'pip-art': new URL('../assets/pip-charge-v1-optimized-v1.webp', import.meta.url).href,
  'greenhouse-art': new URL('../assets/greenhouse-rescue-v1-optimized-v1.webp', import.meta.url).href,
  'reunion-art': new URL('../assets/boarding-reunion-optimized-v1.webp', import.meta.url).href,
  'atlas-art': new URL('../assets/atlas-foundry-optimized-v1.webp', import.meta.url).href,
  homecoming: new URL('../assets/homebound-rescue-optimized-v1.webp', import.meta.url).href,
};
const warmChapterArt = chapter => [...chapterArtKeys(chapter), 'sera-portrait'].forEach(key => warmImage(storyArtUrls[key]));
const platform = await createPlatform(import.meta.env.MODE === 'crazygames');
const readStored = key => platform.read(key);
const stored = readStored(SAVE_KEY), options = { locale: initialLocale(platform, navigator.language), mode: 'solo', muted: false, ...readStored(OPTIONS_KEY) };
options.locale = localeFor(options.locale); options.mode = options.mode === 'coop' ? 'coop' : 'solo';
document.documentElement.lang = LANGUAGES.find(l => l.id === options.locale).tag;
const sound = new SoundDirector(options, { catalogVersion: VERSION });
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const sceneTransitions = createCinematicTransitions({ reducedMotion: () => motionPreference.matches });
motionPreference.addEventListener('change', () => { if (motionPreference.matches) sceneTransitions.finish(); if (renderer?.presentation) renderer.presentation.motion = cinematicMotion(session.level, renderer.presentation.sceneId, motionPreference.matches); });
platform.onMute = value => sound.setPlatformMuted(value); sound.setPlatformMuted(platform.muted);
let profile = validateProfile(stored?.profile) || freshProfile(), savedCheckpoint = stored?.checkpoint || null;
let savedStory = validateStory(profile, stored?.story);
let session, renderer, screen = 'menu', last = 0, sequence = [], sceneIndex = 0, afterScenes, toastUntil = 0, toastPriority = 0, saveClock = 0;
let settingsBack = menu;
let restartReturn = showPause;
let adPending = false;
let celebrationPlayer = null;
let computerReturn = menu;
let bridgeBackdrop = null;
let crewReturn = menu, cruise = null, cruiseOwner = null, cruiseTarget = CRUISE_BEACONS[0].id;
const playingScreen = () => screen === 'playing' || screen === 'helm';
const isCruiseScreen = () => ['helm','helm-paused'].includes(screen) || screen === 'restart-confirm' && restartReturn === pauseHelm;
const controlSession = () => isCruiseScreen() && cruise ? cruise : session;
let hudObserver, hudBottom = 150, hudExclusions = [];
const L = (en, es) => localizedText(en, es)[options.locale] || en;
const T = value => typeof value === 'string' ? value : value?.[options.locale] || value?.en || '';
const R = key => T(REBORN_COPY[key]);
const campaignComplete = () => CHAPTERS.every((_, index) => profile.completed.includes(index));
const bossTitle = name => name === 'GUARDIAN' ? L('GUARDIAN', 'GUARDIÁN') : name;
const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byId = id => document.getElementById(id);
const isTouch = () => document.body.classList.contains('touch-device');
const needsCoopLandscape = () => isTouch() && options.mode === 'coop' && innerWidth < 700 && innerHeight > innerWidth;
function rotateForCoop() {
  setScreen('rotate'); ui.innerHTML = '';
  modal(L('Two players need a little more room', 'Dos jugadores necesitan un poco más de espacio'), '<p>' + L('Turn your phone sideways. Each player has their own stick and buttons. The rescue stays paused until you are ready.', 'Gira el teléfono de lado. Cada jugador tiene su propia palanca y botones. El rescate queda en pausa hasta que estén listos.') + '</p>', [{ text: L('Ready', 'Listo'), action: play }, { text: L('Save and return to menu', 'Guardar y volver al menú'), action: () => { save(session.checkpoint()); menu(); } }]);
  byId('dialog-0').disabled = needsCoopLandscape();
}
const K = code => code === 'Space' ? L('Space bar', 'Barra espaciadora') : keyLabel(code);
const novaTitle = () => usesShipDrones(session?.level) ? T(VOYAGE_SYSTEM_COPY.drones) : 'Nova';
const voyageText = copy => T(voyageGuidance(copy,session?.level));
const actionTitle = action => ({ up: L('Move up', 'Mover arriba'), down: L('Move down', 'Mover abajo'), left: L('Move left', 'Mover a la izquierda'), right: L('Move right', 'Mover a la derecha'), fire: L('Fire', 'Fuego'), dash: L('Dodge', 'Esquivar'), shield: L('Shield', 'Escudo'), interact: L('Interact', 'Interactuar'), changeWeapon: L('Change weapon', 'Cambiar arma'), nova: novaTitle(), reload:T(AMMO_COPY.reload) })[action];
const contextTitle = meaning => T(MODE_COPY[meaning]) || actionTitle(meaning);
const quietChapter = () => Boolean(session?.level.playMode || session?.level.noCombat);
const goalHelp = (goal=session.goal()) => voyageText(session.level.requiresAmmo && isTouch() && goal.metric==='defeated' ? AMMO_COPY[options.mode==='coop'?'touchTeamCombat':'touchCombat'] : session.level.flight && options.mode==='coop' && goal.metric!=='defeated' ? VOYAGE_SYSTEM_COPY.flyInteract : goal.help);
function crewHints(index) {
  const map = controls.maps[index], items = [{ codes: ['up', 'left', 'down', 'right'].map(id => map[id]), label: session.level.flight ? T(VOYAGE_SYSTEM_COPY[index?'aim':'fly']) : L('Move', 'Mover') }, ...contextActions(session.level, session.state.players[index]).filter(a => a.id !== 'changeWeapon').map(a => ({ codes: [map[a.id]], label: contextTitle(a.meaning) }))];
  return items.map(({ codes, label }) => `<span><b>${codes.map(code => `<kbd title="${safe(K(code))}">${safe(code === 'Space' ? '␣' : keyLabel(code))}</kbd>`).join('')}</b><span>${safe(label)}</span></span>`).join('');
}
function controlsSummary(index = 0) {
  const map = controls.maps[index];
  if (session.level.flight) return `<p>${safe(voyageText(VOYAGE_SYSTEM_COPY[options.mode==='coop' ? isTouch()?'touch':index?'engineer':'pilot':'solo']))}</p>` + (isTouch()?'':`<div class="crew-key-hints">${crewHints(index)}</div>`);
  if (quietChapter()) {
    const help = session.level.voyage ? CAMERA_COPY.walk : session.level.noCombat ? MODE_COPY.touchCrane : MODE_COPY.touchTravel;
    if (isTouch()) return '<p>' + safe(T(session.state.camera === 'first' && session.level.playMode === 'drift' ? EXTERIOR_COPY.touch : help)) + '</p>';
    const actions = contextActions(session.level, session.level.noCombat && !session.level.voyage ? { crane: true } : session.state.players[index]);
    return '<dl class="controls-summary"><div><dt>' + L('Move', 'Mover') + '</dt><dd>' + ['up', 'left', 'down', 'right'].map(id => '<kbd>' + K(map[id]) + '</kbd>').join(' ') + '</dd></div>' + actions.map(a => '<div><dt>' + safe(contextTitle(a.meaning)) + '</dt><dd><kbd>' + K(map[a.id]) + '</kbd></dd></div>').join('') + '</dl>';
  }
  if (isTouch()) return '<p>' + (session?.state.camera === 'first' ? T(GUIDANCE_COPY.firstPersonTouch) : L('Move with the stick. Fire aims at nearby robots. Use Interact beside a person or machine.', 'Muévete con la palanca. Fuego apunta a robots cercanos. Usa Interactuar junto a una persona o máquina.')) + '</p><p>' + L('Dodge avoids attacks. Shield protects nearby friends. Nova clears robots and shots when charged.', 'Esquivar evita ataques. Escudo protege a amigos cercanos. Nova despeja robots y disparos cuando tiene carga.') + '</p>';
  return '<dl class="controls-summary"><div><dt>' + L('Move', 'Mover') + '</dt><dd>' + ['up', 'left', 'down', 'right'].map(action => '<kbd>' + K(map[action]) + '</kbd>').join(' ') + '</dd></div>' + contextActions(session.level,session.state.players[index]).map(action => '<div><dt>' + contextTitle(action.meaning) + '</dt><dd><kbd>' + K(map[action.id]) + '</kbd></dd></div>').join('') + '</dl>';
}
const weaponHelp = () => isTouch() ? L('Tap the weapon name to change it. Every mission can be completed with any weapon.', 'Toca el nombre del arma para cambiarla. Puedes superar todas las misiones con cualquier arma.') : L('Change weapon', 'Cambiar arma') + ': ' + (options.mode === 'coop' ? L('Pilot', 'Piloto') + ' ' + K(controls.maps[0].changeWeapon) + ' / ' + L('Engineer', 'Ingeniero') + ' ' + K(controls.maps[1].changeWeapon) : K(controls.maps[0].changeWeapon)) + ' · ' + L('You can also click the weapon name. Every weapon can complete the mission.', 'También puedes pulsar el nombre del arma. Cualquier arma permite completar la misión.');
function save(checkpoint = savedCheckpoint) {
  savedCheckpoint = checkpoint;
  if (platform.write(SAVE_KEY, { schema: 2, profile, checkpoint, story: savedStory })) return true;
  showToast(L('Saving is unavailable in this browser.', 'El navegador no permite guardar.')); return false;
}
function saveOptions() { platform.write(OPTIONS_KEY, options); }
function saveKeys() { options.keysByMode = { ...options.keysByMode, [options.mode]: structuredClone(controls.maps) }; saveOptions(); }
const controls = new Controls(canvas, {
  isPlaying: playingScreen,
  isFirstPerson: () => controlSession()?.state.camera === 'first',
  mouseLock: (locked,fallback=false) => { const button=byId('mouse-look'); if(button) {button.textContent=T(CAMERA_COPY[locked?'mouseActive':fallback?'mouseEdges':'mouse360']);button.setAttribute('aria-pressed',String(locked));} if(fallback)showToast(T(CAMERA_COPY.mouseHelp),undefined,4); },
  camera: () => { if (cameraAllowed(session?.level, options.mode)) byId('camera')?.click(); },
  escape: () => { if(adPending) return; if(screen==='celebration') celebrationPlayer?.finish(); else if(screen==='restart-confirm') restartReturn(); else if(screen==='helm') pauseHelm(); else if(screen==='helm-paused') showHelm(); else if(screen==='command') leaveCommand(); else if(screen==='crew') crewReturn(); else if (screen === 'computer') computerReturn(); else if (dismissesMenuOverlay(screen, ui.querySelector('.dialog')) || ['map', 'ending', 'album'].includes(screen)) menu(); else if (screen === 'playing') pause(); else if (screen === 'paused') play(); else if (screen === 'settings') { settingsBack(); } else if (['cinematic', 'briefing', 'decision', 'workshop', 'result'].includes(screen)) { sound.stopVoice(); save(session.checkpoint()); menu(); } },
  enter: () => { if (screen === 'celebration') { celebrationPlayer?.finish(); return true; } if (screen !== 'cinematic') return false; byId('continue')?.click(); return true; },
  background: () => { platform.setForeground(false); celebrationPlayer?.setHidden(true); if (screen === 'helm') pauseHelm(); else if (screen === 'playing') pause(); },
  foreground: () => { platform.setForeground(true); celebrationPlayer?.setHidden(document.hidden); },
});
controls.maps = keysForMode(options, options.mode);
controls.cameraKey = cameraKeyFor(options, controls.maps);
function setScreen(value) { sceneTransitions.cancel(); if (screen === 'loading' && value !== 'loading') { rescueLoad.cancel(); platform.setLoading(false); } if (value !== 'celebration') { celebrationPlayer?.cancel(); celebrationPlayer = null; } screen = value; controls.clear(); if (!playingScreen()) renderer?.setGuide(); platform.setPlaying(playingScreen()); if (value !== 'cinematic') sound.stopVoice(); sound.setStage(value === 'playing' ? musicScene(session?.level) : value==='helm' ? 'exploration' : ['computer','command','crew','helm-paused'].includes(value) || value==='workshop' && profile.chapter>=11 ? 'bridge' : ['ending','celebration'].includes(value) ? 'arrival' : ['result','workshop'].includes(value) ? 'victory' : value === 'cinematic' ? 'story' : 'menu'); document.body.classList.toggle('coop', options.mode === 'coop'); document.body.classList.toggle('first-person', controlSession()?.state.camera === 'first'); document.body.dataset.screen = value; }
function menu() {
  if(bridgeBackdrop) { bridgeBackdrop=null; renderer?.load(session.level); }
  setScreen('menu');
  const canContinue = savedCheckpoint || profile.completed.length > 0;
  ui.innerHTML = `<section class="menu" aria-label="${L('Main menu', 'Menú principal')}"><div class="menu-content"><p class="studio">ALGOMONEYFEST STUDIOS ${L('PRESENTS', 'PRESENTA')}</p><h1><span class="title-orbital">ORBITAL LINK</span><br><span class="title-homebound">HOMEBOUND</span></h1><p class="menu-copy">${L('A stranded crew. One way home.<br>A rescue that needs you.', 'Una tripulación atrapada. Un camino a casa.<br>Un rescate que te necesita.')}</p><div class="mode-choice"><button id="solo" class="${options.mode === 'solo' ? 'selected' : ''}" aria-pressed="${options.mode === 'solo'}">${L('1 player', '1 jugador')}</button><button id="coop" class="${options.mode === 'coop' ? 'selected' : ''}" aria-pressed="${options.mode === 'coop'}">${L('2 players', '2 jugadores')}</button></div><div class="launch"><button id="start" class="primary">${canContinue ? L('Continue rescue', 'Continuar rescate') : L('Start the rescue', 'Comenzar rescate')} →</button><button id="settings" class="secondary">${L('Options', 'Opciones')}</button></div><div class="menu-links"><button class="small" id="about">${L('About', 'Acerca de')}</button>${canContinue ? `<button class="small" id="new-game">${L('New rescue', 'Nuevo rescate')}</button>` : ''}<button class="small" id="crew">${L('Crew names', 'Nombres del equipo')}</button></div><p class="build-label">${L('New adventure · in development', 'Nueva aventura · en desarrollo')}</p></div><footer class="menu-foot"><span>${L('Play together. Bring everyone home.', 'Jueguen juntos. Vuelvan todos a casa.')}</span><div class="languages"><button data-lang="en" class="${options.locale === 'en' ? 'selected' : ''}" aria-label="English">EN</button><button data-lang="es" class="${options.locale === 'es' ? 'selected' : ''}" aria-label="Español">ES</button></div></footer></section>`;
  ui.querySelector('.languages').innerHTML = LANGUAGES.map(lang => '<button data-lang="' + lang.id + '" class="' + (options.locale === lang.id ? 'selected' : '') + '" aria-label="' + lang.name + '" aria-pressed="' + (options.locale === lang.id) + '">' + flagIcon(lang.id) + '<b>' + lang.id.toUpperCase() + '</b></button>').join('');
  ui.querySelector('.build-label').append(document.createTextNode(` · v${VERSION}`));
  ui.querySelector('.menu-links').insertAdjacentHTML('beforeend', '<button class="small" id="sound">' + L(options.muted ? 'Sound off' : 'Sound on', options.muted ? 'Sonido apagado' : 'Sonido activado') + '</button>');
  byId('sound').onclick = () => { options.muted = !options.muted; saveOptions(); sound.configure(); menu(); };
  for (const mode of ['solo', 'coop']) byId(mode).onclick = () => { options.mode = mode; controls.maps = keysForMode(options, mode); saveOptions(); menu(); };
  for (const b of ui.querySelectorAll('[data-lang]')) b.onclick = () => { options.locale = b.dataset.lang; document.documentElement.lang = LANGUAGES.find(lang => lang.id === options.locale).tag; saveOptions(); menu(); };
  byId('start').onclick = () => continueAdventure();
  byId('settings').onclick = settings;
  byId('about').onclick = showStudioAbout;
  byId('new-game')?.addEventListener('click', () => modal(L('Begin a new rescue?', '¿Comenzar otro rescate?'), `<p>${L('This restarts Homebound. Your names and discovered endings are kept. The original Orbital Link save is not changed.', 'Esto reinicia Homebound. Se conservan los nombres y finales descubiertos. La partida del Orbital Link anterior no cambia.')}</p>`, [{ text: L('Keep my adventure', 'Conservar mi aventura'), action: menu }, { text: L('Start from the beginning', 'Empezar desde cero'), action: () => { profile = newAdventure(profile); savedCheckpoint = null; savedStory = null; save(null); startChapter(false); } }]));
  byId('crew').onclick = () => {
    modal(L('Your rescue team', 'Tu equipo de rescate'), `<label class="field">${L('Pilot', 'Piloto')}<input id="pilot-name" maxlength="20" value="${safe(profile.names[0])}"></label><label class="field">${L('Engineer', 'Ingeniero')}<input id="engineer-name" maxlength="20" value="${safe(profile.names[1])}"></label><p>${L('Two players share this device. Each has their own movement, weapon, shield and rescue action.', 'Dos jugadores comparten este dispositivo. Cada uno tiene movimiento, arma, escudo y acción de rescate propios.')}</p>`, [{ text: L('Save names', 'Guardar nombres'), action: () => { profile.names = [byId('pilot-name').value.trim() || L('Pilot', 'Piloto'), byId('engineer-name').value.trim() || L('Engineer', 'Ingeniero')]; save(); menu(); } }, { text: L('Cancel', 'Cancelar'), action: menu }], true);
  };
  enhanceMenu();
  warmResumeVoice();
  if (import.meta.env.MODE !== 'crazygames' && bridgeBackup(platform)) {
    const restore = document.createElement('button'); restore.className = 'small'; restore.textContent = T(BRIDGE_QA_COPY.restore);
    restore.onclick = () => modal(T(BRIDGE_QA_COPY.restore), '<p>' + safe(T(BRIDGE_QA_COPY.restoreHelp)) + '</p>', [
      { text: L('Cancel', 'Cancelar'), action: menu },
      { text: T(BRIDGE_QA_COPY.restore), action: () => {
        const restored = restoreBridgeTest(platform, SAVE_KEY);
        if (!restored) { showToast(T(BRIDGE_QA_COPY.failure)); return; }
        profile = validateProfile(restored.profile); savedCheckpoint = restored.checkpoint || null; savedStory = validateStory(profile, restored.story);
        cruise = null; cruiseOwner = null; bridgeBackdrop = null;
        session = new GameSession({ profile, mode: options.mode, checkpoint: savedCheckpoint }); renderer.load(session.level); menu();
      } },
    ]);
    ui.querySelector('.menu-links').append(restore);
  }
}
function showStudioAbout() {
  const contactLabel = T(localizedText('Studio contact', 'Contacto del estudio', 'Contato do estúdio', 'Contact du studio', 'Kontakt zum Studio', 'Contatti dello studio'));
  const html = `<img class="studio-logo" src="${new URL('../assets/algomoneyfest-logo.jpg', import.meta.url)}" alt="Algomoneyfest"><p>Algomoneyfest Studios<br>Let’s Manifest!</p><nav class="studio-contact" aria-label="${safe(contactLabel)}"><a href="mailto:algomoneyfest@gmail.com">algomoneyfest@gmail.com</a><a href="https://x.com/AMoneyfest" target="_blank" rel="noopener noreferrer">X · @AMoneyfest ↗</a></nav><p class="muted">${L('Progress is saved on this device. No purchase is required.', 'El progreso se guarda en este dispositivo. No necesitas comprar nada.')}</p>${studioDonations ? studioDonations.donationsMarkup(options.locale) : ''}`;
  modal(L('The crew behind the rescue', 'El equipo detrás del rescate'), html, [{ text: L('Back', 'Volver'), action: menu }]);
  const dialog = ui.querySelector('.dialog'); dialog.classList.add('studio-about-dialog');
  studioDonations?.attachDonationCopy(dialog, options.locale);
}
function warmResumeVoice() {
  const where = continuation(profile, savedCheckpoint, savedStory), chapter = CHAPTERS[profile.chapter];
  const lines = where.screen === 'story' ? chapter[where.kind].slice(where.sceneIndex) : ['workshop', 'decision'].includes(where.screen) ? CHAPTERS[profile.chapter + 1]?.intro || [] : where.screen === 'checkpoint' && savedCheckpoint?.state?.storyIntroSeen ? chapter.outro : chapter.intro;
  sound.warmLines(lines.slice(0, 2), options.locale);
}
function bridgeTestEntry() {
  if (import.meta.env.MODE === 'crazygames' || new URL(location.href).searchParams.get('qaBridge') !== '1') return;
  const clearLink = () => { const url = new URL(location.href); url.searchParams.delete('qaBridge'); history.replaceState(null, '', url); };
  modal(T(BRIDGE_QA_COPY.title), '<p>' + safe(T(BRIDGE_QA_COPY.help)) + '</p>', [
    { text: T(BRIDGE_QA_COPY.start), action: () => {
      const preview = beginBridgeTest(platform, SAVE_KEY, { schema: 2, profile, checkpoint: savedCheckpoint, story: savedStory });
      if (!preview) { showToast(T(BRIDGE_QA_COPY.failure)); return; }
      profile = preview.profile; savedCheckpoint = null; savedStory = null; cruise = null; cruiseOwner = null;
      clearLink(); startChapter(false);
    } },
    { text: L('Cancel', 'Cancelar'), action: () => { clearLink(); menu(); } },
  ]);
}
function enhanceMenu() {
  byId('crew')?.remove();
  ui.querySelector('.menu').classList.add('reborn-menu');
  ui.querySelector('h1').insertAdjacentHTML('afterend', `<p class="edition">${safe(R('edition'))}</p>`);
  const form = document.createElement('div'); form.className = 'crew-form';
  form.innerHTML = (options.mode === 'coop' ? [0, 1] : [0]).map(i => `<section class="crew-setup"><label for="crew-name-${i}">${safe(R(i ? 'partnerName' : 'name'))}<input id="crew-name-${i}" autocomplete="off" maxlength="20" value="${safe(profile.names[i])}"></label><label for="crew-role-${i}">${safe(R('role'))}<select id="crew-role-${i}">${ROLES.map(role => `<option value="${role}" ${profile.roles[i] === role ? 'selected' : ''}>${safe(R(role))}</option>`).join('')}</select></label><p id="role-help-${i}">${safe(R(profile.roles[i] + 'Help'))}</p></section>`).join('');
  ui.querySelector('.mode-choice').after(form);
  form.insertAdjacentHTML('afterend', `<p class="mode-explanation">${safe(R(options.mode === 'coop' ? 'coopHelp' : 'soloHelp'))}</p>`);
  for (const i of options.mode === 'coop' ? [0, 1] : [0]) {
    byId(`crew-name-${i}`).oninput = e => { profile.names[i] = sanitizeName(e.target.value, i ? 'Engineer' : 'Pilot'); save(); };
    byId(`crew-role-${i}`).onchange = e => { profile.roles[i] = ROLES.includes(e.target.value) ? e.target.value : 'vanguard'; byId(`role-help-${i}`).textContent = R(profile.roles[i] + 'Help'); save(); };
  }
  ui.querySelector('.menu-links').insertAdjacentHTML('afterbegin', `<button class="small" id="mission-map">${safe(R('campaignMap'))} · ${profile.completed.length}/${CHAPTERS.length}</button>`);
  byId('mission-map').onclick = missionMap;
  if (campaignComplete() && !profile.replay) { byId('start').textContent = R('ending'); ui.querySelector('.build-label').textContent = `${R('complete')} · v${VERSION}`; }
  const progress = document.createElement('p'); progress.className = 'crew-rank'; progress.textContent = `${R('rank')} ${rankFor(profile.xp)} · ${profile.xp} XP`;
  ui.querySelector('.menu-links').before(progress);
  const computerButton = document.createElement('button'); computerButton.className = 'small'; computerButton.id = 'ship-computer-menu'; computerButton.textContent = T(COMPUTER_COPY.open); computerButton.onclick = () => openComputer(); ui.querySelector('.menu-links').append(computerButton);
}
function openComputer(section = 'mission', query = '') {
  if (screen !== 'computer') { computerReturn = screen === 'playing' ? play : screen === 'paused' ? showPause : screen === 'workshop' ? afterChapter : menu; if (screen === 'playing') save(session.checkpoint()); }
  const availableMission = computerReturn!==afterChapter && session && session.level.id === CHAPTERS[profile.chapter]?.id;
  setScreen('computer'); ui.innerHTML = '';
  const chapter = CHAPTERS[profile.chapter+(computerReturn===afterChapter?1:0)] || CHAPTERS[profile.chapter];
  const current = availableMission ? session.goal() : chapter.goals[0];
  const body = section === 'mission' ? `<article class="computer-article"><p class="eyebrow">${safe(T(COMPUTER_COPY.current))}</p><h3>${safe(T(current?.label))}</h3><p>${safe(availableMission ? goalHelp(current) : T(current?.help))}</p><h3>${safe(T(chapter.name))}</h3><p>${safe(T(chapter.intro[0]?.text))}</p></article>` : `<label class="computer-search">${safe(T(COMPUTER_COPY.search))}<input id="computer-search" value="${safe(query)}" maxlength="80" autocomplete="off"></label><div id="computer-results"></div>`;
  modal(T(BRIDGE_COPY.library), `<p class="computer-pause">${safe(T(COMPUTER_COPY.paused))}</p><nav class="computer-tabs" aria-label="${safe(T(COMPUTER_COPY.title))}">${['mission','story','crew','systems'].map(key=>`<button class="small" data-computer-tab="${key}" aria-pressed="${section===key}">${safe(T(COMPUTER_COPY[key]))}</button>`).join('')}</nav>${body}`, [{text:computerReturn===menu ? L('Back','Volver') : computerReturn===afterChapter ? T(BRIDGE_HOME_COPY.title) : T(COMPUTER_COPY.back),action:()=>computerReturn()}]);
  ui.querySelector('.dialog').classList.add('computer-dialog');
  for (const b of ui.querySelectorAll('[data-computer-tab]')) b.onclick = () => openComputer(b.dataset.computerTab);
  const results = queryText => { const entries=knownComputerEntries(profile,section,queryText,options.locale); byId('computer-results').innerHTML = entries.length ? entries.map(e=>`<details class="computer-entry" ${queryText?'open':''}><summary>${safe(T(e.title))}</summary><p>${safe(T(e.text))}</p></details>`).join('') : `<p>${safe(T(COMPUTER_COPY.empty))}</p>`; };
  if (section !== 'mission') { results(query); byId('computer-search').oninput = e => results(e.target.value); }
}
function attachMouseButton(state) {
  byId('mouse-look')?.remove();
  if (isTouch() || state.camera !== 'first') return;
  const button=document.createElement('button'); button.id='mouse-look'; button.className='small mouse-look-button'; button.textContent=T(CAMERA_COPY.mouse360); button.title=T(CAMERA_COPY.mouseHelp); button.setAttribute('aria-pressed','false'); button.onclick=()=>controls.requestMouse();
  byId('camera').after(button);
}
function leaveCommand() {
  controls.clear();
  session.leaveCaptainChair();
  play();
  save(session.checkpoint());
}
function openCommand(report = '') {
  if (!session?.level.bridge) return;
  const chair=session.state.props.find(p=>p.type==='captainChair'), seated=chair && session.state.players.some(p=>p.hp>0 && distance(p,chair)<3.2);
  save(session.checkpoint()); setScreen('command'); ui.innerHTML=''; renderer.setPresentation(null);
  modal(T(BRIDGE_COPY.command), `<p>${safe(T(BRIDGE_COPY.purpose))}</p>${!seated?`<p class="command-alert">${safe(T(BRIDGE_COPY.seat))}</p>`:''}<section class="command-stations"><h3>${safe(T(BRIDGE_COPY.stations))}</h3><div class="station-orders">${session.state.props.filter(p=>p.station).map(p=>`<article><button class="secondary" data-station="${p.id}" ${!seated||p.active||!stationReady(session.state,p)?'disabled':''}>${safe(T(STATION_ORDERS[p.station]))}</button><p>${safe(T(p.active?BRIDGE_COPY.completed:!stationReady(session.state,p)?BRIDGE_COPY.waitHelm:BRIDGE_COPY.ready))}</p></article>`).join('')}</div><p class="command-report" role="status">${safe(report || T(session.goal().help))}</p></section><section class="command-navigation"><h3>${safe(T(BRIDGE_COPY.navigate))}</h3><p>${safe(T(BRIDGE_COPY.navigationHelp))}</p><button id="launch-local-flight" class="primary" ${!seated?'disabled':''}>${safe(T(BRIDGE_COPY.navigate))}</button></section>`,[
    {text:T(BRIDGE_COPY.walk),action:leaveCommand},
    {text:T(BRIDGE_COPY.crew),action:()=>openCrew('sera')},
  ]);
  ui.querySelector('.dialog').classList.add('command-dialog');
  const exitBar = document.createElement('div'); exitBar.className='command-exit-bar';
  const exit = document.createElement('button'); exit.id='leave-captain-chair'; exit.className='primary'; exit.textContent=T(BRIDGE_COPY.walk)+(isTouch()?'':' · Esc'); exit.onclick=leaveCommand; exitBar.append(exit);
  const restart = document.createElement('button'); restart.id='restart-command-mission'; restart.className='secondary'; restart.textContent='↻ '+T(RESTART_COPY.button); restart.onclick=()=>confirmRestartMission(()=>openCommand()); exitBar.append(restart);
  byId('dialog-title').after(exitBar);
  exit.focus({preventScroll:true});
  if(!report)ui.querySelector('.command-report').textContent=T(COMPUTER_COPY.current)+' · '+T(session.goal().label);
  for(const b of ui.querySelectorAll('[data-station]')) b.onclick=()=>{const station=session.state.props.find(p=>p.id===b.dataset.station);const ok=session.orderStation(station.id);openCommand(T(ok?BRIDGE_REPORTS[session.level.bigShip?'big':'small'][station.station]:COMPUTER_COPY.missing));};
  byId('launch-local-flight').onclick=()=>{if(cruiseOwner!==session){cruise=new GameSession({profile,mode:options.mode,level:createBridgeCruise(session.level)});cruiseOwner=session;cruiseTarget=CRUISE_BEACONS[0].id;} renderer.load(cruise.level);showHelm();};
}
const crewName = person => person==='ori'?'ORI':person[0].toUpperCase()+person.slice(1);
function openCrew(person='sera', answer=null) {
  if(screen!=='crew') crewReturn=screen==='command'?()=>openCommand():screen==='workshop'?afterChapter:play;
  setScreen('crew');ui.innerHTML='';
  const currentInstructions = session.level.bridge && session.state.phase === 'playing' ? session.goal().id === 'leave' ? session.goal().help : session.level.intro[0]?.text : null;
  const lines=crewDialogue(person,profile.chapter,CHAPTERS[Math.min(CHAPTERS.length-1,profile.chapter+1)],currentInstructions), selected=lines.find(line=>line.id===answer);
  modal(T(BRIDGE_COPY.crew),`<p>${safe(T(BRIDGE_COPY.call))}</p><nav class="bridge-conversations" aria-label="${safe(T(BRIDGE_COPY.crew))}">${BRIDGE_CREW.map(key=>`<button data-crew-person="${key}" class="secondary" aria-pressed="${key===person}">${crewName(key)}</button>`).join('')}</nav><section class="crew-conversation"><p class="eyebrow">${crewName(person)}</p><h3>${safe(T(BRIDGE_COPY.questions))}</h3>${selected?`<article class="crew-answer" role="status"><strong>${safe(T(selected.question))}</strong><p>${safe(T(selected.text))}</p></article>`:''}<div class="crew-questions">${lines.map(line=>`<button class="secondary" data-question="${line.id}" aria-pressed="${line.id===answer}">${safe(T(line.question))}</button>`).join('')}</div></section>`,[{text:T(BRIDGE_COPY.closeChat),action:()=>crewReturn()}]);
  ui.querySelector('.dialog').classList.add('crew-dialog');
  for(const b of ui.querySelectorAll('[data-crew-person]'))b.onclick=()=>openCrew(b.dataset.crewPerson);
  for(const b of ui.querySelectorAll('[data-question]'))b.onclick=()=>openCrew(person,b.dataset.question);
}
function showHelm() {
  if(!cruise)return;
  if(needsCoopLandscape()){setScreen('helm-paused');ui.innerHTML='';modal(L('Two players need a little more room','Dos jugadores necesitan un poco más de espacio'),`<p>${L('Turn your phone sideways. Each player has their own stick and buttons. The rescue stays paused until you are ready.','Gira el teléfono de lado. Cada jugador tiene su propia palanca y botones. El rescate queda en pausa hasta que estén listos.')}</p>`,[{text:L('Ready','Listo'),action:showHelm},{text:T(BRIDGE_COPY.return),action:leaveHelm}]);byId('dialog-0').disabled=true;return;}
  resumeBridgeCruise(cruise);
  setScreen('helm');renderer.setPresentation(null);ui.innerHTML=`<header class="helm-header"><div><p class="eyebrow">${safe(T(BRIDGE_COPY.command))}</p><h2>${safe(T(BRIDGE_COPY.flight))}</h2><p id="helm-status">${safe(T(BRIDGE_COPY.scan))}</p></div><div class="top-actions"><button id="camera" class="small"></button><button id="helm-pause" class="small">${L('Pause','Pausa')} · Esc</button><button id="helm-return" class="small">${safe(T(BRIDGE_COPY.return))}</button></div></header><aside class="helm-navigation"><h3>${safe(T(BRIDGE_COPY.course))}</h3><canvas id="helm-radar" width="220" height="160" aria-label="${safe(T(BRIDGE_COPY.course))}"></canvas><div>${CRUISE_BEACONS.map(b=>`<button data-beacon="${b.id}" class="small" aria-pressed="${b.id===cruiseTarget}">${safe(T(b.label))}<span></span></button>`).join('')}</div></aside><p class="helm-controls">${safe(isTouch()?T(VOYAGE_SYSTEM_COPY.touch):T(options.mode==='coop'?VOYAGE_SYSTEM_COPY.pilot:VOYAGE_SYSTEM_COPY.solo))}${isTouch()?'':` · ${['up','left','down','right'].map(k=>K(controls.maps[0][k])).join(' ')} · ${safe(L('Interact','Interactuar'))} ${K(controls.maps[0].interact)}`}</p><div class="touch-controls">${cruise.state.players.map((p,i)=>`<div class="touch-player player-${i}">${i===0?`<div class="touch-stick" data-stick="0" aria-label="${safe(T(VOYAGE_SYSTEM_COPY.fly))}"><div class="stick-knob"></div></div>`:''}<div class="touch-actions"><button class="use" data-touch="interact" data-player="${i}">${safe(L('Interact','Interactuar'))}</button></div></div>`).join('')}</div>`;
  ui.querySelector('.helm-controls').textContent=T(BRIDGE_COPY.steering)+(isTouch()?'':` · ${['up','left','down','right'].map(k=>K(controls.maps[0][k])).join(' ')} · ${L('Interact','Interactuar')} ${K(controls.maps[0].interact)}`);
  const scanProgress = document.createElement('div'); scanProgress.id = 'helm-scan-progress'; scanProgress.className = 'helm-scan-progress'; scanProgress.setAttribute('role','progressbar'); scanProgress.setAttribute('aria-label',T(BRIDGE_COPY.scanButton)); scanProgress.setAttribute('aria-valuemin','0'); scanProgress.setAttribute('aria-valuemax','100'); scanProgress.innerHTML='<span></span>'; byId('helm-status').after(scanProgress);
  ui.insertAdjacentHTML('afterbegin', '<svg id="helm-scan-link" class="helm-scan-link" hidden aria-hidden="true"><line></line><circle r="5"></circle></svg><div id="helm-beacon-prompt" class="helm-beacon-prompt" hidden><strong></strong><span class="helm-beacon-action"></span><div class="helm-scan-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100"><span></span></div></div>');
  if(!isTouch() && options.mode==='coop')ui.querySelector('.helm-controls').append(document.createTextNode(` · ${profile.names[1]}: ${L('Interact','Interactuar')} ${K(controls.maps[1].interact)}`));
  const refresh=()=>{const s=cruise.state;byId('camera').disabled=options.mode==='coop';byId('camera').innerHTML=cameraIcon(s.camera==='first',options.mode==='coop')+safe(T(CAMERA_COPY[options.mode==='coop'?'shared':s.camera==='first'?'first':'third']))+(isTouch()?'':' · '+K(controls.cameraKey));attachMouseButton(s);};
  byId('camera').onclick=()=>{if(options.mode==='coop')return;controls.clear();cruise.state.camera=cruise.state.camera==='first'?'third':'first';document.body.classList.toggle('first-person',cruise.state.camera==='first');refresh();};refresh();
  byId('helm-pause').onclick=pauseHelm;byId('helm-return').onclick=leaveHelm;
  for(const b of ui.querySelectorAll('[data-beacon]'))b.onclick=()=>{cruiseTarget=b.dataset.beacon;for(const other of ui.querySelectorAll('[data-beacon]'))other.setAttribute('aria-pressed',String(other===b));};
  controls.attachTouch(ui);updateHelm();
}
function pauseHelm(){setScreen('helm-paused');modal(L('Take a breath','Toma un respiro'),`<p>${safe(T(BRIDGE_COPY.navigationHelp))}</p>`,[{text:L('Continue','Continuar'),action:showHelm},{text:T(RESTART_COPY.button),action:()=>confirmRestartMission(pauseHelm)},{text:T(BRIDGE_COPY.return),action:leaveHelm}]);}
function leaveHelm(){controls.clear();renderer.load(session.level);openCommand(cruise?.state.activated.length===3?T(BRIDGE_COPY.explored):'');}
function updateHelm() {
  if(!byId('helm-radar'))return;
  const s=cruise.state,p=s.players[0],target=s.props.find(b=>b.id===cruiseTarget),completed=s.activated.length;
  const scan = beaconScanState(cruise, cruiseTarget), keys = s.mode === 'coop' ? [0,1] : [0];
  const scanKey = isTouch() ? '' : ' (' + keys.map(i=>K(controls.maps[i].interact)).join(' / ') + ')';
  byId('helm-status').textContent = `${completed}/3 · ` + (completed===3 ? T(BRIDGE_COPY.explored) : scan.ready ? `${T(scan.target.label)} · ${T(BRIDGE_COPY.holdScan)}${scanKey} · ${scan.percent}%` : target?.active ? T(BRIDGE_COPY.scanDone) : `${T(target?.label)} · ${scan.distance} m · ${T(BRIDGE_COPY.approachScan)}`);
  const scanProgress = byId('helm-scan-progress'); scanProgress.hidden = !scan.ready; scanProgress.setAttribute('aria-valuenow',String(scan.percent)); scanProgress.firstElementChild.style.width=scan.percent+'%';
  updateBeaconPrompt(scan);
  for(const button of ui.querySelectorAll('[data-touch="interact"]')) { button.disabled=!scan.ready; button.textContent=scan.ready?`${T(BRIDGE_COPY.scanButton)} ${scan.percent}%`:T(BRIDGE_COPY.approachScan); }
  for(const b of ui.querySelectorAll('[data-beacon]')){const point=s.props.find(p=>p.id===b.dataset.beacon);b.querySelector('span').textContent=point.active?' ✓':` · ${Math.round(distance(p,point))} m`;}
  const count=target?Math.min(24,Math.ceil(distance(p,target)/2)):0;
  renderer.setGuide(target&&!target.active?Array.from({length:count},(_,i)=>({x:p.x+(target.x-p.x)*(i+1)/count,z:p.z+(target.z-p.z)*(i+1)/count})):[]);
  const radar=byId('helm-radar'),ctx=radar.getContext('2d'),point=e=>({x:110+e.x*1.7,y:80+e.z*1.35});
  ctx.clearRect(0,0,220,160);ctx.strokeStyle='#426176';for(const r of [25,50,75]){ctx.beginPath();ctx.arc(110,80,r,0,Math.PI*2);ctx.stroke();}
  for(const beacon of s.props.filter(b=>b.type==='beacon')){const a=point(beacon);ctx.fillStyle=beacon.active?'#8cedbb':beacon.id===cruiseTarget?'#ffd17a':'#839ba7';ctx.beginPath();ctx.arc(a.x,a.y,5,0,7);ctx.fill();}
  const own=point(p);ctx.strokeStyle='#8df3ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(own.x,own.y,5,0,7);ctx.moveTo(own.x,own.y);ctx.lineTo(own.x-Math.sin(p.angle)*14,own.y-Math.cos(p.angle)*14);ctx.stroke();ctx.lineWidth=1;
}
function updateBeaconPrompt(scan) {
  const prompt = byId('helm-beacon-prompt'), link = byId('helm-scan-link');
  prompt.hidden = true; link.setAttribute('hidden','');
  if (!scan.ready) return;
  const point = renderer.project(scan.target.x, 2.4, scan.target.z);
  if (!point.visible) return;
  prompt.querySelector('strong').textContent = T(scan.target.label);
  const keys = (cruise.state.mode === 'coop' ? [0,1] : [0]).map(i=>K(controls.maps[i].interact));
  prompt.querySelector('.helm-beacon-action').innerHTML = `${isTouch() ? '' : `<kbd>${safe(keys.join(' / '))}</kbd> · `}${safe(T(BRIDGE_COPY.scanButton))} · ${scan.percent}%`;
  const bar = prompt.querySelector('[role="progressbar"]'); bar.setAttribute('aria-label',T(BRIDGE_COPY.scanButton)); bar.setAttribute('aria-valuenow',String(scan.percent)); bar.firstElementChild.style.width=scan.percent+'%';
  prompt.hidden = false;
  const exclusions = [...ui.querySelectorAll('.helm-header>div,.helm-navigation,.helm-controls,.touch-actions,.touch-stick')].filter(e=>e.getClientRects().length && getComputedStyle(e).display!=='none').map(e=>e.getBoundingClientRect());
  const position = beaconPromptPosition(point,{width:prompt.offsetWidth,height:prompt.offsetHeight},{width:canvas.clientWidth,height:canvas.clientHeight},exclusions,cruise.state.camera==='first');
  if (!position) { prompt.hidden = true; return; }
  prompt.style.left=position.x+'px'; prompt.style.top=position.y+'px';
  link.removeAttribute('hidden');
  const line = link.querySelector('line'); line.setAttribute('x1',String(point.x));line.setAttribute('y1',String(point.y));line.setAttribute('x2',String(position.x));line.setAttribute('y2',String(position.y));
  const dot = link.querySelector('circle');dot.setAttribute('cx',String(point.x));dot.setAttribute('cy',String(point.y));
}
function missionMap() {
  setScreen('map'); ui.innerHTML = '';
  modal(R('campaignMap'), `<p>${safe(campaignComplete() ? R('completedHelp') : R('replayHelp'))}</p><div class="mission-grid">${CHAPTERS.map((chapter, i) => `<button data-mission="${i}" ${!profile.completed.includes(i) && i !== profile.chapter ? 'disabled' : ''}><span class="mission-number">${String(i + 1).padStart(2, '0')}</span><span><strong>${safe(T(chapter.name))}</strong><small>${safe(T(chapter.location))}</small><em>${profile.completed.includes(i) ? '★'.repeat(profile.records[chapter.id]?.medals || 1) + ' · ' + safe(R('replay')) : i === profile.chapter ? safe(R('resume')) : safe(R('locked'))}</em></span></button>`).join('')}</div><p class="map-help">${safe(R('medalHelp'))}</p>`, [{ text: L('Back', 'Volver'), action: menu }]);
  ui.querySelector('.dialog').classList.add('map-dialog');
  const albumButton = document.createElement('button'); albumButton.className = 'secondary'; albumButton.textContent = `${T(ALBUM_COPY.title)} · ${profile.album?.length || 0}/${KEEPSAKES.length}`; albumButton.onclick = crewAlbum; ui.querySelector('.dialog .actions').prepend(albumButton);
  for (const b of ui.querySelectorAll('[data-mission]')) b.onclick = () => {
    const chapter = Number(b.dataset.mission);
    if (profile.replay && chapter === profile.chapter) { continueAdventure(); return; }
    if (!profile.completed.includes(chapter)) { continueAdventure(); return; }
    // Starting an expedition never silently discards an unfinished checkpoint.
    if (savedCheckpoint?.state?.phase === 'playing') {
      modal(R('replay'), `<p>${safe(R('replayHelp'))}</p>`, [{ text: R('resume'), action: continueAdventure }, { text: L('Back', 'Volver'), action: missionMap }]); return;
    }
    profile.replay = { returnChapter: profile.replay?.returnChapter ?? profile.chapter }; profile.chapter = chapter; savedStory = null; savedCheckpoint = null; save(null); startChapter(false);
  };
}
async function continueAdventure() {
  const where = continuation(profile, savedCheckpoint, savedStory);
  if (['chapter', 'new', 'checkpoint'].includes(where.screen)) return startChapter(where.screen === 'checkpoint');
  warmChapterArt(CHAPTERS[profile.chapter]);
  sound.unlock();
  if (!await prepareRescue(continueAdventure)) return;
  if (where.screen === 'debrief') {
    session = new GameSession({ profile, mode: options.mode, checkpoint: savedCheckpoint, restoreCompleted: true }); profile = session.profile; renderer.load(session.level);
    return showDebrief();
  }
  if (where.screen === 'story') {
    session = new GameSession({ profile, mode: options.mode, checkpoint: savedCheckpoint, restoreCompleted: where.kind === 'outro' }); profile = session.profile; renderer.load(session.level);
    const done = where.kind === 'outro' ? () => session.level.decision ? decision(session.level.decision) : afterChapter() : session.level.id === 'garden' ? () => { session.state.introductionHeard = true; save(session.checkpoint()); play(); } : briefing;
    return showScenes(session.level[where.kind], done, where.kind === 'outro' && profile.chapter === CHAPTERS.length - 1, where.sceneIndex);
  }
  session = new GameSession({ profile, mode: options.mode }); profile = session.profile; renderer.load(session.level);
  if (where.screen === 'decision') decision(where.decision);
  else if (where.screen === 'ending') ending();
  else afterChapter();
}
async function prepareRescue(retry) {
  setScreen('loading');
  const isCurrent = rescueLoad.start();
  platform.setLoading(true);
  if (byId('start')) { byId('start').disabled = true; byId('start').textContent = L('Preparing your rescue…', 'Preparando tu rescate…'); }
  try { await renderer.prepareAssets(); return isCurrent(); }
  catch {
    if (!isCurrent()) return false;
    setScreen('load-error');
    modal(L('A little help needed', 'Necesitamos un pequeño ajuste'), '<p>' + L('Some models could not load. Check the connection and retry.', 'No se cargaron algunos modelos. Revisa la conexión e inténtalo otra vez.') + '</p>', [{ text: L('Retry', 'Reintentar'), action: retry }, { text: L('Back', 'Volver'), action: menu }]);
    return false;
  } finally { if (isCurrent()) platform.setLoading(false); }
}
async function startChapter(resume = false) {
  bridgeBackdrop=null;
  sound.unlock();
  warmChapterArt(CHAPTERS[profile.chapter]);
  sound.warmLines(CHAPTERS[profile.chapter].intro, options.locale);
  if (!await prepareRescue(() => startChapter(resume))) return;
  savedStory = null;
  session = new GameSession({ mode: options.mode, profile, checkpoint: resume ? savedCheckpoint : null });
  if (!resume) Object.assign(session.state, restartStoryFlags(session.level.id, savedCheckpoint));
  profile = session.profile; if (options.mode === 'coop') session.state.camera = 'third';
  renderer.load(session.level); saveClock = 0;
  if (session.level.id === 'garden') {
    if (session.state.activated.includes('garden-power') && !session.state.introductionHeard) firstContact();
    else { play(); if (!session.state.activated.includes('garden-power')) showToast(T(session.level.goals[0].help), 15000); }
  } else if (resume && session.state.time > 0) play(); else if (session.state.storyIntroSeen) briefing(); else showScenes(session.level.intro, () => briefing());
}
function firstContact() {
  // The first click starts a safe, playable arrival. The bridge radio then
  // introduces the characters before combat, with the same manual voice gates.
  save(session.checkpoint());
  showScenes(session.level.intro, () => { session.state.introductionHeard = true; save(session.checkpoint()); play(); });
}
function showScenes(lines, done, ending = false, startIndex = 0) {
  sequence = lines; sceneIndex = startIndex; afterScenes = done; setScreen('cinematic'); renderScene(ending);
}
function renderScene(ending = false) {
  const scene = sequence[sceneIndex];
  if (!scene) {
    if (sequence === session.level.intro) session.state.storyIntroSeen = true;
    savedStory = null; save(session.checkpoint()); afterScenes(); return;
  }
  savedStory = { schema: 1, chapter: profile.chapter, kind: sequence === session.level.intro ? 'intro' : 'outro', lineId: scene.id };
  sound.setStage(cinematicMusic(session.level,savedStory.kind));
  save(session.checkpoint());
  const speaker = scene.speaker === 'atlas' ? 'Atlas' : scene.speaker === 'sera' ? 'Sera' : 'ORI';
  const motion = cinematicMotion(session.level, scene.id, motionPreference.matches);
  renderer.setPresentation({ index: sceneIndex, speaker: scene.speaker, sceneId: scene.id, motion });
  ui.innerHTML = `<section class="cinematic ${ending ? 'homecoming' : 'in-world'}" aria-label="${L('Story', 'Historia')}"><div class="scene-location"><span>${safe(T(session.level.location))}</span><small>${L('Rescue log', 'Diario del rescate')}</small></div><div class="cinematic-card"><div class="portrait ${scene.speaker}" role="img" aria-label="${speaker}"></div><div><h2>${speaker}<small>${scene.speaker === 'ori' ? L('Your ship’s AI', 'La IA de tu nave') : scene.speaker === 'sera' ? L('Rescue captain', 'Capitana de rescate') : L('Repair robot', 'Robot reparador')}</small></h2><p>${safe(T(scene.text))}</p></div><div class="cinematic-actions"><small>${sceneIndex + 1} / ${sequence.length}</small><button id="continue" class="primary">${sceneIndex === sequence.length - 1 ? L('Ready', 'Listo') : L('Continue', 'Continuar')} →</button></div></div></section>`;
  const chapterArt = storyArtClass(scene.id);
  if (chapterArt) {
    const artwork = warmImage(storyArtUrls[chapterArt]);
    const showArtwork = ready => {
      if (ready && screen === 'cinematic' && sequence[sceneIndex]?.id === scene.id) { const panel = ui.querySelector('.cinematic'); if (!panel) return; panel.style.setProperty('--story-image', `url("${storyArtUrls[chapterArt]}")`); panel.classList.add('illustrated-scene', chapterArt); }
    };
    // Keep the animated 3D scene visible until the illustration is ready.
    // Never replace it with an empty panel while waiting for a download.
    if (artwork.ready) showArtwork(true); else artwork.promise.then(showArtwork);
  }
  const lineId = scene.id, nextButton = byId('continue'), nextLabel = nextButton.textContent;
  const narrationGate = createNarrationGate(() => nextButton.isConnected && sequence[sceneIndex]?.id === lineId && screen === 'cinematic');
  const voiceActions = document.createElement('div'); voiceActions.className = 'voice-actions';
  voiceActions.innerHTML = '<button id="voice-replay" class="small">' + L('Replay voice', 'Repetir voz') + '</button><button id="voice-skip" class="small hidden">' + L('Skip this line', 'Saltar esta frase') + '</button>';
  ui.querySelector('.cinematic-actions').prepend(voiceActions);
  const menuButton = document.createElement('button'); menuButton.className = 'small story-menu'; menuButton.textContent = L('Main menu', 'Menú principal'); menuButton.onclick = () => { narrationGate.cancel(); sound.stopVoice(); save(session.checkpoint()); menu(); }; ui.querySelector('.cinematic').append(menuButton);
  const speak = async () => {
    const isCurrent = narrationGate.start();
    const result = await sound.speak(scene, options.locale, state => {
      if (!isCurrent()) return;
      const waiting = ['loading', 'playing'].includes(state); nextButton.disabled = waiting; nextButton.textContent = state === 'loading' ? L('Loading voice…', 'Cargando voz…') : state === 'playing' ? L('Listening…', 'Escuchando…') : nextLabel;
      byId('voice-skip')?.classList.toggle('hidden', !waiting); ui.querySelector('.portrait')?.classList.toggle('speaking', state === 'playing');
      if (state === 'playing') sound.warmLines(sequence.slice(sceneIndex + 1), options.locale);
    });
    if (isCurrent()) { nextButton.disabled = false; nextButton.textContent = nextLabel; if (result !== 'cancelled') byId('voice-skip')?.classList.add('hidden'); }
  };
  byId('voice-replay').onclick = () => { options.muted = false; options.voices = true; saveOptions(); sound.configure(); speak(); };
  byId('voice-skip').onclick = () => { narrationGate.cancel(); sound.stopVoice(); nextButton.disabled = false; nextButton.textContent = nextLabel; byId('voice-skip').classList.add('hidden'); ui.querySelector('.portrait')?.classList.remove('speaking'); };
  nextButton.onclick = () => { if (nextButton.disabled || sceneTransitions.busy) return; narrationGate.cancel(); sound.stopVoice(); nextButton.disabled = true; sceneTransitions.leave(ui.querySelector('.cinematic'), () => { sceneIndex++; renderScene(ending); }); };
  sceneTransitions.enter(ui.querySelector('.cinematic'), motion); nextButton.focus(); speak();
}
function briefing(expanded = false) {
  setScreen('briefing');
  save(session.checkpoint());
  ui.innerHTML = '';
  const teams = options.mode === 'coop' && isTouch() ? '<h3>' + profile.names.map(safe).join(' + ') + '</h3><p>' + (session.level.flight ? voyageText(VOYAGE_SYSTEM_COPY.touch) : quietChapter() ? T(MODE_COPY.touchTeam) : L('Left side: player 1. Right side: player 2. Both can move, shoot, shield and rescue.', 'Izquierda: jugador 1. Derecha: jugador 2. Ambos pueden moverse, disparar, proteger y rescatar.')) + '</p>' + (session.level.flight?'':controlsSummary(0)) : (options.mode === 'coop' ? [0, 1] : [0]).map(index => '<h3>' + safe(profile.names[index]) + '</h3>' + controlsSummary(index)).join('');
  const cameraHelp = session.level.voyage ? T(session.level.bridge ? COMPUTER_COPY.takeSeat : options.mode==='coop' ? CAMERA_COPY.fixed : CAMERA_COPY.walk) : quietChapter() ? T(session.level.noCombat ? MODE_COPY.craneHelp : MODE_COPY[session.level.playMode]) : options.mode === 'coop' ? L('Stay close enough to cover each other. Hold Interact beside a fallen teammate to revive them.', 'Manténganse cerca para cubrirse. Mantén Interactuar junto a un compañero caído para reanimarlo.') : isTouch() ? '' : session.state.camera === 'first' ? T(CAMERA_COPY.look) : L('The mouse also aims and fires. In first person, drag to look around.', 'El ratón también apunta y dispara. En primera persona, arrastra para mirar alrededor.');
  const extraCameraHelp = cameraHelp && !teams.includes('<p>' + safe(cameraHelp) + '</p>') ? '<p>' + cameraHelp + '</p>' : '';
  modal(T(session.goal().label), recoveryNotice() + '<p>' + safe(goalHelp()) + '</p><details class="controls-disclosure"' + (expanded ? ' open' : '') + '><summary>' + L('Controls and abilities', 'Controles y habilidades') + '</summary><div class="briefing-controls">' + teams + (quietChapter() ? '' : '<p>' + weaponHelp() + '</p>') + extraCameraHelp + '</div></details>', [{ text: L('Begin when ready', 'Comenzar cuando esté listo'), action: play }]);
  const guideNote = document.createElement('p'); guideNote.className = 'guide-note'; guideNote.textContent = supplementaryGuide(goalHelp(), session.level.flight ? T(options.mode==='coop' ? VOYAGE_SYSTEM_COPY.flyInteract : session.level.goals.find(g=>g.metric==='activated')?.help) : L('Follow the gold floor lights to your objective.', 'Sigue las luces doradas del suelo hasta el objetivo.')); guideNote.hidden = !guideNote.textContent; ui.querySelector('.controls-disclosure').before(guideNote);
  if(options.mode==='solo' && cameraAllowed(session.level,options.mode)){const mouseHelp=document.createElement('p');mouseHelp.textContent=T(CAMERA_COPY.mouseHelp);ui.querySelector('.briefing-controls').append(mouseHelp);}
  if(session.level.flight && session.level.bigShip) { const note=document.createElement('p');note.textContent=T(VOYAGE_SYSTEM_COPY.droneHelp);guideNote.after(note); }
  if(session.level.requiresAmmo) { const note=document.createElement('p'); note.className='ammo-help'; note.textContent=T(AMMO_COPY[isTouch()?'touch':options.mode==='coop'?'team':'help']); guideNote.after(note); }
  if(session.level.flight && options.mode==='coop') { const note=document.createElement('p'); note.className='flight-team-help'; note.textContent=voyageText(VOYAGE_SYSTEM_COPY.pilot)+' · '+voyageText(VOYAGE_SYSTEM_COPY.engineer); guideNote.after(note); }
  if (session.level.playMode === 'drift') { const note = document.createElement('p'); note.className = 'exterior-help'; note.textContent = T(options.mode === 'coop' ? EXTERIOR_COPY.shared : session.state.camera !== 'first' ? EXTERIOR_COPY.overheadHelp : isTouch() ? EXTERIOR_COPY.touch : EXTERIOR_COPY.desktop); guideNote.after(note); }
  if (session.level.flight) {
    const note = document.createElement('p'); note.textContent = T(VOYAGE_SYSTEM_COPY.boostHelp); ui.querySelector('.briefing-controls').append(note);
  } else if (!quietChapter()) {
    if (!isTouch()) { const abilityNote = document.createElement('p'); abilityNote.className = 'ability-help'; abilityNote.textContent = L('Dodge avoids attacks. Shield protects nearby friends. Nova clears robots and shots when charged.', 'Esquivar evita ataques. Escudo protege a amigos cercanos. Nova despeja robots y disparos cuando tiene carga.'); ui.querySelector('.briefing-controls').append(abilityNote); }
    const dodgeNote = document.createElement('p'); dodgeNote.textContent = T(GUIDANCE_COPY.dodgeHelp); ui.querySelector('.briefing-controls').append(dodgeNote);
  }
  const back = document.createElement('button'); back.className = 'secondary'; back.textContent = L('Save and return to menu', 'Guardar y volver al menú'); back.onclick = () => { save(session.checkpoint()); menu(); }; ui.querySelector('.dialog .actions').append(back);
}
function play() {
  if (needsCoopLandscape()) { rotateForCoop(); return; }
  document.body.classList.toggle('ammo-mission',Boolean(session.level.requiresAmmo));
  sound.unlock();
  // The garden introduction happens after the first playable console. Keep
  // those imminent lines ready instead of evicting them with the later outro.
  sound.warmLines(session.level.id === 'garden' && !session.state.introductionHeard ? session.level.intro : session.level.outro, options.locale);
  renderer.setPresentation(null);
  const entryScreen = gameplayEntryScreen({ hidden: document.hidden, focused: document.hasFocus() });
  setScreen(entryScreen); session.state.phase = 'playing';
  const s = session.state;
  ui.innerHTML = `<div id="markers" class="markers"></div><header class="topbar"><section class="quest"><p class="eyebrow">${profile.chapter + 1} / ${CHAPTERS.length} · ${safe(T(session.level.location))}</p><h2 id="quest-title"></h2><p class="objective"><strong id="quest-count"></strong><span id="quest-short"></span></p><button id="help" class="quest-help">${L('How?', '¿Cómo?')}</button></section><div class="top-actions"><button id="camera" class="small" ${options.mode === 'coop' ? 'disabled' : ''}>${L('View', 'Vista')}</button><button id="pause" class="small" aria-label="${L('Pause', 'Pausa')}">Ⅱ</button></div></header><div class="crew-hud">${s.players.map((p, i) => `<section class="crew-card"><div class="crew-title"><span class="status-dot" style="background:${i ? 'var(--mint)' : 'var(--gold)'}"></span>${safe(p.name)}</div><div class="health" role="progressbar" aria-label="${L('Health', 'Salud')} ${safe(p.name)}" aria-valuemin="0" aria-valuemax="${p.maxHp}"><span id="health-${p.id}"></span></div><div class="crew-stats"><span id="hp-${p.id}"></span><span id="nova-${p.id}"></span></div><div class="heat"><span id="heat-${p.id}"></span></div><button class="weapon-button" data-weapon-player="${i}"><kbd>${keyLabel(controls.maps[i].changeWeapon)}</kbd><span id="weapon-${p.id}"></span> ⇄</button></section>`).join('')}</div><div class="action-hints"><span><kbd>${keyLabel(controls.maps[0].up)}${keyLabel(controls.maps[0].left)}${keyLabel(controls.maps[0].down)}${keyLabel(controls.maps[0].right)}</kbd>${L('Move', 'Mover')}</span><span><kbd>↖</kbd>${L('Aim + shoot', 'Apuntar + disparar')}</span><span><kbd>${keyLabel(controls.maps[0].dash)}</kbd>${L('Dodge', 'Esquivar')}</span><span><kbd>${keyLabel(controls.maps[0].interact)}</kbd>${L('Interact', 'Interactuar')}</span></div><div id="nearby" class="center-hint hidden"></div><div id="waypoint" class="waypoint hidden"></div><div id="boss-bar" class="boss-bar hidden"></div><div id="crosshair" class="crosshair">+</div><div id="toast" class="toast hidden" role="status"></div><div class="touch-controls">${s.players.map((p, i) => `<div class="touch-player player-${i}"><div class="touch-stick" data-stick="${i}" aria-label="${L('Move', 'Mover')} ${safe(p.name)}"><div class="stick-knob"></div></div><div class="touch-actions"><button data-touch="dash" data-player="${i}">${L('Dodge', 'Esquivar')}</button><button class="fire" data-touch="fire" data-player="${i}">${L('Fire', 'Fuego')}</button><button data-touch="shield" data-player="${i}">${L('Shield', 'Escudo')}</button><button data-touch="nova" data-player="${i}">Nova</button><button class="use" data-touch="interact" data-player="${i}">${L('Interact', 'Interactuar')}</button></div></div>`).join('')}</div>`;
  for (const [i, player] of s.players.entries()) {
    const card = ui.querySelectorAll('.crew-card')[i];
    if(session.level.requiresAmmo) {
      const ammo=document.createElement('p'); ammo.className='ammo-status'; ammo.id=`ammo-${player.id}`; card.append(ammo);
      const reload=document.createElement('button'); reload.dataset.touch='reload'; reload.dataset.player=String(i); reload.className='reload-button'; reload.textContent=T(AMMO_COPY.reload); ui.querySelectorAll('.touch-actions')[i].append(reload);
    }
    const status = document.createElement('p'); status.className = 'cargo-status hidden'; status.id = `cargo-${player.id}`; card.append(status);
    const hints = document.createElement('div'); hints.className = 'crew-key-hints';
    hints.setAttribute('aria-label', `${L('Keyboard controls', 'Controles de teclado')} · ${player.name}`);
    hints.innerHTML = crewHints(i); hints.dataset.context = player.crane || 'walking';
    card.append(hints);
  }
  byId('pause').onclick = pause; byId('help').onclick = () => briefing(true);
  const coordination = document.createElement('p'); coordination.id = 'crew-coordination'; coordination.hidden = true; coordination.setAttribute('role', 'status'); ui.querySelector('.quest').append(coordination);
  const soloHints = ui.querySelector('.action-hints');
  soloHints.querySelectorAll('kbd')[1].textContent = `${keyLabel(controls.maps[0].fire)} / ↖`;
  for (const [action, spanish, key] of [['Shield', 'Escudo', 'shield'], ['Nova', 'Nova', 'nova']]) {
    const hint = document.createElement('span'), code = document.createElement('kbd');
    code.textContent = K(controls.maps[0][key]); hint.append(code, L(action, spanish)); soloHints.append(hint);
  }
  for (const key of ui.querySelectorAll('.action-hints kbd')) if (key.textContent === 'Space') key.textContent = K('Space');
  controls.cameraKey = cameraKeyFor(options, controls.maps);
  const refreshCameraButton = () => {
    const button = byId('camera'), first = s.camera === 'first', shared = options.mode === 'coop';
    const available = cameraAllowed(session.level, options.mode);
    button.classList.add('camera-toggle'); button.disabled = !available;
    button.innerHTML = cameraIcon(first, shared) + `<span>${safe(T(CAMERA_COPY[shared ? 'shared' : first ? 'first' : 'third']))}</span>` + (!isTouch() && available ? `<kbd>${safe(K(controls.cameraKey))}</kbd>` : '');
    button.setAttribute('aria-pressed', String(first));
    button.setAttribute('aria-label', available ? `${T(CAMERA_COPY[first ? 'first' : 'third'])} · ${T(CAMERA_COPY.change)}${isTouch() ? '' : ' · ' + K(controls.cameraKey)}` : T(CAMERA_COPY.fixed));
    button.title = available ? T(CAMERA_COPY.change) : T(CAMERA_COPY.fixed);
  };
  refreshCameraButton();
  const computerButton = document.createElement('button'); computerButton.id = 'ship-computer'; computerButton.className = 'small computer-hud-button'; computerButton.textContent = T(BRIDGE_COPY.library); computerButton.setAttribute('aria-label',T(BRIDGE_COPY.library)); computerButton.onclick = () => openComputer(); byId('camera').before(computerButton);
  byId('camera').onclick = () => { if (!cameraAllowed(session.level, options.mode)) return; controls.clear(); session.state.camera = s.camera === 'third' ? 'first' : 'third'; document.body.classList.toggle('first-person', s.camera === 'first'); refreshCameraButton(); attachMouseButton(s); save(session.checkpoint()); if (s.camera === 'first') showToast(T(CAMERA_COPY.mouseHelp)); };
  attachMouseButton(s);
  if(session.level.bridge){const bar=document.createElement('div');bar.className='bridge-actions';bar.innerHTML=`<button id="captain-console" class="small">${safe(T(BRIDGE_COPY.command))}</button><button id="crew-call" class="small">${safe(T(BRIDGE_COPY.crew))}</button>`;ui.querySelector('.quest').append(bar);byId('captain-console').onclick=()=>openCommand();byId('crew-call').onclick=()=>openCrew();}
  for (const b of ui.querySelectorAll('[data-weapon-player]')) b.onclick = () => { const index = Number(b.dataset.weaponPlayer), p = s.players[index]; if(p.reloadTime>0) return; if (p.crane) { controls.touchPressed[index].add('fire'); return; } p.weapon = profile.weapons[(profile.weapons.indexOf(p.weapon) + 1) % profile.weapons.length]; b.classList.remove('recommended'); showToast(`${T(WEAPONS.find(w => w.id === p.weapon).name)} · ${T(WEAPONS.find(w => w.id === p.weapon).description)}`); };
  if(session.level.voyage) soloHints.innerHTML=crewHints(0);
  if (session.level.playMode || session.level.noCombat) {
    soloHints.innerHTML = crewHints(0);
    byId('camera').disabled = !cameraAllowed(session.level, options.mode);
    byId('crosshair').hidden = true;
    if (session.level.playMode === 'drift' && options.mode === 'solo') { const hint = document.createElement('span'); hint.className = 'helmet-look-hint'; hint.textContent = T(EXTERIOR_COPY.look); soloHints.append(hint); }
  }
  const measureHud = () => { const bar = ui.querySelector('.topbar'); if (!bar) return; const quest = bar.querySelector('.quest'), help = byId('help'); if (quest && help) { const padding = Math.ceil(help.getBoundingClientRect().width + 15) + 'px'; if (quest.style.paddingRight !== padding) quest.style.paddingRight = padding; } hudBottom = Math.max(...[...bar.children].map(e => e.getBoundingClientRect().bottom)); document.documentElement.style.setProperty('--quest-bottom', hudBottom + 'px'); document.documentElement.style.setProperty('--crew-top', (ui.querySelector('.crew-hud')?.getBoundingClientRect().top || innerHeight - 190) + 'px'); hudExclusions = [...ui.querySelectorAll('.quest,.crew-card,.top-actions,.boss-bar')].filter(e => !e.classList.contains('hidden')).map(e => e.getBoundingClientRect()); };
  hudObserver?.disconnect(); hudObserver = new ResizeObserver(measureHud); for (const e of ui.querySelectorAll('.topbar,.crew-card,.boss-bar')) hudObserver.observe(e);
  measureHud(); controls.attachTouch(ui); updateHud();
  if (entryScreen === 'paused') showPause();
}
function modal(title, html, actions, keepForRead = false) {
  ui.querySelector('.dialog-wrap')?.remove();
  ui.insertAdjacentHTML('beforeend', `<section class="dialog-wrap"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><p class="eyebrow">ORBITAL LINK</p><h2 id="dialog-title">${safe(title)}</h2>${html}<div class="actions">${actions.map((a, i) => `<button id="dialog-${i}" class="${i === 0 ? 'primary' : 'secondary'}">${safe(a.text)}</button>`).join('')}</div></div></section>`);
  const dialog = ui.querySelector('.dialog'); dialog.tabIndex = -1;
  const storyPanel = ['briefing', 'result', 'decision', 'workshop', 'ending'].includes(screen);
  actions.forEach((a, i) => { byId(`dialog-${i}`).onclick = () => { const commit = () => { if (!keepForRead) dialog.closest('.dialog-wrap')?.remove(); a.action(); }; if (storyPanel) sceneTransitions.leave(dialog, commit); else commit(); }; });
  if (storyPanel) sceneTransitions.enter(dialog, cinematicMotion(session.level, `${session.level.id}.${screen === 'briefing' ? 'intro' : 'outro'}.0`, motionPreference.matches));
  trapDialogFocus(dialog, () => Boolean(controls.remapping));
  (dialog.scrollHeight > dialog.clientHeight + 1 ? dialog : byId('dialog-0') || dialog).focus({ preventScroll: true }); dialog.scrollTop = 0;
}
function pause() {
  if (screen === 'playing') showPause();
}
function showPause() {
  setScreen('paused'); const saved = save(session.checkpoint());
  modal(L('Take a breath', 'Toma un respiro'), recoveryNotice() + `<p>${safe(T(session.goal().label))}</p><p>${safe(goalHelp())}</p><p class="muted">${saved ? L('Your progress is saved. Nothing moves while paused.', 'Tu progreso está guardado. Nada se mueve durante la pausa.') : L('Saving is unavailable in this browser.', 'El navegador no permite guardar.')}</p>`, [{ text: L('Resume', 'Seguir'), action: play }, { text: T(RESTART_COPY.button), action: () => confirmRestartMission(showPause) }, { text: L('Save and return to menu', 'Guardar y volver al menú'), action: menu }]);
  const settingsButton = document.createElement('button'); settingsButton.className = 'secondary'; settingsButton.textContent = L('Options', 'Opciones'); settingsButton.onclick = () => settings('', showPause); ui.querySelector('.dialog .actions').append(settingsButton);
}
function confirmRestartMission(returnTo = showPause) {
  if (!session || adPending) return;
  restartReturn = returnTo;
  save(session.checkpoint());
  setScreen('restart-confirm');
  modal(T(RESTART_COPY.title), `<p class="restart-mission-name">${profile.chapter + 1} / ${CHAPTERS.length} · ${safe(T(session.level.name))}</p><p>${safe(T(RESTART_COPY.body))}</p>`, [
    { text: T(RESTART_COPY.cancel), action: returnTo },
    { text: T(RESTART_COPY.confirm), action: () => { cruise = null; cruiseOwner = null; cruiseTarget = CRUISE_BEACONS[0].id; startChapter(false); } },
  ]);
}
function settings(message = '', returnTo) {
  if (typeof message !== 'string') message = '';
  if (typeof returnTo === 'function') settingsBack = returnTo; else if (screen === 'menu') settingsBack = menu;
  setScreen('settings'); ui.innerHTML = '';
  const audioOptions = '<div class="settings-toggles">' + [['muted', L('Sound', 'Sonido')], ['music', L('Music', 'Música')], ['voices', L('Voices', 'Voces')]].map(([key, label]) => '<label><span>' + label + '</span><input type="checkbox" data-setting="' + key + '" ' + ((key === 'muted' ? !options.muted : options[key] !== false) ? 'checked' : '') + '></label>').join('') + '<label><span>' + L('Touch controls', 'Controles táctiles') + '</span><select id="touch-mode">' + [['auto', L('Automatic', 'Automático')], ['show', L('Show', 'Mostrar')], ['hide', L('Hide', 'Ocultar')]].map(([id, label]) => '<option value="' + id + '" ' + ((options.touch || 'auto') === id ? 'selected' : '') + '>' + label + '</option>').join('') + '</select></label></div>';
  modal(L('Make yourself comfortable', 'Juega a tu manera'), audioOptions + '<p class="settings-feedback" role="status">' + safe(message) + '</p>' + `<p>${L('Change a key by selecting its button, then pressing a new key. Escape cancels.', 'Cambia una tecla pulsando su botón y después la nueva tecla. Escape cancela.')}</p><div class="key-grid">${controls.maps.map((map, i) => `<h3>${i + 1} · ${safe(profile.names[i])}</h3>${KEY_BINDING_ORDER.map(action => `<button class="small key-binding" data-player="${i}" data-bind="${action}"><span>${safe(actionTitle(action))}</span><kbd>${K(map[action])}</kbd></button>`).join('')}`).join('')}</div>`, [{ text: L('Done', 'Listo'), action: () => { saveKeys(); settingsBack(); } }]);
  for (const input of ui.querySelectorAll('[data-setting]')) input.onchange = () => { options[input.dataset.setting] = input.dataset.setting === 'muted' ? !input.checked : input.checked; saveOptions(); sound.configure(); };
  const keyboard = document.createElement('details'); keyboard.className = 'keyboard-settings'; keyboard.open = !isTouch(); const summary = document.createElement('summary'); summary.textContent = L('Keyboard controls', 'Controles de teclado'); keyboard.append(summary); const keyGrid = ui.querySelector('.key-grid'); keyboard.append(keyGrid.previousElementSibling, keyGrid); ui.querySelector('.dialog .actions').before(keyboard); ui.querySelector('.dialog').scrollTop = 0;
  byId('touch-mode').onchange = event => { options.touch = event.target.value; setTouch(); saveOptions(); keyboard.open = !isTouch(); };
  const layoutHelp = document.createElement('p'); layoutHelp.textContent = T(KEYBOARD_COPY[options.mode]); keyboard.insertBefore(layoutHelp, keyGrid);
  const resetKeys = document.createElement('button'); resetKeys.className = 'secondary'; resetKeys.textContent = T(KEYBOARD_COPY.recommended); resetKeys.onclick = () => { controls.maps = recommendedKeys(options.mode); saveKeys(); settings(); }; keyboard.append(resetKeys);
  const cameraBinding = document.createElement('button'); cameraBinding.className = 'small key-binding'; cameraBinding.id = 'camera-binding';
  cameraBinding.innerHTML = `<span>${safe(T(CAMERA_COPY.change))} · 1 / 3</span><kbd>${safe(K(cameraKeyFor(options, controls.maps)))}</kbd>`;
  cameraBinding.onclick = () => { cameraBinding.textContent = L('Press a key…', 'Pulsa una tecla…'); controls.remapping = code => { let feedback = ''; if (/^(Key[A-Z]|Digit[0-9])$/.test(code) && !controls.maps.some(map => Object.values(map).includes(code))) { options.cameraKey = code; saveOptions(); } else if (code !== 'Escape') feedback = T(CAMERA_COPY.unused); controls.cameraKey = cameraKeyFor(options, controls.maps); settings(feedback); }; }; keyboard.append(cameraBinding);
  byId('touch-mode').setAttribute('aria-label', L('Touch controls', 'Controles táctiles'));
  ui.querySelector('.settings-toggles').insertAdjacentHTML('afterbegin', '<label class="volume-setting"><span>' + L('Volume', 'Volumen') + ' <output id="volume-value" for="sound-volume" aria-label="' + L('Volume', 'Volumen') + '">' + Math.round(sound.volume() * 100) + '%</output></span><input id="sound-volume" aria-label="' + L('Volume', 'Volumen') + '" type="range" min="0" max="100" step="5" value="' + Math.round(sound.volume() * 100) + '"></label>');
  byId('sound-volume').oninput = event => { options.volume = Number(event.target.value) / 100; byId('volume-value').textContent = Math.round(options.volume * 100) + '%'; saveOptions(); sound.configure(); };
  for (const key of ['musicVolume', 'effectsVolume', 'voiceVolume']) {
    const percent = Math.round(mixLevel(options, key) * 100);
    ui.querySelector('.settings-toggles').insertAdjacentHTML('beforeend', `<label class="volume-setting"><span>${safe(R(key))} <output id="${key}-value" for="${key}">${percent}%</output></span><input id="${key}" aria-label="${safe(R(key))}" type="range" min="0" max="100" step="1" value="${percent}"></label>`);
    byId(key).oninput = e => { options[key] = Number(e.target.value) / 100; byId(key + '-value').textContent = `${Math.round(options[key] * 100)}%`; saveOptions(); sound.configure(); };
  }
  ui.querySelector('.settings-toggles').insertAdjacentHTML('afterend', `<p class="mix-help">${safe(R('mixHelp'))}</p>`);
  for (const b of ui.querySelectorAll('[data-bind]')) b.onclick = () => {
    const player = Number(b.dataset.player), action = b.dataset.bind; b.textContent = L('Press a key…', 'Pulsa una tecla…');
    controls.remapping = code => {
      let feedback = '';
      if (validKey(code)) {
        const duplicate = code === cameraKeyFor(options, controls.maps) || controls.maps.some((map, index) => Object.entries(map).some(([a, existing]) => (index !== player || a !== action) && existing === code));
        if (!duplicate) controls.maps[player][action] = code;
        else feedback = L('That key is already assigned. Choose another key.', 'Esa tecla ya está asignada. Elige otra tecla.');
      }
      else if (code !== 'Escape') feedback = L('Choose a letter, number, arrow or Space. Browser shortcuts stay reserved.', 'Elige una letra, número, flecha o barra espaciadora. Los atajos del navegador están reservados.');
      saveKeys(); settings(feedback);
    };
  };
}
function completeChapter() {
  session.finishChapter(); profile = session.profile;
  savedStory = { schema: 1, chapter: profile.chapter, kind: 'debrief', lineId: 'mission-debrief' }; save(session.checkpoint());
  showDebrief();
}
function showDebrief() {
  setScreen('result');
  sound.effect('mission-award');
  const award = session.state.missionAward;
  modal(R('debrief'), `<p class="medal-row">${'★'.repeat(award?.medals || 1)}${'☆'.repeat(3 - (award?.medals || 1))}</p><h3>${safe(T(session.level.name))}</h3><p>${R('rank')} ${rankFor(profile.xp)} · +${award?.xp || 0} XP</p><p>${safe(R('medalHelp'))}</p>`, [{ text: L('Continue', 'Continuar'), action: continueAfterDebrief }]);
}
async function continueAfterDebrief() {
  if (screen !== 'result' || adPending) return;
  const gate = createAdBreakUi(ui, { waiting: T(AD_BREAK_COPY.waiting), playing: T(AD_BREAK_COPY.playing), clearControls: () => controls.clear() });
  await withMidgameBreak({
    ads: platform.ads,
    opportunity: { stage: 'chapter-complete', chapterNumber: profile.chapter + 1, replay: Boolean(profile.replay) },
    setBusy: value => { adPending = value; gate.setBusy(value); },
    setMuted: value => sound.setAdMuted(value),
    onStarted: () => gate.onStarted(),
  });
  if (screen !== 'result') return;
  if (profile.replay) afterChapter();
  else showScenes(session.level.outro, () => session.level.decision ? decision(session.level.decision) : afterChapter(), profile.chapter === CHAPTERS.length - 1);
}
function decision(key) {
  setScreen('decision'); const choice = DECISIONS[key]; ui.innerHTML = '';
  modal(T(choice.question), `<div class="choice-list">${choice.options.map(o => `<button data-choice="${o.id}"><strong>${safe(T(o.label))}</strong><span>${safe(T(o.detail))}</span></button>`).join('')}</div>`, [{ text: L('Save and return to menu', 'Guardar y volver al menú'), action: () => { save(session.checkpoint()); menu(); } }]);
  byId('dialog-0').className = 'secondary';
  for (const b of ui.querySelectorAll('[data-choice]')) b.onclick = () => { makeChoice(profile, key, b.dataset.choice); save(null); afterChapter(); };
  ui.querySelector('[data-choice]')?.focus();
}
function crewAlbum() {
  setScreen('album'); ui.innerHTML = '';
  modal(T(ALBUM_COPY.title), `<p>${safe(T(ALBUM_COPY.help))}</p><div class="keepsake-album">${KEEPSAKES.map(k => { const found = profile.album?.includes(k.id); return `<article><small>${safe(T(CHAPTERS.find(c => c.id === k.chapter).location))}</small><h3>${safe(T(k.title))}</h3><p>${safe(T(found ? k.text : ALBUM_COPY.hidden))}</p></article>`; }).join('')}</div>`, [{ text: L('Back', 'Volver'), action: missionMap }]);
}
function afterChapter() {
  if (profile.replay) { profile.chapter = profile.replay.returnChapter; delete profile.replay; savedStory = null; save(null); missionMap(); return; }
  if (profile.chapter >= CHAPTERS.length - 1) { ending({ celebrate: true }); return; }
  // The next destination is now committed, so warm only that chapter while
  // the crew rests. This avoids an art swap during its first spoken line.
  warmChapterArt(CHAPTERS[profile.chapter + 1]);
  sound.warmLines(CHAPTERS[profile.chapter + 1].intro, options.locale);
  setScreen('workshop'); ui.innerHTML = '';
  const unlocked = session.level.unlock ? WEAPONS.find(w => w.id === session.level.unlock) : null;
  modal(L('A moment with your crew', 'Un momento con tu equipo'), `${unlocked ? `<div class="unlock"><strong>${L('New weapon', 'Arma nueva')}: ${safe(T(unlocked.name))}</strong><p>${safe(T(unlocked.description))}</p><p>${safe(weaponHelp())}</p></div>` : ''}<p>${L('Salvage available', 'Repuestos disponibles')}: <strong>${profile.salvage}</strong></p><div class="upgrade-grid">${UPGRADES.map(u => `<button data-upgrade="${u.id}" ${profile.upgrades[u.id] >= u.max || profile.salvage < upgradeCost(profile, u.id) ? 'disabled' : ''}><strong>${safe(T(u.name))} · ${profile.upgrades[u.id]}/${u.max}</strong><span>${safe(T(u.description))}</span><b>${upgradeCost(profile, u.id)} ${L('parts', 'repuestos')}</b></button>`).join('')}</div>`, [{ text: `${L('Next', 'Siguiente')}: ${T(CHAPTERS[profile.chapter + 1].name)} →`, action: () => { profile.chapter++; save(null); startChapter(false); } }, { text: L('Save and rest', 'Guardar y descansar'), action: () => { profile.chapter++; save(null); menu(); } }]);
  for (const b of ui.querySelectorAll('[data-upgrade]')) b.onclick = () => { if (buyUpgrade(profile, b.dataset.upgrade)) { save(null); afterChapter(); } };
  const equipment = document.createElement('details'); equipment.className = 'crew-equipment';
  equipment.innerHTML = `<summary>${safe(T(EQUIPMENT_COPY.title))} · ${R('rank')} ${rankFor(profile.xp)}</summary><p>${safe(T(EQUIPMENT_COPY.help))}</p>${(options.mode === 'coop' ? [0, 1] : [0]).map(index => `<label>${safe(profile.names[index])}<select data-gadget-player="${index}">${GADGETS.map(g => `<option value="${g.id}" ${gadgetFor(profile, index) === g.id ? 'selected' : ''} ${rankFor(profile.xp) < g.rank ? 'disabled' : ''}>${safe(T(g.name))}${g.rank > 1 ? ` · ${safe(T(EQUIPMENT_COPY.rank))} ${g.rank}` : ''}</option>`).join('')}</select><span>${safe(T(GADGETS.find(g => g.id === gadgetFor(profile, index)).description))}</span></label>`).join('')}`;
  ui.querySelector('.upgrade-grid').before(equipment);
  for (const field of equipment.querySelectorAll('select')) field.onchange = () => { if (equipGadget(profile, Number(field.dataset.gadgetPlayer), field.value)) { field.nextElementSibling.textContent = T(GADGETS.find(g => g.id === field.value).description); save(null); } };
  ui.querySelector('.dialog').classList.add('workshop-dialog');
  if(profile.chapter>=11) {
    const level=CHAPTERS.find(c=>c.id===(profile.chapter>=18?'new-command':'launch-window'));
    bridgeBackdrop=new GameSession({profile,level,mode:options.mode}).state;
    renderer.load(level); renderer.setPresentation({sceneId:level.intro[0].id,motion:cinematicMotion(level,level.intro[0].id,motionPreference.matches)}); sound.setStage('bridge');
    const panel=document.createElement('section'); panel.className='bridge-home';
    panel.innerHTML=`<p class="bridge-purpose">${safe(T(BRIDGE_HOME_COPY.goal))}</p><p>${safe(T(BRIDGE_HOME_COPY.home))}</p><details><summary>${safe(T(BRIDGE_HOME_COPY.accomplished))}</summary><p>${safe(T(session.level.outro[0].text))}</p></details><details><summary>${safe(T(BRIDGE_HOME_COPY.next))}</summary><p>${safe(T(CHAPTERS[profile.chapter+1].intro[0].text))}</p></details><h3>${safe(T(BRIDGE_HOME_COPY.talk))}</h3><div class="bridge-conversations">${bridgeTopics(profile.chapter).map((chat,i)=>`<button class="secondary" data-chat="${i}">${chat.speaker}</button>`).join('')}</div><p class="bridge-chat" id="bridge-chat" role="status"></p><button class="small" id="bridge-library">${safe(T(COMPUTER_COPY.open))}</button>`;
    ui.querySelector('.dialog h2').textContent=T(BRIDGE_HOME_COPY.title); ui.querySelector('.dialog h2').after(panel);
    panel.querySelector('.bridge-conversations').innerHTML=BRIDGE_CREW.map(person=>`<button class="secondary" data-chat-person="${person}">${crewName(person)}</button>`).join('');
    for(const button of panel.querySelectorAll('[data-chat-person]')) button.onclick=()=>openCrew(button.dataset.chatPerson);
    byId('bridge-chat').textContent=T(BRIDGE_COPY.call);
    byId('bridge-library').textContent=T(BRIDGE_COPY.library);
    byId('bridge-library').onclick=()=>openComputer('story');
    byId('dialog-0').textContent=T(BRIDGE_HOME_COPY.launch)+' · '+T(CHAPTERS[profile.chapter+1].name)+' →';
    ui.querySelector('.dialog').classList.add('bridge-workshop');
  }
  if (unlocked) ui.querySelector('.unlock p:last-child').textContent = weaponHelp();
}
function showCelebration(done) {
  setScreen('celebration');
  ui.innerHTML = `<section class="celebration-screen" aria-label="${safe(T(CELEBRATION_COPY.label))}"><video id="celebration-video" playsinline muted preload="none" aria-label="${safe(T(CELEBRATION_COPY.label))}" poster="${storyArtUrls['aurora-award-art']}"></video><div class="celebration-actions"><button id="celebration-play" hidden>${safe(T(CELEBRATION_COPY.resume))}</button><button id="celebration-skip">${safe(T(CELEBRATION_COPY.skip))} →</button></div></section>`;
  celebrationPlayer = createCelebrationPlayer({ video: byId('celebration-video'), source: (import.meta.env.BASE_URL || './') + 'assets/video/homecoming-celebration-v1.mp4',
    onDone: done, onBlocked: () => { if (screen === 'celebration') byId('celebration-play').hidden = false; } });
  byId('celebration-play').onclick = () => { byId('celebration-play').hidden = true; celebrationPlayer?.play(); };
  byId('celebration-skip').onclick = () => celebrationPlayer?.finish();
  celebrationPlayer.setHidden(document.hidden); celebrationPlayer.play();
}
function ending({ celebrate = false } = {}) {
  setScreen('ending'); const result = endingFor(profile.choices); if (!profile.endings.includes(result.id)) profile.endings.push(result.id); save(null);
  if (celebrate) { showCelebration(() => ending()); return; }
  ui.innerHTML = '<section class="cinematic homecoming"></section>';
  const finalBackdrop=ui.querySelector('.cinematic');
  finalBackdrop.style.setProperty('--story-image',`url("${storyArtUrls['aurora-award-art']}")`); finalBackdrop.classList.add('illustrated-scene','aurora-award-art');
  modal(T(result.title), `${result.paragraphs.map(p => `<p>${safe(T(p))}</p>`).join('')}<p class="ending-signature">Let’s Manifest!<br><small>Algomoneyfest Studios · ${profile.endings.length}/12 ${L('homecomings discovered', 'regresos descubiertos')}</small></p>`, [{ text: L('Return to menu', 'Volver al menú'), action: menu }]);
  ui.querySelector('.dialog h2').insertAdjacentHTML('beforebegin', `<p class="completion-badge">${safe(R('complete'))} · ${CHAPTERS.length}/${CHAPTERS.length}</p>`);
  ui.querySelector('.ending-signature').insertAdjacentHTML('beforebegin', `<p class="ending-help">${safe(R('completedHelp'))}</p>`);
  const replay = document.createElement('button'); replay.className = 'primary'; replay.textContent = R('campaignMap'); replay.onclick = missionMap; ui.querySelector('.dialog .actions').prepend(replay);
  const film = document.createElement('button'); film.className = 'secondary'; film.textContent = T(CELEBRATION_COPY.watch); film.onclick = () => showCelebration(() => ending()); ui.querySelector('.dialog .actions').prepend(film);
}
function revivalHelp() { return L('Move beside them and hold Interact to revive. Your shield can protect you while helping.', 'Acércate y mantén Interactuar para reanimar. Puedes usar el escudo mientras ayudas.'); }
function recoveryNotice() {
  const fallen = session.state.players.find(player => player.hp <= 0);
  if (!fallen || !session.state.players.some(player => player.hp > 0)) return '';
  return `<p class="rescue-alert"><strong>${safe(fallen.name)} · ${L('Needs revival', 'Necesita reanimación')}</strong><br>${revivalHelp()}</p>`;
}
function interactionLabel(target) {
  if (!target) return L('Interact', 'Interactuar');
  if(target.kind==='crew') return T(BRIDGE_COPY.crew);
  if(target.type==='captainChair') return T(BRIDGE_COPY.command);
  if(!stationReady(session.state,target)) return T(COMPUTER_COPY.missing);
  if (target.type === 'relay') return `${T(DEVICE_COPY.relay)} · ${(target.dial || 0) + 1} → ${target.targetDial + 1}`;
  if (target.type === 'sync') return T(DEVICE_COPY.sync);
  if (target.type === 'beacon') return T(DEVICE_COPY.beacon);
  if (target.type === 'crane') return T(MODE_COPY.crane);
  if (target.type === 'leave-crane') return T(MODE_COPY.craneLeave);
  if (target.type === 'exit' && session.goal().metric !== 'exit') return L('Exit locked', 'Salida bloqueada');
  if (target.id === 'final-exit') return L('Launch', 'Despegar');
  if (target.kind === 'civilian') return L('Rescue', 'Rescatar');
  if (target.kind === 'player') return L('Hold to revive', 'Mantén para revivir');
  if (target.type === 'busy-turret') return L('Turret in use', 'Torreta ocupada');
  if (target.type === 'generator') return L('Hold to switch off', 'Mantén para apagar');
  if (target.kind === 'escort' || target.type === 'leak') return L('Hold to repair', 'Mantén para reparar');
  return ({ cell: L('Pick up', 'Recoger'), socket: L('Insert battery', 'Colocar batería'), sequence: L('Activate', 'Activar'), cache: L('Collect', 'Recoger'), turret: L('Use turret', 'Usar torreta'), 'leave-turret': L('Leave turret', 'Salir de torreta'), exit: L('Leave', 'Salir'), terminal: L('Activate', 'Activar') })[target.type] || L('Interact', 'Interactuar');
}
function showToast(text, duration = toastReadingTime(text), priority = 3) {
  const element = byId('toast'); if (!element) return;
  const now = performance.now(), current = element.classList.contains('hidden') ? null : { until: toastUntil, priority: toastPriority };
  if (!mayReplaceToast(current, priority, now)) return;
  element.textContent = text; element.classList.remove('hidden'); toastUntil = now + duration; toastPriority = priority;
}
function eventFeedback(events) {
  if(events.some(e=>e.type==='captain-chair')) { openCommand(); return; }
  const call=events.find(e=>e.type==='crew-call');if(call){openCrew(call.speaker);return;}
  if (events.some(e => e.type === 'first-contact')) { firstContact(); return; }
  for (const e of events) {
    sound.effect(e.type);
    if(e.type==='repair' && session.level.bridge) { const station=session.state.props.find(p=>p.x===e.x && p.z===e.z && p.station); if(station) showToast(T(BRIDGE_REPORTS[session.level.bigShip?'big':'small'][station.station]),undefined,4); }
    if(e.type==='system-locked') { showToast(T(COMPUTER_COPY.missing)+' '+T(session.goal().label),undefined,3); continue; }
    if(e.type==='ammo-empty') { showToast(T(AMMO_COPY.empty),undefined,3); continue; }
    if (e.type === 'objective-complete') showToast(objectiveToast(session, { next: L('Next objective:', 'Ahora:'), complete: L('Chapter complete', 'Capítulo completado') }, T), undefined, 4);
    else if (e.type === 'nova-ready') showToast((usesShipDrones(session.level) ? T(VOYAGE_SYSTEM_COPY.droneHelp) : L('Nova ready! Use Nova to clear nearby robots and shots.', '¡Nova lista! Usa Nova para despejar robots y disparos cercanos.')) + (isTouch() ? '' : ' · ' + K(controls.maps[e.playerId === 'p2' ? 1 : 0].nova)), undefined, 1);
    else if (e.type === 'nova-empty') showToast(voyageText(GUIDANCE_COPY.novaCharging), undefined, 2);
    else if (e.type === 'interact-empty') showToast(T(GUIDANCE_COPY.moveCloser), undefined, 2);
    else if (e.type === 'turret-busy') showToast(L('Your teammate is using this turret. Cover them with your blaster.', 'Tu compañero está usando esta torreta. Cúbrelo con tu bláster.'), undefined, 3);
    else if (e.type === 'weapon') { ui.querySelectorAll('.weapon-button.recommended').forEach(button => button.classList.remove('recommended')); const weapon = WEAPONS.find(w => w.id === e.weapon); if (weapon) showToast(T(weapon.name) + ' · ' + T(weapon.description), undefined, 2); }
    else if (e.type === 'overheat') showToast(L('Blaster cooling. Release Fire for a moment.', 'El bláster se está enfriando. Suelta Fuego un momento.'), undefined, 2);
    else if (e.type === 'sequence-hint') showToast(`${L('Look for console', 'Busca la consola')} ${e.next}`);
    else if (e.type === 'relay-turn') showToast(T(DEVICE_COPY.relayHelp), undefined, 2);
    else if (e.type === 'beacon-threat') showToast(T(DEVICE_COPY.beaconThreat), undefined, 2);
    else if (e.type === 'crane-enter') showToast(T(MODE_COPY.craneReady), 9000, 4);
    else if (e.type === 'escort-departure') showToast(T(ESCORT_SAFETY_COPY.departure), undefined, 4);
    else if (e.type === 'keepsake') { profile = session.profile; save(session.checkpoint()); showToast(`${T(ALBUM_COPY.found)} ${T(KEEPSAKES.find(k => k.id === e.id)?.title)}`, 8000, 4); }
    else if (e.type === 'crane-empty') showToast(T(MODE_COPY.craneEmpty), undefined, 2);
    else if (e.type === 'checkpoint') showToast(`${L('Done!', '¡Listo!')} ${T(e.label) || session.state.visited.length}`, undefined, 3);
    else if (e.type === 'exit-locked') showToast(L('Finish your current objective first.', 'Primero termina el objetivo actual.') + ' ' + T(session.goal().label));
    else if (e.type === 'rescue') showToast(`${e.name} · ${L('safe and sound!', '¡a salvo!')}`);
    else if (e.type === 'downed' && session.state.players.some(p => p.hp > 0)) showToast(`${session.state.players.find(p => p.id === e.playerId)?.name || ''} · ${L('Needs revival', 'Necesita reanimación')}. ${revivalHelp()}`, undefined, 5);
    else if (e.type === 'revive') showToast(`${session.state.players.find(p => p.id === e.playerId)?.name || ''} · ${L('Back on their feet!', '¡De nuevo en pie!')}`, undefined, 5);
    else if (e.type === 'armored' && performance.now() > toastUntil) showToast(T(session.goal().help));
    else if (e.type === 'boss-phase') showToast(L('Shield robots arrived! Clear them to expose the boss again. Nova helps.', '¡Llegaron robots de escudo! Detenlos para exponer al jefe otra vez. Nova ayuda.'), undefined, 4);
    else if (e.type === 'encounter') { showToast(T(e.message), undefined, 4); if (session.level.id === 'foundry') ui.querySelector('.weapon-button')?.classList.add('recommended'); }
    else if (e.type === 'encounter-clear') showToast(L('Reinforcements stopped. Follow the gold route to your objective.', 'Refuerzos detenidos. Sigue la ruta dorada hacia tu objetivo.'), undefined, 4);
    else if (e.type === 'rescue-threat') showToast(L('A robot is too close. Stop it before rescuing your friend.', 'Hay un robot demasiado cerca. Detenlo antes de rescatar a tu amigo.'));
    else if (e.type === 'first-aid') showToast(L('ORI used your first-aid charge. The whole team is recovering!', 'ORI usó tu carga de primeros auxilios. ¡Todo el equipo se recupera!'));
  }
}
function updateHud() {
  const s = session.state, g = session.goal(), p = s.players[0];
  byId('quest-title').textContent = T(g.label); byId('quest-count').textContent = `${Math.min(g.target, session.goalProgress())} / ${g.target}`; byId('quest-short').textContent = L('complete', 'completado');
  const blockade = session.activeEscortEncounter();
  if (blockade) {
    const threats = escortThreatCounts(s, blockade);
    byId('quest-short').textContent = threats.active ? `${L('Clear nearby robots', 'Despeja los robots cercanos')} · ${threats.active}` : threats.incoming ? `${L('Reinforcements incoming', 'Refuerzos en camino')} · ${threats.incoming}` : L('Route clear', 'Camino despejado');
  }
  for (const player of s.players) {
    byId(`health-${player.id}`).style.width = `${100 * player.hp / player.maxHp}%`; byId(`health-${player.id}`).parentElement.setAttribute('aria-valuenow', String(Math.round(player.hp)));
    byId(`hp-${player.id}`).textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`; byId(`nova-${player.id}`).textContent = `${novaTitle()} ${player.nova} · ${Math.floor(player.energy)}%`;
    byId(`nova-${player.id}`).title = `${novaTitle()} ×${player.nova} · ${L('Charge', 'Carga')} ${Math.floor(player.energy)}%`;
    byId(`heat-${player.id}`).style.width = `${player.heat}%`; byId(`heat-${player.id}`).classList.toggle('hot', player.overheated);
    byId(`weapon-${player.id}`).textContent = player.hp <= 0 ? L('Needs revival', 'Necesita reanimación') : player.turret ? L('Turret', 'Torreta') : T(WEAPONS.find(w => w.id === player.weapon).name);
    const playerIndex = player.id === 'p2' ? 1 : 0, actions = contextActions(session.level, player), weaponButton = byId(`weapon-${player.id}`).parentElement;
    weaponButton.hidden = quietChapter() && !player.crane;
    weaponButton.disabled = player.hp <= 0 || Boolean(player.turret) || player.reloadTime>0;
    weaponButton.querySelector('kbd').textContent = K(controls.maps[playerIndex][player.crane ? 'fire' : 'changeWeapon']);
    if (player.crane) byId(`weapon-${player.id}`).textContent = T(MODE_COPY.craneGrab);
    byId(`heat-${player.id}`).parentElement.hidden = quietChapter(); byId(`nova-${player.id}`).hidden = quietChapter();
    const ammo=byId(`ammo-${player.id}`);
    if(ammo) {
      const loading=player.reloadTime>0;
      ammo.textContent=loading ? `${T(AMMO_COPY.reloading)} ${Math.ceil(100*(1-player.reloadTime/RELOAD_SECONDS))}%` : `${player.magazines[player.weapon]} / ${MAGAZINES[player.weapon]} · ${T(AMMO_COPY.reload)}${isTouch()?'':' '+K(controls.maps[playerIndex].reload)+(playerIndex===0?' / RMB':'')}`;
      ammo.classList.toggle('empty',!loading && player.magazines[player.weapon]===0);
    }
    const hints = ui.querySelectorAll('.crew-key-hints')[playerIndex];
    if (hints.dataset.context !== (player.crane || 'walking')) { hints.dataset.context = player.crane || 'walking'; hints.innerHTML = crewHints(playerIndex); if (playerIndex === 0 && quietChapter()) ui.querySelector('.action-hints').innerHTML = crewHints(0); }
    for (const b of ui.querySelectorAll(`[data-player="${player.id === 'p2' ? 1 : 0}"][data-touch]`)) {
      const action = actions.find(a => a.id === b.dataset.touch); b.hidden = !action;
      if(b.dataset.touch==='reload') { b.disabled=player.reloadTime>0 || player.magazines[player.weapon]>=MAGAZINES[player.weapon] || player.hp<=0; b.textContent=T(AMMO_COPY[player.reloadTime>0?'reloading':'reload']); continue; }
      b.disabled = player.hp <= 0 || (Boolean(player.turret) && ['dash', 'shield'].includes(b.dataset.touch)) || (b.dataset.touch === 'nova' && player.nova <= 0);
      if (b.dataset.touch === 'fire') b.textContent = contextTitle(action?.meaning || 'fire');
      if (b.dataset.touch === 'nova') {
        b.textContent = player.nova > 0 ? `${novaTitle()} ×${player.nova}` : `${novaTitle()} ${Math.floor(player.energy)}%`;
        b.classList.toggle('nova-ready', player.nova > 0 && player.hp > 0);
        b.setAttribute('aria-label', byId(`nova-${player.id}`).title);
        b.title = player.nova > 0 ? usesShipDrones(session.level) ? T(VOYAGE_SYSTEM_COPY.droneHelp) : L('Nova ready! Use Nova to clear nearby robots and shots.', '¡Nova lista! Usa Nova para despejar robots y disparos cercanos.') : voyageText(GUIDANCE_COPY.novaCharging);
      }
      if (b.dataset.touch === 'dash') {
        const remaining = Math.max(0, player.dashCooldown), waiting = remaining > .01;
        b.textContent = waiting ? `${remaining.toFixed(1)} s` : contextTitle(action?.meaning || 'dash');
        b.disabled ||= waiting;
        b.classList.toggle('action-cooling', waiting);
        b.style.setProperty('--cooldown-ready', `${100 * (1 - Math.min(1, remaining / dodgeDelay(profile, player)))}%`);
        b.setAttribute('aria-label', contextTitle(action?.meaning || 'dash') + (waiting ? ` · ${remaining.toFixed(1)} s` : ''));
        b.title = T(session.level.flight ? VOYAGE_SYSTEM_COPY.boostHelp : session.level.playMode === 'drift' ? EXTERIOR_COPY.boost : GUIDANCE_COPY.dodgeHelp);
      }
      if (b.dataset.touch === 'shield') b.textContent = session.level.playMode ? T(MODE_COPY.brake) : L('Shield', 'Escudo');
    }
    const cargo = byId(`cargo-${player.id}`); cargo.classList.toggle('hidden', !player.carry); cargo.textContent = L('Carrying a battery', 'Llevas una batería');
  }
  const waitingCrew = checkpointWaiting(s), coordination = byId('crew-coordination');
  coordination.hidden = !waitingCrew; coordination.textContent = waitingCrew ? `${T(MODE_COPY.partnerWaiting)} ${waitingCrew.names.join(' + ')}` : '';
  const activePlayer = s.players.find(player => player.hp > 0) || p;
  const target = session.nearestInteraction(activePlayer), hint = byId('nearby'); hint.classList.toggle('hidden', !target);
  const percent = interactionPercent(target);
  if (target) hint.textContent = `${isTouch() ? '' : keyLabel(controls.maps[activePlayer.id === 'p2' ? 1 : 0].interact) + ' · '}${target.kind === 'civilian' && session.rescueThreat(target) ? L('Clear nearby robots first', 'Primero despeja los robots cercanos') : interactionLabel(target)}${percent !== null ? ` ${percent}%` : ''}${target.kind === 'escort' ? ' · ' + (target.id === 'pip' ? 'Pip' : L('Crew transport', 'Transporte')) : target.name ? ' · ' + target.name : ''}`;
  if (target?.type === 'sync') hint.textContent += ` · ${T(s.players.filter(p => p.hp > 0).length > 1 ? DEVICE_COPY.syncWaiting : DEVICE_COPY.syncOri)}`;
  for (const b of ui.querySelectorAll('[data-touch="interact"]')) {
    const ownPlayer = s.players[Number(b.dataset.player)], ownTarget = ownPlayer.hp > 0 ? session.nearestInteraction(ownPlayer) : null;
    const label = ownPlayer.hp > 0 ? interactionLabel(ownTarget) : L('Needs revival', 'Necesita reanimación'), ownPercent = interactionPercent(ownTarget);
    b.textContent = label;
    b.classList.toggle('has-progress', ownPercent !== null);
    b.dataset.progress = ownPercent === null ? '' : `${ownPercent}%`;
    b.style.setProperty('--interaction-progress', `${ownPercent ?? 0}%`);
    b.setAttribute('aria-label', `${label}${ownPercent === null ? '' : ` · ${ownPercent}%`}`);
  }
  const aimZones = s.camera === 'first' ? [aimClearance(canvas.clientWidth, canvas.clientHeight)] : [];
  const boss = activeBoss(s), bossBar = byId('boss-bar'); bossBar.classList.toggle('hidden', !boss);
  sound.setStage(musicScene(session.level, Boolean(boss),s.enemies.some(enemy=>!enemy.dead)));
  if (boss) {
    const protection = bossProtection(s, boss), title = boss.flagship ? T(VOYAGE_SYSTEM_COPY.flagship) : bossTitle(boss.bossName);
    const help = boss.flagship ? T(VOYAGE_SYSTEM_COPY.flagshipHelp) : protection === 'robots' ? L('Clear shield robots', 'Detén los robots de escudo') + ' · ' + shieldRobotCount(s, boss) : protection === 'generators' ? L('Follow the marked objective', 'Sigue el objetivo marcado') : L('Core exposed', 'Núcleo expuesto');
    bossBar.innerHTML = `<strong>${safe(title)} · ${safe(help)}</strong><div role="progressbar" aria-label="${L('Health', 'Salud')} ${safe(title)}" aria-valuemin="0" aria-valuemax="${boss.maxHp}" aria-valuenow="${Math.ceil(boss.hp)}"><span style="width:${boss.hp / boss.maxHp * 100}%"></span></div>`;
  }
  const toast = byId('toast'), compactBoss = Boolean(boss) && canvas.clientWidth < 900;
  if (performance.now() > toastUntil) toast.classList.add('hidden');
  toast.classList.toggle('boss-notice', compactBoss); toast.classList.remove('notice-no-room');
  toast.style.left = ''; toast.style.top = '';
  if (boss && !toast.classList.contains('hidden') && toast.textContent) {
    const exclusions = [...ui.querySelectorAll('.quest,.crew-card,.top-actions,.boss-bar,#nearby,.touch-actions,.touch-stick')].filter(e => !e.classList.contains('hidden') && e.getClientRects().length).map(e => e.getBoundingClientRect());
    const size = { width: toast.offsetWidth, height: toast.offsetHeight };
    const position = placeWaypoint({ x: canvas.clientWidth / 2, y: bossBar.getBoundingClientRect().bottom + 8 + size.height / 2 }, size, { left: 8, right: canvas.clientWidth - 8, top: 8, bottom: canvas.clientHeight - 8 }, [...exclusions, ...aimZones]);
    toast.classList.toggle('notice-no-room', !position);
    if (position) { toast.style.left = `${position.x}px`; toast.style.top = `${position.y - size.height / 2}px`; }
  }
  const liveOverlays = [...ui.querySelectorAll('#toast,#nearby,.touch-actions,.touch-stick')].filter(e => !e.classList.contains('hidden') && e.getClientRects().length).map(e => e.getBoundingClientRect());
  const targets = session.goalTargets(), goalIds = new Set(targets.map(t => t.id)), labels = [], placed = [];
  const overlaps = (a, b) => a.left < b.right + 5 && a.right > b.left - 5 && a.top < b.bottom + 5 && a.bottom > b.top - 5;
  for (const e of [...(s.players.length === 2 ? s.players : []), ...bridgeContacts(session.level), ...s.civilians, ...s.enemies, ...s.props, ...(s.escort ? [s.escort] : [])]) {
    if (e.rescued || e.dead || e.taken || (e.active && e.type !== 'turret') || (e.kind !== 'player' && distance(e, p) > (s.players.some(p => p.crane) ? 32 : 17))) continue;
    if (e.kind === 'prop' && !goalIds.has(e.id) && distance(e, p) > 3.5) continue;
    const point = renderer.project(e.x, e.type === 'boss' ? 5.1 : e.kind === 'prop' ? 2 : 2.65, e.z); if (!point.visible || point.x < 0 || point.x > canvas.clientWidth || point.y < 0 || point.y > canvas.clientHeight) continue;
    const name = e.kind === 'player' ? `${e.id === 'p2' ? '2' : '1'} · ${e.name}` : e.kind === 'civilian' ? `${e.name} · ${L('RESCUE', 'RESCATA')}` : e.kind === 'enemy' ? e.type === 'pirate' ? T(VOYAGE_SYSTEM_COPY[session.level.flight?'pirateShip':'pirate']) : e.type === 'rock' ? L('ROCK · SHOOT', 'ROCA · DISPARA') : session.shielded(e) ? L('SHIELDED', 'CON ESCUDO') : T(DEVICE_COPY[e.type]) || bossTitle(e.bossName) || L('ROBOT', 'ROBOT') : e.kind === 'escort' ? `${e.id === 'pip' ? 'Pip' : L('Crew transport', 'Transporte')} · ${escortProtectedAtDock(e) ? T(ESCORT_SAFETY_COPY.dock) : Math.ceil(e.hp / e.maxHp * 100) + '%'}` : e.type === 'relay' ? `${T(e.label)} · ${(e.dial || 0) + 1} → ${e.targetDial + 1}` : T(e.label) || e.name;
    const label = name + (e.colorId ? ` ${e.colorId}` : ''), width = Math.min(190, label.length * 7.5 + 20), height = e.hp !== undefined ? 36 : 29;
    const spot = [0, -35, 35].map(offset => ({ left: point.x - width / 2, right: point.x + width / 2, top: point.y + offset - height, bottom: point.y + offset })).find(rect => rect.top > 8 && rect.bottom < canvas.clientHeight - (isTouch() ? 170 : 20) && rect.left >= 4 && rect.right <= canvas.clientWidth - 4 && ![...hudExclusions, ...liveOverlays, ...aimZones, ...placed].some(other => overlaps(rect, other)));
    if (!spot) continue; placed.push(spot); point.y = spot.bottom;
    labels.push(`<div class="world-label ${e.kind === 'enemy' ? 'enemy-label' : ''} ${goalIds.has(e.id) ? 'target-label' : ''}" style="left:${point.x}px;top:${point.y}px">${safe(label)}${e.hp !== undefined ? `<div class="enemy-health"><span style="width:${100 * e.hp / e.maxHp}%"></span></div>` : ''}</div>`);
  }
  byId('markers').innerHTML = labels.join('');
  const guide = navigationGuide(session, p.hp > 0 ? p : s.players.find(player => player.hp > 0) || p, performance.now()); renderer.setGuide(guide.points);
  const nearestGoal = guide.target, waypoint = byId('waypoint');
  waypoint.classList.toggle('hidden', !nearestGoal || distance(nearestGoal, activePlayer) < 4);
  if (nearestGoal && distance(nearestGoal, activePlayer) >= 4) {
    waypoint.textContent = `${Math.round(distance(nearestGoal, activePlayer))} m · ${L('Objective', 'Objetivo')}`;
    const exclusions = [...ui.querySelectorAll('.quest,.crew-card,.top-actions,.boss-bar,#toast,#nearby,.touch-actions,.touch-stick')].filter(e => !e.classList.contains('hidden') && e.getClientRects().length).map(e => e.getBoundingClientRect());
    const pos = placeWaypoint(renderer.project(nearestGoal.x, 1, nearestGoal.z), { width: waypoint.offsetWidth, height: waypoint.offsetHeight }, { left: 8, right: canvas.clientWidth - 8, top: hudBottom + 8, bottom: canvas.clientHeight - (isTouch() ? 175 : 65) }, [...exclusions, ...aimZones, ...placed]);
    waypoint.classList.toggle('hidden', !pos);
    if (pos) { waypoint.style.left = `${pos.x}px`; waypoint.style.top = `${pos.y}px`; }
  }
  if (performance.now() > toastUntil) byId('toast').classList.add('hidden');
}
function readGame(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).length) throw new Error('This read-only tool takes an empty object');
  const session = controlSession();
  const s = session.state, guide = navigationGuide(session, s.players.find(p => p.hp > 0) || s.players[0], performance.now());
  return { audio: sound.report(), camera: s.camera, screen, chapter: profile.chapter + 1, phase: s.phase, timeSeconds: Math.round(s.time * 10) / 10, rendering: renderer.performanceReport(), objective: T(session.goal().label), progress: session.goalProgress(), required: session.goal().target, players: s.players.map(p => ({ id: p.id, x: p.x, z: p.z, angle:p.angle, hp: p.hp, weapon: p.weapon, nova: p.nova, carry: p.carry, shieldEnergy:p.shieldEnergy, ...(session.level.requiresAmmo?{magazine:p.magazines[p.weapon],reloadTime:p.reloadTime}:{}) })), targets: session.goalTargets().map(t => ({ id: t.id, x: t.x, z: t.z, type: t.type || t.kind, label: T(t.label) || t.name })), threats: s.enemies.filter(e => !e.dead && distance(e, s.players[0]) < (session.level.flight?35:17)).map(e => ({ id: e.id, x: e.x, z: e.z, hp: e.hp, type: e.type })), nearby: session.nearestInteraction(s.players.find(p => p.hp > 0) || s.players[0])?.id || null, guidance: { target: guide.target?.id || null, floorLights: guide.points.map(point => ({ x: +point.x.toFixed(3), z: +point.z.toFixed(3) })) } };
}
function registerAgentPlay() {
  const context = document.modelContext; if (!context?.registerTool) return;
  const lifecycle = new AbortController(); window.addEventListener('pagehide', () => lifecycle.abort(), { once: true });
  const register = tool => Promise.resolve(context.registerTool(tool, { signal: lifecycle.signal })).catch(error => console.warn('Optional agent controls unavailable', error));
  register({ name: 'hold_rescue_team_controls', description: 'Both local players hold their own normal movement and action buttons simultaneously for up to two seconds at normal speed. Defaults to pausing afterward. Requires an active two-player rescue. No teleports, objective skips, invincibility or extra equipment.', inputSchema: { type: 'object', properties: { milliseconds: { type: 'integer', minimum: 50, maximum: 2000 }, players: { type: 'array', minItems: 2, maxItems: 2, items: controlSchema }, pauseAfter: { type: 'boolean' } }, required: ['milliseconds', 'players'], additionalProperties: false }, annotations: { readOnlyHint: false }, execute: async input => {
    const inputs = validateControlHold(input, true);
    if (controlSession()?.state.players.length !== 2 || !['playing', 'paused','helm','helm-paused'].includes(screen)) throw new Error('Start a two-player rescue first');
    if (screen === 'paused') play(); else if(screen==='helm-paused')showHelm(); if (!playingScreen()) throw new Error('Finish the visible setup before playing');
    controls.scripted = { inputs, until: performance.now() + input.milliseconds };
    await new Promise(resolve => setTimeout(resolve, input.milliseconds + 50)); controls.scripted = null;
    if (input.pauseAfter !== false) {if(screen==='playing')pause();else if(screen==='helm')pauseHelm();} return readGame();
  } });
  register({ name: 'read_rescue_game', description: 'Read the current rescue objective, crew position, visible nearby threats, the gold floor-light route and recent rendering performance. Does not change the game.', inputSchema: { type: 'object', properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true }, execute: readGame });
  register({ name: 'hold_rescue_controls', description: 'Play with the same movement, aiming and action controls as a player for up to two seconds at normal game speed. Optionally pause afterward so the game does not keep running between observations. Coordinates are world movement directions, not teleport destinations. No cheats or objective skips.', inputSchema: { type: 'object', properties: { player: { type: 'integer', minimum: 1, maximum: 2 }, milliseconds: { type: 'integer', minimum: 50, maximum: 2000 }, ...controlSchema.properties, pauseAfter: { type: 'boolean' } }, required: ['milliseconds'], additionalProperties: false }, annotations: { readOnlyHint: false }, execute: async input => {
    const [normalInput] = validateControlHold(input);
    const index = (input.player || 1) - 1; if (!controlSession()?.state.players[index] || !['playing', 'paused','helm','helm-paused'].includes(screen)) throw new Error('Start a rescue before using movement controls');
    if (screen === 'paused') play(); else if(screen==='helm-paused')showHelm(); if (!playingScreen()) throw new Error('Finish the visible setup before playing');
    controls.scripted = { player: index, until: performance.now() + input.milliseconds, input: normalInput };
    await new Promise(resolve => setTimeout(resolve, input.milliseconds + 50)); controls.scripted = null;
    if (input.pauseAfter !== false) {if(screen==='playing')pause();else if(screen==='helm')pauseHelm();} return readGame();
  } });
}
const touchMedia = matchMedia('(pointer:coarse)');
const setTouch = () => document.body.classList.toggle('touch-device', options.touch === 'show' || (options.touch !== 'hide' && (touchMedia.matches || navigator.maxTouchPoints > 0))); setTouch(); touchMedia.addEventListener('change', setTouch);
window.addEventListener('resize', () => { if (screen === 'playing' && needsCoopLandscape()) { save(session.checkpoint()); rotateForCoop(); } else if (screen === 'rotate' && byId('dialog-0')) byId('dialog-0').disabled = needsCoopLandscape(); });
window.addEventListener('resize',()=>{if(screen==='helm'&&needsCoopLandscape())showHelm();else if(screen==='helm-paused'&&byId('dialog-0'))byId('dialog-0').disabled=needsCoopLandscape();});
try { platform.setLoading(true); renderer = new WorldRenderer(canvas); session = new GameSession({ profile }); renderer.load(session.level); menu(); bridgeTestEntry(); registerAgentPlay(); renderer.ready.then(() => { if (screen === 'menu') renderer.load(session.level); }).catch(error => console.error('Art load failed', error)).finally(() => platform.setLoading(false)); }
catch (error) { platform.setLoading(false); ui.innerHTML = `<section class="dialog-wrap"><div class="dialog"><h2>${L('A little help needed', 'Necesitamos un pequeño ajuste')}</h2><p>${L('This game needs WebGL graphics. Enable hardware acceleration or try an updated browser.', 'Este juego necesita gráficos WebGL. Activa la aceleración gráfica o prueba un navegador actualizado.')}</p></div></section>`; console.error(error); }
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  if (renderer && session) {
    if (screen === 'playing') { session.tick(dt, controls.read(session.state, renderer, dt)); eventFeedback(session.state.events); }
    if(screen==='helm' && cruise){cruise.tick(dt,controls.read(cruise.state,renderer,dt));if(cruise.state.phase==='complete')leaveHelm();else{renderer.sync(cruise.state,dt);updateHelm();}cruise.state.events=[];}
    else renderer.sync(isCruiseScreen() && cruise ? cruise.state : bridgeBackdrop && ['workshop','computer','crew'].includes(screen) ? bridgeBackdrop : session.state, dt); session.state.events = [];
    if (screen === 'playing') {
      updateHud(); saveClock += dt; if (saveClock >= 10) { saveClock = 0; save(session.checkpoint()); }
      if (session.state.phase === 'complete') completeChapter();
      else if (session.state.phase === 'defeat') {
        setScreen('defeat'); modal(L('The team needs another try', 'El equipo necesita otro intento'), `<p>${options.mode === 'solo' ? T(GUIDANCE_COPY.defeatSolo) : L('Use cover, shield together and move out of the warning rings. Your earlier chapters and upgrades are safe.', 'Usa las cajas como refugio, cúbranse con el escudo y salgan de los círculos de aviso. Los capítulos anteriores y las mejoras están guardados.')}</p>`, [{ text: L('Retry this chapter', 'Reintentar este capítulo'), action: () => startChapter(false) }, { text: L('Main menu', 'Menú principal'), action: menu }]);
      }
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
