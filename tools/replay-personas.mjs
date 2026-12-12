import { writeFile, mkdir } from 'node:fs/promises';
import { CHAPTERS } from '../src/campaign.js';
import { GameSession } from '../src/engine.js';
import { freshProfile, buyUpgrade, makeChoice } from '../src/progression.js';
import { equipGadget } from '../src/equipment.js';
import { inputFor } from './replay-campaign.mjs';
import { LANGUAGES } from '../src/localization.js';

// Sensitivity tests, not a claim to measure human fun or human completion time.
// The route solver still knows the map. Reaction, input release and reading
// assumptions are explicit; only normal controls are written during a run.
export const PERSONAS = {
  careful: { reactionFrames: 12, movement: .85, fireBurst: .8, wordsPerMinute: 130, upgrade: true, gadgets: true },
  newcomer: { reactionFrames: 18, movement: .75, fireBurst: .65, wordsPerMinute: 105, upgrade: true, gadgets: true },
  noUpgrades: { reactionFrames: 12, movement: 1, fireBurst: .8, wordsPerMinute: 155, upgrade: false, gadgets: false },
};
const secondsToRead = (text, wpm) => 1.5 + String(text).split(/\s+/).length * 60 / wpm;

export function personaRun(personaName = 'careful', mode = 'solo', locale = 'es') {
  const settings = PERSONAS[personaName], results = []; let profile = freshProfile();
  for (let chapter = 0; chapter < CHAPTERS.length; chapter++) {
    profile.chapter = chapter;
    let game = new GameSession({ profile, mode }), paths = [{}, {}], held = [{}, {}];
    let frame = 0, previousGoal = 0, readRemaining = 0, interactionSeconds = 0, restarts = 0, reloads = 0, reloadAt = 37;
    const level = game.level;
    const storySeconds = [...level.intro, ...level.outro].reduce((n, line) => n + secondsToRead(line.text[locale] || line.text.en, settings.wordsPerMinute), 0);
    let instructionSeconds = secondsToRead(level.goals[0].help[locale] || level.goals[0].help.en, settings.wordsPerMinute);
    for (; frame < 60 * 600; frame++) {
      if (game.state.phase === 'complete') break;
      if (game.state.phase === 'defeat') {
        if (restarts++ > 0) break;
        game = new GameSession({ profile, mode }); paths = [{}, {}]; held = [{}, {}]; previousGoal = 0; reloadAt = 37;
      }
      if (previousGoal !== game.state.goalIndex) {
        previousGoal = game.state.goalIndex;
        const help = game.goal().help[locale] || game.goal().help.en;
        readRemaining = secondsToRead(help, settings.wordsPerMinute); instructionSeconds += readRemaining;
        // The real How? modal pauses the whole game; never punish reading.
      }
      if (readRemaining > 0) { readRemaining -= 1 / 60; continue; }
      const inputs = game.state.players.map((p, i) => {
        const controls = inputFor(game, p, frame, paths[i]);
        controls.x = (controls.x || 0) * settings.movement; controls.z = (controls.z || 0) * settings.movement;
        if (frame % settings.reactionFrames === 0) {
          held[i] = Object.fromEntries(['fire', 'interact', 'shield', 'nova', 'dash'].map(key => [key, Boolean(controls[key])]));
          if (!p.crane) held[i].fire &&= (frame % 180) / 180 < settings.fireBurst;
        }
        // Route following remains smooth; only discrete action decisions wait
        // for a reaction sample. Sample-and-hold steering oscillates around
        // half-metre path nodes and would test the bot, not human usability.
        const input = { ...controls, ...held[i] };
        if (game.level.playMode && !controls.x && !controls.z) input.shield = true;
        return input;
      });
      game.tick(1 / 60, inputs); interactionSeconds += 1 / 60;
      if (game.state.time >= reloadAt && game.state.phase === 'playing') {
        // A real save round trip, no award/health mutations. Restoring adds the
        // same short spawn protection that a user receives after reloading.
        game = new GameSession({ profile: game.profile, mode, checkpoint: JSON.parse(JSON.stringify(game.checkpoint())) });
        paths = [{}, {}]; held = [{}, {}]; reloads++; reloadAt += 53;
      }
    }
    const result = { id: level.id, mode, persona: personaName, locale, phase: game.state.phase, objective: game.goal().id, progress: game.goalProgress(), required: game.goal().target, activeSeconds: Math.round(interactionSeconds), assumedReadingSeconds: Math.round(storySeconds + instructionSeconds), hp: game.state.players.map(p => Math.round(p.hp)), restarts, reloads };
    results.push(result); console.log(JSON.stringify(result));
    if (game.state.phase !== 'complete') break;
    game.finishChapter(); profile = game.profile;
    if (level.decision) makeChoice(profile, level.decision, level.decision === 'destination' ? 'home' : level.decision === 'legacy' ? 'shield' : 'ori');
    if (settings.upgrade) for (const id of ['hull', 'damage', 'cooling', 'rescue']) buyUpgrade(profile, id);
    if (settings.gadgets) { equipGadget(profile, 0, 'patch'); equipGadget(profile, 1, 'capacitor'); }
  }
  return { persona: personaName, mode, locale, assumptions: settings, pass: results.length === CHAPTERS.length && results.every(r => r.phase === 'complete'), results };
}

const names = process.argv.includes('--all') ? Object.keys(PERSONAS) : [process.argv.find(a => a.startsWith('--persona='))?.split('=')[1] || 'careful'];
const modes = process.argv.includes('--all') ? ['solo', 'coop'] : [process.argv.includes('--coop') ? 'coop' : 'solo'];
const locales = process.argv.includes('--all-locales') ? LANGUAGES.map(language => language.id) : [process.argv.find(a => a.startsWith('--locale='))?.split('=')[1] || 'es'];
if (names.some(name => !PERSONAS[name]) || locales.some(locale => !LANGUAGES.some(language => language.id === locale))) throw new Error('Unknown persona or language');
const runs = [];
for (const locale of locales) for (const name of names) for (const mode of modes) runs.push(personaRun(name, mode, locale));
await mkdir(new URL('../artifacts/', import.meta.url), { recursive: true });
const output = locales.length > 1 ? 'reborn-localized-persona-replays.json' : 'reborn-persona-replays.json';
await writeFile(new URL('../artifacts/' + output, import.meta.url), JSON.stringify({ generatedAt: new Date().toISOString(), method: 'Accelerated map-informed normal-input simulations with explicit reaction/read assumptions and real checkpoint reloads. Locales only change authored text and assumed reading cadence, not rendering. Not visual QA, not a measurement of human duration or fun.', runs }, null, 2));
process.exitCode = runs.every(r => r.pass) ? 0 : 1;
