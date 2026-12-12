// Combat tips must not erase the instructions explaining a newly blocked route.
export function mayReplaceToast(current, incomingPriority, now) {
  return !current || now >= current.until || incomingPriority >= current.priority;
}

export function toastReadingTime(text) {
  const words = String(text).trim().split(/\s+/).length;
  return Math.max(3800, Math.min(10000, words * 400));
}

// The engine has already advanced goalIndex when this announcement is shown.
// Calling the new goal "done" made a 0/N objective look completed to players.
export function objectiveToast(game, labels, localize) {
  return game.state.phase === 'complete' ? labels.complete : `${labels.next} ${localize(game.goal().label)}`;
}

// Every local player needs feedback for their own held action, not just P1.
export function interactionPercent(target) {
  if (!target) return null;
  let fraction;
  if (target.kind === 'player' && target.hp <= 0) fraction = target.reviveProgress / 2;
  else if (target.kind === 'escort' && target.maxHp > 0) fraction = target.hp / target.maxHp;
  else if (['leak', 'generator', 'sync', 'beacon'].includes(target.type)) fraction = target.progress;
  else return null;
  return Math.round(Math.max(0, Math.min(1, Number.isFinite(fraction) ? fraction : 0)) * 100);
}
