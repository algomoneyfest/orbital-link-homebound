import { rankFor } from './rpg.js';
const t = (en, es, pt, fr, de, it) => ({ en, es, pt, fr, de, it });
export const EQUIPMENT_COPY = {
  title: t('Crew gadgets', 'Accesorios del equipo', 'Acessórios da equipe', 'Gadgets de l’équipe', 'Crew-Zubehör', 'Accessori della squadra'),
  help: t('Choose one free gadget per player. Rescue medals unlock more choices. Optional: every mission also works without one.', 'Elige un accesorio gratis por jugador. Las medallas de rescate desbloquean más opciones. Es opcional: todas las misiones se pueden completar sin accesorios.', 'Escolha um acessório grátis por jogador. Medalhas liberam opções. Opcional: todas as missões funcionam sem acessórios.', 'Choisissez un gadget gratuit par joueur. Les médailles débloquent des options. Facultatif : toute mission est possible sans gadget.', 'Wähle ein kostenloses Zubehör pro Spieler. Rettungsmedaillen schalten weitere frei. Optional: Jede Mission ist auch ohne möglich.', 'Scegli un accessorio gratuito per giocatore. Le medaglie sbloccano altre scelte. È facoltativo: ogni missione funziona anche senza.'),
  rank: t('Rank', 'Rango', 'Nível', 'Rang', 'Rang', 'Grado'),
};
export const GADGETS = [
  { id: 'none', rank: 1, name: t('No gadget', 'Sin accesorio', 'Sem acessório', 'Sans gadget', 'Kein Zubehör', 'Nessun accessorio'), description: t('All your normal abilities remain available.', 'Todas tus habilidades normales siguen disponibles.', 'Todas as habilidades normais continuam disponíveis.', 'Toutes vos capacités normales restent disponibles.', 'Alle normalen Fähigkeiten bleiben verfügbar.', 'Tutte le abilità normali restano disponibili.') },
  { id: 'patch', rank: 2, name: t('Pocket repair kit', 'Botiquín de bolsillo', 'Kit de bolso', 'Kit de poche', 'Taschen-Reparaturset', 'Kit tascabile'), description: t('After 6 quiet seconds away from robots, restore 3 health per second, up to 60% health. Cannot revive a fallen player.', 'Tras 6 segundos sin daño y lejos de robots, recuperas 3 de salud por segundo, hasta el 60%. No revive a un jugador caído.', 'Após 6 segundos sem dano e longe de robôs, recupera 3 de vida por segundo, até 60%. Não revive um jogador caído.', 'Après 6 secondes sans dégâts, loin des robots, récupérez 3 points de vie par seconde, jusqu’à 60 %. Ne réanime pas.', 'Nach 6 Sekunden ohne Schaden und fern von Robotern: 3 Leben pro Sekunde, bis 60 %. Keine Wiederbelebung.', 'Dopo 6 secondi senza danni e lontano dai robot, recuperi 3 punti vita al secondo, fino al 60%. Non rianima.') },
  { id: 'capacitor', rank: 3, name: t('Nova capacitor', 'Condensador Nova', 'Capacitor Nova', 'Condensateur Nova', 'Nova-Kondensator', 'Condensatore Nova'), description: t('Gain 25% more Nova charge from hits and rescues. Use the earned Nova when several robots surround the team.', 'Ganas un 25% más de carga Nova con aciertos y rescates. Usa la Nova ganada cuando varios robots rodeen al equipo.', 'Ganha 25% mais carga Nova com acertos e resgates. Use a Nova quando vários robôs cercarem a equipe.', 'Gagnez 25 % de charge Nova en plus avec tirs réussis et sauvetages. Utilisez-la quand les robots encerclent l’équipe.', '25 % mehr Nova-Ladung durch Treffer und Rettungen. Nutze Nova, wenn mehrere Roboter die Crew umzingeln.', 'Ottieni il 25% di carica Nova in più con colpi e salvataggi. Usala quando più robot circondano la squadra.') },
  { id: 'boots', rank: 4, name: t('Quick-step boots', 'Botas de impulso', 'Botas de impulso', 'Bottes d’impulsion', 'Impulsstiefel', 'Stivali a impulso'), description: t('Dodge and Boost recharge 25% faster. Their distance stays the same, so you keep control near ledges.', 'Esquivar y Acelerar recargan un 25% más rápido. La distancia no cambia, para mantener el control cerca de bordes.', 'Esquivar e Acelerar recarregam 25% mais rápido. A distância não muda, mantendo controle perto de bordas.', 'Esquive et Accélérer se rechargent 25 % plus vite. Leur portée ne change pas, pour garder le contrôle près des bords.', 'Ausweichen und Schub laden 25 % schneller. Die Distanz bleibt gleich, damit du an Kanten die Kontrolle behältst.', 'Schivata e Accelera si ricaricano il 25% più in fretta. La distanza non cambia, per mantenere il controllo ai bordi.') },
];
export function gadgetFor(profile, index) {
  const gadget = GADGETS.find(g => g.id === profile.gadgets?.[index]);
  return gadget && gadget.rank <= rankFor(profile.xp) ? gadget.id : 'none';
}
export function equipGadget(profile, index, id) {
  const gadget = GADGETS.find(g => g.id === id);
  if (![0, 1].includes(index) || !gadget || gadget.rank > rankFor(profile.xp)) return false;
  profile.gadgets ||= ['none', 'none']; profile.gadgets[index] = id; return true;
}
export const dodgeDelay = (profile, player) => (profile.choices.legacy === 'engine' ? .85 : 1.35) * (player.gadget === 'boots' ? .75 : 1);
export function passiveRepair(player, state, dt) {
  if (player.gadget !== 'patch' || player.hp <= 0 || player.hp >= player.maxHp * .6 || state.time - (player.lastHurtAt || 0) < 6) return false;
  if (state.enemies.some(e => !e.dead && Math.hypot(e.x - player.x, e.z - player.z) < 10)) return false;
  player.hp = Math.min(player.maxHp * .6, player.hp + 3 * dt); return true;
}
