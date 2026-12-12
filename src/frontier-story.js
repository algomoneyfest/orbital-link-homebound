const t = (en, es, pt, fr, de, it) => ({ en, es, pt, fr, de, it });

// Every spoken change travels with all six translations. Stable scene ids and
// exact-text voice matching make it impossible to play the former instructions.
export const FRONTIER_LINES = {
  'garden.intro.1': t(
    'I’m Captain Sera. A solar storm broke our station’s safety robots. My crew is trapped in the garden. Please bring them home!',
    'Soy la capitana Sera. Una tormenta solar averió los robots de seguridad. Mi tripulación está atrapada en el jardín. ¡Ayúdala a volver a casa!',
    'Sou a capitã Sera. Uma tempestade solar danificou os robôs de segurança. Minha tripulação está presa no jardim. Ajude todos a voltar para casa!',
    'Je suis la capitaine Sera. Une tempête solaire a endommagé les robots de sécurité. Mon équipage est piégé dans le jardin. Ramenez-les à la maison !',
    'Ich bin Kapitänin Sera. Ein Sonnensturm hat unsere Sicherheitsroboter beschädigt. Meine Crew sitzt im Garten fest. Bitte bringt sie nach Hause!',
    'Sono la capitana Sera. Una tempesta solare ha guastato i robot di sicurezza. Il mio equipaggio è bloccato nel giardino. Aiutateli a tornare a casa!'),
  'garden.intro.2': t(
    'Bridge online! Follow the gold path and rescue the three green suits. Then turn the antenna to call our ship. Red robot eyes mean danger. Your blaster cannot hurt friends.',
    '¡Puente encendido! Sigue el camino dorado y rescata a los tres trajes verdes. Después gira la antena para llamar a nuestra nave. Los ojos rojos indican peligro. Tu bláster no daña a los amigos.',
    'Ponte ligada! Siga o caminho dourado e resgate os três trajes verdes. Depois gire a antena para chamar nossa nave. Olhos vermelhos indicam perigo. Seu bláster não machuca amigos.',
    'Le pont est allumé ! Suivez le chemin doré et sauvez les trois combinaisons vertes. Puis tournez l’antenne pour appeler notre vaisseau. Les yeux rouges signalent un danger. Votre blaster ne blesse pas les amis.',
    'Die Brücke ist eingeschaltet! Folge dem Goldweg und rette die drei grünen Anzüge. Drehe dann die Antenne, um unser Schiff zu rufen. Rote Augen bedeuten Gefahr. Dein Blaster verletzt keine Freunde.',
    'Ponte acceso! Segui il percorso dorato e salva le tre tute verdi. Poi gira l’antenna per chiamare la nave. Gli occhi rossi indicano pericolo. Il blaster non ferisce gli amici.'),
  'cargo.intro.1': t(
    'Two batteries will wake Pip up. Walk beside him to protect the key. At the far airlock, hold both consoles together. If you’re alone, ORI takes the second one.',
    'Dos baterías despertarán a Pip. Camina a su lado para proteger la llave. En la esclusa del fondo, mantengan las dos consolas a la vez. Si juegas solo, ORI usa la segunda.',
    'Duas baterias vão acordar Pip. Ande ao lado dele para proteger a chave. Na eclusa do fundo, segurem os dois consoles juntos. Se jogar sozinho, ORI usa o segundo.',
    'Deux batteries réveilleront Pip. Marchez près de lui pour protéger la clé. Au sas du fond, maintenez les deux consoles ensemble. En solo, ORI prend la seconde.',
    'Zwei Batterien wecken Pip. Geh neben ihm her, um den Schlüssel zu schützen. Haltet an der hinteren Luftschleuse beide Konsolen gleichzeitig. Solo übernimmt ORI die zweite.',
    'Due batterie sveglieranno Pip. Cammina accanto a lui per proteggere la chiave. Alla camera in fondo, tenete entrambe le console. Da solo, ORI usa la seconda.'),
  'boarding.intro.0': t(
    'Pip opened the outer door. Now we’re walking inside Sera’s ship. Follow the numbered consoles. Green laser gates are safe to cross. Orange means a beam is coming; red means stop.',
    'Pip abrió la puerta exterior. Ahora caminamos dentro de la nave de Sera. Sigue las consolas numeradas. Cruza los rayos en verde. Naranja avisa que viene un rayo; rojo significa detenerse.',
    'Pip abriu a porta externa. Agora estamos dentro da nave de Sera. Siga os consoles numerados. Passe os lasers no verde. Laranja avisa que vem um feixe; vermelho significa parar.',
    'Pip a ouvert la porte extérieure. Nous explorons le vaisseau de Sera. Suivez les consoles numérotées. Passez les lasers au vert. Orange annonce un rayon ; rouge signifie stop.',
    'Pip hat die Außentür geöffnet. Jetzt erkunden wir Seras Schiff. Folge den nummerierten Konsolen. Grüne Laser darfst du passieren. Orange warnt vor einem Strahl; Rot heißt anhalten.',
    'Pip ha aperto la porta esterna. Ora esploriamo la nave di Sera. Segui le console numerate. Passa i laser col verde. Arancione avvisa che arriva un raggio; rosso vuol dire fermati.'),
  'greenhouse.intro.0': t(
    'Luz planted this garden for the whole crew. Even Pip has a favorite flower. Let’s bring our gardener and her plants home!',
    'Luz plantó este jardín para toda la tripulación. Hasta Pip tiene una flor favorita. ¡Nuestra jardinera y sus plantas también vuelven a casa!',
    'Luz plantou este jardim para toda a tripulação. Até Pip tem uma flor favorita. Nossa jardineira e suas plantas também vão voltar para casa!',
    'Luz a planté ce jardin pour tout l’équipage. Même Pip a une fleur préférée. Ramenons notre jardinière et ses plantes à la maison !',
    'Luz hat diesen Garten für die ganze Crew angelegt. Sogar Pip hat eine Lieblingsblume. Unsere Gärtnerin und ihre Pflanzen kommen mit nach Hause!',
    'Luz ha piantato questo giardino per tutto l’equipaggio. Persino Pip ha un fiore preferito. Riportiamo a casa la nostra giardiniera e le sue piante!'),
  'greenhouse.intro.1': t(
    'Luz looks after the garden. Help her, then seal the three leaking pipes. The seed vault is beyond them. Hold its two consoles to save our plants. These tiny seeds are coming home with us.',
    'Luz cuida el jardín. Ayúdala y sella las tres tuberías que pierden agua. Detrás está la cámara de semillas. Mantén sus dos consolas para salvar las plantas. Estas semillitas volverán a casa con nosotros.',
    'Luz cuida do jardim. Ajude-a e feche os três canos com vazamento. O cofre de sementes fica adiante. Segure seus dois consoles para salvar as plantas. Estas sementinhas vão voltar para casa conosco.',
    'Luz s’occupe du jardin. Aidez-la, puis bouchez les trois fuites. Le coffre à graines est derrière. Maintenez ses deux consoles pour sauver les plantes. Ces petites graines rentreront avec nous.',
    'Luz kümmert sich um den Garten. Hilf ihr und verschließe die drei undichten Rohre. Dahinter ist der Samentresor. Halte seine beiden Konsolen. Diese kleinen Samen kommen mit nach Hause.',
    'Luz cura il giardino. Aiutala e chiudi i tre tubi che perdono acqua. Più avanti c’è la cassaforte dei semi. Tieni le sue due console. Questi semini torneranno a casa con noi.'),
  'salvage.intro.1': t(
    'Our ship needs a map through the storm. Clear three large rocks with the turret, collect the navigation parts, then scan the beacon on the far platform. A supply chest is there too, if you fancy a detour.',
    'Nuestra nave necesita un mapa para cruzar la tormenta. Despeja tres rocas con la torreta, recoge las piezas y escanea la baliza de la plataforma lejana. También hay provisiones, si quieres explorar.',
    'Nossa nave precisa de um mapa para cruzar a tempestade. Limpe três rochas com a torre, recolha as peças e escaneie o sinal na plataforma distante. Também há suprimentos, se quiser explorar.',
    'Notre vaisseau a besoin d’une carte pour traverser la tempête. Détruisez trois rochers avec la tourelle, ramassez les pièces, puis scannez la balise au loin. Des réserves attendent les explorateurs.',
    'Unser Schiff braucht eine Karte durch den Sturm. Räume drei Felsen mit dem Geschütz weg, sammle Navigationsteile und scanne die Boje auf der fernen Plattform. Dort gibt es auch Vorräte zu entdecken.',
    'La nave ha bisogno di una mappa per attraversare la tempesta. Elimina tre rocce con la torretta, raccogli i pezzi e scansiona il faro lontano. Ci sono anche scorte da scoprire.'),
  'foundry.intro.0': t(
    'We have our route. Now Atlas must repair the engine. The storm scrambled his memory, so he thinks we’re broken machines! Switch off his three shield generators, then hit the red core to reset him.',
    'Ya tenemos la ruta. Ahora Atlas debe reparar el motor. La tormenta confundió su memoria: ¡cree que somos máquinas rotas! Apaga sus tres generadores de escudo y dispara al núcleo rojo para reiniciarlo.',
    'Já temos a rota. Agora Atlas precisa consertar o motor. A tempestade confundiu sua memória: ele acha que somos máquinas quebradas! Desligue seus três geradores de escudo e atire no núcleo vermelho para reiniciá-lo.',
    'Nous avons notre route. Atlas doit maintenant réparer le moteur. La tempête a brouillé sa mémoire : il nous prend pour des machines cassées ! Éteignez ses trois générateurs, puis tirez sur le noyau rouge pour le réinitialiser.',
    'Die Route steht. Jetzt muss Atlas den Motor reparieren. Der Sturm hat sein Gedächtnis verwirrt: Er hält uns für kaputte Maschinen! Schalte seine drei Schildgeneratoren aus und setze ihn mit Schüssen auf den roten Kern zurück.',
    'Abbiamo la rotta. Ora Atlas deve riparare il motore. La tempesta ha confuso la sua memoria: crede che siamo macchine rotte! Spegni i tre generatori dello scudo e colpisci il nucleo rosso per ripristinarlo.'),
  'evacuation.intro.0': t(
    'Headcount! Wait... Ada is still in the side hangar. Rescue her first; our transport will wait here. Then walk the whole crew to the ship. Nobody gets left behind. Not even Pip’s duck.',
    '¡A contar cabezas! Espera... Ada sigue en el hangar lateral. Rescátala primero; el transporte esperará aquí. Después lleva a todos hasta la nave. Nadie se queda atrás. Ni el patito de Pip.',
    'Vamos contar! Espere... Ada ainda está no hangar lateral. Resgate-a primeiro; o transporte espera aqui. Depois leve todos à nave. Ninguém fica para trás. Nem o patinho de Pip.',
    'On compte tout le monde ! Attendez... Ada est encore dans le hangar latéral. Sauvez-la d’abord ; le transport attendra ici. Puis accompagnez tous les autres au vaisseau. Personne ne reste. Même pas le canard de Pip.',
    'Durchzählen! Moment... Ada ist noch im Seitenhangar. Rette sie zuerst; unser Transport wartet hier. Bring dann alle zum Schiff. Niemand bleibt zurück. Auch Pips Ente nicht.',
    'Contiamo tutti! Aspetta... Ada è ancora nell’hangar laterale. Salvala prima; il trasporto aspetterà qui. Poi accompagna tutti alla nave. Nessuno resta indietro. Nemmeno la paperella di Pip.'),
  'homebound.intro.0': t(
    'Everyone is aboard. One safety robot still thinks the storm is too dangerous. Power its three locks, reset the red core, then cross the boarding bridge and scan the launch beacon. We choose when to leave.',
    'Todos están a bordo. Un robot de seguridad aún cree que la tormenta es peligrosa. Carga sus tres bloqueos, reinicia el núcleo rojo y cruza el puente hasta la baliza de despegue. Nosotros elegimos cuándo partir.',
    'Todos estão a bordo. Um robô de segurança ainda acha a tempestade perigosa. Carregue suas três travas, reinicie o núcleo vermelho e cruze a ponte até o sinal de decolagem. Nós escolhemos quando partir.',
    'Tout le monde est à bord. Un robot croit encore la tempête trop dangereuse. Alimentez ses trois verrous, réinitialisez le noyau rouge, puis traversez la passerelle et scannez la balise. Nous choisirons quand partir.',
    'Alle sind an Bord. Ein Sicherheitsroboter hält den Sturm noch für zu gefährlich. Versorge seine drei Schlösser, setze den roten Kern zurück und gehe über die Brücke zur Startboje. Wir entscheiden, wann wir abfliegen.',
    'Tutti sono a bordo. Un robot pensa ancora che la tempesta sia troppo pericolosa. Alimenta i tre blocchi, ripristina il nucleo rosso e attraversa il ponte fino al faro di lancio. Scegliamo noi quando partire.'),
};
export function reviseFrontierStory(chapters) {
  for (const chapter of chapters) for (const phase of ['intro', 'outro']) for (const entry of chapter[phase]) if (FRONTIER_LINES[entry.id]) entry.text = FRONTIER_LINES[entry.id];
}
