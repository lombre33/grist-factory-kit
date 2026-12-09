// Les heures d'un fuseau, sans bibliothèque : les parties d'un instant vu dans un fuseau (« DateTime:Europe/Paris » dans Grist), et l'instant d'une heure murale (celle que la personne
// lit). Tout passe par l'UTC et par Intl, jamais par l'heure de la machine. Repris de Calendrier+ (app/grist/dates.js) le 09/12/2026 pour que les répétitions (repetitions.js) et
// GFS (libre ou occupée d'une salle) calculent avec le même code : décision du porteur de GFS, « Calendrier+ partage sa règle ».

const FORMATEURS = new Map();

function formateur(fuseau) {
  if (!FORMATEURS.has(fuseau)) {
    const reglages = { hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' };
    let fait;
    try {
      fait = new Intl.DateTimeFormat('en-GB', { ...reglages, timeZone: fuseau });
    } catch (erreur) {
      fait = new Intl.DateTimeFormat('en-GB', { ...reglages, timeZone: 'UTC' }); // un fuseau inconnu de ce navigateur : l'UTC plutôt qu'une page cassée
    }
    FORMATEURS.set(fuseau, fait);
  }
  return FORMATEURS.get(fuseau);
}

// Les parties (année … seconde) d'un instant (secondes UTC) vu dans `fuseau`.
export function partiesDansFuseau(secondes, fuseau) {
  const parties = Object.fromEntries(formateur(fuseau).formatToParts(new Date(secondes * 1000)).map(partie => [partie.type, partie.value]));
  return { annee: Number(parties.year), mois: Number(parties.month), jour: Number(parties.day), heure: Number(parties.hour) % 24, minute: Number(parties.minute), seconde: Number(parties.second) };
}

// L'écart (en secondes) entre l'heure du fuseau et l'UTC à cet instant.
function decalage(secondes, fuseau) {
  const p = partiesDansFuseau(secondes, fuseau);
  return Date.UTC(p.annee, p.mois - 1, p.jour, p.heure, p.minute, p.seconde) / 1000 - secondes;
}

// Une heure murale { annee, mois, jour, heure, minute, seconde } vers l'instant UTC (secondes). Deux passes : la seconde corrige l'écart quand l'heure d'été change entre les deux.
export function instantDeHeureMurale(mur, fuseau) {
  const local = Date.UTC(mur.annee, mur.mois - 1, mur.jour, mur.heure, mur.minute, mur.seconde ?? 0) / 1000;
  const premier = local - decalage(local, fuseau);
  return local - decalage(premier, fuseau);
}
