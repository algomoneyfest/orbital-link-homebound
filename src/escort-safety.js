// Loading the crew and starting the escort are separate tasks. The dock shield
// is removed once the cart actually leaves; returning there cannot recharge it.
export function escortProtectedAtDock(escort) {
  return Boolean(escort && !escort.arrived && !escort.departed);
}

export function escortCanBeHit(escort) {
  return Boolean(escort && escort.hp > 0 && !escort.arrived && !escortProtectedAtDock(escort));
}

export function restoreEscortDeparture(saved, origin) {
  // Older saves did not record departure. A cart already along its route must
  // never regain dock protection merely because its save predates this field.
  return saved.departed === true || saved.arrived === true || saved.waypoint > 0
    || Math.hypot(saved.x - origin.x, saved.z - origin.z) > .01;
}

export const ESCORT_SAFETY_COPY = {
  dock: { en: 'Safe at the dock', es: 'A salvo en el muelle', pt: 'A salvo no cais', fr: 'À l’abri au quai', de: 'Am Dock geschützt', it: 'Al sicuro al molo' },
  departure: {
    en: 'The transport is leaving its dock shield. Stay beside it; your shield also protects the crew.',
    es: 'El transporte sale del escudo del muelle. Acompáñalo: tu escudo también protege a la tripulación.',
    pt: 'O transporte está saindo do escudo do cais. Fique ao lado dele: seu escudo também protege a tripulação.',
    fr: 'Le transport quitte le bouclier du quai. Reste près de lui : ton bouclier protège aussi l’équipage.',
    de: 'Der Transport verlässt den Dock-Schild. Bleib bei ihm: Dein Schild schützt auch die Besatzung.',
    it: 'Il trasporto lascia lo scudo del molo. Resta al suo fianco: il tuo scudo protegge anche l’equipaggio.',
  },
};
