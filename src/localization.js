import { UI_TRANSLATIONS } from './locale-ui.js';
import { CONTENT_TRANSLATIONS } from './locale-content.js';
export const LANGUAGES = [
  { id: 'en', name: 'English', tag: 'en', flag: '🇬🇧' },
  { id: 'es', name: 'Español', tag: 'es', flag: '🇪🇸' },
  { id: 'pt', name: 'Português', tag: 'pt-BR', flag: '🇧🇷' },
  { id: 'fr', name: 'Français', tag: 'fr', flag: '🇫🇷' },
  { id: 'de', name: 'Deutsch', tag: 'de', flag: '🇩🇪' },
  { id: 'it', name: 'Italiano', tag: 'it', flag: '🇮🇹' },
];
export const translationMap = new Map([...UI_TRANSLATIONS, ...CONTENT_TRANSLATIONS].map(([en, pt, fr, de, it]) => [en, { pt, fr, de, it }]));
export function localeFor(value) { const key = String(value || '').toLowerCase().split(/[-_]/)[0]; return LANGUAGES.some(l => l.id === key) ? key : 'en'; }
export function initialLocale(platform, browserLanguage) {
  // CrazyGames requires English when the SDK does not provide a supported
  // language. Private previews may follow the browser. Saved choices override
  // this initial value in the app, so a player's explicit selection is kept.
  return localeFor(platform?.enabled ? platform.locale : browserLanguage);
}
export function localizedText(en, es, pt, fr, de, it) { return { en, es, ...translationMap.get(en), ...Object.fromEntries(Object.entries({ pt, fr, de, it }).filter(([, value]) => value !== undefined)) }; }
