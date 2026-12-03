// Le mode « Événements » des vues Semaine et Jour (maquette v4.1, l'agenda PUI) : une colonne de cartes par jour, ce qui dure toute la journée d'abord, puis par heure ; un jour vide, entre
// des jours remplis ou un week-end, se réduit à une colonne mince. Et l'heure à écrire sur une carte, un jour donné. Pur : aucun DOM.
import { estWeekEnd } from './dates.js';
import { enMinutes } from './horaire.js';

const comparerTexte = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// Ce qui se passe un jour : toute la journée (sans heure, ou commencé avant et fini après ce jour) d'abord, puis par heure de début, puis par titre.
export function cartesDuJour(evenements, jour) {
  const heure = e => (e.avecHeure && e.debut === jour && e.heureDebut ? e.heureDebut : '');
  return evenements
    .filter(e => !e.sansDate && e.debut <= jour && jour <= e.fin)
    .sort((a, b) => comparerTexte(heure(a), heure(b)) || comparerTexte(a.titre, b.titre) || comparerTexte(String(a.id), String(b.id)));
}

// L'heure d'une carte ce jour-là : { sorte, debut, fin } en minutes. `journee` : sans heure, ou un jour au milieu ; `jour` : commence et finit ce jour (fin null si elle n'est pas dite) ;
// `debut` : commence ce jour et finit plus tard ; `fin` : a commencé avant et finit ce jour.
export function heureDeLaCarte(evenement, jour) {
  if (!evenement.avecHeure) return { sorte: 'journee', debut: null, fin: null };
  const [premier, dernier] = [evenement.debut === jour, evenement.fin === jour];
  const debut = premier && evenement.heureDebut ? enMinutes(evenement.heureDebut) : null;
  const fin = dernier && evenement.heureFin ? enMinutes(evenement.heureFin) : null;
  if (premier && dernier) return { sorte: debut === null ? 'journee' : 'jour', debut, fin: fin !== null && fin > debut ? fin : null };
  if (premier && debut !== null) return { sorte: 'debut', debut, fin: null };
  if (dernier && fin !== null) return { sorte: 'fin', debut: null, fin };
  return { sorte: 'journee', debut: null, fin: null };
}

// Les colonnes : { jour, cartes, mince }. Une colonne est mince quand son jour est vide et que c'est un week-end ou qu'un autre jour a quelque chose (jamais dans la vue Jour).
export function colonnesDeCartes(evenements, jours) {
  const colonnes = jours.map(jour => ({ jour, cartes: cartesDuJour(evenements, jour) }));
  const remplie = colonnes.some(colonne => colonne.cartes.length);
  return colonnes.map(colonne => ({ ...colonne, mince: jours.length > 1 && !colonne.cartes.length && (estWeekEnd(colonne.jour) || remplie) }));
}

// Les onglets des jours au clavier (motif des onglets de l'ARIA) : → et ← passent au jour voisin (du dernier au premier et inversement), Début et Fin au premier et au dernier.
// Rend le jour choisi, ou null pour une autre touche (elle garde son effet ordinaire).
const PAS_DES_FLECHES = { ArrowRight: 1, ArrowLeft: -1 };
export function ongletVoisin(jours, courant, touche) {
  if (!jours.length) return null;
  if (touche === 'Home') return jours[0];
  if (touche === 'End') return jours.at(-1);
  const pas = PAS_DES_FLECHES[touche];
  if (!pas) return null;
  const rang = Math.max(0, jours.indexOf(courant));
  return jours[(rang + pas + jours.length) % jours.length];
}

// Le mode « Événements » du Mois et de l'Année (option modeMoisAnnee : 'evenements') : des cases remplies de cartes, sur le principe de la Semaine.
// Le Mois : une case par jour du mois qui a quelque chose (aujourd'hui aussi, vide, pour s'y retrouver), dans l'ordre. `jours` : les jours du mois (AAAA-MM-JJ).
export function casesDuMois(evenements, jours, aujourdhui = null) {
  return jours.map(jour => ({ jour, cartes: cartesDuJour(evenements, jour) })).filter(c => c.cartes.length || c.jour === aujourdhui);
}

// L'Année : douze cases, une par mois, avec les événements qui le touchent (par date de début, puis par titre) et le jour à écrire sur chaque carte (son début, ou le 1er du mois
// quand il a commencé avant).
export function casesDeLAnnee(evenements, annee) {
  return Array.from({ length: 12 }, (_, i) => {
    const mois = `${annee}-${String(i + 1).padStart(2, '0')}`;
    const [premier, dernier] = [`${mois}-01`, `${mois}-31`];
    const cartes = evenements.filter(e => !e.sansDate && e.debut <= dernier && e.fin >= premier)
      .sort((a, b) => comparerTexte(a.debut, b.debut) || comparerTexte(a.heureDebut ?? '', b.heureDebut ?? '') || comparerTexte(a.titre, b.titre) || comparerTexte(String(a.id), String(b.id)))
      .map(evenement => ({ evenement, jour: evenement.debut < premier ? premier : evenement.debut }));
    return { mois: premier, cartes };
  });
}
