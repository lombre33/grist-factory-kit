// La grille horaire des vues Semaine et Jour : la journée entière, ou la plage d'heures que l'hôte demande (options.plageHoraire), une colonne par jour, des lignes à l'heure et à la
// demi-heure, la ligne de l'heure dans la colonne d'aujourd'hui, des blocs placés à leur heure (côte à côte quand ils se chevauchent ; contre le bord, jamais cachés, quand ils sont hors
// de la plage), glisser pour changer le jour et l'heure (au quart d'heure), tirer le bas d'un bloc pour l'étirer, clic dans une colonne vide pour ajouter à cette heure (dans la saisie
// rapide, ou dans la bulle de l'hôte, ancrée à un bloc fantôme d'une heure).
import { h } from '../lien-kit.js';
import { minuteActuelle } from '../noyau/dates.js';
import { arrondir, blocsDuJour, creneau, dansLaPlage, MINUTES_PAR_JOUR, PAS } from '../noyau/horaire.js';
import { rendreEtirable } from './etirer.js';
import { accepterLeDepot, rendreGlissable } from './glisser.js';
import { demanderCreation } from './saisie.js';

const DUREE_DU_FANTOME = 60;
const DUREE_POUR_LA_FIN = 45;   // un bloc d'au moins trois quarts d'heure dit aussi son heure de fin

export const HEURE_AU_DEFILEMENT = 7;

// La minute du jour sous le curseur, dans la plage montrée.
function minuteSousLeCurseur(colonne, y, plage) {
  const rect = colonne.getBoundingClientRect();
  const [min, max] = [plage.debut * 60, plage.fin * 60];
  if (!rect.height) return min;
  return Math.min(max - 1, Math.max(min, min + Math.round(((y - rect.top) / rect.height) * (max - min))));
}

// La place d'un bloc dans la colonne, en pourcentages de la plage (variables lues par la feuille).
function poser(element, debut, fin, plage) {
  const place = dansLaPlage({ debut, fin }, plage);
  const etendue = (plage.fin - plage.debut) * 60;
  element.style.setProperty('--cal-debut', String((place.haut / etendue) * 100));
  element.style.setProperty('--cal-duree', String((place.hauteur / etendue) * 100));
  return place;
}

function etiquetteDuBloc(ctx, bloc, jour) {
  if (jour !== bloc.evenement.debut) return null;
  const finVisible = jour === bloc.evenement.fin && bloc.fin - bloc.debut >= DUREE_POUR_LA_FIN;
  if (!finVisible) return [h('span', { class: 'cal-heure' }, ctx.ecrireHeure(bloc.debut)), ' '];
  // Le début et la fin sur leur propre ligne, coupés par « … » plutôt que d'écraser le titre dans un bloc étroit.
  return [h('span', { class: 'cal-heure cal-heure-ligne' }, `${ctx.ecrireHeure(bloc.debut)} – ${ctx.ecrireHeure(bloc.fin)}`), ' '];
}

function construireBloc(ctx, bloc, jour, colonne, plage) {
  const evenement = bloc.evenement;
  const modifiable = !ctx.lectureSeule && evenement.modifiable;
  const ouvrir = () => ctx.ouvrir(evenement.id, element);
  const element = h('div', {
    class: `cal-bloc${modifiable ? '' : ' cal-grise'}`, role: 'button', tabindex: '0', dataset: { id: String(evenement.id) },
    title: modifiable ? evenement.titre : `${evenement.titre} · ${ctx.t(ctx.lectureSeule ? 'cal.lectureSeule' : 'cal.nonModifiable')}`,
    vars: { '--cal-rang': bloc.colonne, '--cal-rangs': bloc.colonnes },
    on: { click: ouvrir, keydown: touche => { if (!touche.shiftKey && (touche.key === 'Enter' || touche.key === ' ')) { touche.preventDefault(); ouvrir(); } } },
  }, etiquetteDuBloc(ctx, bloc, jour), evenement.titre || ctx.t('cal.sansTitre'));
  const place = poser(element, bloc.debut, bloc.fin, plage);
  if (place.hors) {
    element.classList.add('cal-hors-plage');
    element.dataset.hors = place.hors;
    element.title = `${ctx.ecrireHeure(bloc.debut)} – ${ctx.ecrireHeure(bloc.fin)} · ${element.title}`;
  }
  const minuteSous = y => minuteSousLeCurseur(colonne, y, plage);
  if (modifiable) {
    rendreGlissable(element, { id: evenement.id, jours: null, zone: null, glisse: ctx.glisse });
    element.addEventListener('dragstart', glisser => { if (!glisser.defaultPrevented) ctx.glisse.courant = { id: evenement.id, saisi: { jour, minute: minuteSous(glisser.clientY) } }; });
    rendreEtirable(ctx, element, { bloc, jour, minuteSous, placer: (debut, fin) => poser(element, debut, fin, plage) });
  }
  ctx.appliquerCouleur(element, evenement);
  return element;
}

// Le bloc fantôme d'une création demandée à l'hôte : où l'événement prendra place, le temps que sa bulle reste ouverte. Rien à cliquer : l'ancre de la bulle, et un repère.
function construireFantome(ctx, colonne, minute, plage) {
  const fantome = h('div', { class: 'cal-bloc cal-fantome', 'aria-hidden': 'true', vars: { '--cal-rang': 0, '--cal-rangs': 1 } },
    h('span', { class: 'cal-heure' }, ctx.ecrireHeure(minute)), ' ', ctx.t('cal.sansTitre'));
  poser(fantome, minute, Math.min(minute + DUREE_DU_FANTOME, MINUTES_PAR_JOUR), plage);
  colonne.append(fantome);
  return fantome;
}

// La ligne de l'heure : dans la colonne d'aujourd'hui, à la minute de l'horloge, si elle tombe dans la plage. Rien sinon.
export function placerMaintenant(ctx, racine) {
  const plage = ctx.plage();
  const minute = minuteActuelle(ctx.options.maintenant);
  const dedans = minute >= plage.debut * 60 && minute < plage.fin * 60;
  for (const ligne of racine.querySelectorAll('.cal-maintenant')) {
    ligne.hidden = !dedans;
    ligne.style.setProperty('--cal-debut', String(((minute - plage.debut * 60) / ((plage.fin - plage.debut) * 60)) * 100));
  }
}

function surveillerDepots(ctx, colonne, jour, plage) {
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
    ctx.deposerHoraire(jour, arrondir(minuteSousLeCurseur(colonne, glisser.clientY, plage)));
  });
}

function construireColonne(ctx, jour, plage) {
  const aujourdhui = jour === ctx.aujourdhui();
  const colonne = h('div', { class: `cal-colonne${aujourdhui ? ' cal-aujourdhui-fond' : ''}`, dataset: { jour } });
  for (const bloc of blocsDuJour(ctx.modele.evenements, jour)) colonne.append(construireBloc(ctx, bloc, jour, colonne, plage));
  if (aujourdhui) colonne.append(h('div', { class: 'cal-maintenant', 'aria-hidden': 'true' }));
  colonne.addEventListener('click', clic => {
    if (clic.target !== colonne || !ctx.peutAjouter()) return;
    const minute = Math.floor(minuteSousLeCurseur(colonne, clic.clientY, plage) / PAS) * PAS;
    const rect = colonne.getBoundingClientRect();
    const pointe = { getBoundingClientRect: () => ({ left: rect.left, top: clic.clientY, width: rect.width, height: 0, bottom: clic.clientY }) };
    const { debut, fin } = creneau(jour, minute);
    demanderCreation(ctx, { jour, cellule: pointe, debut, fin, decalage: 0, fantome: () => construireFantome(ctx, colonne, minute, plage) });
  });
  surveillerDepots(ctx, colonne, jour, plage);
  return colonne;
}

export function construireHoraire(ctx, jours) {
  const plage = ctx.plage();
  const heures = Array.from({ length: plage.fin - plage.debut }, (_, i) => plage.debut + i);
  const etiquettes = h('div', { class: 'cal-etiquettes', 'aria-hidden': 'true' }, heures.map(heure => h('div', { class: 'cal-etiquette' }, heure === plage.debut ? '' : ctx.ecrireHeure(heure * 60))));
  const colonnes = h('div', { class: 'cal-colonnes', vars: { '--cal-n': jours.length } }, jours.map(jour => construireColonne(ctx, jour, plage)));
  const grille = h('div', { class: 'cal-heures', vars: { '--cal-heures-n': heures.length } }, etiquettes, colonnes);
  placerMaintenant(ctx, grille);
  return grille;
}
