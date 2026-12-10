// Les bords d'une barre du Gantt (demande du porteur de Calendrier+ du 10/12/2026 : « avoir des poignées pour agrandir l'événement à gauche et à droite ») : une poignée à chaque bout, que
// l'on tire à la souris ou au doigt (la barre suit le jour sous le curseur pendant le geste, le début ou la fin s'écrit au lâcher) ; au clavier, Maj + ← / → allonge ou raccourcit la fin
// d'un jour, Maj + Alt + ← / → le début. Le calcul est celui du noyau (deplacement.js, `redimensionner`) : l'hôte l'exécute par onDeplacer, comme un déplacement ; refusé, la barre revient.
import { h } from '../lien-kit.js';
import { ajouterJours } from '../noyau/dates.js';
import { ajusterPiste } from './gantt-etiquette.js';
import { jourSousLeCurseur } from './glisser.js';

// Place la barre sur les colonnes données (depuis 0) ; la piste garde les mêmes bornes pour l'étiquette posée à côté.
function poser(piste, barre, debut, fin) {
  barre.style.setProperty('--cal-col', debut + 1);
  barre.style.setProperty('--cal-span', fin - debut + 1);
  piste.style.setProperty('--cal-debut', debut);
  piste.style.setProperty('--cal-fin', fin);
  ajusterPiste(piste);
}

// Les colonnes pendant le geste : le bord tiré suit le jour sous le curseur, sans passer l'autre bord (un événement dure un jour au moins).
const colonnesPendant = (bord, ligne, colonne) => (bord === 'fin' ? [ligne.colDebut, Math.max(ligne.colDebut, colonne)] : [Math.min(ligne.colFin, colonne), ligne.colFin]);

// À appeler avant `rendreGlissable` : tant qu'un bord est tiré, le glisser HTML5 de la barre ne démarre pas (et son écouteur, après celui-ci, n'est pas appelé).
export function ajouterPoignees(ctx, barre, { ligne, jours, piste }) {
  const { evenement } = ligne;
  let geste = null;
  let etoufferLeClic = false;   // le clic qui suit un geste où le bord a bougé n'ouvre pas la fiche ; un simple clic sur une poignée l'ouvre, comme sur la barre
  barre.addEventListener('dragstart', glisser => {
    if (!geste) return;
    glisser.preventDefault();
    glisser.stopImmediatePropagation();
  });
  const finir = valider => {
    if (!geste) return;
    const { bord, jour, deplace } = geste;
    etoufferLeClic = deplace;
    geste = null;
    barre.classList.remove('cal-gantt-etire');
    if (valider && jour && jour !== evenement[bord]) ctx.redimensionner(evenement.id, bord, jour);
    else poser(piste, barre, ligne.colDebut, ligne.colFin);
  };
  // La barre ne montre pas le bord d'un événement qui continue hors du mois : pas de poignée de ce côté.
  for (const bord of ['debut', 'fin'].filter(b => !(b === 'debut' ? ligne.avant : ligne.apres))) {
    const poignee = h('span', { class: `cal-gantt-poignee cal-gantt-poignee-${bord}`, 'aria-hidden': 'true', draggable: 'false' });
    poignee.addEventListener('pointerdown', appui => {
      if (appui.button !== 0) return;
      appui.preventDefault();
      appui.stopPropagation();
      if (poignee.setPointerCapture) poignee.setPointerCapture(appui.pointerId);
      geste = { bord, jour: null, deplace: false };
      barre.classList.add('cal-gantt-etire');
    });
    poignee.addEventListener('pointermove', mouvement => {
      if (!geste) return;
      geste.jour = jourSousLeCurseur(piste, jours, mouvement.clientX);
      const colonne = jours.indexOf(geste.jour);
      if (colonne !== (bord === 'fin' ? ligne.colFin : ligne.colDebut)) geste.deplace = true;
      poser(piste, barre, ...colonnesPendant(bord, ligne, colonne));
    });
    poignee.addEventListener('pointerup', () => finir(true));
    poignee.addEventListener('pointercancel', () => finir(false));
    poignee.addEventListener('click', clic => {
      if (!etoufferLeClic) return;
      etoufferLeClic = false;
      clic.stopPropagation();
    });
    barre.append(poignee);
  }
}

// Maj + ← / → : la fin un jour plus tôt ou plus tard ; Maj + Alt + ← / → : le début. Rend vrai quand la touche est prise.
export function bordAuClavier(ctx, evenement, touche) {
  if (!touche.shiftKey || (touche.key !== 'ArrowLeft' && touche.key !== 'ArrowRight')) return false;
  touche.preventDefault();
  const bord = touche.altKey ? 'debut' : 'fin';
  ctx.redimensionner(evenement.id, bord, ajouterJours(evenement[bord], touche.key === 'ArrowLeft' ? -1 : 1));
  return true;
}
