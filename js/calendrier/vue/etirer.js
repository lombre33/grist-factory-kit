// Étirer un bloc de la grille horaire par son bas (maquette v4.1) : une poignée au pied du bloc, que l'on tire à la souris ou au doigt (au quart d'heure, le bloc suit pendant le
// geste) ; au clavier, Maj + ↓ ou Maj + ↑ sur le bloc allonge ou raccourcit d'un quart d'heure. La fin passe à l'hôte par onDeplacer, comme un déplacement : refusée, le bloc revient.
import { h } from '../lien-kit.js';
import { PAS } from '../noyau/horaire.js';

// La minute où finit le bloc ce jour-là : celle de l'événement s'il finit ce jour, sinon minuit (le bloc va jusqu'au bas de la colonne).
const minuteDeFin = (bloc, jour) => (jour === bloc.evenement.fin ? bloc.fin : 24 * 60);

// `minuteSous(y)` : la minute du jour sous le curseur ; `placer(debut, fin)` : redessine le bloc pendant le geste (minutes du jour).
export function rendreEtirable(ctx, element, { bloc, jour, minuteSous, placer }) {
  const evenement = bloc.evenement;
  if (jour !== evenement.fin || !evenement.avecHeure) return;
  const poignee = h('span', { class: 'cal-poignee', 'aria-hidden': 'true', draggable: 'false' });
  let geste = null;
  const finir = valider => {
    if (!geste) return;
    const { fin } = geste;
    geste = null;
    element.classList.remove('cal-etire');
    if (valider && fin !== bloc.fin) ctx.etirer(evenement.id, jour, fin);
    else placer(bloc.debut, bloc.fin);
  };
  poignee.addEventListener('pointerdown', appui => {
    if (appui.button !== 0) return;
    appui.preventDefault();
    appui.stopPropagation();
    if (poignee.setPointerCapture) poignee.setPointerCapture(appui.pointerId);
    geste = { fin: bloc.fin };
    element.classList.add('cal-etire');
  });
  poignee.addEventListener('pointermove', mouvement => {
    if (!geste) return;
    geste.fin = Math.max(bloc.debut + PAS, Math.round(minuteSous(mouvement.clientY) / PAS) * PAS);
    placer(bloc.debut, geste.fin);
  });
  poignee.addEventListener('pointerup', () => finir(true));
  poignee.addEventListener('pointercancel', () => finir(false));
  // Le clic qui suit le relâchement n'ouvre pas la fiche, et la poignée ne lance jamais le glisser du bloc.
  poignee.addEventListener('click', clic => clic.stopPropagation());
  element.addEventListener('dragstart', glisser => { if (geste || glisser.target === poignee) glisser.preventDefault(); });
  element.addEventListener('keydown', touche => {
    if (!touche.shiftKey || (touche.key !== 'ArrowDown' && touche.key !== 'ArrowUp')) return;
    touche.preventDefault();
    ctx.etirer(evenement.id, jour, minuteDeFin(bloc, jour) + (touche.key === 'ArrowDown' ? PAS : -PAS));
  });
  element.append(poignee);
}
