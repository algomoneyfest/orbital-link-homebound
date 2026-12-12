import './style.css';
import { WorldRenderer } from './renderer.js';
import { GameSession, FIRST_LEVEL } from './simulation.js';

const ui = document.querySelector('#interface');
const canvas = document.querySelector('#world');
let locale = navigator.language.startsWith('es') ? 'es' : 'en';
let mode = 'solo', session, screen = 'menu', renderer, last = 0, sceneIndex = 0;
const keys = new Set(), pointer = { active: false, x: 0, y: 0 }, touch = { x: 0, z: 0, fire: false, dash: false, interact: false, nova: false };
const L = (en, es) => locale === 'es' ? es : en;
const escape = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const scenes = () => [
  { who: 'ori', name: L('ORI · your ship’s AI', 'ORI · la IA de tu nave'), line: L('Hi! I’m ORI. I fly our ship. You’re our rescue pilot. That station needs our help!', '¡Hola! Soy ORI. Yo conduzco nuestra nave. Tú eres nuestro piloto de rescate. ¡Esa estación necesita ayuda!') },
  { who: 'sera', name: L('Sera · rescue captain', 'Sera · capitana de rescate'), line: L('I’m Sera. My crew is trapped in the station. The safety robots have broken down. Can you get us home?', 'Soy Sera. Mi tripulación está atrapada en la estación. Los robots de seguridad se averiaron. ¿Puedes llevarnos a casa?') },
  { who: 'ori', name: 'ORI', line: L('First, find the three people in the garden. Shoot the red robots, never the green crew. I’ll stay right beside you.', 'Primero, encuentra a las tres personas del jardín. Dispara a los robots rojos, nunca a la tripulación verde. Estaré a tu lado.') },
];
function menu() {
  screen = 'menu'; clearInput();
  ui.innerHTML = `<section class="menu" aria-label="${L('Main menu', 'Menú principal')}"><div class="menu-content"><p class="studio">ALGOMONEYFEST STUDIOS ${L('PRESENTS', 'PRESENTA')}</p><h1><span class="title-orbital">ORBITAL LINK</span><br><span class="title-homebound">HOMEBOUND</span></h1><p class="menu-copy">${L('A stranded crew. One way home.<br>A rescue that needs you.', 'Una tripulación atrapada. Un camino a casa.<br>Un rescate que te necesita.')}</p><div class="mode-choice" aria-label="${L('Players', 'Jugadores')}"><button id="solo" class="${mode === 'solo' ? 'selected' : ''}" aria-pressed="${mode === 'solo'}">${L('1 player', '1 jugador')}</button><button id="coop" class="${mode === 'coop' ? 'selected' : ''}" aria-pressed="${mode === 'coop'}">${L('2 players', '2 jugadores')}</button></div><div class="launch"><button id="start" class="primary">${L('Start the rescue', 'Comenzar rescate')} &nbsp; →</button><button id="about" class="secondary">${L('About', 'Acerca de')}</button></div><p class="build-label">${L('New adventure · development preview', 'Nueva aventura · vista de desarrollo')}</p></div><footer class="menu-foot"><span>${L('Play together. Bring everyone home.', 'Jueguen juntos. Vuelvan todos a casa.')}</span><div class="languages"><button data-lang="en" class="${locale === 'en' ? 'selected' : ''}" aria-label="English">EN</button><button data-lang="es" class="${locale === 'es' ? 'selected' : ''}" aria-label="Español">ES</button></div></footer></section>`;
  document.querySelector('#solo').onclick = () => { mode = 'solo'; menu(); };
  document.querySelector('#coop').onclick = () => { mode = 'coop'; menu(); };
  for (const b of document.querySelectorAll('[data-lang]')) b.onclick = () => { locale = b.dataset.lang; document.documentElement.lang = locale; menu(); };
  document.querySelector('#start').onclick = () => { session = new GameSession({ mode }); renderer.load(FIRST_LEVEL); sceneIndex = 0; showScene(); };
  document.querySelector('#about').onclick = () => dialog(L('Made for the journey', 'Hecho para esta aventura'), `Algomoneyfest Studios<br>Let’s Manifest!<br><br><a href="mailto:algomoneyfest@gmail.com" style="color:var(--mint)">algomoneyfest@gmail.com</a>`, [{ text: L('Back', 'Volver'), action: menu }]);
}
function showScene() {
  screen = 'cinematic'; clearInput(); const scene = scenes()[sceneIndex];
  ui.innerHTML = `<section class="cinematic" aria-label="${L('Story', 'Historia')}"><div class="cinematic-card"><div class="portrait ${scene.who}" role="img" aria-label="${escape(scene.name)}"></div><div><h2>${scene.name}</h2><p>${scene.line}</p></div><div class="cinematic-actions"><small>${sceneIndex + 1} / ${scenes().length}</small><button class="primary" id="continue">${sceneIndex === scenes().length - 1 ? L('Let’s go', '¡Vamos!') : L('Continue', 'Continuar')} &nbsp; →</button></div></div></section>`;
  document.querySelector('#continue').onclick = () => { if (++sceneIndex >= scenes().length) play(); else showScene(); };
  document.querySelector('#continue').focus();
}
function play() {
  screen = 'playing'; session.state.phase = 'playing'; clearInput();
  ui.innerHTML = `<div id="markers" class="markers"></div><header class="topbar"><section class="quest"><p class="eyebrow">${L('01 · The garden station', '01 · La estación jardín')}</p><h2>${L('Bring the crew to safety', 'Pon a salvo a la tripulación')}</h2><p class="objective"><strong id="rescued-count">0 / 3</strong>${L('People rescued', 'Personas rescatadas')}</p><p class="objective"><strong id="robot-count">0 / 4</strong>${L('Robots stopped', 'Robots detenidos')}</p></section><div class="top-actions"><button id="camera" class="small" aria-label="${L('Change camera', 'Cambiar cámara')}">${L('View', 'Vista')}</button><button id="pause" class="small" aria-label="${L('Pause', 'Pausa')}">Ⅱ</button></div></header><div class="crew-hud">${session.state.players.map((p, i) => `<section class="crew-card"><div class="crew-title"><span class="status-dot" style="background:${i ? 'var(--mint)' : 'var(--gold)'}"></span>${i ? L('Engineer', 'Ingeniero') : L('Rescue pilot', 'Piloto de rescate')}</div><div class="health" role="progressbar" aria-label="${L('Health', 'Salud')}" aria-valuemin="0" aria-valuemax="100"><span id="health-${p.id}"></span></div><div class="crew-stats"><span id="hp-${p.id}">100 / 100</span><span id="nova-${p.id}">Nova 0</span></div></section>`).join('')}</div><div class="action-hints"><span><kbd>WASD</kbd>${L('Move', 'Mover')}</span><span><kbd>↖</kbd>${L('Aim + shoot', 'Apuntar + disparar')}</span><span><kbd>SPACE</kbd>${L('Dodge', 'Esquivar')}</span><span><kbd>E</kbd>${L('Rescue', 'Rescatar')}</span></div><div id="nearby" class="center-hint hidden"></div><div class="touch-controls"><div id="stick" class="touch-stick" aria-label="${L('Movement joystick', 'Palanca de movimiento')}"><div class="stick-knob"></div></div><div class="touch-actions"><button id="touch-dash">${L('Dodge', 'Esquivar')}</button><button id="touch-fire" class="fire">${L('Fire', 'Fuego')}</button><button id="touch-nova">Nova</button><button id="touch-use" class="use">${L('Rescue', 'Rescatar')}</button></div></div>`;
  document.querySelector('#pause').onclick = pause;
  document.querySelector('#camera').onclick = () => { session.state.camera = session.state.camera === 'third' ? 'first' : 'third'; };
  bindTouch();
}
function dialog(title, body, actions) {
  ui.insertAdjacentHTML('beforeend', `<section class="dialog-wrap"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><p class="eyebrow">ORBITAL LINK</p><h2 id="dialog-title">${title}</h2><p>${body}</p><div class="actions">${actions.map((a, i) => `<button id="dialog-${i}" class="${i === 0 ? 'primary' : 'secondary'}">${a.text}</button>`).join('')}</div></div></section>`);
  actions.forEach((action, i) => { document.querySelector(`#dialog-${i}`).onclick = () => { document.querySelector('.dialog-wrap')?.remove(); action.action(); }; });
  document.querySelector('#dialog-0').focus();
}
function pause() {
  if (screen !== 'playing') return; screen = 'paused'; clearInput();
  dialog(L('Take a breath', 'Toma un respiro'), L('Your rescue is paused. Nothing moves until you return.', 'El rescate está en pausa. Nada se mueve hasta que vuelvas.'), [{ text: L('Resume', 'Seguir'), action: play }, { text: L('Restart', 'Reiniciar'), action: () => { session = new GameSession({ mode }); renderer.load(FIRST_LEVEL); play(); } }, { text: L('Main menu', 'Menú principal'), action: menu }]);
}
function clearInput() { keys.clear(); pointer.active = false; Object.assign(touch, { x: 0, z: 0, fire: false, dash: false, interact: false, nova: false }); }
function bindTouch() {
  const stick = document.querySelector('#stick'), knob = stick.querySelector('.stick-knob'); let id = null;
  const move = e => {
    const r = stick.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, d = Math.hypot(dx, dy), max = 38;
    touch.x = dx / Math.max(max, d); touch.z = dy / Math.max(max, d); knob.style.transform = `translate(${touch.x * max}px,${touch.z * max}px)`;
  };
  stick.onpointerdown = e => { e.preventDefault(); id = e.pointerId; stick.setPointerCapture(id); move(e); };
  stick.onpointermove = e => { if (e.pointerId === id) move(e); };
  stick.onpointerup = stick.onpointercancel = () => { id = null; touch.x = touch.z = 0; knob.style.transform = ''; };
  for (const [id, action] of [['touch-fire', 'fire'], ['touch-dash', 'dash'], ['touch-nova', 'nova'], ['touch-use', 'interact']]) {
    const b = document.getElementById(id); b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); touch[action] = true; };
    b.onpointerup = b.onpointercancel = () => { touch[action] = false; };
  }
}
function inputs() {
  const x = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + touch.x;
  const z = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0) + touch.z;
  const p1 = { x: x * .894 + z * .447, z: z * .894 - x * .447, fire: pointer.active || touch.fire, dash: keys.has('Space') || touch.dash, interact: keys.has('KeyE') || touch.interact, nova: keys.has('KeyR') || touch.nova };
  if (pointer.active && session.state.camera !== 'first') p1.aim = renderer.pointerToWorld(pointer.x, pointer.y);
  const p2 = { x: (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0), z: (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0), fire: keys.has('KeyN'), dash: keys.has('KeyM'), interact: keys.has('Comma'), nova: keys.has('Slash') };
  return [p1, p2];
}
function updateHud() {
  const s = session.state;
  document.getElementById('rescued-count').textContent = `${s.rescued} / ${s.civilians.length}`;
  document.getElementById('robot-count').textContent = `${s.enemies.filter(e => e.dead).length} / ${s.enemies.length}`;
  for (const p of s.players) {
    document.getElementById(`health-${p.id}`).style.width = `${Math.max(0, p.hp)}%`;
    document.getElementById(`health-${p.id}`).parentElement.setAttribute('aria-valuenow', String(Math.max(0, p.hp)));
    document.getElementById(`hp-${p.id}`).textContent = `${Math.max(0, p.hp)} / 100`;
    document.getElementById(`nova-${p.id}`).textContent = `Nova ${p.nova} · ${p.energy}%`;
  }
  const p = s.players[0];
  const near = s.civilians.find(c => !c.rescued && Math.hypot(c.x - p.x, c.z - p.z) < 2.8), hint = document.getElementById('nearby');
  hint.classList.toggle('hidden', !near); if (near) hint.textContent = document.body.classList.contains('touch-device') ? L('Tap Rescue to help this crew member', 'Toca Rescatar para ayudar a esta persona') : L('E · Help this crew member', 'E · Ayuda a esta persona');
  const labels = [];
  for (const e of [...s.civilians, ...s.enemies]) {
    if (e.rescued || e.dead || Math.hypot(e.x - p.x, e.z - p.z) > 20) continue;
    const point = renderer.project(e.x, 2.6, e.z); if (!point.visible) continue;
    labels.push(`<div class="world-label ${e.kind === 'enemy' ? 'enemy-label' : ''}" style="left:${point.x}px;top:${point.y}px">${e.kind === 'civilian' ? L('CREW · RESCUE', 'TRIPULACIÓN · RESCATA') : L('ROBOT · SHOOT', 'ROBOT · DISPARA')}${e.kind === 'enemy' ? `<div class="enemy-health"><span style="width:${100 * e.hp / e.maxHp}%"></span></div>` : ''}</div>`);
  }
  document.getElementById('markers').innerHTML = labels.join('');
}
window.addEventListener('keydown', e => {
  if (['playing', 'paused', 'cinematic'].includes(screen) && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Escape'].includes(e.code)) e.preventDefault();
  if (e.code === 'Escape' && screen === 'playing') pause();
  else if (e.code === 'Escape' && screen === 'paused') play();
  else if (e.code === 'Enter' && screen === 'cinematic' && !e.repeat) document.querySelector('#continue')?.click();
  else if (screen === 'playing') keys.add(e.code);
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', () => { clearInput(); if (screen === 'playing') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'playing') pause(); });
canvas.addEventListener('pointerdown', e => { if (screen === 'playing' && e.pointerType === 'mouse') { pointer.active = true; pointer.x = e.clientX; pointer.y = e.clientY; canvas.setPointerCapture(e.pointerId); } });
canvas.addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; });
canvas.addEventListener('pointerup', () => { pointer.active = false; });
canvas.addEventListener('pointercancel', () => { pointer.active = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
const touchMedia = matchMedia('(pointer:coarse)');
const setTouch = () => document.body.classList.toggle('touch-device', touchMedia.matches || navigator.maxTouchPoints > 0); setTouch(); touchMedia.addEventListener('change', setTouch);
try { renderer = new WorldRenderer(canvas); session = new GameSession(); renderer.load(FIRST_LEVEL); menu(); }
catch (error) { ui.innerHTML = `<section class="dialog-wrap"><div class="dialog"><h2>${L('A little help needed', 'Necesitamos un pequeño ajuste')}</h2><p>${L('This game needs WebGL graphics. Please enable hardware acceleration or try an updated browser.', 'Este juego necesita gráficos WebGL. Activa la aceleración gráfica o prueba un navegador actualizado.')}</p></div></section>`; console.error(error); }
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  if (renderer && session) {
    if (screen === 'playing') session.tick(dt, inputs());
    renderer.sync(session.state, dt); session.state.events = [];
    if (screen === 'playing') {
      updateHud();
      if (session.state.phase === 'complete' || session.state.phase === 'defeat') {
        const won = session.state.phase === 'complete'; screen = 'result'; clearInput();
        dialog(won ? L('First rescue complete', 'Primer rescate completado') : L('Let’s try together again', 'Intentémoslo juntos otra vez'), won ? L('Everyone in the garden is safe. The rest of this new adventure is still being built.', 'Todos en el jardín están a salvo. El resto de esta nueva aventura está en construcción.') : L('The crew is counting on you. Keep moving, dodge the red shots and take cover behind cargo.', 'La tripulación cuenta contigo. Muévete, esquiva los disparos rojos y usa las cajas como refugio.'), [{ text: L('Try again', 'Jugar otra vez'), action: () => { session = new GameSession({ mode }); renderer.load(FIRST_LEVEL); play(); } }, { text: L('Menu', 'Menú'), action: menu }]);
      }
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
