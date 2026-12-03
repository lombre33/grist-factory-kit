// Où est le calendrier : s'ouvrir sur aujourd'hui (et non sur la date du premier enregistrement, le défaut du calendrier officiel), avancer et reculer d'un mois, d'une semaine, d'un jour
// ou d'une année. La Liste part du premier jour de la semaine du jour courant et avance d'une semaine. Le Gantt montre le mois, comme le Mois.
import { ajouterJours, ajouterMois, aujourdhui, debutDeSemaine, dernierDuMois, estJour, grilleDuMois, joursDeSemaine, premierDuMois } from './dates.js';

// « personnalisee » : la Semaine, réduite aux jours que l'hôte choisit (`joursVisibles`) ; le module la dessine et la navigue comme la Semaine.
export const VUES = Object.freeze(['mois', 'semaine', 'jour', 'annee', 'liste', 'gantt', 'personnalisee']);

export const vueValide = vue => (VUES.includes(vue) ? vue : 'mois');

export function jourInitial(jourCourant, maintenant) {
  return estJour(jourCourant) ? jourCourant : aujourdhui(maintenant);
}

export function voisin(vue, jour, sens) {
  if (vue === 'jour') return ajouterJours(jour, sens);
  if (vue === 'semaine' || vue === 'liste') return ajouterJours(jour, 7 * sens);
  return ajouterMois(jour, vue === 'annee' ? 12 * sens : sens);
}

// Les lignes à dessiner : un mois en 4 à 6 lignes de sept jours, une semaine en une (cinq jours sans les week-ends), un jour en une ligne d'un seul jour.
export function lignesDeLaVue(vue, jour, premier = 1, { weekEnds = true, jours = null } = {}) {
  if (vue === 'jour') return [[{ jour, dansLeMois: true }]];
  if (vue === 'semaine') return [joursDeSemaine(jour, premier, { weekEnds, jours }).map(j => ({ jour: j, dansLeMois: true }))];
  return grilleDuMois(jour, premier);
}

// La période montrée, du premier au dernier jour : le mois entier (sans les jours des mois voisins que la grille complète), la semaine, le jour, l'année ; la Liste, qui défile sans fin,
// dit le jour d'où elle part. Rend { debut, fin } (AAAA-MM-JJ).
export function periodeDe(vue, jour, premier = 1, { weekEnds = true, jours: choisis = null } = {}) {
  if (vue === 'jour') return { debut: jour, fin: jour };
  if (vue === 'annee') return { debut: `${jour.slice(0, 4)}-01-01`, fin: `${jour.slice(0, 4)}-12-31` };
  if (vue === 'liste') { const debut = debutDeSemaine(jour, premier); return { debut, fin: debut }; }
  if (vue === 'semaine') {
    const jours = joursDeSemaine(jour, premier, { weekEnds, jours: choisis });
    return { debut: jours[0], fin: jours[jours.length - 1] };
  }
  return { debut: premierDuMois(jour), fin: dernierDuMois(jour) };
}
