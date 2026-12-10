// Déplacer un événement sur un autre jour : l'écart entre le début et la fin est conservé, les heures aussi. Le module ne fait que calculer : l'hôte écrit dans Grist.
import { ajouterJours, ecartEnJours, ecrireMoment } from './dates.js';

// `jourSaisi` : le jour de l'événement sous le doigt quand le glisser a commencé (hors de l'événement, le premier jour est pris) ; `jourDepose` : le jour visé.
// Rend { id, debut, fin } (des textes AAAA-MM-JJ ou AAAA-MM-JJTHH:mm), ou null quand rien ne change.
export function deplacer(evenement, jourSaisi, jourDepose) {
  if (evenement.modifiable === false) return null;
  if (evenement.sansDate) return { id: evenement.id, debut: jourDepose, fin: jourDepose };
  const saisi = jourSaisi >= evenement.debut && jourSaisi <= evenement.fin ? jourSaisi : evenement.debut;
  const ecart = ecartEnJours(saisi, jourDepose);
  if (ecart === 0) return null;
  return {
    id: evenement.id,
    debut: ecrireMoment(ajouterJours(evenement.debut, ecart), evenement.heureDebut),
    fin: ecrireMoment(ajouterJours(evenement.fin, ecart), evenement.heureFin),
  };
}

// Une fin qui ne précède pas le début : un jour plus tard, ou le même jour avec une heure de fin qui ne précède pas celle du début (la règle de `normaliser`).
const bienOrdonne = (evenement, debut, fin) => debut < fin || (debut === fin && (evenement.heureDebut || '') <= (evenement.heureFin || ''));

// Allonger ou raccourcir un événement en tirant l'un de ses bords (les poignées de la vue Gantt, demande du porteur de Calendrier+ du 10/12/2026) : `bord` vaut 'debut' ou 'fin', `jour`
// est le jour où le bord est posé. L'autre bord et les heures ne bougent pas. Un événement dure un jour au moins : le bord tiré s'arrête au jour de l'autre, ou un jour avant (après)
// quand l'heure l'y oblige. Rend { id, debut, fin } (des textes AAAA-MM-JJ ou AAAA-MM-JJTHH:mm), ou null quand rien ne change.
export function redimensionner(evenement, bord, jour) {
  if (evenement.modifiable === false || evenement.sansDate || (bord !== 'debut' && bord !== 'fin')) return null;
  let { debut, fin } = evenement;
  if (bord === 'debut') {
    debut = jour < fin ? jour : fin;
    if (!bienOrdonne(evenement, debut, fin)) debut = ajouterJours(fin, -1);
  } else {
    fin = jour > debut ? jour : debut;
    if (!bienOrdonne(evenement, debut, fin)) fin = ajouterJours(debut, 1);
  }
  if (debut === evenement.debut && fin === evenement.fin) return null;
  return { id: evenement.id, debut: ecrireMoment(debut, evenement.heureDebut), fin: ecrireMoment(fin, evenement.heureFin) };
}
