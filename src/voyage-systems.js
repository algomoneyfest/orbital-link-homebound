import { localizedText as t } from './localization.js';
import { GUIDANCE_COPY } from './guidance.js';

export const VOYAGE_SYSTEM_COPY = {
  aim:t('Aim','Apuntar','Mirar','Viser','Zielen','Mira'),
  pirate:t('PIRATE','PIRATA','PIRATA','PIRATE','PIRAT','PIRATA'),
  pirateShip:t('PIRATE SHIP','NAVE PIRATA','NAVE PIRATA','VAISSEAU PIRATE','PIRATENSCHIFF','NAVE PIRATA'),
  flagship:t('Pirate flagship','Nave capitana pirata','Nave capitânia pirata','Vaisseau amiral pirate','Piraten-Flaggschiff','Nave ammiraglia pirata'),
  flagshipHelp:t('Disable its weapons','Desactiva sus armas','Desative suas armas','Neutralisez ses armes','Schalte seine Waffen aus','Disattiva le sue armi'),
  fly:t('Fly','Pilotar','Pilotar','Piloter','Fliegen','Pilota'),
  drones:t('Drones','Drones','Drones','Drones','Drohnen','Droni'),
  droneSolo:t('Fly with movement controls. Fire only at red ships. Hold Shield to protect the hull. Drones clear nearby groups; green ships are allies.','Pilota con los controles de movimiento. Dispara solo a naves rojas. Mantén Escudo para proteger el casco. Los drones despejan grupos cercanos; las naves verdes son aliadas.','Pilote com os controles de movimento. Atire só nas naves vermelhas. Segure Escudo para proteger o casco. Os drones limpam grupos próximos; naves verdes são aliadas.','Pilotez avec les commandes de déplacement. Tirez seulement sur les vaisseaux rouges. Maintenez Bouclier. Les drones dispersent les groupes proches ; les vaisseaux verts sont alliés.','Fliege mit den Bewegungstasten. Schieße nur auf rote Schiffe. Halte Schild zum Schutz. Drohnen räumen nahe Gruppen weg; grüne Schiffe sind Freunde.','Pilota con i comandi di movimento. Spara solo alle navi rosse. Tieni Scudo per proteggere lo scafo. I droni disperdono i gruppi vicini; le navi verdi sono alleate.'),
  droneTouch:t('One ship, two jobs. Left stick flies; right stick aims the turret. Both may fire, shield or launch drones. The hull is shared.','Una nave, dos tareas. La palanca izquierda pilota; la derecha apunta la torreta. Ambos pueden disparar, proteger o lanzar drones. Comparten el casco.','Uma nave, duas tarefas. A alavanca esquerda pilota; a direita mira a torre. Ambos atiram, protegem e lançam drones. O casco é compartilhado.','Un vaisseau, deux rôles. Le joystick gauche pilote ; le droit vise la tourelle. Tous deux tirent, protègent et lancent des drones. Coque commune.','Ein Schiff, zwei Aufgaben. Linker Stick fliegt, rechter zielt. Beide feuern, schützen und starten Drohnen. Die Hülle ist gemeinsam.','Una nave, due compiti. Leva sinistra pilota, destra mira la torretta. Entrambi sparano, proteggono e lanciano droni. Scafo condiviso.'),
  droneEngineer:t('Engineer: aim with movement keys, fire, shield and launch drones','Ingeniero: apunta con tus teclas de movimiento, dispara, protege y lanza drones','Engenheiro: mire com suas teclas de movimento, atire, proteja e lance drones','Ingénieur : visez avec vos touches de déplacement, tirez, protégez et lancez des drones','Techniker: mit Bewegungstasten zielen, feuern, schützen und Drohnen starten','Ingegnere: mira con i tuoi tasti di movimento, spara, proteggi e lancia droni'),
  droneCharging:t('No drone charge yet. Hit red pirate ships to charge them. When ready, launch Drones against a nearby group and its incoming shots.','Aún no tienes carga de drones. Acierta a las naves piratas rojas para cargarla. Cuando esté lista, lanza Drones contra un grupo cercano y sus disparos.','Ainda não há carga de drones. Acerte as naves piratas vermelhas para carregar. Depois use Drones contra um grupo próximo e seus tiros.','Pas encore de charge de drones. Touchez les vaisseaux pirates rouges pour recharger. Ensuite, lancez Drones contre un groupe proche et ses tirs.','Noch keine Drohnenladung. Treffer auf rote Piratenschiffe laden sie auf. Starte dann Drohnen gegen eine nahe Gruppe und ihre Geschosse.','Non hai ancora una carica per i droni. Colpisci le navi pirata rosse per caricarla. Poi usa Droni contro un gruppo vicino e i suoi colpi.'),
  droneHelp:t('Use Drones against nearby groups. They use Nova charges, protect the ship and clear incoming shots. Hits and rescues earn new charges.','Usa Drones contra grupos cercanos. Consumen cargas Nova, protegen la nave y despejan disparos. Aciertos y rescates consiguen nuevas cargas.','Use Drones contra grupos próximos. Gastam cargas Nova, protegem a nave e limpam tiros. Acertos e resgates dão novas cargas.','Utilisez Drones contre les groupes proches. Ils consomment des charges Nova, protègent le vaisseau et effacent les tirs. Tirs réussis et sauvetages les rechargent.','Nutze Drohnen gegen nahe Gruppen. Sie verbrauchen Nova-Ladungen, schützen das Schiff und räumen Geschosse weg. Treffer und Rettungen laden nach.','Usa Droni contro i gruppi vicini. Consumano cariche Nova, proteggono la nave e fermano i colpi. Colpi a segno e salvataggi danno nuove cariche.'),
  flyInteract:t('Fly toward the gold beacon and use Interact nearby to scan or dock. Both crew share the outside view.','Pilota hacia la baliza dorada y usa Interactuar cerca para escanear o atracar. Ambos comparten la vista exterior.','Pilote até o sinal dourado e use Interagir perto para escanear ou atracar. Os dois compartilham a visão externa.','Pilotez vers la balise dorée et interagissez à proximité pour scanner ou accoster. Les deux joueurs partagent la vue extérieure.','Fliege zur goldenen Boje und interagiere zum Scannen oder Andocken. Beide teilen die Außenansicht.','Pilota verso il faro dorato e interagisci vicino per scansionare o attraccare. Entrambi condividono la vista esterna.'),
  boostHelp:t('Boost gives the ship a short burst of speed. Release and press again after it recharges. Shield slows the ship while protecting it.','Acelerar da un impulso corto a la nave. Suelta y vuelve a pulsar cuando se recargue. Escudo reduce la velocidad mientras te protege.','Acelerar dá um impulso curto à nave. Solte e pressione de novo após recarregar. Escudo reduz a velocidade enquanto protege.','Accélérer donne une brève poussée. Relâchez puis appuyez après recharge. Bouclier ralentit le vaisseau tout en le protégeant.','Schub beschleunigt das Schiff kurz. Loslassen und nach dem Aufladen erneut drücken. Schild schützt und verlangsamt das Schiff.','Accelera dà una breve spinta. Rilascia e premi di nuovo dopo la ricarica. Scudo rallenta la nave mentre la protegge.'),
  touch:t('One ship, two jobs. Left stick flies; right stick aims the turret. Both may fire, shield or launch Nova. The hull is shared.','Una nave, dos tareas. La palanca izquierda pilota; la derecha apunta la torreta. Ambos pueden disparar, proteger o lanzar Nova. Comparten el casco.','Uma nave, duas tarefas. A alavanca esquerda pilota; a direita mira a torre. Ambos atiram, protegem e usam Nova. O casco é compartilhado.','Un vaisseau, deux rôles. Le joystick gauche pilote ; le droit vise la tourelle. Tous deux tirent, protègent et utilisent Nova. Coque commune.','Ein Schiff, zwei Aufgaben. Linker Stick fliegt, rechter zielt. Beide feuern, schützen und nutzen Nova. Die Hülle ist gemeinsam.','Una nave, due compiti. Leva sinistra pilota, destra mira la torretta. Entrambi sparano, proteggono e usano Nova. Scafo condiviso.'),
  solo:t('Fly with movement controls. Aim and fire at red ships only. Hold Shield to protect the ship. Nova clears a nearby group; green ships are allies.','Pilota con los controles de movimiento. Apunta y dispara solo a naves rojas. Mantén Escudo para protegerte. Nova despeja un grupo cercano; las naves verdes son aliadas.','Pilote com os controles de movimento. Mire e atire só nas naves vermelhas. Segure Escudo para proteger. Nova limpa grupos; naves verdes são aliadas.','Pilotez avec les commandes de déplacement. Visez les vaisseaux rouges. Maintenez Bouclier pour vous protéger. Nova disperse les groupes ; les verts sont alliés.','Fliege mit den Bewegungstasten. Ziele nur auf rote Schiffe. Halte Schild zum Schutz. Nova räumt Gruppen weg; grüne Schiffe sind Freunde.','Pilota con i comandi di movimento. Mira solo alle navi rosse. Tieni Scudo per proteggerti. Nova disperde i gruppi; le navi verdi sono alleate.'),
  pilot: t('Pilot: movement and front blasters', 'Piloto: movimiento y blásteres frontales', 'Piloto: movimento e armas frontais', 'Pilote : déplacement et canons avant', 'Pilot: Bewegung und Frontblaster', 'Pilota: movimento e blaster frontali'),
  engineer: t('Engineer: aim with movement keys, fire, shield and Nova', 'Ingeniero: apunta con tus teclas de movimiento, dispara, usa escudo y Nova', 'Engenheiro: mire com suas teclas de movimento, atire, use escudo e Nova', 'Ingénieur : visez avec vos touches de déplacement, tirez, protégez et utilisez Nova', 'Techniker: mit Bewegungstasten zielen, feuern, Schild und Nova nutzen', 'Ingegnere: mira con i tuoi tasti di movimento, spara, usa scudo e Nova'),
  intercept: t('Defence drone intercepted a shot', 'Un dron defensivo interceptó un disparo', 'Drone defensivo interceptou um tiro', 'Un drone a intercepté un tir', 'Abwehrdrohne fängt einen Schuss ab', 'Drone difensivo: colpo intercettato'),
  hull: t('Shared ship hull', 'Casco compartido de la nave', 'Casco compartilhado', 'Coque commune', 'Gemeinsame Schiffshülle', 'Scafo condiviso'),
  luma: t('Luma · living reef', 'Luma · arrecife vivo', 'Luma · recife vivo', 'Luma · récif vivant', 'Luma · lebendes Riff', 'Luma · barriera viva'),
  prisma: t('Prisma · crystal valley', 'Prisma · valle de cristal', 'Prisma · vale de cristal', 'Prisma · vallée de cristal', 'Prisma · Kristalltal', 'Prisma · valle di cristallo'),
  vela: t('Vela · cloud platforms', 'Vela · plataformas en las nubes', 'Vela · plataformas nas nuvens', 'Vela · plateformes des nuages', 'Vela · Wolkenplattformen', 'Vela · piattaforme tra le nuvole'),
};
export function voyageLevel(base, choices = {}) {
  if (!base.routeVariant) return base;
  const level = structuredClone(base), route = ({reef:'luma',crystal:'prisma',cloud:'vela'})[choices.starRoute] || 'luma';
  level.route = route; level.location = VOYAGE_SYSTEM_COPY[route];
  const shape = (x,z,w,d) => ({x,z,w,d});
  const variants = {
    luma: { areas:[shape(0,9,12,18),shape(-10,0,26,9),shape(10,-11,26,9),shape(0,-5,8,25)], points:[[-18,0],[18,-11],[0,-15]], spawn:{x:0,z:14}, exit:{x:0,z:-14} },
    prisma: { areas:[shape(0,9,15,18),shape(-13,-2,12,12),shape(13,-2,12,12),shape(0,-2,38,9),shape(0,-15,10,26)], points:[[-16,-2],[16,-2],[0,-22]], spawn:{x:0,z:14}, exit:{x:0,z:-23} },
    vela: { areas:[shape(0,12,14,12),shape(-11,1,12,10),shape(11,-12,14,12),shape(-5,7,9,10),shape(-5,-5,9,10),shape(3,-7,16,7)], points:[[-14,1],[10,-13],[15,-12]], spawn:{x:0,z:15}, exit:{x:11,z:-15} },
  };
  const chosen=variants[route]; level.areas=chosen.areas; level.spawn=chosen.spawn; level.obstacles=[];
  let index=0;
  for(const prop of level.props) Object.assign(prop, prop.type==='exit' ? chosen.exit : prop.type==='cache' ? {x:chosen.spawn.x+2.8,z:chosen.spawn.z} : {x:chosen.points[index][0],z:chosen.points[index++][1]});
  return level;
}

export const shipDamageFactor = level => level.flight && level.bigShip ? 1.65 : level.flight ? 1.1 : 1;
export const usesShipDrones = level => Boolean(level?.flight && level.bigShip);
// Whole localized sentences keep plural grammar and the actual targets clear.
// An automatic Nova -> Drones replacement would leave singular verbs and robots.
export function voyageGuidance(copy, level) {
  if (!usesShipDrones(level)) return copy;
  return [[VOYAGE_SYSTEM_COPY.solo, VOYAGE_SYSTEM_COPY.droneSolo],
    [VOYAGE_SYSTEM_COPY.touch, VOYAGE_SYSTEM_COPY.droneTouch],
    [VOYAGE_SYSTEM_COPY.engineer, VOYAGE_SYSTEM_COPY.droneEngineer],
    [GUIDANCE_COPY.novaCharging, VOYAGE_SYSTEM_COPY.droneCharging]]
    .find(([source]) => source.en === copy?.en)?.[1] || copy;
}
// Match visible hulls rather than retaining an astronaut-sized aiming point.
// The player's inner hull stays a little more forgiving than the enemy hull.
export const projectileRadius = (level, target) => level.flight
  ? target.kind === 'player' ? level.bigShip ? 1.65 : .95 : target.flagship ? 2.15 : 1.1
  : target.type === 'boss' ? 1.4 : .64;
export const activeBoss = state => state.enemies.find(enemy => (enemy.type === 'boss' || enemy.flagship) && enemy.engaged && !enemy.dead);
export function shipLighting(level, repaired = []) {
  const poweredSun=level.theme==='interior'?2.4:level.theme==='reactor'?3:3.8;
  if (!level.darkShip) return { sun:poweredSun, fill:2, ambient:2.6, exposure:1.35 };
  const conduits=level.props.filter(prop=>prop.type==='leak').map(prop=>prop.id);
  const restored=conduits.filter(id=>repaired.includes(id)).length/Math.max(1,conduits.length);
  return { sun:.35+(poweredSun-.35)*restored, fill:.35+1.65*restored,
    ambient:.8+1.8*restored, exposure:1.05+.3*restored };
}
export const shipSpeed = level => level.bigShip ? 7.8 : 9.5;
export const shieldRates = level => level.flight && level.bigShip
  ? { drain: 10, recovery: 24, hitCost: 1.15 }
  : { drain: 14, recovery: 18, hitCost: 1.7 };

// A cooperative flight is one ship, not two overlapping astronauts. Hull
// repair belongs to that ship, regardless of which crew member collected it.
export function restoreHull(state, level, player, amount) {
  const target = level.flight ? state.players[0] : player;
  target.hp = Math.min(target.maxHp, target.hp + amount);
  if (level.flight) for (const crew of state.players) crew.hp = target.hp;
}
