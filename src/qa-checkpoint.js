import { localizedText as t } from './localization.js';
import { CHAPTERS } from './campaign.js';
import { validateProfile } from './progression.js';

// This entry is only wired into the private QA build, never the portal build.
export const BRIDGE_QA_BACKUP = 'orbital-link-homebound-before-bridge-qa-v1';
export const FIRST_BRIDGE_CHAPTER = CHAPTERS.findIndex(chapter => chapter.id === 'launch-window');
export const BRIDGE_QA_COPY = {
  title: t('Test the first bridge', 'Probar el primer puente', 'Testar a primeira ponte', 'Tester la première passerelle', 'Erste Brücke testen', 'Prova la prima plancia'),
  help: t('Start at chapter 12, A new horizon. Your current adventure is backed up. Names, upgrades and achievements are kept. You can restore the previous adventure from the main menu.', 'Empieza en el capítulo 12, Un nuevo horizonte. Se guarda una copia de tu partida actual. Se conservan nombres, mejoras y logros. Puedes recuperar la partida anterior desde el menú principal.', 'Comece no capítulo 12, Um novo horizonte. Sua aventura atual terá uma cópia de segurança. Nomes, melhorias e conquistas são mantidos. Restaure a aventura anterior pelo menu principal.', 'Commencez au chapitre 12, Un nouvel horizon. Votre aventure actuelle sera sauvegardée à part. Noms, améliorations et succès sont conservés. Restaurez l’aventure précédente depuis le menu principal.', 'Starte bei Kapitel 12, Ein neuer Horizont. Dein bisheriges Abenteuer wird gesichert. Namen, Verbesserungen und Erfolge bleiben erhalten. Im Hauptmenü kannst du das vorherige Abenteuer wiederherstellen.', 'Inizia dal capitolo 12, Un nuovo orizzonte. La partita attuale viene salvata a parte. Nomi, potenziamenti e traguardi restano. Puoi ripristinare la partita precedente dal menu principale.'),
  start: t('Start at the first bridge', 'Empezar en el primer puente', 'Começar na primeira ponte', 'Commencer à la première passerelle', 'Auf der ersten Brücke starten', 'Inizia dalla prima plancia'),
  restore: t('Restore previous adventure', 'Recuperar partida anterior', 'Restaurar aventura anterior', 'Restaurer l’aventure précédente', 'Vorheriges Abenteuer wiederherstellen', 'Ripristina la partita precedente'),
  restoreHelp: t('Return to the exact checkpoint saved before this bridge test. Progress made during the test will be replaced.', 'Vuelve al punto exacto guardado antes de esta prueba del puente. Se reemplazará el avance realizado durante la prueba.', 'Volte ao ponto exato salvo antes deste teste da ponte. O progresso feito durante o teste será substituído.', 'Revenez au point sauvegardé avant ce test de la passerelle. La progression du test sera remplacée.', 'Kehre zum Speicherpunkt vor dem Brückentest zurück. Der Fortschritt aus dem Test wird ersetzt.', 'Torna al punto salvato prima della prova della plancia. I progressi fatti nella prova verranno sostituiti.'),
  failure: t('The save could not be updated safely. Your adventure has not been replaced.', 'No se pudo actualizar el guardado de forma segura. Tu partida no fue reemplazada.', 'Não foi possível atualizar o salvamento com segurança. Sua aventura não foi substituída.', 'La sauvegarde n’a pas pu être mise à jour en sécurité. Votre aventure n’a pas été remplacée.', 'Der Spielstand konnte nicht sicher aktualisiert werden. Dein Abenteuer wurde nicht ersetzt.', 'Non è stato possibile aggiornare il salvataggio in sicurezza. La partita non è stata sostituita.'),
};

export function bridgeBackup(platform) {
  const backup = platform.read(BRIDGE_QA_BACKUP);
  return backup?.schema === 1 && validateProfile(backup.save?.profile) ? backup : null;
}

export function beginBridgeTest(platform, saveKey, currentSave) {
  const profile = validateProfile(currentSave?.profile);
  if (!profile || FIRST_BRIDGE_CHAPTER < 0) return null;
  const previous = platform.read(BRIDGE_QA_BACKUP);
  if (previous && !bridgeBackup(platform)) return null;
  // Reopening the test link must not overwrite the original suspended adventure.
  if (!previous && !platform.write(BRIDGE_QA_BACKUP, { schema: 1, save: structuredClone(currentSave) })) return null;
  const preview = {
    schema: 2,
    profile: { ...profile, chapter: FIRST_BRIDGE_CHAPTER, replay: { returnChapter: profile.replay?.returnChapter ?? profile.chapter } },
    checkpoint: null,
    story: null,
  };
  return platform.write(saveKey, preview) ? preview : null;
}

export function restoreBridgeTest(platform, saveKey) {
  const backup = bridgeBackup(platform);
  if (!backup || !platform.write(saveKey, backup.save)) return null;
  platform.write(BRIDGE_QA_BACKUP, null);
  return backup.save;
}
