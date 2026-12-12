import { DEVICE_COPY as D } from './device-copy.js';
const t = (en, es, pt, fr, de, it) => ({ en, es, pt, fr, de, it });
const area = (x, z, w, d) => ({ x, z, w, d });
const prop = (id, type, x, z, label, extra = {}) => ({ id, type, x, z, label, ...extra });
const enemy = (id, x, z, type) => ({ id, x, z, type });
const goal = (id, label, help, metric, ids) => ({ id, label, help, metric, ids, target: ids.length });
const supplyLabel = t('Rescue supplies · optional', 'Provisiones de rescate · opcional', 'Suprimentos de resgate · opcional', 'Réserve de secours · facultatif', 'Rettungsvorräte · optional', 'Scorte di soccorso · facoltative');
const supplies = (level, x, z) => level.props.push(prop(`${level.id}-supplies`, 'cache', x, z, supplyLabel));
const beforeExit = (level, entry) => level.goals.splice(level.goals.length - 1, 0, entry);
const antenna = (level, id, x, z, targetDial = 2) => level.props.push(prop(id, 'relay', x, z, t('Rescue antenna', 'Antena de rescate', 'Antena de resgate', 'Antenne de secours', 'Rettungsantenne', 'Antenna di soccorso'), { initialDial: 0, targetDial }));
const syncPair = (level, id, x, z) => {
  const label = t('Two-person airlock', 'Esclusa del equipo', 'Eclusa da equipe', 'Sas de l’équipe', 'Team-Luftschleuse', 'Camera della squadra');
  for (const side of [-1, 1]) level.props.push(prop(`${id}-${side < 0 ? 'a' : 'b'}`, 'sync', x + side * 2.8, z, label, { group: id }));
  return goal(id, label, D.syncHelp, 'activated', [`${id}-a`, `${id}-b`]);
};
const laser = (id, x, z, w, offset = 0) => ({ id, type: 'laser', x, z, w, d: 1.4, offset, period: 7, activeSeconds: 2 });

// Hand-authored additions connect to the existing collision-safe decks. Each
// sector changes a spatial decision: side route, dual console, beam crossing,
// flood repair, turret sortie, boss arena, rescue detour and launch approach.
// No timer, endurance health inflation or automatic chapter transition is added.
export function expandFrontier(chapters) {
  const [garden, cargo, boarding, greenhouse, salvage, foundry, evacuation, homebound] = chapters;
  garden.areas.push(area(16, -10, 14, 7), area(22, -3, 9, 17));
  garden.obstacles.push({ x: 22, z: -3, w: 2.5, d: 3, kind: 'planter' });
  antenna(garden, 'garden-signal', 22, -9, 2);
  garden.enemies.push(enemy('garden-repairer', 20, -7, 'mender'), enemy('garden-antenna-guard', 22, 2, 'sentry'));
  supplies(garden, -14, -6);
  beforeExit(garden, goal('signal', t('Send the all-clear signal', 'Envía la señal de rescate', 'Envie o sinal de resgate', 'Envoyez le signal de secours', 'Sende das Rettungssignal', 'Invia il segnale di soccorso'), D.relayHelp, 'activated', ['garden-signal']));

  cargo.areas.push(area(0, -18, 7, 12), area(8, -22, 22, 9));
  const cargoExit = cargo.props.find(p => p.type === 'exit'); Object.assign(cargoExit, { x: 15, z: -22 });
  cargo.obstacles.push({ x: 6, z: -22, w: 2, d: 2.5, kind: 'crate' });
  cargo.enemies.push(enemy('cargo-mortar', 14, -23, 'bomber'));
  beforeExit(cargo, syncPair(cargo, 'cargo-airlock', 0, -20));
  supplies(cargo, 12, -26);

  boarding.areas.push(area(-13, -14, 16, 6), area(-19, -8, 9, 17));
  boarding.hazards = [laser('boarding-beam-1', 0, 3, 4.2), laser('boarding-beam-2', 0, -7, 4.2, 2.8)];
  boarding.enemies.push(enemy('boarding-mender', -18, -10, 'mender'), enemy('boarding-mortar', -19, -1, 'bomber'));
  boarding.obstacles.push({ x: -19, z: -7, w: 2, d: 2, kind: 'crate' });
  supplies(boarding, -19, -2);
  // A supplies detour is optional; rescuing Sera is always the main objective.
  boarding.goals[0].help = t('Follow the gold path: activate console 1, then 2, then 3. At the laser gates, cross on green or use Shield. Wrong consoles only give a hint.', 'Sigue la ruta dorada: activa la consola 1, luego 2 y luego 3. Cruza los rayos en verde o usa Escudo. Equivocarse de consola solo da una pista.', 'Siga o caminho dourado: console 1, depois 2 e 3. Atravesse os lasers no verde ou use Escudo. Console errado só dá uma dica.', 'Suivez le chemin doré : consoles 1, 2, puis 3. Passez les lasers au vert ou utilisez Bouclier. Une erreur donne juste un indice.', 'Folge dem Goldweg: Konsole 1, 2, dann 3. Laser bei Grün passieren oder Schild nutzen. Falsche Konsolen geben nur einen Hinweis.', 'Segui il percorso dorato: console 1, 2, poi 3. Passa i laser col verde o usa Scudo. Una console sbagliata dà solo un indizio.');

  greenhouse.areas.push(area(0, -22, 7, 12), area(0, -29, 20, 10));
  greenhouse.obstacles.push({ x: -5, z: -29, w: 2, d: 3, kind: 'planter' }, { x: 5, z: -29, w: 2, d: 3, kind: 'planter' });
  greenhouse.enemies.push(enemy('greenhouse-mortar', 0, -27, 'bomber'), enemy('greenhouse-mender', 7, -31, 'mender'));
  beforeExit(greenhouse, syncPair(greenhouse, 'seed-vault', 0, -31));
  Object.assign(greenhouse.props.find(p => p.type === 'exit'), { x: 0, z: -32.5 });
  supplies(greenhouse, -13, -5);

  salvage.areas.push(area(20, -10, 18, 6), area(28, -4, 10, 18));
  salvage.obstacles.push({ x: 28, z: -4, w: 2.4, d: 3, kind: 'crate' });
  salvage.props.push(prop('salvage-beacon', 'beacon', 28, 2, t('Navigation beacon', 'Baliza de navegación', 'Sinal de navegação', 'Balise de navigation', 'Navigationsboje', 'Faro di navigazione')));
  salvage.enemies.push(enemy('salvage-mortar', 26, 1, 'bomber'), enemy('salvage-mender', 30, -9, 'mender'));
  beforeExit(salvage, goal('navigation', t('Chart a safe route home', 'Traza un camino seguro a casa', 'Trace um caminho seguro para casa', 'Tracez un chemin sûr vers la maison', 'Plane einen sicheren Heimweg', 'Traccia una rotta sicura verso casa'), t('Reach the beacon and hold Interact. Stop nearby red robots first. It saves its scan progress if you need to take cover.', 'Ve a la baliza y mantén Interactuar. Primero detén a los robots rojos cercanos. El escaneo conserva su avance si necesitas refugiarte.', 'Chegue ao sinal e segure Interagir. Pare os robôs vermelhos próximos primeiro. O progresso fica salvo se precisar se abrigar.', 'Rejoignez la balise et maintenez Interagir. Arrêtez les robots rouges proches. Le scan garde sa progression si vous vous abritez.', 'Halte Interagieren an der Boje. Stoppe erst rote Roboter in der Nähe. Der Scan behält seinen Fortschritt, wenn du Deckung suchst.', 'Raggiungi il faro e tieni Interagisci. Ferma prima i robot rossi vicini. La scansione conserva i progressi se devi ripararti.'), 'activated', ['salvage-beacon']));
  supplies(salvage, 30, -9);

  foundry.areas.push(area(-19, -4, 16, 6), area(-26, -9, 10, 16));
  foundry.obstacles.push({ x: -26, z: -9, w: 2, d: 3, kind: 'crate' });
  foundry.props.push(prop('foundry-tools', 'cache', -27, -15, supplyLabel));
  foundry.enemies.push(enemy('foundry-mender', -24, -5, 'mender'));
  // The core fight stays readable. An optional workshop route offers resources,
  // not another mandatory copy of the early antenna or console puzzle.
  foundry.hazards = [laser('foundry-beam', 0, 2, 5.2, 1.5)];

  evacuation.areas.push(area(21, 0, 16, 7), area(27, -5, 9, 16));
  evacuation.obstacles.push({ x: 27, z: -5, w: 2, d: 3, kind: 'crate' });
  evacuation.civilians.push({ id: 'ada', x: 27, z: -10, name: 'Ada' });
  evacuation.enemies.push(enemy('evacuation-mortar', 26, -1, 'bomber'), enemy('evacuation-mender', 30, -8, 'mender'));
  evacuation.goals.unshift(goal('last-passenger', t('Find the missing passenger', 'Encuentra a la última pasajera', 'Encontre a última passageira', 'Trouvez la dernière passagère', 'Finde den letzten Fahrgast', 'Trova l’ultima passeggera'), t('Ada is in the side hangar. Follow her green rescue light. The transport waits at the start until she is safe.', 'Ada está en el hangar lateral. Sigue su luz verde de rescate. El transporte espera al inicio hasta que esté a salvo.', 'Ada está no hangar lateral. Siga a luz verde. O transporte espera no início até ela estar a salvo.', 'Ada est dans le hangar latéral. Suivez sa lumière verte. Le transport attend au départ jusqu’à son sauvetage.', 'Ada ist im Seitenhangar. Folge ihrem grünen Licht. Der Transport wartet am Start, bis sie sicher ist.', 'Ada è nell’hangar laterale. Segui la luce verde. Il trasporto aspetta alla partenza finché è al sicuro.'), 'rescued', ['ada']));
  evacuation.escort.rescueRequired = ['ada'];
  supplies(evacuation, 24, -10);

  homebound.areas.push(area(0, -23, 6, 12), area(0, -31, 18, 12));
  homebound.obstacles.push({ x: -5, z: -31, w: 2, d: 3, kind: 'crate' }, { x: 5, z: -29, w: 2, d: 3, kind: 'crate' });
  homebound.hazards = [laser('launch-beam-1', 0, -22, 5, 1), laser('launch-beam-2', 0, -26, 5, 3.4)];
  homebound.props.push(prop('launch-scan', 'beacon', 0, -31, t('Launch safety beacon', 'Baliza de despegue seguro', 'Sinal de decolagem segura', 'Balise de lancement', 'Start-Sicherheitsboje', 'Faro di lancio sicuro')));
  beforeExit(homebound, goal('final-approach', t('Clear the boarding bridge', 'Asegura el puente de embarque', 'Proteja a ponte de embarque', 'Sécurisez la passerelle', 'Sichere die Einstiegsbrücke', 'Metti in sicurezza la passerella'), t('The guardian is reset. Cross the laser gates when green, then hold Interact at the launch beacon. Nova can switch beams off briefly.', 'El guardián está reiniciado. Cruza los rayos en verde y mantén Interactuar en la baliza. Nova puede apagar los rayos un momento.', 'O guardião reiniciou. Cruze os lasers no verde e segure Interagir no sinal. Nova apaga os feixes por pouco tempo.', 'Le gardien est réinitialisé. Passez les lasers au vert, puis maintenez Interagir à la balise. Nova coupe brièvement les rayons.', 'Der Wächter ist zurückgesetzt. Passiere grüne Laser und halte Interagieren an der Boje. Nova schaltet Strahlen kurz aus.', 'Il guardiano è ripristinato. Passa i laser col verde e tieni Interagisci al faro. Nova spegne i raggi per poco.'), 'activated', ['launch-scan']));
  Object.assign(homebound.props.find(p => p.type === 'exit'), { x: 0, z: -35 });
  supplies(homebound, -6, -33);
  // Energy-lock reuse is deliberate: it is only the second delivery scenario,
  // now with a boss, cover roles and a different route, not filler repetitions.
  return chapters;
}
