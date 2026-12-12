import { localizedText as t } from './localization.js';
import { bridgeTopics } from './bridge-home.js';

export const BRIDGE_COPY = {
  command:t('Captain’s console','Consola del capitán','Console do capitão','Console du capitaine','Kapitänskonsole','Console del capitano'),
  purpose:t('Give an order, read the reply, then decide your next move.','Da una orden, lee la respuesta y decide el próximo paso.','Dê uma ordem, leia a resposta e decida o próximo passo.','Donnez un ordre, lisez la réponse, puis décidez de la suite.','Gib einen Befehl, lies die Antwort und entscheide den nächsten Schritt.','Dai un ordine, leggi la risposta e decidi il prossimo passo.'),
  stations:t('Coordinate the ship','Coordinar la nave','Coordenar a nave','Coordonner le vaisseau','Schiff koordinieren','Coordina la nave'),
  navigate:t('Take the helm · explore nearby space','Tomar el timón · explorar el espacio cercano','Assumir o leme · explorar o espaço próximo','Prendre la barre · explorer les environs','Steuer übernehmen · Umgebung erkunden','Prendi il timone · esplora i dintorni'),
  navigationHelp:t('Optional free flight with auxiliary engines. Fly to any of three beacons. Return whenever you want; this does not skip the story.','Vuelo libre opcional con motores auxiliares. Ve a cualquiera de las tres balizas. Vuelve cuando quieras; no adelanta la historia.','Voo livre opcional com motores auxiliares. Visite qualquer um dos três sinais. Volte quando quiser; a história não avança.','Vol libre facultatif avec les moteurs auxiliaires. Visitez trois balises dans l’ordre voulu. Revenez à tout moment, sans avancer l’histoire.','Optionaler Freiflug mit Hilfstriebwerken. Besuche drei Bojen in beliebiger Reihenfolge. Kehre jederzeit zurück, ohne die Geschichte zu überspringen.','Volo libero facoltativo con motori ausiliari. Visita tre fari nell’ordine che vuoi. Torna quando vuoi, senza saltare la storia.'),
  walk:t('Get up · explore the bridge','Levantarme · recorrer el puente','Levantar · explorar a ponte','Se lever · explorer la passerelle','Aufstehen · Brücke erkunden','Alzati · esplora la plancia'),
  crew:t('Crew · conversations','Tripulación · conversaciones','Tripulação · conversas','Équipage · conversations','Besatzung · Gespräche','Equipaggio · conversazioni'),
  call:t('Choose whom to call. These are conversations, not ship commands.','Elige con quién hablar. Son conversaciones, no órdenes a la nave.','Escolha com quem falar. São conversas, não comandos da nave.','Choisissez qui appeler. Ce sont des conversations, pas des commandes du vaisseau.','Wähle deinen Gesprächspartner. Das sind Gespräche, keine Schiffsbefehle.','Scegli con chi parlare. Sono conversazioni, non comandi della nave.'),
  questions:t('What would you like to ask?','¿Qué quieres preguntar?','O que deseja perguntar?','Que souhaitez-vous demander ?','Was möchtest du fragen?','Cosa vuoi chiedere?'),
  askNext:t('Ask another question','Hacer otra pregunta','Fazer outra pergunta','Poser une autre question','Andere Frage stellen','Fai un’altra domanda'),
  closeChat:t('End conversation','Terminar conversación','Encerrar conversa','Terminer la conversation','Gespräch beenden','Termina conversazione'),
  library:t('ORI library · read only','Biblioteca ORI · solo consulta','Biblioteca ORI · só consulta','Bibliothèque ORI · consultation','ORI-Bibliothek · Nachschlagen','Biblioteca ORI · consultazione'),
  return:t('Return to the captain’s console','Volver a la consola del capitán','Voltar ao console do capitão','Revenir à la console du capitaine','Zur Kapitänskonsole zurück','Torna alla console del capitano'),
  flight:t('Free flight · no combat','Vuelo libre · sin combate','Voo livre · sem combate','Vol libre · sans combat','Freiflug · ohne Kampf','Volo libero · senza combattimenti'),
  teamHelm:t('Player 1 flies; player 2 holds Interact to scan.','Jugador 1 pilota; jugador 2 mantiene Interactuar para escanear.','Jogador 1 pilota; jogador 2 segura Interagir para escanear.','Joueur 1 pilote ; joueur 2 maintient Interagir pour scanner.','Spieler 1 fliegt; Spieler 2 hält Interagieren zum Scannen.','Giocatore 1 pilota; giocatore 2 tiene Interagisci per scansionare.'),
  steering:t('Move with your movement keys or the stick. Choose any beacon; the golden lights show the way.','Muévete con tus teclas de movimiento o la palanca. Elige una baliza; las luces doradas señalan el camino.','Mova com as teclas ou a alavanca. Escolha um sinal; as luzes douradas mostram o caminho.','Bougez avec les touches ou le joystick. Choisissez une balise ; les lumières dorées montrent le chemin.','Bewege dich mit Tasten oder Stick. Wähle eine Boje; goldene Lichter zeigen den Weg.','Muoviti con i tasti o la leva. Scegli un faro; le luci dorate indicano il percorso.'),
  course:t('Set a destination','Marcar destino','Marcar destino','Choisir une destination','Ziel markieren','Segna una destinazione'),
  scan:t('Hold Interact beside a beacon to scan it.','Mantén Interactuar junto a una baliza para escanearla.','Segure Interagir perto de um sinal para escanear.','Maintenez Interagir près d’une balise pour la scanner.','Halte Interagieren neben einer Boje zum Scannen.','Tieni Interagisci vicino a un faro per scansionarlo.'),
  approachScan:t('Approach the gold scan ring.','Acércate al anillo dorado de escaneo.','Aproxime-se do anel dourado de escaneamento.','Approchez de l’anneau doré de scan.','Fliege zum goldenen Scanring.','Avvicinati all’anello dorato di scansione.'),
  holdScan:t('Stop and hold Interact','Detente y mantén Interactuar','Pare e segure Interagir','Arrêtez-vous et maintenez Interagir','Anhalten und Interagieren halten','Fermati e tieni premuto Interagisci'),
  scanButton:t('Hold to scan','Mantén para escanear','Segure para escanear','Maintenir pour scanner','Halten zum Scannen','Tieni per scansionare'),
  scanDone:t('Scanned · choose another beacon','Escaneada · elige otra baliza','Escaneado · escolha outro sinal','Scannée · choisissez une autre balise','Gescannt · wähle eine andere Boje','Scansionato · scegli un altro faro'),
  found:t('Scan complete. Choose another destination or return to the bridge.','Escaneo completo. Elige otro destino o vuelve al puente.','Escaneamento concluído. Escolha outro destino ou volte à ponte.','Scan terminé. Choisissez une autre destination ou revenez à la passerelle.','Scan fertig. Wähle ein anderes Ziel oder kehre zur Brücke zurück.','Scansione completata. Scegli un’altra meta o torna alla plancia.'),
  explored:t('Local survey complete. All three routes are safe.','Reconocimiento completado. Las tres rutas son seguras.','Reconhecimento concluído. As três rotas são seguras.','Reconnaissance terminée. Les trois routes sont sûres.','Erkundung fertig. Alle drei Routen sind sicher.','Ricognizione completata. Le tre rotte sono sicure.'),
  ready:t('Ready for your order','Lista para tu orden','Pronto para sua ordem','Prêt à recevoir l’ordre','Bereit für deinen Befehl','Pronto al tuo ordine'),
  seat:t('Approach the captain’s chair to give orders or take the helm.','Acércate a la silla de capitán para dar órdenes o tomar el timón.','Aproxime-se da cadeira para dar ordens ou assumir o leme.','Approchez du fauteuil pour donner des ordres ou prendre la barre.','Gehe zum Kapitänssitz, um Befehle zu geben oder zu steuern.','Avvicinati alla poltrona per dare ordini o prendere il timone.'),
  waitHelm:t('First request the sensor scan and contact the base.','Primero pide el escaneo y contacta a la base.','Primeiro peça o escaneamento e contate a base.','Demandez d’abord le scan et contactez la base.','Fordere zuerst einen Scan an und rufe die Basis.','Prima richiedi la scansione e contatta la base.'),
  completed:t('Order completed','Orden cumplida','Ordem cumprida','Ordre exécuté','Befehl ausgeführt','Ordine eseguito'),
};

export const STATION_ORDERS = {
  sensors:t('ORI · scan the ship','ORI · escanear la nave','ORI · escanear a nave','ORI · scanner le vaisseau','ORI · Schiff scannen','ORI · scansiona la nave'),
  comms:t('Sera · contact the base','Sera · contactar a la base','Sera · contatar a base','Sera · contacter la base','Sera · Basis rufen','Sera · contatta la base'),
  helm:t('Rui · prepare our story route','Rui · preparar la ruta de la misión','Rui · preparar a rota da missão','Rui · préparer la route de mission','Rui · Missionskurs vorbereiten','Rui · prepara la rotta della missione'),
};
const now = t('What happens next?','¿Qué sigue ahora?','O que vem agora?','Quelle est la suite ?','Was kommt als Nächstes?','Cosa succede adesso?');
const role = t('What is your job on the ship?','¿Cuál es tu trabajo en la nave?','Qual é seu trabalho na nave?','Quel est votre rôle à bord ?','Was ist deine Aufgabe an Bord?','Qual è il tuo lavoro a bordo?');
const reassurance = t('Are we doing all right?','¿Lo estamos haciendo bien?','Estamos indo bem?','Est-ce qu’on s’en sort bien ?','Machen wir das gut?','Stiamo andando bene?');
const roles = {
  sera:t('I am Captain Sera. I look after the crew and handle communications. You lead this rescue; ask me for a situation report whenever you need one.','Soy la capitana Sera. Cuido al equipo y me ocupo de las comunicaciones. Tú diriges este rescate; pídeme un informe cuando lo necesites.','Sou a capitã Sera. Cuido da equipe e das comunicações. Você lidera o resgate; peça um relatório quando precisar.','Je suis la capitaine Sera. Je veille sur l’équipage et les communications. Vous dirigez ce sauvetage ; demandez-moi un bilan à tout moment.','Ich bin Kapitänin Sera. Ich kümmere mich um Crew und Funk. Du leitest diese Rettung; frag mich jederzeit nach einem Lagebericht.','Sono la capitana Sera. Mi occupo dell’equipaggio e delle comunicazioni. Tu guidi il salvataggio; chiedimi un rapporto quando vuoi.'),
  ori:t('I am ORI, the ship’s AI. I scan systems and explain what we discover. This call is for talking; the ORI library stores facts, and the captain’s console sends orders.','Soy ORI, la inteligencia artificial de la nave. Escaneo los sistemas y explico lo que descubrimos. Aquí conversamos; mi biblioteca guarda información y la consola del capitán envía órdenes.','Sou ORI, a IA da nave. Escaneio sistemas e explico descobertas. Aqui conversamos; minha biblioteca guarda informações e o console envia ordens.','Je suis ORI, l’IA du vaisseau. Je scanne les systèmes et explique nos découvertes. Ici, on discute ; la bibliothèque informe et la console envoie les ordres.','Ich bin ORI, die Schiffs-KI. Ich scanne Systeme und erkläre Entdeckungen. Hier reden wir; die Bibliothek liefert Wissen, die Konsole erteilt Befehle.','Sono ORI, l’IA della nave. Scansiono i sistemi e spiego le scoperte. Qui parliamo; la biblioteca informa e la console invia ordini.'),
  rui:t('I am Rui, your navigator. I mark safe routes. From the captain’s console you can ask me to prepare the next mission, or take the helm yourself for a local flight.','Soy Rui, tu navegante. Marco rutas seguras. Desde la consola puedes pedirme que prepare la próxima misión o tomar tú el timón para un vuelo cercano.','Sou Rui, seu navegador. Marco rotas seguras. No console você pode pedir a próxima rota ou pilotar por perto.','Je suis Rui, votre navigateur. Je trace les routes sûres. À la console, demandez la prochaine route ou prenez la barre pour un vol local.','Ich bin Rui, dein Navigator. Ich markiere sichere Routen. An der Konsole kannst du den nächsten Kurs vorbereiten lassen oder selbst in der Nähe fliegen.','Sono Rui, il navigatore. Segno rotte sicure. Alla console puoi chiedermi la prossima rotta o pilotare tu nei dintorni.'),
  pip:t('I am Pip, the little service robot. I help move supplies and keep our team smiling. My most important cargo is everyone’s snacks.','Soy Pip, el pequeño robot de servicio. Ayudo a llevar provisiones y a animar al equipo. Mi carga más importante son las meriendas de todos.','Sou Pip, o robô de serviço. Levo suprimentos e animo a equipe. Minha carga mais importante são os lanches!','Je suis Pip, le petit robot de service. Je transporte les provisions et remonte le moral. Ma cargaison la plus précieuse : les goûters !','Ich bin Pip, der kleine Serviceroboter. Ich transportiere Vorräte und mache der Crew Mut. Meine wichtigste Fracht: die Pausenbrote!','Sono Pip, il robot di servizio. Porto le scorte e tengo allegra la squadra. Il carico più importante? Le merende!'),
};
const encouragement = {
  sera:t('Yes. You bring people home instead of leaving them behind. Take a breath; the next step can wait until you are ready.','Sí. Estás trayendo a la gente a casa sin dejar a nadie atrás. Respira; el próximo paso puede esperar hasta que estés listo.','Sim. Você leva todos para casa sem abandonar ninguém. Respire; o próximo passo pode esperar.','Oui. Vous ramenez les gens sans abandonner personne. Respirez ; la suite attendra que vous soyez prêt.','Ja. Du bringst Menschen heim und lässt niemanden zurück. Atme durch; der nächste Schritt kann warten.','Sì. Riporti tutti a casa senza lasciare indietro nessuno. Respira; il prossimo passo può aspettare.'),
  ori:t('Yes. Asking a question is a good decision, not a mistake. I keep your current objective marked, and we only leave when you choose to.','Sí. Preguntar es una buena decisión, no un error. Mantengo marcado el objetivo actual y solo nos vamos cuando tú lo decides.','Sim. Perguntar é uma boa decisão, não um erro. Marco o objetivo atual; só partimos quando você decidir.','Oui. Poser une question est une bonne décision. Je garde l’objectif indiqué ; nous partons quand vous le décidez.','Ja. Fragen ist eine gute Entscheidung, kein Fehler. Ich markiere das aktuelle Ziel; wir brechen auf, wenn du es willst.','Sì. Fare domande è una buona scelta. Tengo segnato l’obiettivo; partiamo quando decidi tu.'),
  rui:t('Absolutely. No race on this bridge. Try the nearby beacons to get comfortable with steering; you can return without losing the mission.','Claro. Aquí no hay una carrera. Prueba las balizas cercanas para acostumbrarte al timón; puedes volver sin perder la misión.','Claro. Aqui não é uma corrida. Pratique nas balizas próximas; pode voltar sem perder a missão.','Bien sûr. Aucune course ici. Essayez les balises proches pour apprendre à piloter ; revenez sans perdre la mission.','Natürlich. Hier ist kein Rennen. Übe an den nahen Bojen; du kannst zurück, ohne die Mission zu verlieren.','Certo. Qui non è una gara. Prova i fari vicini per imparare a pilotare; puoi tornare senza perdere la missione.'),
  pip:t('My worry meter says: time for a snack. My friendship meter says: completely full. I think that means we are a good team!','Mi medidor de preocupación dice: hora de merendar. Mi medidor de amistad dice: completamente lleno. ¡Creo que somos un buen equipo!','Meu medidor de preocupação diz: hora do lanche. O de amizade está cheio. Acho que somos uma boa equipe!','Mon indicateur d’inquiétude dit : goûter ! Celui d’amitié est plein. On forme une bonne équipe !','Mein Sorgenmesser sagt: Zeit für einen Snack. Mein Freundschaftsmesser ist voll. Wir sind ein gutes Team!','Il mio misuratore di preoccupazione dice: merenda! Quello di amicizia è pieno. Siamo una bella squadra!'),
};
export const BRIDGE_CREW = ['sera','ori','rui','pip'];
export function crewDialogue(person, chapter, nextChapter, currentInstructions = null) {
  const key = BRIDGE_CREW.includes(person) ? person : 'sera';
  const report = bridgeTopics(chapter).find(topic => topic.speaker.toLowerCase() === key)?.text;
  return [
    // Keep mission guidance separate from the morale conversation.
    {id:'next',question:now,text:currentInstructions || nextChapter?.goals?.[0]?.help || report || encouragement[key]},
    {id:'role',question:role,text:roles[key]},
    {id:'morale',question:reassurance,text:encouragement[key]},
  ];
}
// Virtual contacts are not checkpoint props: old saves retain identical IDs.
export function bridgeContacts(level) {
  if (!level?.bridge) return [];
  return [{id:'bridge-sera',kind:'crew',speaker:'sera',name:'Sera',x:8,z:-1.4},{id:'bridge-rui',kind:'crew',speaker:'rui',name:'Rui',x:-2.8,z:-7}];
}
export const CRUISE_BEACONS = [
  {id:'nearby-blue',x:-28,z:-12,label:t('Blue cloud','Nube azul','Nuvem azul','Nuage bleu','Blaue Wolke','Nube blu')},
  {id:'nearby-gold',x:26,z:8,label:t('Golden ring','Anillo dorado','Anel dourado','Anneau doré','Goldener Ring','Anello dorato')},
  {id:'nearby-signal',x:5,z:-35,label:t('Quiet signal','Señal tranquila','Sinal tranquilo','Signal calme','Ruhiges Signal','Segnale tranquillo')},
];
export function createBridgeCruise(level) {
  return {...level,id:level.id+'-local-flight',bridge:false,flight:true,noCombat:true,camera:'third',theme:'space',spawn:{x:0,z:28},areas:[{x:0,z:0,w:110,d:110}],obstacles:[],civilians:[],enemies:[],reward:0,
    props:[...CRUISE_BEACONS.map(b=>({...b,type:'beacon'})),{id:'bridge-return',type:'exit',x:0,z:28,label:BRIDGE_COPY.return}],
    goals:[{id:'survey',label:BRIDGE_COPY.flight,help:BRIDGE_COPY.scan,metric:'activated',target:3,ids:CRUISE_BEACONS.map(b=>b.id)},{id:'return',label:BRIDGE_COPY.return,help:BRIDGE_COPY.explored,metric:'exit',target:1}],
  };
}
export function resumeBridgeCruise(game) {
  // Docking finishes only this optional sortie, never the campaign. A later
  // departure remains playable while keeping the already scanned beacons.
  if(game.state.phase!=='complete')return;
  game.state.phase='playing';game.state.exit=0;game.state.goalIndex=game.level.goals.length-1;
  const dock=game.state.props.find(p=>p.type==='exit');if(dock)dock.active=false;
}
