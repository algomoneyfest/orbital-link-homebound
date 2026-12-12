import { CHAPTERS } from './campaign.js';
import { freshProfile, validateProfile } from './progression.js';

// A completed chapter may still be waiting for its choice or workshop. Reloading
// must return there, never silently replay a chapter whose rewards were granted.
export function validateStory(profile, story) {
  const p = validateProfile(profile);
  if (!p || !story || story.schema !== 1 || story.chapter !== p.chapter || !['intro', 'outro', 'debrief'].includes(story.kind)) return null;
  if (story.kind === 'debrief') return p.completed.includes(p.chapter) && story.lineId === 'mission-debrief' ? { schema: 1, chapter: p.chapter, kind: 'debrief', lineId: 'mission-debrief' } : null;
  if (story.kind === 'outro' ? !p.completed.includes(p.chapter) : p.completed.includes(p.chapter) && !p.replay) return null;
  if (!CHAPTERS[p.chapter][story.kind].some(line => line.id === story.lineId)) return null;
  return { schema: 1, chapter: p.chapter, kind: story.kind, lineId: story.lineId };
}

export function continuation(profile, checkpoint, story = null) {
  const p = validateProfile(profile);
  if (!p) return { screen: 'new', chapter: 0 };
  const pendingStory = validateStory(p, story);
  if (pendingStory?.kind === 'debrief') return { screen: 'debrief', chapter: p.chapter };
  if (pendingStory) return { screen: 'story', chapter: p.chapter, kind: pendingStory.kind, sceneIndex: CHAPTERS[p.chapter][pendingStory.kind].findIndex(line => line.id === pendingStory.lineId) };
  if (p.replay) return { screen: checkpoint?.schema === 2 && checkpoint.levelId === CHAPTERS[p.chapter].id && checkpoint.state?.phase === 'playing' ? 'checkpoint' : 'chapter', chapter: p.chapter };
  if (p.completed.includes(p.chapter)) {
    const decision = CHAPTERS[p.chapter].decision;
    if (decision && !p.choices[decision]) return { screen: 'decision', chapter: p.chapter, decision };
    return { screen: p.chapter === CHAPTERS.length - 1 ? 'ending' : 'workshop', chapter: p.chapter };
  }
  if (checkpoint?.schema === 2 && checkpoint.levelId === CHAPTERS[p.chapter].id && checkpoint.state?.phase === 'playing') return { screen: 'checkpoint', chapter: p.chapter };
  return { screen: 'chapter', chapter: p.chapter };
}

export function newAdventure(previous) {
  const p = validateProfile(previous);
  return { ...freshProfile(), names: p?.names || ['Pilot', 'Engineer'], roles: p?.roles || ['vanguard', 'engineer'], endings: p?.endings || [] };
}

// An explicit retry restarts the challenge, not the introduction already heard.
// A new adventure clears the checkpoint, and another chapter cannot inherit it.
export function restartStoryFlags(levelId, checkpoint) {
  const prior = checkpoint?.schema === 2 && checkpoint.levelId === levelId ? checkpoint.state : null;
  return { introductionHeard: levelId !== 'garden' || prior?.introductionHeard === true, storyIntroSeen: prior?.storyIntroSeen === true };
}
