// La vue Année (maquette v4.1) : douze petits mois, chacun avec le nombre de ses événements, chaque jour teinté selon ce qu'il porte (rien, 1, 2 ou 3, 4 et plus). Pur : aucun DOM.
import { ajouterJours, dernierDuMois, joursDuMois, rangDansLaSemaine } from './dates.js';

const deux = n => String(n).padStart(2, '0');

// Le niveau de teinte d'un jour : 0 (rien), 1 (un), 2 (deux ou trois), 3 (quatre et plus).
export const niveauDuJour = nombre => (nombre >= 4 ? 3 : nombre >= 2 ? 2 : nombre > 0 ? 1 : 0);

// Combien d'événements tombent chaque jour de l'année : Map(AAAA-MM-JJ → nombre). Un événement de plusieurs jours compte sur chacun.
export function nombresParJour(evenements, annee) {
  const [premier, dernier] = [`${annee}-01-01`, `${annee}-12-31`];
  const nombres = new Map();
  for (const e of evenements) {
    if (e.sansDate || e.fin < premier || e.debut > dernier) continue;
    for (let jour = e.debut < premier ? premier : e.debut; jour <= e.fin && jour <= dernier; jour = ajouterJours(jour, 1)) nombres.set(jour, (nombres.get(jour) || 0) + 1);
  }
  return nombres;
}

// Les douze mois de l'année : { mois (AAAA-MM-01), nombre (événements qui touchent le mois), cases }. Les cases suivent la semaine (lundi d'abord par défaut) : des cases vides (jour null)
// avant le premier du mois, puis { jour, nombre, niveau }.
export function moisDeLAnnee(evenements, annee, premierJour = 1) {
  const an = String(annee).padStart(4, '0');
  const nombres = nombresParJour(evenements, an);
  return Array.from({ length: 12 }, (_, i) => {
    const mois = `${an}-${deux(i + 1)}-01`;
    const fin = dernierDuMois(mois);
    const vides = Array.from({ length: rangDansLaSemaine(mois, premierJour) }, () => ({ jour: null, nombre: 0, niveau: 0 }));
    const jours = Array.from({ length: joursDuMois(Number(an), i + 1) }, (_, j) => {
      const jour = `${an}-${deux(i + 1)}-${deux(j + 1)}`;
      const nombre = nombres.get(jour) || 0;
      return { jour, nombre, niveau: niveauDuJour(nombre) };
    });
    const nombre = evenements.filter(e => !e.sansDate && e.debut <= fin && e.fin >= mois).length;
    return { mois, nombre, cases: [...vides, ...jours] };
  });
}
