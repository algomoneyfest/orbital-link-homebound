// Art supports the current story beat, never an unrelated future event.
// Completed repairs must not be illustrated by the earlier leaking greenhouse.
export const CHAPTER_ART = {
  'sleeping-giant':['aurora-giant-art',''],
  'new-command':['aurora-bridge-art',''],
  'aurora-crossing':['','aurora-award-art'],
  garden: ['garden-distress-art', 'garden-safe-art'],
  cargo: ['pip-art', 'cargo-airlock-art'],
  boarding: ['boarding-consoles-art', 'reunion-art'],
  spacewalk: ['spacewalk-art', 'spacewalk-rui-safe-art'],
  greenhouse: ['greenhouse-art', 'greenhouse-vault-art'],
  courier: ['courier-art', 'courier-delivery-art'],
  salvage: ['salvage-meteors-art', 'salvage-route-art'],
  foundry: ['foundry-danger-art', 'atlas-art'],
  crane: ['crane-art', 'crane-restored-art'],
  evacuation: ['evacuation-ada-art', 'evacuation-aboard-art'],
  homebound: ['homebound-guardian-art', 'homecoming'],
};
export function storyArtClass(sceneId = '') {
  const [chapter, phase] = sceneId.split('.');
  return ['intro', 'outro'].includes(phase) ? CHAPTER_ART[chapter]?.[phase === 'outro' ? 1 : 0] || '' : '';
}

export function chapterArtKeys(chapter) {
  const lines = [...(chapter.intro || []), ...(chapter.outro || [])];
  return [...new Set(['portraits', ...lines.map(line => storyArtClass(line.id)), ...(lines.some(line => line.speaker === 'atlas') ? ['atlas-portrait'] : []), ...(chapter.id === 'homebound' ? ['homecoming'] : [])])].filter(Boolean);
}
