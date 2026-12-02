// La vue Gantt (idée du porteur de Calendrier+ du 02/12/2026) : les jours du mois en colonnes, une ligne par événement qui touche le mois, sa barre du début à la fin, les
// événements groupés par catégorie (dans l'ordre où elles viennent, « sans catégorie » à la fin), triés par début dans chaque groupe. Pur : aucun DOM.
import { ajouterJours, dernierDuMois, ecartEnJours, premierDuMois } from './dates.js';

const comparerTexte = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const comparer = (a, b) => comparerTexte(a.debut, b.debut) || comparerTexte(a.heureDebut || '', b.heureDebut || '') || comparerTexte(a.fin, b.fin) || comparerTexte(a.titre, b.titre)
  || comparerTexte(String(a.id), String(b.id));

// jours : les jours montrés, dans l'ordre (AAAA-MM-JJ). Rend { groupes: [{ cle, lignes: [{ evenement, colDebut, colFin, avant, apres }] }], total } : colDebut et colFin sont les
// colonnes (depuis 0) que la barre couvre, coupées aux bords ; `avant` et `apres` disent qu'elle continue hors des jours montrés.
export function lignesDuGantt(evenements, jours) {
  if (!jours.length) return { groupes: [], total: 0 };
  const [premier, dernier] = [jours[0], jours[jours.length - 1]];
  const visibles = evenements.filter(e => !e.sansDate && e.fin >= premier && e.debut <= dernier).sort(comparer);
  const groupes = new Map();
  for (const evenement of visibles) {
    const cle = evenement.categorie || '';
    if (!groupes.has(cle)) groupes.set(cle, []);
    groupes.get(cle).push({
      evenement,
      colDebut: Math.max(0, ecartEnJours(premier, evenement.debut)),
      colFin: Math.min(jours.length - 1, ecartEnJours(premier, evenement.fin)),
      avant: evenement.debut < premier,
      apres: evenement.fin > dernier,
    });
  }
  const ranges = [...groupes].map(([cle, lignes]) => ({ cle, lignes }));
  ranges.sort((a, b) => Number(a.cle === '') - Number(b.cle === ''));
  return { groupes: ranges, total: visibles.length };
}

// Les jours du mois du jour donné, du premier au dernier.
export function joursDuGantt(jour) {
  const jours = [];
  for (let j = premierDuMois(jour), fin = dernierDuMois(jour); j <= fin; j = ajouterJours(j, 1)) jours.push(j);
  return jours;
}
