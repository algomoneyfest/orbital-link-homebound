import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { placeWaypoint, rectsOverlap, aimClearance } from '../src/hud-layout.js';

test('the solo landscape ammunition card is kept outside the movement stick',()=>{
  const css=readFileSync(new URL('../src/reborn.css',import.meta.url),'utf8');
  assert.match(css,/\.first-person\.touch-device\.ammo-mission:not\(\.coop\) \.crew-hud\s*\{[^}]*left:144px/);
  assert.match(css,/\.first-person\.touch-device\.ammo-mission:not\(\.coop\) \.crew-card\s*\{\s*width:154px/);
  const stick={left:24,right:130,top:266,bottom:372};
  const card={left:144,right:298,top:140,bottom:304};
  assert.equal(rectsOverlap(card,stick),false);
  assert.equal(rectsOverlap(card,aimClearance(780,360)),false);
});

test('objective marker avoids the Atlas bar on a small landscape screen', () => {
  const boss = { left: 260, right: 540, top: 108, bottom: 164 };
  const size = { width: 150, height: 38 };
  const point = placeWaypoint({ x: 510, y: 120 }, size, { left: 8, right: 792, top: 105, bottom: 275 }, [boss]);
  assert.ok(point);
  assert.equal(rectsOverlap({ left: point.x - 75, right: point.x + 75, top: point.y - 19, bottom: point.y + 19 }, boss), false);
});

test('crowded marker hides rather than obscuring controls or leaving the viewport', () => {
  assert.equal(placeWaypoint({ x: 100, y: 100 }, { width: 150, height: 38 }, { left: 0, right: 320, top: 100, bottom: 250 }, [{ left: 0, right: 320, top: 100, bottom: 250 }]), null);
});

test('a first-person objective in front of the player never covers the aiming cross or touch buttons', () => {
  const aim = aimClearance(844, 390), size = { width: 150, height: 34 };
  const controls = { left: 660, right: 832, top: 210, bottom: 376 };
  const card = { left: 12, right: 182, top: 120, bottom: 240 };
  const point = placeWaypoint({ x: 422, y: 195 }, size, { left: 8, right: 836, top: 102, bottom: 215 }, [aim, controls, card]);
  assert.ok(point, 'there is still room above the aiming zone');
  const marker = { left: point.x - 75, right: point.x + 75, top: point.y - 17, bottom: point.y + 17 };
  assert.ok(![aim, controls, card].some(rect => rectsOverlap(marker, rect)));
});

test('the Nova charging toast reserves its space before placing the objective marker', () => {
  const toast = { left: 169, right: 675, top: 109, bottom: 170 };
  const size = { width: 150, height: 36 };
  const point = placeWaypoint({ x: 210, y: 122 }, size, { left: 8, right: 836, top: 102, bottom: 215 }, [toast]);
  assert.ok(point);
  const marker = { left: point.x - 75, right: point.x + 75, top: point.y - 18, bottom: point.y + 18 };
  assert.equal(rectsOverlap(marker, toast), false);
});

test('compact boss notices fit between the battle HUD and both players’ touch controls', () => {
  for (const width of [800, 844]) {
    const height = 450, size = { width: Math.min(280, width - 560), height: 86 };
    const exclusions = [
      { left: 12, right: 320, top: 8, bottom: 84 },
      { left: width - 128, right: width - 12, top: 8, bottom: 56 },
      { left: width / 2 - 150, right: width / 2 + 150, top: 92, bottom: 145 },
      { left: 12, right: 235, top: 158, bottom: 266 },
      { left: width - 235, right: width - 12, top: 158, bottom: 266 },
      { left: 15, right: 271, top: 275, bottom: 436 },
      { left: width - 265, right: width - 15, top: 275, bottom: 436 },
    ];
    const point = placeWaypoint({ x: width / 2, y: 153 + size.height / 2 }, size, { left: 8, right: width - 8, top: 8, bottom: height - 8 }, exclusions);
    assert.ok(point, `${width}: do not blanket-hide useful boss instructions`);
    const rect = { left: point.x - size.width / 2, right: point.x + size.width / 2, top: point.y - size.height / 2, bottom: point.y + size.height / 2 };
    assert.ok(exclusions.every(other => !rectsOverlap(rect, other)));
  }
});

test('desktop overheating notices avoid the final flagship bar too', () => {
  const boss = { left:480, right:800, top:165, bottom:223 };
  const size = { width:590, height:48 };
  const position = placeWaypoint({ x:640, y:boss.bottom+8+size.height/2 }, size,
    { left:8, right:1272, top:8, bottom:712 }, [boss]);
  assert.ok(position);
  assert.equal(rectsOverlap({ left:position.x-295, right:position.x+295,
    top:position.y-24, bottom:position.y+24 }, boss), false);
  const app = readFileSync(new URL('../src/app.js', import.meta.url),'utf8');
  assert.ok(app.includes("if (boss && !toast.classList.contains('hidden') && toast.textContent)"),
    'the collision placement must not be limited to widths under 900px');
});
