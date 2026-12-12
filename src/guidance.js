// One source of truth for the help shown in the HUD, pause and mission briefing.
// These are UI instructions, not new voiced story lines.
export const GUIDANCE_COPY = {
  dodgeHelp: {
    en: 'Tap Dodge for a short dash in your movement direction, or forward if standing still. The button counts down until it is ready again.',
    es: 'Toca Esquivar para dar un salto corto en la dirección en que te mueves, o hacia delante si estás quieto. El botón cuenta cuánto falta para volver a usarlo.',
    pt: 'Toque em Desviar para avançar na direção do movimento, ou para a frente se estiver parado. O botão mostra quanto falta para usar de novo.',
    fr: 'Touche Esquiver pour une courte ruée dans ta direction, ou vers l’avant à l’arrêt. Le bouton indique le temps avant la prochaine esquive.',
    de: 'Tippe auf Ausweichen für einen kurzen Schub in Bewegungsrichtung, im Stand nach vorne. Die Taste zeigt die Zeit bis zur nächsten Nutzung.',
    it: 'Tocca Schiva per un breve scatto nella direzione in cui ti muovi, o in avanti da fermo. Il pulsante indica quando puoi usarlo di nuovo.',
  },
  escortWaitingTitle: {
    en: 'The transport is waiting for you', es: 'El transporte te espera',
    pt: 'O transporte espera por você', fr: 'Le transport t’attend',
    de: 'Der Transport wartet auf dich', it: 'Il trasporto ti aspetta',
  },
  escortWaiting: {
    en: 'You are too far from the transport. Follow the gold route back to it, then walk beside it. In two-player mode, either teammate can keep it moving.',
    es: 'Estás demasiado lejos del transporte. Sigue la ruta dorada para volver a su lado y acompáñalo. En dos jugadores, cualquiera de los dos puede hacerlo avanzar.',
    pt: 'Você está longe demais do transporte. Siga a rota dourada para voltar e caminhe ao lado dele. Com dois jogadores, qualquer um pode fazê-lo avançar.',
    fr: 'Tu es trop loin du transport. Suis le chemin doré pour le rejoindre, puis marche à côté. À deux joueurs, l’un ou l’autre peut le faire avancer.',
    de: 'Du bist zu weit vom Transport entfernt. Folge dem goldenen Weg zurück und geh neben ihm her. Bei zwei Spielern kann jeder von euch ihn begleiten.',
    it: 'Sei troppo lontano dal trasporto. Segui il percorso dorato per tornare e cammina al suo fianco. In due giocatori, basta uno dei due per farlo avanzare.',
  },
  openEscortGate: {
    en: 'The transport is waiting at the safety gate. Walk to the glowing gate console and use Interact once. Then return beside the transport to continue.',
    es: 'El transporte espera en la puerta de seguridad. Acércate a la consola iluminada de la puerta y pulsa Interactuar una vez. Después vuelve junto al transporte para continuar.',
    pt: 'O transporte está esperando no portão de segurança. Vá até o console iluminado do portão e use Interagir uma vez. Depois, volte para perto do transporte para continuar.',
    fr: 'Le transport attend à la porte de sécurité. Va à la console lumineuse de la porte et utilise Interagir une fois. Puis reviens près du transport pour continuer.',
    de: 'Der Transport wartet am Sicherheitstor. Geh zur leuchtenden Torkonsole und benutze einmal Interagieren. Geh danach wieder neben den Transport, damit er weiterfährt.',
    it: 'Il trasporto aspetta al cancello di sicurezza. Vai alla console luminosa del cancello e usa Interagisci una volta. Poi torna accanto al trasporto per continuare.',
  },
  moveCloser: {
    en: 'Move closer to the marked person or machine. A prompt appears when you are close enough to interact.',
    es: 'Acércate a la persona o máquina marcada. Aparece una indicación cuando estás lo bastante cerca para interactuar.',
    pt: 'Aproxime-se da pessoa ou máquina marcada. Uma indicação aparece quando você está perto o suficiente para interagir.',
    fr: 'Approche-toi de la personne ou de la machine indiquée. Une consigne apparaît quand tu es assez près pour interagir.',
    de: 'Geh näher an die markierte Person oder Maschine. Ein Hinweis erscheint, sobald du nah genug zum Interagieren bist.',
    it: 'Avvicinati alla persona o alla macchina indicata. Compare un’indicazione quando sei abbastanza vicino per interagire.',
  },
  firstPersonDesktop: {
    en: 'In first person, hold the right mouse button and drag to look without shooting. Left click or your Fire key shoots. You can also turn with ← and →. Walk close and use Interact for consoles; aiming is not required.',
    es: 'En primera persona, mantén el botón derecho del ratón y arrastra para mirar sin disparar. El clic izquierdo o tu tecla de Fuego disparan. También puedes girar con ← y →. Acércate y usa Interactuar en las consolas: no necesitas apuntarles.',
    pt: 'Em primeira pessoa, segure o botão direito do mouse e arraste para olhar sem atirar. O botão esquerdo ou sua tecla de Fogo atira. Você também pode virar com ← e →. Aproxime-se e use Interagir nos consoles: não é preciso mirar.',
    fr: 'En vue subjective, maintiens le bouton droit de la souris et glisse pour regarder sans tirer. Le clic gauche ou ta touche de tir fait feu. Tu peux aussi tourner avec ← et →. Approche-toi des consoles et utilise Interagir : inutile de viser.',
    de: 'Halte in der Ich-Ansicht die rechte Maustaste und ziehe, um dich ohne Schüsse umzusehen. Linksklick oder deine Feuertaste schießt. Auch ← und → drehen die Sicht. Geh zu Konsolen und benutze Interagieren: Zielen ist nicht nötig.',
    it: 'In prima persona, tieni premuto il tasto destro del mouse e trascina per guardare senza sparare. Il clic sinistro o il tasto Fuoco spara. Puoi anche girare con ← e →. Avvicinati alle console e usa Interagisci: non serve mirare.',
  },
  novaCharging: {
    en: 'No Nova yet. Hit red robots or rescue friends to charge it. When ready, Nova clears nearby robots and their shots.',
    es: 'Aún no tienes Nova. Acierta a los robots rojos o rescata amigos para cargarla. Cuando esté lista, Nova despeja robots y disparos cercanos.',
    pt: 'Você ainda não tem Nova. Acerte os robôs vermelhos ou resgate amigos para carregá-la. Quando estiver pronta, Nova elimina robôs e tiros próximos.',
    fr: 'Tu n’as pas encore de Nova. Touche les robots rouges ou sauve des amis pour la charger. Une fois prête, Nova élimine les robots et leurs tirs proches.',
    de: 'Du hast noch keine Nova. Triff rote Roboter oder rette Freunde, um sie aufzuladen. Eine bereite Nova beseitigt Roboter und ihre Schüsse in deiner Nähe.',
    it: 'Non hai ancora Nova. Colpisci i robot rossi o salva gli amici per caricarla. Quando è pronta, Nova elimina robot e colpi vicini.',
  },
  firstPersonTouch: {
    en: 'Move with the stick. Drag the scene left or right to look around. Put the center cross on a red robot, then tap Fire. Interact beside a person or console; you do not need to aim at them.',
    es: 'Muévete con la palanca. Arrastra la escena a izquierda o derecha para mirar. Pon la cruz del centro sobre un robot rojo y toca Fuego. Interactúa junto a una persona o consola: no necesitas apuntarles.',
    pt: 'Mova-se com a alavanca. Arraste a cena para os lados para olhar. Coloque a cruz central sobre um robô vermelho e toque em Fogo. Interaja perto de uma pessoa ou console: não é preciso mirar neles.',
    fr: 'Déplace-toi avec le stick. Glisse la scène à gauche ou à droite pour regarder. Place la croix centrale sur un robot rouge et touche Tirer. Interagis près d’une personne ou d’une console : inutile de les viser.',
    de: 'Bewege dich mit dem Stick. Ziehe die Szene nach links oder rechts, um dich umzusehen. Richte das Fadenkreuz auf einen roten Roboter und tippe auf Feuer. Interagiere neben Personen oder Konsolen: Zielen ist dafür nicht nötig.',
    it: 'Muoviti con la levetta. Trascina la scena a sinistra o a destra per guardarti intorno. Metti la croce centrale su un robot rosso e tocca Fuoco. Interagisci vicino a persone o console: non serve mirarle.',
  },
  escortBlocked: {
    en: 'The transport has stopped because red robots are blocking the route. Stop the marked robots. Nova clears nearby robots and shots. Once the route is clear, walk beside the transport again.',
    es: 'El transporte se detuvo porque los robots rojos bloquean el camino. Detén a los robots marcados. Nova despeja robots y disparos cercanos. Cuando el camino esté libre, vuelve a caminar junto al transporte.',
    pt: 'O transporte parou porque os robôs vermelhos bloqueiam o caminho. Pare os robôs marcados. Nova elimina robôs e tiros próximos. Quando o caminho estiver livre, volte a andar junto do transporte.',
    fr: 'Le transport s’est arrêté car des robots rouges bloquent le chemin. Arrête les robots indiqués. Nova élimine les robots et les tirs proches. Une fois le chemin dégagé, marche à nouveau près du transport.',
    de: 'Der Transport hält an, weil rote Roboter den Weg blockieren. Stoppe die markierten Roboter. Nova beseitigt Roboter und Schüsse in deiner Nähe. Wenn der Weg frei ist, geh wieder neben dem Transport her.',
    it: 'Il trasporto si è fermato perché i robot rossi bloccano la strada. Ferma i robot indicati. Nova elimina robot e colpi vicini. Quando la strada è libera, torna a camminare accanto al trasporto.',
  },
  shieldRobots: {
    en: 'The small shield robots are protecting the boss. Stop the marked robots first; your shots cannot hurt the shield. Then fire at the red core. Nova helps clear the small robots.',
    es: 'Los robots pequeños están protegiendo al jefe. Detén primero a los robots marcados: tus disparos no atraviesan el escudo. Después dispara al núcleo rojo. Nova ayuda a despejar los robots pequeños.',
    pt: 'Os robôs pequenos estão protegendo o chefe. Pare os robôs marcados primeiro: seus tiros não atravessam o escudo. Depois, atire no núcleo vermelho. Nova ajuda a eliminar os robôs pequenos.',
    fr: 'Les petits robots protègent le boss. Arrête d’abord les robots indiqués : tes tirs ne traversent pas le bouclier. Puis tire sur le noyau rouge. Nova aide à éliminer les petits robots.',
    de: 'Die kleinen Roboter schützen den Boss. Stoppe zuerst die markierten Roboter: Deine Schüsse kommen nicht durch den Schild. Schieße danach auf den roten Kern. Nova hilft gegen die kleinen Roboter.',
    it: 'I piccoli robot proteggono il boss. Ferma prima i robot indicati: i tuoi colpi non attraversano lo scudo. Poi spara al nucleo rosso. Nova aiuta a eliminare i piccoli robot.',
  },
  cargoSolo: {
    en: 'Pip spotted an ambush. Shoot the red robots and use your shield when shots come close. Stay beside Pip to protect him too.',
    es: 'Pip vio una emboscada. Dispara a los robots rojos y usa el escudo cuando se acerquen sus disparos. Quédate junto a Pip para protegerlo también.',
    pt: 'Pip viu uma emboscada. Atire nos robôs vermelhos e use o escudo quando os tiros chegarem perto. Fique junto de Pip para protegê-lo também.',
    fr: 'Pip a repéré une embuscade. Tire sur les robots rouges et utilise ton bouclier quand leurs tirs approchent. Reste près de Pip pour le protéger aussi.',
    de: 'Pip hat einen Hinterhalt entdeckt. Schieße auf die roten Roboter und nutze deinen Schild, wenn Schüsse näher kommen. Bleib bei Pip, damit du ihn auch schützt.',
    it: 'Pip ha visto un’imboscata. Spara ai robot rossi e usa lo scudo quando i colpi si avvicinano. Resta accanto a Pip per proteggere anche lui.',
  },
  batterySolo: {
    en: 'Carry one battery at a time to an empty socket and use Interact. You can shoot and use your shield while carrying it. Follow the gold lights to the next battery or socket.',
    es: 'Lleva una batería por vez a una conexión vacía y pulsa Interactuar. Puedes disparar y usar tu escudo mientras la llevas. Sigue las luces doradas hasta la siguiente batería o conexión.',
    pt: 'Leve uma bateria por vez a uma conexão vazia e use Interagir. Você pode atirar e usar o escudo enquanto a carrega. Siga as luzes douradas até a próxima bateria ou conexão.',
    fr: 'Porte une batterie à une prise vide et utilise Interagir. Tu peux tirer et utiliser ton bouclier en la portant. Suis les lumières dorées vers la prochaine batterie ou prise.',
    de: 'Trage eine Batterie zu einem freien Anschluss und benutze Interagieren. Dabei kannst du schießen und deinen Schild nutzen. Folge den goldenen Lichtern zur nächsten Batterie oder zum Anschluss.',
    it: 'Porta una batteria alla volta a una presa vuota e usa Interagisci. Puoi sparare e usare lo scudo mentre la trasporti. Segui le luci dorate fino alla prossima batteria o presa.',
  },
  launchSolo: {
    en: 'Keep bringing the batteries. You can shoot and use your shield while carrying one.',
    es: 'Sigue llevando las baterías. Puedes disparar y usar tu escudo mientras llevas una.',
    pt: 'Continue levando as baterias. Você pode atirar e usar o escudo enquanto carrega uma.',
    fr: 'Continue à apporter les batteries. Tu peux tirer et utiliser ton bouclier en en portant une.',
    de: 'Bring weiter die Batterien. Beim Tragen kannst du schießen und deinen Schild nutzen.',
    it: 'Continua a portare le batterie. Puoi sparare e usare lo scudo mentre ne trasporti una.',
  },
  defeatSolo: {
    en: 'Take cover behind crates. Use your shield and move out of the orange warning circles. Your earlier chapters and upgrades are safe.',
    es: 'Usa las cajas como refugio. Activa tu escudo y sal de los círculos naranjas de aviso. Tus capítulos anteriores y mejoras están guardados.',
    pt: 'Use as caixas como abrigo. Ative o escudo e saia dos círculos laranja de aviso. Seus capítulos anteriores e melhorias estão salvos.',
    fr: 'Abrite-toi derrière les caisses. Utilise ton bouclier et sors des cercles orange d’alerte. Tes chapitres précédents et améliorations sont sauvegardés.',
    de: 'Nimm hinter Kisten Deckung. Nutze deinen Schild und verlasse die orangefarbenen Warnkreise. Frühere Kapitel und Verbesserungen sind gespeichert.',
    it: 'Riparati dietro le casse. Usa lo scudo ed esci dai cerchi arancioni di avviso. I capitoli precedenti e i potenziamenti sono salvati.',
  },
};

export function shieldRobotCount(state, boss) {
  return boss?.phaseGuards?.filter(id => state.enemies.some(enemy => enemy.id === id && !enemy.dead)).length || 0;
}

export function bossProtection(state, boss) {
  if (!boss || boss.dead) return 'none';
  if (boss.shieldedBy?.some(id => !state.activated.includes(id))) return 'generators';
  if (shieldRobotCount(state, boss)) return 'robots';
  return 'exposed';
}

export function contextualGoal(goal, state, escortBlockDefinition = null) {
  if (goal.metric === 'escorted' && escortBlockDefinition) {
    return { ...goal, label: escortBlockDefinition.label, help: GUIDANCE_COPY.escortBlocked };
  }
  const stop = state.escort?.stopAt;
  if (goal.metric === 'escorted' && stop && state.escort.waypoint >= stop.index && !state.activated.includes(stop.terminal)) {
    const gate = state.props.find(prop => prop.id === stop.terminal);
    if (gate) return { ...goal, label: gate.label, help: GUIDANCE_COPY.openEscortGate };
  }
  if (goal.metric === 'escorted' && state.escort && !state.escort.arrived && !escortHasCompany(state)) {
    return { ...goal, label: GUIDANCE_COPY.escortWaitingTitle, help: GUIDANCE_COPY.escortWaiting };
  }
  if (goal.metric === 'defeated') {
    const boss = state.enemies.find(e => e.type === 'boss' && !e.dead && (!goal.ids || goal.ids.includes(e.id)));
    if (bossProtection(state, boss) === 'robots') return { ...goal, help: GUIDANCE_COPY.shieldRobots };
  }
  if (state.mode === 'solo' && state.levelId === 'homebound' && goal.metric === 'delivered') {
    return { ...goal, help: GUIDANCE_COPY.batterySolo };
  }
  return goal;
}

export function escortHasCompany(state) {
  const escort = state.escort;
  return Boolean(escort && state.players.some(player => player.hp > 0 && Math.hypot(player.x - escort.x, player.z - escort.z) < 5.5));
}

export function encounterMessage(definition, mode) {
  return mode === 'solo' && definition.messageSolo ? definition.messageSolo : definition.message;
}

export function escortThreatCounts(state, encounter) {
  return {
    active: state.enemies.filter(e => !e.dead && encounter.robots.includes(e.id)).length,
    incoming: encounter.pending.filter(arrival => !arrival.done).length,
  };
}
