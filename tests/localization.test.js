import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHAPTERS, WEAPONS, UPGRADES, DECISIONS, endingFor } from '../src/campaign.js';
import { ENCOUNTERS } from '../src/encounters.js';
import { LANGUAGES, localeFor, initialLocale, translationMap } from '../src/localization.js';
const all = ['en', 'es', 'pt', 'fr', 'de', 'it'];
function check(value, path = '') {
  if (!value || typeof value !== 'object') return;
  if (typeof value.en === 'string') {
    for (const language of all) assert.equal(typeof value[language], 'string', path + ' lacks ' + language + ': ' + value.en);
    for (const language of all) assert.ok(value[language].trim(), path + ' is empty in ' + language);
    return;
  }
  for (const [key, child] of Object.entries(value)) check(child, path + '.' + key);
}
test('all six original languages cover every chapter, objective, prop, encounter, upgrade and decision', () => {
  assert.deepEqual(LANGUAGES.map(l => l.id), all);
  check({ CHAPTERS, WEAPONS, UPGRADES, DECISIONS, ENCOUNTERS });
});
test('all twelve epilogues are complete in all six languages', () => {
  for (const destination of ['home', 'planet', 'ship']) for (const legacy of ['shield', 'engine']) for (const companion of ['pip', 'ori']) check(endingFor({ destination, legacy, companion }));
});
test('every literal interface message has all four additional translations', () => {
  const source = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const literal = "(?:'(?:[^'\\\\]|\\\\.)*'|\"(?:[^\"\\\\]|\\\\.)*\")";
  const calls = new RegExp('\\bL\\((' + literal + '),\\s*(' + literal + ')\\)', 'g');
  let count = 0;
  for (const match of source.matchAll(calls)) {
    const key = Function('return ' + match[1])(); count++;
    for (const locale of ['pt', 'fr', 'de', 'it']) assert.ok(translationMap.get(key)?.[locale], locale + ': ' + key);
  }
  assert.ok(count > 90);
});
test('regional browser and SDK locales map to supported languages with English fallback', () => {
  assert.equal(localeFor('pt-BR'), 'pt'); assert.equal(localeFor('es_AR'), 'es'); assert.equal(localeFor('fr-CA'), 'fr'); assert.equal(localeFor('xx'), 'en'); assert.equal(localeFor(null), 'en');
});
test('CrazyGames uses SDK locale or English, while private previews follow the browser', () => {
  assert.equal(initialLocale({ enabled: true, locale: 'pt-BR' }, 'es-AR'), 'pt');
  assert.equal(initialLocale({ enabled: true, locale: null }, 'es-AR'), 'en');
  assert.equal(initialLocale({ enabled: true, locale: 'ja-JP' }, 'fr-FR'), 'en');
  assert.equal(initialLocale({ enabled: false, locale: null }, 'es-AR'), 'es');
  assert.equal(initialLocale({ enabled: false }, 'unknown'), 'en');
});
