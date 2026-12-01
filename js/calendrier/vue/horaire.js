// La grille horaire des vues Semaine et Jour : 24 heures de haut, une colonne par jour, des blocs placés à leur heure (côte à côte quand ils se chevauchent), glisser pour changer le
// jour et l'heure (au quart d'heure), clic dans une colonne vide pour ajouter à cette heure (dans la saisie rapide, ou dans la bulle de l'hôte, ancrée à un bloc fantôme d'une heure).
import { h } from '../lien-kit.js';
import { arrondir, blocsDuJour, creneau, enHeure, MINUTES_PAR_JOUR } from '../noyau/horaire.js';
import { accepterLeDepot, rendreGlissable } from './glisser.js';
import { demanderCreation } from './saisie.js';

const DUREE_DU_FANTOME = 60;

export const HEURE_AU_DEFILEMENT = 7;
const HEURES = Array.from({ length: 24 }, (_, i) => i);

function minuteSousLeCurseur(colonne, y) {
  const rect = colonne.getBoundingClientRect();
  if (!rect.height) return 0;
  return Math.min(MINUTES_PAR_JOUR - 1, Math.max(0, Math.round(((y - rect.top) / rect.height) * MINUTES_PAR_JOUR)));
}

function construireBloc(ctx, bloc, jour, colonne) {
  const evenement = bloc.evenement;
  const modifiable = !ctx.lectureSeule && evenement.modifiable;
  const ouvrir = () => ctx.ouvrir(evenement.id, element);
  const element = h('div', {
    class: `cal-bloc${modifiable ? '' : ' cal-grise'}`, role: 'button', tabindex: '0', dataset: { id: String(evenement.id) },
    title: modifiable ? evenement.titre : `${evenement.titre} · ${ctx.t(ctx.lectureSeule ? 'cal.lectureSeule' : 'cal.nonModifiable')}`,
    vars: { '--cal-debut': (bloc.debut / MINUTES_PAR_JOUR) * 100, '--cal-duree': ((bloc.fin - bloc.debut) / MINUTES_PAR_JOUR) * 100, '--cal-rang': bloc.colonne, '--cal-rangs': bloc.colonnes },
    on: { click: ouvrir, keydown: touche => { if (touche.key === 'Enter' || touche.key === ' ') { touche.preventDefault(); ouvrir(); } } },
  }, jour === evenement.debut ? [h('span', { class: 'cal-heure' }, enHeure(bloc.debut)), ' '] : null, evenement.titre || ctx.t('cal.sansTitre'));
  if (modifiable) {
    rendreGlissable(element, { id: evenement.id, jours: null, zone: null, glisse: ctx.glisse });
    element.addEventListener('dragstart', glisser => { ctx.glisse.courant = { id: evenement.id, saisi: { jour, minute: minuteSousLeCurseur(colonne, glisser.clientY) } }; });
  }
  ctx.appliquerCouleur(element, evenement);
  return element;
}

// Le bloc fantôme d'une création demandée à l'hôte : où l'événement prendra place, le temps que sa bulle reste ouverte. Rien à cliquer : l'ancre de la bulle, et un repère.
function construireFantome(ctx, colonne, minute) {
  const duree = Math.min(DUREE_DU_FANTOME, MINUTES_PAR_JOUR - minute);
  const fantome = h('div', {
    class: 'cal-bloc cal-fantome', 'aria-hidden': 'true',
    vars: { '--cal-debut': (minute / MINUTES_PAR_JOUR) * 100, '--cal-duree': (duree / MINUTES_PAR_JOUR) * 100, '--cal-rang': 0, '--cal-rangs': 1 },
  }, h('span', { class: 'cal-heure' }, enHeure(minute)), ' ', ctx.t('cal.sansTitre'));
  colonne.append(fantome);
  return fantome;
}

function construireColonne(ctx, jour) {
  const aujourdhui = jour === ctx.aujourdhui();
  const colonne = h('div', { class: `cal-colonne${aujourdhui ? ' cal-aujourdhui-fond' : ''}`, dataset: { jour } });
  for (const bloc of blocsDuJour(ctx.modele.evenements, jour)) colonne.append(construireBloc(ctx, bloc, jour, colonne));
  colonne.addEventListener('click', clic => {
    if (clic.target !== colonne || !ctx.peutAjouter()) return;
    const minute = Math.floor(minuteSousLeCurseur(colonne, clic.clientY) / 15) * 15;
    const rect = colonne.getBoundingClientRect();
    const pointe = { getBoundingClientRect: () => ({ left: rect.left, top: clic.clientY, width: rect.width, height: 0, bottom: clic.clientY }) };
    const { debut, fin } = creneau(jour, minute);
    demanderCreation(ctx, { jour, cellule: pointe, debut, fin, decalage: 0, fantome: () => construireFantome(ctx, colonne, minute) });
  });
  colonne.addEventListener('dragover', glisser => {
    if (!ctx.glisse.courant) return;
    accepterLeDepot(glisser);
    colonne.classList.add('cal-survol');
  });
  colonne.addEventListener('dragleave', glisser => { if (!colonne.contains(glisser.relatedTarget)) colonne.classList.remove('cal-survol'); });
  colonne.addEventListener('drop', glisser => {
    if (!ctx.glisse.courant) return;
    glisser.preventDefault();
    colonne.classList.remove('cal-survol');
    ctx.deposerHoraire(jour, arrondir(minuteSousLeCurseur(colonne, glisser.clientY)));
  });
  return colonne;
}

export function construireHoraire(ctx, jours) {
  const etiquettes = h('div', { class: 'cal-etiquettes', 'aria-hidden': 'true' }, HEURES.map(heure => h('div', { class: 'cal-etiquette' }, heure ? enHeure(heure * 60) : '')));
  const colonnes = h('div', { class: 'cal-colonnes', vars: { '--cal-n': jours.length } }, jours.map(jour => construireColonne(ctx, jour)));
  return h('div', { class: 'cal-heures' }, etiquettes, colonnes);
}
