import { DIALOGUE_LOCALIZATIONS } from './dialogue-locales.js';
import { localizedText } from './localization.js';
import { expandFrontier } from './frontier-campaign.js';
import { reviseFrontierStory } from './frontier-story.js';
import { addCrewJourneys } from './crew-journeys.js';
import { createVoyageChapters, connectVoyagePrologue, STAR_ROUTE_DECISION } from './voyage-content.js';
export const text = localizedText;
const A = (x, z, w, d) => ({ x, z, w, d });
const O = (x, z, w, d, kind = 'crate') => ({ x, z, w, d, kind });
const E = (id, x, z, type = 'drone', extra = {}) => ({ id, x, z, type, ...extra });
const P = (id, type, x, z, label, extra = {}) => ({ id, type, x, z, label, ...extra });
const N = (id, x, z, name) => ({ id, x, z, name });
const G = (id, label, help, metric, target, extra = {}) => ({ id, label, help, metric, target, ...extra });
const line = (speaker, en, es) => ({ speaker, text: text(en, es) });

export const WEAPONS = [
  { id: 'pulse', name: text('Pulse blaster', 'Bláster de pulso'), description: text('Accurate, cool and reliable. Hold to fire.', 'Preciso y fácil de usar. Mantén pulsado para disparar.'), damage: 19, cooldown: .23, heat: 7, speed: 26, range: 17, spread: [0], color: 0x7df6e2 },
  { id: 'scatter', name: text('Scatter blaster', 'Bláster de dispersión'), description: text('Three bolts at once. Best close to a group.', 'Tres disparos a la vez. Ideal cerca de un grupo.'), damage: 17, cooldown: .52, heat: 15, speed: 23, range: 10, spread: [-.14, 0, .14], color: 0xffc36b },
  { id: 'arc', name: text('Arc beam', 'Rayo de arco'), description: text('Stuns robots and jumps to a nearby enemy.', 'Frena robots y salta a un enemigo cercano.'), damage: 24, cooldown: .56, heat: 16, speed: 34, range: 15, spread: [0], color: 0xbaabff },
];

export const UPGRADES = [
  { id: 'hull', name: text('Rescue suit', 'Traje de rescate'), description: text('+25 health per level. Repairs your suit now.', '+25 de salud por nivel. Repara el traje ahora.'), cost: 25, max: 3 },
  { id: 'damage', name: text('Blaster workshop', 'Taller de bláster'), description: text('+20% weapon damage per level.', '+20% de daño del arma por nivel.'), cost: 30, max: 3 },
  { id: 'cooling', name: text('Coolant pack', 'Refrigerador'), description: text('Weapons cool faster. Stay in the fight.', 'El arma se enfría más rápido. Sigue en la pelea.'), cost: 25, max: 3 },
  { id: 'rescue', name: text('ORI’s first-aid kit', 'Botiquín de ORI'), description: text('More team healing from rescues. Each cleared patrol also restores 6 health per level.', 'Más curación al rescatar. Cada patrulla detenida también recupera 6 de salud por nivel.'), cost: 20, max: 2 },
];

export const CHAPTERS = [
  {
    id: 'garden', name: text('A call for help', 'Una llamada de auxilio'), location: text('Garden station', 'Estación jardín'), theme: 'garden', camera: 'third', spawn: { x: 0, z: 14 },
    intro: [line('ori', 'Hi! I’m ORI, the AI inside our ship. You’re our rescue pilot. That damaged station needs us!', '¡Hola! Soy ORI, la IA de nuestra nave. Tú eres nuestro piloto de rescate. ¡Esa estación averiada nos necesita!'), line('sera', 'I’m Captain Sera. My crew is trapped in the station. The safety robots have broken down. Please help us get home.', 'Soy la capitana Sera. Mi tripulación está atrapada en la estación. Los robots de seguridad se averiaron. Ayúdanos a volver a casa.'), line('ori', 'Follow the lit path to the garden. Red robots are dangerous. Green suits are our friends. I’ll help you find them.', 'Sigue el camino iluminado al jardín. Los robots rojos son peligrosos. Los trajes verdes son nuestros amigos. Te ayudaré a encontrarlos.')],
    areas: [A(0, 12, 14, 12), A(0, 2, 6, 11), A(0, -10, 22, 16), A(-11, -4, 10, 8)],
    obstacles: [O(-4, 11, 2.2, 3, 'planter'), O(4, 9, 2, 2), O(-6, -9, 3, 4, 'planter'), O(5, -12, 2.4, 2), O(6, -5, 3, 2, 'planter')],
    props: [P('garden-power', 'terminal', -1.7, 6.5, text('Bridge power', 'Energía del puente')), P('garden-exit', 'exit', 0, -16, text('To the cargo yard', 'Al patio de carga'))],
    enemies: [E('g1', 1, 0), E('g2', -2, -7), E('g3', 5, -7), E('g4', 1, -13)],
    civilians: [N('mina', -12, -4, 'Mina'), N('noel', -3, -14, 'Noel'), N('teo', 7, -15, 'Teo')],
    goals: [G('power', text('Turn on the bridge', 'Enciende el puente'), text('Walk to the glowing console. Use Interact once. No timer.', 'Acércate a la consola iluminada. Pulsa Interactuar una vez. No hay límite de tiempo.'), 'activated', 1, { ids: ['garden-power'] }), G('crew', text('Rescue the garden crew', 'Rescata a la tripulación del jardín'), text('Stop red robots. Walk to each green suit and use Rescue. Friends cannot be hurt by your shots.', 'Detén a los robots rojos. Acércate a cada traje verde y pulsa Rescatar. Tus disparos no dañan a los amigos.'), 'rescued', 3), G('leave', text('Meet ORI at the next airlock', 'Ve a la siguiente esclusa con ORI'), text('The crew is safe. Walk to the marked door and choose Leave when you are ready.', 'La tripulación está a salvo. Ve a la puerta marcada y elige Salir cuando estés listo.'), 'exit', 1)],
    outro: [line('sera', 'You found them! I’m still inside the observation ship. The cargo yard has the key to my airlock.', '¡Los encontraste! Sigo dentro de la nave observatorio. En el patio de carga está la llave de mi esclusa.'), line('ori', 'Three people safe. Zero sandwiches rescued. I’ll fix that later.', 'Tres personas a salvo. Cero sándwiches rescatados. Luego arreglo eso.')], reward: 35, unlock: 'scatter',
  },
  {
    id: 'cargo', name: text('A very important delivery', 'Una entrega muy importante'), location: text('Magnetic cargo yard', 'Patio de carga magnética'), theme: 'cargo', camera: 'third', spawn: { x: -14, z: 11 },
    intro: [line('ori', 'That little cargo robot has Sera’s airlock key. His name is Pip. His battery is... mostly optimism.', 'Ese pequeño robot de carga tiene la llave de Sera. Se llama Pip. Su batería funciona... casi solo con optimismo.'), line('sera', 'Bring a power cell to each charging pad. Then stay beside Pip while he carries the key to the exit.', 'Lleva una batería a cada cargador. Después acompaña a Pip mientras lleva la llave a la salida.')],
    areas: [A(-11, 9, 13, 12), A(0, 7, 14, 6), A(9, 0, 13, 20), A(-2, -10, 12, 9), A(6, -12, 6, 9)],
    obstacles: [O(-12, 5, 2, 3), O(-7, 11, 2, 2), O(7, 4, 2, 3), O(12, -3, 2, 4), O(-4, -10, 2, 2), O(5, -7, 2, 2)],
    props: [P('cell-a', 'cell', -15, 8, text('Power cell', 'Batería')), P('cell-b', 'cell', 12, 6, text('Power cell', 'Batería')), P('dock-a', 'socket', -8, 7, text('Charging pad A', 'Cargador A')), P('dock-b', 'socket', 8, -5, text('Charging pad B', 'Cargador B')), P('cargo-exit', 'exit', 1, -12, text('Observation ship', 'Nave observatorio'))],
    enemies: [E('c1', 2, 6), E('c2', 10, 1, 'charger'), E('c3', 8, -5), E('c4', 1, -10, 'heavy')], civilians: [],
    escort: { id: 'pip', x: -10, z: 10, path: [{ x: -8, z: 7 }, { x: 9, z: 7 }, { x: 9, z: 2 }, { x: 8, z: -9 }, { x: 1, z: -12 }], requires: ['dock-a', 'dock-b'] },
    goals: [G('charge', text('Charge Pip’s route', 'Carga la ruta de Pip'), text('Pick up a battery, carry it to an empty charging pad and interact again. Either pad accepts either battery.', 'Recoge una batería, llévala a un cargador vacío y vuelve a interactuar. Cualquiera de las dos sirve en cualquier cargador.'), 'delivered', 2), G('escort', text('Walk with Pip', 'Acompaña a Pip'), text('Pip moves while someone stays close. Protect him from red robots. If he stops, get closer.', 'Pip avanza si alguien está cerca. Protégelo de los robots rojos. Si se detiene, acércate.'), 'escorted', 1), G('leave', text('Board the observation ship', 'Entra a la nave observatorio'), text('Pip brought the key. Use the marked airlock.', 'Pip trajo la llave. Usa la esclusa marcada.'), 'exit', 1)],
    outro: [line('ori', 'Delivery complete! Pip would like a promotion to Very Important Robot.', '¡Entrega completa! Pip solicita un ascenso a Robot Muy Importante.'), line('sera', 'The door is open. I’m in the room at the far end. Follow my green rescue light.', 'La puerta está abierta. Estoy en la habitación del fondo. Sigue mi luz verde de rescate.')], reward: 45,
  },
  {
    id: 'boarding', name: text('We found you, Captain', 'Te encontramos, capitana'), location: text('Observation ship', 'Nave observatorio'), theme: 'interior', camera: 'first', spawn: { x: 0, z: 16 },
    intro: [line('ori', 'We’re inside the ship. Follow the gold lights to the numbered consoles. Sera is waiting in the back room.', 'Ya estamos dentro de la nave. Sigue las luces doradas hasta las consolas numeradas. Sera espera en la sala del fondo.'), line('sera', 'The safety door has three numbered consoles. Turn them on in order: one, two, three. The next one will glow.', 'La puerta de seguridad tiene tres consolas numeradas. Enciéndelas en orden: uno, dos, tres. La siguiente se iluminará.')],
    areas: [A(0, 12, 9, 12), A(0, 0, 5, 15), A(-6, 1, 10, 9), A(6, -5, 10, 9), A(0, -8, 5, 6), A(0, -14, 15, 11)],
    obstacles: [O(-3.5, 10, .7, 6, 'wall'), O(3.5, 11, .7, 5, 'wall'), O(-9, 2, 1.5, 2), O(9, -5, 1.5, 2), O(-4, -15, 2, 2), O(4, -12, 1.2, 3)],
    props: [P('sequence-1', 'sequence', -7, 0, text('Console 1', 'Consola 1'), { order: 1 }), P('sequence-2', 'sequence', 7, -4, text('Console 2', 'Consola 2'), { order: 2 }), P('sequence-3', 'sequence', 0, -9, text('Console 3', 'Consola 3'), { order: 3 }), P('boarding-exit', 'exit', 0, -17, text('To the greenhouse', 'Al invernadero'))],
    enemies: [E('b1', 0, 6), E('b2', -5, 0), E('b3', 5, -5, 'heavy'), E('b4', 2, -12), E('b5', -2, -14)], civilians: [N('sera', 0, -15, 'Sera')],
    goals: [G('unlock', text('Open Sera’s safety door', 'Abre la puerta de seguridad'), text('Find the lit console. Interact with 1, then 2, then 3. A wrong console only gives a hint.', 'Busca la consola iluminada. Interactúa con 1, luego 2 y luego 3. Si te equivocas, solo recibirás una pista.'), 'sequence', 3), G('rescue', text('Find Captain Sera', 'Encuentra a la capitana Sera'), text('Follow the green rescue light. Walk close to Sera and interact.', 'Sigue la luz verde de rescate. Acércate a Sera e interactúa.'), 'rescued', 1, { requires: 'sequence' }), G('leave', text('Leave together', 'Salgan juntos'), text('Sera is safe. Use the greenhouse airlock when you are ready.', 'Sera está a salvo. Usa la esclusa del invernadero cuando estés listo.'), 'exit', 1)],
    outro: [line('sera', 'You came! Thank you. There are still people in the greenhouse, and the escape ship needs repairs. I’m coming with you.', '¡Viniste! Gracias. Aún queda gente en el invernadero y la nave de escape necesita reparaciones. Voy contigo.'), line('ori', 'Captain recovered. Team upgraded. Hug protocol: definitely approved.', 'Capitana recuperada. Equipo mejorado. Protocolo de abrazo: totalmente aprobado.')], reward: 50, unlock: 'arc',
  },
  {
    id: 'greenhouse', name: text('Keep the garden growing', 'Que el jardín siga creciendo'), location: text('Living greenhouse', 'Invernadero vivo'), theme: 'garden', camera: 'third', spawn: { x: 0, z: 16 },
    intro: [line('sera', 'Luz looks after this garden. Broken pipes are flooding it. Rescue her, then seal the three leaks.', 'Luz cuida este jardín. Las tuberías rotas lo están inundando. Rescátala y repara las tres tuberías.'), line('ori', 'Stand near a leak and hold Repair. Let go whenever you need to dodge. Your work stays done.', 'Acércate a una fuga y mantén Reparar. Suelta cuando necesites esquivar. Lo que reparaste queda guardado.')],
    areas: [A(0, 10, 11, 16), A(-8, -1, 14, 14), A(8, -2, 14, 14), A(0, -2, 8, 6), A(0, -12, 18, 12)],
    obstacles: [O(-2, 7, 3, 3, 'planter'), O(-9, 1, 4, 3, 'planter'), O(-7, -4, 3, 3, 'planter'), O(8, 0, 3, 4, 'planter'), O(4, -11, 3, 3, 'planter'), O(-5, -14, 2, 2, 'planter')],
    props: [P('leak-a', 'leak', -12, -2, text('West pipe', 'Tubería oeste')), P('leak-b', 'leak', 11, -5, text('East pipe', 'Tubería este')), P('leak-c', 'leak', -1, -13, text('Main water pipe', 'Tubería principal')), P('seeds', 'cache', 5, -15, text('Saved seed bank', 'Banco de semillas')), P('greenhouse-exit', 'exit', 0, -16, text('Salvage dock', 'Muelle de rescate'))],
    enemies: [E('h1', -6, 1, 'charger'), E('h2', 7, 4, 'charger'), E('h3', 9, -8), E('h4', -4, -9), E('h5', 2, -14, 'heavy')], civilians: [N('luz', 3, 9, 'Luz')],
    hazards: [{ id: 'water-a', type: 'leak', x: -12, z: -2, radius: 2.5, linked: 'leak-a' }, { id: 'water-b', type: 'leak', x: 11, z: -5, radius: 2.5, linked: 'leak-b' }],
    goals: [G('gardener', text('Help Luz', 'Ayuda a Luz'), text('Luz is wearing green. Reach her before going deeper into the garden.', 'Luz lleva un traje verde. Acércate a ella antes de seguir por el jardín.'), 'rescued', 1), G('repair', text('Seal the three leaking pipes', 'Sella las tres tuberías'), text('Hold Repair close to each leak. The progress ring shows your work; there is no speed puzzle.', 'Mantén Reparar cerca de cada fuga. El anillo muestra tu avance; no hay que resolver un acertijo rápido.'), 'repaired', 3), G('leave', text('Choose where the garden goes', 'Elige el futuro del jardín'), text('The water is safe. Reach the dock to decide where to take the rescued plants.', 'El agua está controlada. Ve al muelle para decidir adónde llevar las plantas rescatadas.'), 'exit', 1)],
    decision: 'destination',
    outro: [line('sera', 'People and plants, all safe. Next we need navigation parts from the old salvage dock.', 'Personas y plantas, todos a salvo. Ahora necesitamos piezas de navegación del viejo muelle.'), line('ori', 'I have named the smallest plant Captain Leaf. Sera says that is not a real rank.', 'He llamado Capitán Hoja a la planta más pequeña. Sera dice que ese rango no existe.')], reward: 50,
  },
  {
    id: 'salvage', name: text('A storm of spare parts', 'Una tormenta de repuestos'), location: text('Asteroid salvage dock', 'Muelle entre asteroides'), theme: 'salvage', camera: 'third', spawn: { x: -13, z: 11 },
    intro: [line('ori', 'Meteor shower ahead. The orange circles show where rocks will land. Step out before the ring fills!', 'Se acerca una lluvia de meteoritos. Los círculos naranjas muestran dónde caerán. ¡Sal de ellos antes de que se llenen!'), line('sera', 'We need three navigation parts. Use the dock’s turret to clear the large rocks, then collect the parts on foot.', 'Necesitamos tres piezas de navegación. Usa la torreta del muelle para despejar las rocas grandes y luego recoge las piezas a pie.')],
    areas: [A(-10, 8, 13, 13), A(1, 8, 12, 5), A(10, 3, 12, 16), A(0, -7, 18, 12), A(-8, -13, 8, 9), A(9, -10, 8, 8)],
    obstacles: [O(-13, 6, 2, 2), O(-7, 10, 2, 2), O(11, 6, 3, 2), O(-1, -5, 2, 2), O(5, -10, 2, 2)],
    props: [P('dock-turret', 'turret', -8, 5, text('Meteor turret', 'Torreta antimeteoritos')), P('nav-a', 'cache', 12, -2, text('Navigation part', 'Pieza de navegación'), { quest: true }), P('nav-b', 'cache', -7, -14, text('Navigation part', 'Pieza de navegación'), { quest: true }), P('nav-c', 'cache', 10, -11, text('Navigation part', 'Pieza de navegación'), { quest: true }), P('salvage-exit', 'exit', 0, -9, text('Repair foundry', 'Taller de reparación'))],
    enemies: [E('rock1', -1, 4, 'rock'), E('rock2', 1, 1, 'rock'), E('rock3', -3, -1, 'rock'), E('s1', 11, 1), E('s2', 4, -6, 'charger'), E('s3', -8, -10), E('s4', 9, -9, 'heavy')], civilians: [], meteor: { every: 4.5, warning: 2.2 },
    goals: [G('turret', text('Clear the three large rocks', 'Despeja las tres rocas grandes'), text('Interact with the turret. Aim and fire. Interact again to leave it; your normal blaster also damages rocks.', 'Interactúa con la torreta. Apunta y dispara. Interactúa otra vez para salir; tu bláster también daña las rocas.'), 'defeated', 3, { ids: ['rock1', 'rock2', 'rock3'] }), G('parts', text('Collect navigation parts', 'Recoge las piezas de navegación'), text('Walk to the gold parts and interact. Watch the orange meteor warnings.', 'Ve a las piezas doradas e interactúa. Presta atención a los avisos naranjas de meteoritos.'), 'caches', 3, { ids: ['nav-a', 'nav-b', 'nav-c'] }), G('leave', text('Take the parts to the workshop', 'Lleva las piezas al taller'), text('All parts found. Use the marked door when you are ready.', 'Ya tienes todas las piezas. Usa la puerta marcada cuando estés listo.'), 'exit', 1)],
    outro: [line('sera', 'We have navigation again. The foundry can build our engine... if we calm down its giant repair robot.', 'Ya tenemos navegación. El taller puede construir nuestro motor... si calmamos a su enorme robot reparador.'), line('ori', 'He is very good at repairs. Unfortunately, he currently thinks we are dents.', 'Es muy bueno reparando. Por desgracia, ahora cree que somos abolladuras.')], reward: 60,
  },
  {
    id: 'foundry', name: text('The giant needs a hand', 'El gigante necesita ayuda'), location: text('Engine foundry', 'Taller de motores'), theme: 'reactor', camera: 'third', spawn: { x: 0, z: 16 },
    intro: [line('sera', 'That is Atlas, our repair robot. His shield is stuck on. Turn off the three marked generators, then disable his red core.', 'Ese es Atlas, nuestro robot reparador. Su escudo quedó encendido. Apaga los tres generadores marcados y luego desactiva su núcleo rojo.'), line('ori', 'When Atlas raises his arms, move out of the orange circle. We’re fixing him, not hurting a person.', 'Cuando Atlas levante los brazos, sal del círculo naranja. Estamos reparando un robot, no dañando a una persona.')],
    areas: [A(0, 10, 10, 15), A(0, -3, 26, 20), A(0, -15, 12, 8)],
    obstacles: [O(-4, 7, 1.3, 2), O(4, 7, 1.3, 2), O(-7, -1, 2, 3), O(7, -1, 2, 3), O(-6, -8, 2, 2), O(6, -8, 2, 2)],
    props: [P('gen-a', 'generator', -10, -4, text('West shield generator', 'Generador oeste')), P('gen-b', 'generator', 10, -4, text('East shield generator', 'Generador este')), P('gen-c', 'generator', 0, -11, text('Rear shield generator', 'Generador trasero')), P('foundry-exit', 'exit', 0, -17, text('Evacuation deck', 'Cubierta de evacuación'))],
    enemies: [E('f1', -4, 0), E('f2', 4, 0, 'charger'), E('f3', -9, -8), E('f4', 9, -8), E('atlas', 0, -5, 'boss', { shieldedBy: ['gen-a', 'gen-b', 'gen-c'], bossName: 'ATLAS' })], civilians: [],
    goals: [G('shield', text('Switch off Atlas’s shield', 'Apaga el escudo de Atlas'), text('Reach each glowing generator and hold Interact. Cover each other in two-player mode.', 'Acércate a cada generador iluminado y mantén Interactuar. En dos jugadores, cúbranse mutuamente.'), 'activated', 3, { ids: ['gen-a', 'gen-b', 'gen-c'] }), G('atlas', text('Disable Atlas’s red core', 'Desactiva el núcleo rojo de Atlas'), text('The shield is down. Shoot the red core and dodge the warning circles. Nova clears his small robots.', 'El escudo está apagado. Dispara al núcleo rojo y esquiva los círculos de aviso. Nova despeja los robots pequeños.'), 'defeated', 1, { ids: ['atlas'] }), G('leave', text('Bring the repaired engine', 'Lleva el motor reparado'), text('Atlas is helping again. Reach the next airlock to choose your team’s upgrade.', 'Atlas vuelve a ayudar. Ve a la siguiente esclusa para elegir la mejora del equipo.'), 'exit', 1)],
    decision: 'legacy',
    outro: [line('atlas', 'Repair complete. Sorry about the stomping. I made you an engine. And a tiny metal duck.', 'Reparación completa. Perdón por los pisotones. Les hice un motor. Y un patito de metal.'), line('sera', 'Thank you, Atlas. Everyone is gathering at the evacuation deck. Let’s bring them aboard.', 'Gracias, Atlas. Todos se están reuniendo en la cubierta de evacuación. Vamos a llevarlos a bordo.')], reward: 75,
  },
  {
    id: 'evacuation', name: text('Nobody stays behind', 'Nadie se queda atrás'), location: text('Evacuation promenade', 'Paseo de evacuación'), theme: 'evacuation', camera: 'third', spawn: { x: -12, z: 12 },
    intro: [line('sera', 'This is everyone you rescued. Stay with the shuttle cart while it brings them to the escape ship.', 'Aquí están las personas que rescataste. Acompaña al transporte mientras las lleva a la nave de escape.'), line('ori', 'Robots are blocking the route. I saved a Nova charge for you. Use it when several robots surround the cart!', 'Hay robots bloqueando el camino. Guardé una carga Nova para ti. ¡Úsala cuando varios rodeen el transporte!')],
    areas: [A(-10, 10, 12, 12), A(0, 8, 13, 6), A(10, 1, 12, 20), A(0, -8, 15, 6), A(-9, -13, 12, 12)],
    obstacles: [O(-13, 8, 2, 2, 'planter'), O(-7, 12, 2, 2), O(11, 5, 2, 2), O(6, -2, 1.7, 3), O(-11, -14, 2, 2, 'planter')],
    props: [P('evac-door', 'terminal', 10, -5, text('Open the safety gate', 'Abre la puerta de seguridad')), P('evac-exit', 'exit', -9, -17, text('Escape ship', 'Nave de escape'))],
    escort: { id: 'shuttle', x: -10, z: 9, path: [{ x: -4, z: 8 }, { x: 9, z: 8 }, { x: 10, z: 0 }, { x: 10, z: -7 }, { x: -9, z: -8 }, { x: -9, z: -16 }], requires: [], stopAt: { index: 3, terminal: 'evac-door' } },
    enemies: [E('ev1', 3, 8, 'charger'), E('ev2', 10, 2), E('ev3', 13, -2, 'heavy'), E('ev4', 6, -6), E('ev5', 0, -8, 'charger'), E('ev6', -7, -11), E('ev7', -12, -12, 'heavy')], civilians: [], startNova: 1,
    goals: [G('escort', text('Protect the crew’s transport', 'Protege el transporte de la tripulación'), text('Stay nearby so it moves. Open the marked gate on the way. If it is damaged, hold Repair beside it.', 'Quédate cerca para que avance. Abre la puerta marcada en el camino. Si recibe daño, mantén Reparar a su lado.'), 'escorted', 1), G('leave', text('All aboard', 'Todos a bordo'), text('The crew has arrived. Use the airlock and choose who rides beside you on the way home.', 'La tripulación llegó. Usa la esclusa y elige quién viajará a tu lado al volver a casa.'), 'exit', 1)],
    decision: 'companion',
    outro: [line('sera', 'Everyone is aboard. The ship is almost ready. One last safety machine is blocking our launch.', 'Todos están a bordo. La nave está casi lista. Una última máquina de seguridad está bloqueando el despegue.'), line('ori', 'We have people, plants, Pip and a metal duck. This is officially my favourite crew.', 'Tenemos personas, plantas, a Pip y un patito de metal. Oficialmente, esta es mi tripulación favorita.')], reward: 60,
  },
  {
    id: 'homebound', name: text('Let’s go home', 'Volvamos a casa'), location: text('Launch cradle', 'Plataforma de despegue'), theme: 'finale', camera: 'third', spawn: { x: 0, z: 17 },
    intro: [line('sera', 'The launch guardian has three power locks. Bring a battery to each socket. Then we can reset its core and take off.', 'El guardián del despegue tiene tres bloqueos de energía. Lleva una batería a cada conexión. Después podremos reiniciar su núcleo y despegar.'), line('ori', 'The guardian will call small robots. Build your Nova by landing shots, then clear the crowd. I’m with you to the end.', 'El guardián llamará robots pequeños. Carga Nova acertando disparos y úsala para despejar el grupo. Estoy contigo hasta el final.')],
    areas: [A(0, 12, 12, 14), A(0, -1, 28, 22), A(0, -15, 15, 10)],
    obstacles: [O(-4, 10, 2, 2), O(4, 10, 2, 2), O(-7, -1, 2, 3), O(7, -1, 2, 3), O(-8, -9, 2, 2), O(8, -9, 2, 2)],
    props: [P('final-cell-a', 'cell', -3, 14, text('Engine battery', 'Batería del motor')), P('final-cell-b', 'cell', -11, -5, text('Engine battery', 'Batería del motor')), P('final-cell-c', 'cell', 11, -5, text('Engine battery', 'Batería del motor')), P('lock-a', 'socket', -10, 2, text('Port power lock', 'Bloqueo de babor')), P('lock-b', 'socket', 10, 2, text('Starboard power lock', 'Bloqueo de estribor')), P('lock-c', 'socket', 0, -12, text('Launch power lock', 'Bloqueo de despegue')), P('final-exit', 'exit', 0, -17, text('Launch the rescue ship', 'Despega con la nave de rescate'))],
    enemies: [E('f8a', -4, 3, 'charger'), E('f8b', 4, 3), E('f8c', -10, -3), E('f8d', 10, -3, 'heavy'), E('guardian', 0, -6, 'boss', { shieldedBy: ['lock-a', 'lock-b', 'lock-c'], bossName: 'GUARDIAN', final: true })], civilians: [], startNova: 1,
    goals: [G('locks', text('Power the three launch locks', 'Carga los tres bloqueos'), text('Carry one battery at a time to an empty socket. You can still shoot while carrying. Your teammate can cover you.', 'Lleva una batería por vez a una conexión vacía. Puedes disparar mientras la llevas. Tu compañero puede cubrirte.'), 'delivered', 3), G('guardian', text('Reset the launch guardian', 'Reinicia al guardián del despegue'), text('Its shield is gone. Shoot its red core. Dodge orange warnings; use Nova against the summoned robots.', 'Su escudo está apagado. Dispara al núcleo rojo. Esquiva los avisos naranjas; usa Nova contra los robots que aparezcan.'), 'defeated', 1, { ids: ['guardian'] }), G('home', text('Bring everyone home', 'Lleva a todos a casa'), text('The launch is safe. Walk to your ship and choose Launch. This last step is yours.', 'El despegue es seguro. Ve a tu nave y elige Despegar. Este último paso es tuyo.'), 'exit', 1)],
    outro: [line('sera', 'We made it. You brought every one of us home. That is what a rescue captain does.', 'Lo logramos. Nos trajiste a todos a casa. Eso es lo que hace una verdadera capitana o un verdadero capitán de rescate.'), line('ori', 'Course set for home. Crew safe. Friendship level: impossible to measure.', 'Rumbo a casa. Tripulación a salvo. Nivel de amistad: imposible de medir.')], reward: 100,
  },
];

expandFrontier(CHAPTERS);

for (const chapter of CHAPTERS) for (const phase of ['intro', 'outro']) chapter[phase].forEach((entry, index) => {
  entry.id = `${chapter.id}.${phase}.${index}`;
  for (const [locale, chapters] of Object.entries(DIALOGUE_LOCALIZATIONS)) entry.text[locale] = chapters[chapter.id]?.[phase]?.[index];
});
reviseFrontierStory(CHAPTERS);
addCrewJourneys(CHAPTERS);
connectVoyagePrologue(CHAPTERS);
CHAPTERS.push(...createVoyageChapters());

export const DECISIONS = {
  starRoute: STAR_ROUTE_DECISION,
  destination: { question: text('Where should the rescued garden grow?', '¿Dónde debería crecer el jardín rescatado?'), options: [
    { id: 'home', label: text('At our home station', 'En nuestra estación'), detail: text('A garden everyone can visit. Your suit gains 15 health.', 'Un jardín que todos puedan visitar. Tu traje gana 15 de salud.') },
    { id: 'planet', label: text('On a sunny planet', 'En un planeta soleado', 'Em um planeta ensolarado', 'Sur une planète ensoleillée', 'Auf einem sonnigen Planeten', 'Su un pianeta soleggiato'), detail: text('A fresh start under real sunshine. Clearing a patrol restores 15 team health.', 'Un nuevo comienzo bajo el sol. Detener una patrulla recupera 15 de salud para el equipo.') },
    { id: 'ship', label: text('Aboard our ship', 'A bordo de nuestra nave'), detail: text('Take the garden on more adventures. Gain a Nova charge.', 'El jardín nos acompañará en más aventuras. Ganas una carga Nova.') },
  ] },
  legacy: { question: text('What should Atlas build for your team?', '¿Qué debería construir Atlas para el equipo?'), options: [
    { id: 'shield', label: text('A rescue shield', 'Un escudo de rescate'), detail: text('Take less damage and repair the transport faster.', 'Recibes menos daño y reparas el transporte más rápido.') },
    { id: 'engine', label: text('An explorer engine', 'Un motor explorador'), detail: text('Faster movement and a quicker dodge recharge.', 'Movimiento más rápido y esquiva lista antes.') },
  ] },
  companion: { question: text('Who gets the seat beside you?', '¿Quién se sienta a tu lado?'), options: [
    { id: 'pip', label: text('Pip, our cargo hero', 'Pip, nuestro héroe de carga'), detail: text('Pip brings an extra Nova charge and 35% charge energy for the final rescue.', 'Pip trae una Nova adicional y un 35% de energía de carga para el rescate final.') },
    { id: 'ori', label: text('ORI, our faithful guide', 'ORI, nuestra fiel guía'), detail: text('ORI prepares an extra first-aid charge.', 'ORI prepara una carga extra de primeros auxilios.') },
  ] },
};

export function endingFor(choices = {}) {
  const destination = ['home', 'planet', 'ship'].includes(choices.destination) ? choices.destination : 'home';
  const legacy = choices.legacy === 'engine' ? 'engine' : 'shield';
  const companion = choices.companion === 'ori' ? 'ori' : 'pip';
  const place = {
    home: text('Aurora welcomes your rescued garden at the home station. Every flower carries the name of someone you saved.', 'Aurora recibe el jardín rescatado en la estación. Cada flor lleva el nombre de alguien que salvaste.', 'Aurora recebe o jardim resgatado na estação. Cada flor leva o nome de alguém que você salvou.', 'Aurora accueille votre jardin sauvé à la station. Chaque fleur porte le nom d’une personne sauvée.', 'Aurora nimmt euren geretteten Garten in der Heimatstation auf. Jede Blume trägt den Namen einer geretteten Person.', 'Aurora accoglie il giardino salvato nella stazione. Ogni fiore porta il nome di qualcuno che hai salvato.'),
    planet: text('After the welcome at Aurora, the crew plants your garden on a nearby sunny planet. Sera invites everyone to the first picnic.', 'Después de la bienvenida en Aurora, la tripulación planta tu jardín en un planeta soleado cercano. Sera invita a todos al primer picnic.', 'Após a recepção em Aurora, a tripulação planta seu jardim num planeta ensolarado próximo. Sera convida todos para o primeiro piquenique.', 'Après l’accueil à Aurora, l’équipage plante votre jardin sur une planète ensoleillée voisine. Sera invite tout le monde au premier pique-nique.', 'Nach dem Empfang in Aurora pflanzt die Crew euren Garten auf einem nahen sonnigen Planeten. Sera lädt alle zum ersten Picknick ein.', 'Dopo il benvenuto ad Aurora, l’equipaggio pianta il tuo giardino su un pianeta vicino e soleggiato. Sera invita tutti al primo picnic.'),
    ship: text('At Aurora, your Noctiluca becomes a travelling garden. Wherever the crew goes next, a little piece of home goes too.', 'En Aurora, tu Noctiluca se convierte en un jardín viajero. Vayan donde vayan, llevarán un pedacito de casa.', 'Em Aurora, sua Noctiluca vira um jardim viajante. Aonde a tripulação for, levará um pedacinho de casa.', 'À Aurora, votre Noctiluca devient un jardin voyageur. Où que l’équipage aille, un petit bout de chez vous l’accompagnera.', 'In Aurora wird eure Noctiluca zum reisenden Garten. Wohin die Crew auch fliegt, ein Stück Heimat reist mit.', 'Ad Aurora, la tua Noctiluca diventa un giardino viaggiante. Ovunque vada l’equipaggio, porterà con sé un pezzetto di casa.'),
  }[destination];
  const future = legacy === 'engine' ? text('Atlas’s new engine is ready for your next adventure.', 'El nuevo motor de Atlas está listo para la próxima aventura.') : text('Atlas’s rescue shield will keep the next stranded crew safe.', 'El escudo de Atlas protegerá a la próxima tripulación que necesite ayuda.');
  const friend = companion === 'pip' ? text('Pip sits beside you, proudly holding his tiny metal duck. ORI asks whether the duck also needs a seat belt.', 'Pip se sienta a tu lado con su patito de metal. ORI pregunta si el pato también necesita cinturón.') : text('ORI settles into the seat beside you. “Home is a place,” she says, “but it is also a team.” Pip happily agrees.', 'ORI se acomoda a tu lado. «Casa es un lugar», dice, «pero también es un equipo». Pip está de acuerdo.');
  return { id: `${destination}-${legacy}-${companion}`, title: text('Everyone made it home', 'Todos volvieron a casa'), paragraphs: [place, future, friend] };
}
