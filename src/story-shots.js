// Each shot illustrates the actual sentence, not simply whoever is speaking.
export function storySubject(state, sceneId = '') {
  const [chapter, phase, indexText] = sceneId.split('.'), index = Number(indexText);
  const player = state.players[0], people = state.civilians || [], props = state.props || [], enemies = state.enemies || [];
  const find = id => [...people, ...props, ...enemies, ...(state.escort ? [state.escort] : [])].find(item => item.id === id);
  let subject = player, height = 1.1;
  if (phase === 'intro') {
    if (chapter === 'garden') subject = index === 1 ? find('mina') : index === 2 ? { x: -2, z: -8 } : player;
    if (chapter === 'cargo') subject = index === 0 ? find('pip') : find('dock-a');
    if (chapter === 'boarding') subject = index === 0 ? player : find('sequence-1');
    if (chapter === 'greenhouse') subject = index === 0 ? find('luz') : find('leak-a');
    if (chapter === 'salvage') subject = index === 0 ? find('rock1') : find('dock-turret');
    if (chapter === 'foundry') { subject = find('atlas'); height = 2.7; }
    if (chapter === 'evacuation') subject = find('shuttle');
    if (chapter === 'homebound') { subject = find('guardian'); height = 2.5; }
    if (chapter === 'spacewalk') subject = index === 0 ? find('rui') : find('hull-antenna-a');
    if (chapter === 'courier') subject = index === 0 ? player : find('courier-a');
    if (chapter === 'crane') subject = index === 0 ? find('bridge-part-a') : find('crane-a');
  } else if (phase === 'outro') {
    if (chapter === 'greenhouse') subject = { x: -8, z: -1 };
    else if (chapter === 'cargo' && index === 0) subject = find('pip');
    else subject = props.find(prop => prop.type === 'exit') || player;
  }
  return { x: subject?.x ?? player.x, z: subject?.z ?? player.z, height, id: subject?.id || null, front: subject?.kind === 'enemy' || subject?.kind === 'civilian' };
}
