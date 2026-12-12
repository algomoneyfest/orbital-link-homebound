import { localizedText as t } from './localization.js';

export const MAGAZINES = { pulse: 16, scatter: 8, arc: 10 };
export const RELOAD_SECONDS = 1.35;
export const AMMO_COPY = {
  team:t('Each player has their own Fire and Reload keys, shown on their card. The mouse belongs to player 1. Reload behind cover; ammunition is free.','Cada jugador tiene sus teclas de Fuego y Recargar, visibles en su tarjeta. El ratón controla al jugador 1. Recarga a cubierto; la munición es gratis.','Cada jogador tem suas teclas de Fogo e Recarregar no cartão. O mouse controla o jogador 1. Recarregue protegido; a munição é grátis.','Chacun a ses touches Tir et Recharger sur sa fiche. La souris contrôle le joueur 1. Rechargez à couvert ; munitions gratuites.','Jeder hat eigene Tasten für Feuer und Nachladen auf seiner Karte. Die Maus steuert Spieler 1. Lade in Deckung nach; Munition ist kostenlos.','Ognuno ha i tasti Fuoco e Ricarica sulla propria scheda. Il mouse controlla il giocatore 1. Ricarica al riparo; munizioni gratuite.'),
  touchTeamCombat:t('Stop only red pirates. Each player moves with their own stick. Fire helps aim at nearby enemies. Reload behind cover; green crew are safe.','Detengan solo a los piratas rojos. Cada jugador usa su palanca. Fuego ayuda a apuntar a enemigos cercanos. Recarguen a cubierto; la tripulación verde está a salvo.','Parem só os piratas vermelhos. Cada jogador usa sua alavanca. Fogo ajuda a mirar nos inimigos próximos. Recarreguem protegidos; tripulantes verdes estão seguros.','Arrêtez les pirates rouges. Chacun utilise son joystick. Tir aide à viser les ennemis proches. Rechargez à couvert ; équipage vert protégé.','Stoppt rote Piraten. Jeder nutzt seinen Stick. Feuer hilft beim Zielen auf nahe Gegner. Ladet in Deckung nach; grüne Crew ist sicher.','Fermate i pirati rossi. Ognuno usa la propria leva. Fuoco aiuta a mirare ai nemici vicini. Ricaricate al riparo; equipaggio verde protetto.'),
  touch:t('Use Fire and Reload. Reloading is free; take cover until the magazine is ready.','Usa Fuego y Recargar. La recarga es gratis; busca refugio hasta que el cargador esté listo.','Use Fogo e Recarregar. A recarga é grátis; proteja-se até o pente ficar pronto.','Utilisez Tir et Recharger. Recharge gratuite : restez à couvert jusqu’à la fin.','Nutze Feuer und Nachladen. Nachladen ist kostenlos; bleib bis zum Ende in Deckung.','Usa Fuoco e Ricarica. Ricaricare è gratis; riparati finché il caricatore è pronto.'),
  touchCombat:t('Stop only the red pirates. Green crew cannot be hurt. Drag the scene to aim and use Fire. Use Reload behind cover.','Detén solo a los piratas rojos. No puedes dañar a la tripulación verde. Arrastra la escena para apuntar y usa Fuego. Usa Recargar a cubierto.','Pare só os piratas vermelhos. Tripulantes verdes estão seguros. Arraste a cena para mirar e use Fogo. Recarregue protegido.','Visez seulement les pirates rouges. L’équipage vert est protégé. Glissez pour viser puis utilisez Tir. Rechargez à couvert.','Stoppe nur rote Piraten. Grüne Crew ist sicher. Wische zum Zielen und nutze Feuer. Lade in Deckung nach.','Ferma solo i pirati rossi. Equipaggio verde protetto. Trascina per mirare e usa Fuoco. Ricarica al riparo.'),
  reload: t('Reload', 'Recargar', 'Recarregar', 'Recharger', 'Nachladen', 'Ricarica'),
  reloading: t('Reloading', 'Recargando', 'Recarregando', 'Rechargement', 'Lädt nach', 'Ricarica in corso'),
  empty: t('Magazine empty. Reload behind cover.', 'Cargador vacío. Recarga a cubierto.', 'Carregador vazio. Recarregue protegido.', 'Chargeur vide. Rechargez à couvert.', 'Magazin leer. Lade in Deckung nach.', 'Caricatore vuoto. Ricarica al riparo.'),
  help: t('Left click fires. Right click reloads. Ammunition recharges for free; take cover during the short reload. On touch screens, use Fire and Reload.', 'Clic izquierdo: disparar. Clic derecho: recargar. La munición se recarga gratis; busca refugio durante la recarga. En móvil, usa Fuego y Recargar.', 'Clique esquerdo: atirar. Clique direito: recarregar. A munição recarrega de graça; proteja-se durante a recarga. No celular, use Fogo e Recarregar.', 'Clic gauche : tirer. Clic droit : recharger. Les munitions se rechargent gratuitement ; abritez-vous pendant la recharge. Sur mobile : Tir et Recharger.', 'Linksklick schießt, Rechtsklick lädt nach. Munition lädt kostenlos auf. Suche währenddessen Deckung. Mobil: Feuer und Nachladen.', 'Clic sinistro: fuoco. Clic destro: ricarica. Le munizioni si ricaricano gratis; riparati nel frattempo. Su mobile, usa Fuoco e Ricarica.'),
};
export function restoreMagazines(raw = {}) {
  return Object.fromEntries(Object.entries(MAGAZINES).map(([id, size]) => [id, Number.isFinite(raw[id]) ? Math.max(0, Math.min(size, Math.floor(raw[id]))) : size]));
}
export function beginReload(player) {
  if (player.reloadTime > 0 || player.magazines[player.weapon] >= MAGAZINES[player.weapon]) return false;
  player.reloadTime = RELOAD_SECONDS; player.reloadWeapon = player.weapon;
  return true;
}
export function tickReload(player, dt) {
  if (!(player.reloadTime > 0)) return false;
  player.reloadTime = Math.max(0, player.reloadTime - dt);
  if (player.reloadTime === 0) { player.magazines[player.reloadWeapon] = MAGAZINES[player.reloadWeapon]; player.reloadWeapon = null; return true; }
  return false;
}
