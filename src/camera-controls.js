import { localizedText as t } from './localization.js';

export const CAMERA_COPY = {
  mouse360:t('Mouse · 360°','Ratón · 360°','Mouse · 360°','Souris · 360°','Maus · 360°','Mouse · 360°'),
  mouseEdges:t('Mouse · edge turning','Ratón · giro en bordes','Mouse · giro nas bordas','Souris · bords pour tourner','Maus · Drehen am Rand','Mouse · gira ai bordi'),
  mouseActive:t('360° active · Esc pauses','360° activo · Esc pausa','360° ativo · Esc pausa','360° actif · Échap pause','360° aktiv · Esc pausiert','360° attivo · Esc pausa'),
  mouseHelp:t('For unlimited turns, select Mouse · 360°. Esc releases the cursor and pauses. Without capture, hold the cursor at either side of the scene to keep turning. On touch, lift your finger and swipe again.','Para girar sin límite, pulsa Ratón · 360°. Esc libera el cursor y pausa. Sin captura, deja el cursor en un borde lateral de la escena para seguir girando. En móvil, levanta el dedo y vuelve a deslizar.','Para girar sem limite, selecione Mouse · 360°. Esc libera o cursor e pausa. Sem captura, deixe o cursor numa borda lateral para continuar girando. No celular, levante o dedo e deslize de novo.','Pour tourner sans limite, choisissez Souris · 360°. Échap libère le curseur et met en pause. Sans capture, laissez le curseur au bord latéral pour tourner. Sur mobile, levez le doigt puis glissez à nouveau.','Für unbegrenztes Drehen wähle Maus · 360°. Esc gibt den Zeiger frei und pausiert. Ohne Erfassung halte den Zeiger an einen Seitenrand. Mobil: Finger anheben und erneut wischen.','Per girare senza limiti, scegli Mouse · 360°. Esc libera il cursore e mette in pausa. Senza cattura, lascia il cursore su un bordo laterale. Su mobile, alza il dito e scorri di nuovo.'),
  unused:t('Choose an unused letter or number.','Elige una letra o número libre.','Escolha uma letra ou número livre.','Choisissez une lettre ou un chiffre libre.','Wähle einen freien Buchstaben oder eine Zahl.','Scegli una lettera o un numero libero.'),
  walk:t('Use movement keys or the touch stick to explore. Move the mouse, or drag the scene on touch screens, to look. The camera button changes your view.','Explora con tus teclas de movimiento o la palanca táctil. Mueve el ratón, o arrastra la escena en móvil, para mirar. El botón de cámara cambia la vista.','Explore com teclas ou alavanca. Mova o mouse ou arraste a cena no celular para olhar. O botão da câmera muda a visão.','Explorez avec les touches ou le joystick. Bougez la souris ou glissez la scène pour regarder. Le bouton caméra change la vue.','Erkunde mit Tasten oder Stick. Maus bewegen oder mobil wischen zum Umsehen. Die Kamerataste wechselt die Sicht.','Esplora con i tasti o la leva. Muovi il mouse o trascina la scena per guardare. Il pulsante cambia visuale.'),
  first: t('1st person', '1.ª persona', '1.ª pessoa', '1re personne', 'Ich-Perspektive', '1ª persona'),
  third: t('3rd person', '3.ª persona', '3.ª pessoa', '3e personne', 'Außenansicht', '3ª persona'),
  shared: t('Shared view', 'Vista compartida', 'Visão compartilhada', 'Vue partagée', 'Gemeinsame Sicht', 'Vista condivisa'),
  change: t('Change view', 'Cambiar vista', 'Mudar visão', 'Changer de vue', 'Ansicht wechseln', 'Cambia vista'),
  look: t('Move the mouse to look. Click to fire. Touch: drag the scene to look.', 'Mueve el ratón para mirar. Haz clic para disparar. En móvil: arrastra la escena para mirar.', 'Mova o mouse para olhar. Clique para atirar. No celular, arraste a cena.', 'Déplacez la souris pour regarder. Cliquez pour tirer. Sur mobile, faites glisser la scène.', 'Maus bewegen zum Umsehen, klicken zum Schießen. Mobil: über die Szene wischen.', 'Muovi il mouse per guardare. Clicca per sparare. Su mobile, trascina la scena.'),
  fixed: t('This activity uses a shared overview so all controls stay visible.', 'Esta actividad usa una vista general para que se vean todos los controles.', 'Esta atividade usa uma visão geral para mostrar todos os controles.', 'Cette activité utilise une vue générale pour garder les commandes visibles.', 'Diese Aufgabe nutzt die Übersicht, damit alle Bedienelemente sichtbar bleiben.', 'Questa attività usa una panoramica per mostrare tutti i comandi.'),
};

// Global camera binding is separate from both eleven-action player maps. Old
// custom layouts remain intact; a conflicting old key gets a free fallback.
export function cameraKeyFor(options = {}, maps = []) {
  const occupied = new Set(maps.flatMap(map => Object.values(map)));
  const candidates = [options.cameraKey, 'KeyV', 'KeyC', 'KeyB', ...'1234567890'.split('').map(n => 'Digit' + n), ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(c => 'Key' + c)];
  return candidates.find(key => /^(Key[A-Z]|Digit[0-9])$/.test(key || '') && !occupied.has(key));
}
export const cameraAllowed = (level, mode) => mode !== 'coop' && (level?.voyage || (!level?.noCombat && level?.playMode !== 'courier'));
export const cameraShortcut = (event, key, playing) => Boolean(playing && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey && event.code === key && !event.target?.matches('input,textarea,select,[contenteditable=true]'));

// Functional icons: an eye for helmet view; a person framed by a camera for
// third person. Text always accompanies them, so shape/color isn't a test.
export function cameraIcon(first, shared = false) {
  const drawing = first ? '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>' : '<path d="M3 7V3h4m10 0h4v4m0 10v4h-4M7 21H3v-4"/><circle cx="12" cy="8" r="2.4"/><path d="M7 18v-2a5 5 0 0 1 10 0v2"/>';
  return `<svg class="camera-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">${drawing}${shared ? '<path d="M5 12v4m14-4v4"/>' : ''}</svg>`;
}
