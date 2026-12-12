import test from 'node:test';
import assert from 'node:assert/strict';
import { mayReplaceToast, toastReadingTime, interactionPercent, objectiveToast } from '../src/feedback.js';
import { localizedText } from '../src/localization.js';

test('Nova rewards and cooling do not erase a fresh mission instruction', () => {
  const mission = { priority: 4, until: 9000 };
  assert.equal(mayReplaceToast(mission, 1, 1000), false);
  assert.equal(mayReplaceToast(mission, 2, 1000), false);
  assert.equal(mayReplaceToast(mission, 4, 1000), true, 'a cleared route or new phase replaces old instructions');
  assert.equal(mayReplaceToast(mission, 5, 1000), true, 'a downed teammate remains urgent');
  assert.equal(mayReplaceToast(mission, 1, 9000), true, 'ordinary tips recover after the instruction expires');
  assert.equal(mayReplaceToast(null, 1, 1000), true, 'a rebuilt HUD starts with no old toast priority');
});

test('long instructions get more reading time without lingering indefinitely', () => {
  assert.equal(toastReadingTime('Ready!'), 3800);
  assert.equal(toastReadingTime(Array(20).fill('word').join(' ')), 8000);
  assert.equal(toastReadingTime(Array(100).fill('word').join(' ')), 10000);
});

test('a new zero-progress objective is announced as next, not already completed, in every language', () => {
  const objective = { en: 'Reach the beacon', es: 'Ve a la baliza', pt: 'Chegue ao sinal', fr: 'Rejoignez la balise', de: 'Erreiche die Boje', it: 'Raggiungi il faro' };
  const next = localizedText('Next objective:', 'Ahora:'), complete = localizedText('Chapter complete', 'Capítulo completado');
  const game = { state: { phase: 'playing' }, goal: () => ({ label: objective }) };
  for (const locale of ['en', 'es', 'pt', 'fr', 'de', 'it']) {
    const text = objectiveToast(game, { next: next[locale], complete: complete[locale] }, value => value[locale]);
    assert.equal(text, `${next[locale]} ${objective[locale]}`);
    assert.ok(next[locale] && complete[locale]);
    game.state.phase = 'complete';
    assert.equal(objectiveToast(game, { next: next[locale], complete: complete[locale] }, value => value[locale]), complete[locale]);
    game.state.phase = 'playing';
  }
});

test('each repair and revival has its own bounded progress, unlike instant actions', () => {
  assert.equal(interactionPercent({ type: 'leak', progress: .46 }), 46);
  assert.equal(interactionPercent({ type: 'generator', progress: .72 }), 72);
  assert.equal(interactionPercent({ kind: 'player', hp: 0, reviveProgress: 1.2 }), 60);
  assert.equal(interactionPercent({ kind: 'escort', hp: 120, maxHp: 160 }), 75);
  assert.equal(interactionPercent({ type: 'leak', progress: 1.5 }), 100);
  assert.equal(interactionPercent({ type: 'generator', progress: NaN }), 0);
  assert.equal(interactionPercent({ type: 'cell', progress: 0 }), null);
  assert.equal(interactionPercent({ kind: 'player', hp: 45, reviveProgress: 0 }), null);
  assert.equal(interactionPercent(null), null);
});
