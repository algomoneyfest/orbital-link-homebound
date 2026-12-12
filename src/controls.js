import { cameraShortcut } from './camera-controls.js';
export const DEFAULT_KEYS = [
  { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', fire: 'KeyF', dash: 'Space', shield: 'ShiftLeft', interact: 'KeyE', changeWeapon: 'KeyQ', nova: 'KeyR', reload: 'KeyX' },
  { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', fire: 'KeyN', dash: 'KeyM', shield: 'KeyH', interact: 'Comma', changeWeapon: 'Period', nova: 'Slash', reload: 'KeyP' },
];
// Shared keyboard: four hands occupy separate blocks. Primary actions use
// index / middle / ring fingers mirrored between the players' action hands.
export const COOP_KEYS = [
  { up:'KeyW', down:'KeyS', left:'KeyA', right:'KeyD', fire:'KeyF', shield:'KeyG', interact:'KeyH', dash:'KeyR', nova:'KeyT', changeWeapon:'KeyY', reload:'KeyB' },
  { up:'ArrowUp', down:'ArrowDown', left:'ArrowLeft', right:'ArrowRight', fire:'KeyL', shield:'KeyK', interact:'KeyJ', dash:'KeyO', nova:'KeyI', changeWeapon:'KeyU', reload:'KeyP' },
];
export const KEY_BINDING_ORDER = ['up', 'down', 'left', 'right', 'fire', 'shield', 'interact', 'dash', 'nova', 'changeWeapon', 'reload'];
export const recommendedKeys = mode => structuredClone(mode === 'coop' ? COOP_KEYS : DEFAULT_KEYS);
export function keysForMode(options, mode) {
  if (options.keysByMode?.[mode]) return validateKeys(options.keysByMode[mode]);
  const isLegacyDefault = Array.isArray(options.keys) && DEFAULT_KEYS.every((map, i) => Object.entries(map).every(([action,key]) => action === 'reload' && options.keys[i]?.[action] === undefined || options.keys[i]?.[action] === key));
  if (options.keys && !isLegacyDefault) return validateKeys(options.keys);
  return recommendedKeys(mode);
}
export const keyLabel = code => ({ Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Comma: ',', Period: '.', Slash: '/' }[code] || String(code || '?').replace(/^Key|^Digit/, ''));
export const validKey = code => typeof code === 'string' && /^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right)|Comma|Period|Slash|Semicolon|Quote|Bracket(Left|Right)|Minus|Equal|Backquote|Backslash)$/.test(code);
// The camera looks along (-sin(yaw), -cos(yaw)); rightward looking reduces yaw.
export const horizontalLookDelta = pixels => -pixels * .006;
// Permission-free fallback: parking the cursor at either edge keeps turning.
// It is deliberately disabled over UI, after leaving the canvas, and on touch.
export function edgeLookDelta(x, rect, dt) {
  if (!rect?.width || x < rect.left || x > rect.left + rect.width) return 0;
  const margin = Math.min(48, rect.width * .08), relative = x - rect.left;
  const strength = relative < margin ? 1 - relative / margin : relative > rect.width - margin ? -(relative - rect.width + margin) / margin : 0;
  return strength * Math.max(0, Math.min(.05, dt)) * 2.4;
}
export const repeatedMenuKey = event => Boolean(event.repeat && ['Escape', 'Enter'].includes(event.code));
export function keyboardHints(map) {
  return [
    { action: 'Move', codes: [map.up, map.left, map.down, map.right] },
    ...[['Fire', 'fire'], ['Shield', 'shield'], ['Dodge', 'dash'], ['Interact', 'interact'], ['Nova', 'nova']].map(([action, key]) => ({ action, codes: [map[key]] })),
  ];
}
export function validateKeys(raw) {
  const result = structuredClone(DEFAULT_KEYS);
  if (!Array.isArray(raw) || raw.length !== 2) return result;
  const used = new Set();
  for (let i = 0; i < 2; i++) for (const action of Object.keys(DEFAULT_KEYS[i]).filter(action => action !== 'reload')) {
    const key = raw[i]?.[action];
    if (!validKey(key) || used.has(key)) return structuredClone(DEFAULT_KEYS);
    result[i][action] = key; used.add(key);
  }
  // Upgrade twenty-key saves without replacing a user's custom layout.
  for (let i = 0; i < 2; i++) {
    const preferred = raw[i]?.reload;
    if (preferred !== undefined && (!validKey(preferred) || used.has(preferred))) return structuredClone(DEFAULT_KEYS);
    const key = preferred || [DEFAULT_KEYS[i].reload, ...'BXPCVZ0123456789'.split('').map(c => /\d/.test(c) ? 'Digit' + c : 'Key' + c)].find(k => !used.has(k));
    result[i].reload = key; used.add(key);
  }
  return result;
}
export function capturesGameKey(event, maps = DEFAULT_KEYS) {
  if (event.ctrlKey || event.metaKey || event.altKey || event.target?.matches('input,textarea,select,[contenteditable=true]')) return false;
  if (['Enter', 'Space'].includes(event.code) && event.target?.matches('button')) return false;
  return maps.some(map => Object.values(map).includes(event.code)) || ['ArrowLeft', 'ArrowRight'].includes(event.code);
}
function capturePointer(element, id) {
  try { element.setPointerCapture(id); }
  catch (error) {
    // Mouse lock can retire the active pointer before capture runs. Synthetic
    // browser clicks can do the same. Normal pointerup/cancel still clears input.
    if (error.name !== 'InvalidStateError') throw error;
  }
}
export class Controls {
  constructor(canvas, handlers) {
    this.canvas = canvas; this.document = document; this.handlers = handlers; this.keys = new Set(); this.maps = structuredClone(DEFAULT_KEYS);
    this.mouseInside = false; this.mouseLocked = false; this.lockPending = false; this.releasingLock = false; this.lockEscapeUntil = 0; this.lockWanted = false;
    this.pointer = { fire: false, pressed: false, reload: false, drag: false, id: null, x: 0, y: 0, look: 0 }; this.touch = [{}, {}]; this.scripted = null; this.touchReset = [];
    this.remapping = null; this.pressedKeys = new Set(); this.touchPressed = [new Set(), new Set()];
    window.addEventListener('keydown', e => {
      // Browser shortcuts and form editing are not game actions.
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (repeatedMenuKey(e)) { e.preventDefault(); return; }
      if (this.remapping) {
        e.preventDefault(); const done = this.remapping; this.remapping = null; done(e.code); return;
      }
      if (e.code === 'Escape') { e.preventDefault(); if (performance.now() >= this.lockEscapeUntil) handlers.escape(); return; }
      if (e.code === 'Enter' && !e.repeat && handlers.enter()) { e.preventDefault(); return; }
      if (cameraShortcut(e, this.cameraKey, handlers.isPlaying())) { e.preventDefault(); handlers.camera?.(); return; }
      if (handlers.isPlaying() && capturesGameKey(e, this.maps)) { e.preventDefault(); this.keys.add(e.code); if (!e.repeat) this.pressedKeys.add(e.code); }
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.clear(); handlers.background(); });
    window.addEventListener('focus', () => handlers.foreground?.());
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.clear(); handlers.background(); } else handlers.foreground?.(); });
    document.addEventListener('pointerlockchange', () => {
      clearTimeout(this.lockTimeout);
      const wasLocked = this.mouseLocked; this.mouseLocked = this.document.pointerLockElement === canvas; this.lockPending = false;
      if (this.mouseLocked && (!this.lockWanted || !handlers.isPlaying() || !handlers.isFirstPerson?.())) { this.releaseMouse(); return; }
      this.pointer.look = 0; this.pointer.fire = this.pointer.pressed = false;
      handlers.mouseLock?.(this.mouseLocked);
      if (wasLocked && !this.mouseLocked && !this.releasingLock && handlers.isPlaying()) { this.lockEscapeUntil = performance.now() + 180; handlers.escape(); }
      this.releasingLock = false;
    });
    document.addEventListener('pointerlockerror', () => { clearTimeout(this.lockTimeout); this.lockPending = false; handlers.mouseLock?.(false,true); });
    document.addEventListener('mousemove', e => {
      if (this.mouseLocked && handlers.isPlaying() && handlers.isFirstPerson?.()) this.pointer.look += horizontalLookDelta(Number(e.movementX) || 0);
    });
    canvas.addEventListener('pointerdown', e => {
      if (handlers.isPlaying() && e.pointerType === 'mouse' && e.button === 2) { e.preventDefault(); this.pointer.reload = true; return; }
      if (!handlers.isPlaying() || this.pointer.drag) return;
      // A normal click in first-person gameplay also captures the mouse. The
      // explicit 360-degree button remains available, with edge-turn fallback.
      if (e.pointerType === 'mouse' && e.button === 0 && handlers.isFirstPerson?.()) this.requestMouse();
      this.pointer.id = e.pointerId;
      this.pointer.x = e.clientX; this.pointer.y = e.clientY; this.pointer.drag = true;
      this.pointer.fire = e.pointerType === 'mouse' && e.button === 0;
      this.pointer.pressed ||= this.pointer.fire;
      if (!this.mouseLocked) capturePointer(canvas, e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (this.pointer.drag && e.pointerId !== this.pointer.id) return;
      this.mouseInside = e.pointerType === 'mouse';
      if (!this.mouseLocked && handlers.isPlaying() && (this.pointer.drag || (e.pointerType === 'mouse' && handlers.isFirstPerson?.()))) this.pointer.look += horizontalLookDelta(e.pointerType === 'mouse' && Number.isFinite(e.movementX) ? e.movementX : e.clientX - this.pointer.x);
      this.pointer.x = e.clientX; this.pointer.y = e.clientY;
    });
    canvas.addEventListener('pointerenter', e => { this.mouseInside = e.pointerType === 'mouse'; this.pointer.x = e.clientX; this.pointer.y = e.clientY; });
    canvas.addEventListener('pointerleave', () => { this.mouseInside = false; });
    const releaseLook = e => { if (e.type==='pointerup' && e.pointerType==='mouse' && e.button===2) return; if (e.pointerId !== this.pointer.id) return; if (e.type === 'pointercancel' || e.type === 'lostpointercapture') this.pointer.pressed = false; this.pointer.fire = this.pointer.drag = false; this.pointer.id = null; };
    canvas.addEventListener('pointerup', releaseLook);
    canvas.addEventListener('pointercancel', releaseLook);
    canvas.addEventListener('lostpointercapture', releaseLook);
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }
  requestMouse() {
    if (!this.handlers.isPlaying() || !this.handlers.isFirstPerson?.() || this.mouseLocked || this.lockPending) return;
    if (!this.canvas.requestPointerLock) { this.handlers.mouseLock?.(false,true); return; }
    this.lockPending = true; this.lockWanted = true;
    const fallback=()=>{clearTimeout(this.lockTimeout);this.lockPending=false;this.handlers.mouseLock?.(false,true);};
    this.lockTimeout=setTimeout(()=>{if(this.lockPending && !this.mouseLocked)fallback();},1500);
    try { this.canvas.requestPointerLock()?.catch?.(fallback); }
    catch { fallback(); }
  }
  releaseMouse() { clearTimeout(this.lockTimeout); this.lockPending=false; this.lockWanted = false; if (this.document && this.document.pointerLockElement === this.canvas) { this.releasingLock = true; this.document.exitPointerLock?.(); } this.mouseInside = false; }
  clear() { this.releaseMouse(); this.keys.clear(); this.pressedKeys.clear(); this.touchPressed.forEach(set => set.clear()); this.pointer.fire = this.pointer.pressed = this.pointer.reload = this.pointer.drag = false; this.pointer.id = null; this.pointer.look = 0; this.touch = [{}, {}]; this.touchReset?.forEach(reset => reset()); this.scripted = null; }
  attachTouch(root) {
    this.touchReset = [];
    for (const stick of root.querySelectorAll('[data-stick]')) {
      const index = Number(stick.dataset.stick), knob = stick.querySelector('.stick-knob'); let activeId = null;
      const move = e => {
        const r = stick.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dz = e.clientY - r.top - r.height / 2, max = r.width * .31, length = Math.hypot(dx, dz);
        this.touch[index].x = dx / Math.max(max, length); this.touch[index].z = dz / Math.max(max, length);
        knob.style.transform = `translate(${this.touch[index].x * max}px,${this.touch[index].z * max}px)`;
      };
      stick.onpointerdown = e => { e.preventDefault(); if (activeId !== null) return; activeId = e.pointerId; capturePointer(stick, activeId); move(e); };
      stick.onpointermove = e => { if (e.pointerId === activeId) move(e); };
      const reset = () => { activeId = null; this.touch[index].x = this.touch[index].z = 0; knob.style.transform = ''; };
      stick.onpointerup = stick.onpointercancel = stick.onlostpointercapture = e => { if (e.pointerId === activeId) reset(); };
      this.touchReset.push(reset);
    }
    for (const button of root.querySelectorAll('[data-touch]')) {
      const index = Number(button.dataset.player || 0), action = button.dataset.touch;
      const pointers = new Set();
      button.onpointerdown = e => { e.preventDefault(); if (pointers.has(e.pointerId)) return; pointers.add(e.pointerId); capturePointer(button, e.pointerId); this.touch[index][action] = true; this.touchPressed[index].add(action); };
      const release = (e, cancelled = false) => {
        if (e && !pointers.has(e.pointerId)) return;
        if (e) pointers.delete(e.pointerId); else pointers.clear();
        this.touch[index][action] = pointers.size > 0;
        if (cancelled && !pointers.size) this.touchPressed[index].delete(action);
      };
      button.onpointerup = e => release(e);
      button.onpointercancel = button.onlostpointercapture = e => release(e, true);
      this.touchReset.push(() => { pointers.clear(); this.touch[index][action] = false; });
      // Keyboard/assistive clicks have no pointerdown. A physical click already
      // queued its first frame; do not replay it on release after a long hold.
      button.onclick = e => { if (e.detail === 0) this.touchPressed[index].add(action); };
    }
  }
  read(state, renderer, dt) {
    const result = state.players.map((p, i) => {
      const map = this.maps[i], t = this.touch[i];
      const x = Number(this.keys.has(map.right)) - Number(this.keys.has(map.left)) + (t.x || 0);
      const z = Number(this.keys.has(map.down)) - Number(this.keys.has(map.up)) + (t.z || 0);
      const first = state.camera === 'first';
      const angle = first ? p.angle : Math.atan2(.447, .894);
      const out = { x: x * Math.cos(angle) + z * Math.sin(angle), z: z * Math.cos(angle) - x * Math.sin(angle) };
      for (const a of ['fire', 'dash', 'shield', 'interact', 'changeWeapon', 'nova', 'reload']) out[a] = this.keys.has(map[a]) || this.pressedKeys.has(map[a]) || !!t[a] || this.touchPressed[i].has(a);
      if (i === 0) {
        out.fire ||= this.pointer.fire || this.pointer.pressed;
        out.reload ||= this.pointer.reload;
        if (first) {
          // Optional look arrows must not compete with a player's remapped
          // movement/action. Player 2 owns the arrows during local co-op.
          const freeArrow = key => this.keys.has(key) && !Object.values(map).includes(key);
          out.look = this.pointer.look + (!this.mouseLocked && this.mouseInside ? edgeLookDelta(this.pointer.x, this.canvas.getBoundingClientRect?.(), dt) : 0) + (state.mode === 'solo' ? (Number(freeArrow('ArrowLeft')) - Number(freeArrow('ArrowRight'))) * dt * 2 : 0);
          out.aimAssist = Boolean(t.fire || this.touchPressed[i].has('fire'));
        } else if (this.pointer.fire || this.pointer.pressed) out.aim = renderer.pointerToWorld(this.pointer.x, this.pointer.y);
      }
      return out;
    });
    this.pointer.look = 0; this.pointer.pressed = this.pointer.reload = false; this.pressedKeys.clear(); this.touchPressed.forEach(set => set.clear());
    if (this.scripted && performance.now() < this.scripted.until) {
      if (this.scripted.inputs) this.scripted.inputs.forEach((input, index) => { if (result[index]) result[index] = { ...input }; });
      else result[this.scripted.player] = { ...this.scripted.input };
    }
    return result;
  }
}
