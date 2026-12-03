// Le mode « Événements » du Mois et de l'Année (option modeMoisAnnee : 'evenements', idée du porteur de Calendar+ du 03/12 : « même principe qu'à la semaine ») : des cases
// remplies de cartes, en grille qui s'adapte à la largeur. Le Mois : une case par jour qui a quelque chose (son en-tête ouvre le Jour, on y dépose une carte, « Ajouter » y crée) ;
// l'Année : une case par mois (son en-tête ouvre le Mois), chaque carte dit son jour. Les cartes sont celles de la Semaine (vue/cartes.js).
import { h } from '../lien-kit.js';
import { casesDeLAnnee, casesDuMois } from '../noyau/cartes.js';
import { estWeekEnd } from '../noyau/dates.js';
import { libelleJour, majuscule, nomDuMois, titreDuMois } from '../noyau/format.js';
import { accepterSurLaColonne, construireCarte, construireTete } from './cartes.js';
import { demanderCreation } from './saisie.js';

function boutonAjouter(ctx, jour) {
  const bouton = h('button', {
    type: 'button', class: 'cal-cartes-ajouter', dataset: { jour }, title: ctx.t('cal.creerLe', { jour: libelleJour(jour, ctx.langue) }),
    on: { click: () => demanderCreation(ctx, { jour, cellule: bouton, decalage: 0 }) },
  }, h('span', { class: 'cal-icone-plus', 'aria-hidden': 'true' }), ctx.t('cal.ajouter'));
  return bouton;
}

function caseDuJour(ctx, { jour, cartes }) {
  const classes = ['cal-cartes-case', estWeekEnd(jour) ? 'cal-we' : '', jour === ctx.aujourdhui() ? 'cal-aujourdhui-col' : ''];
  const boite = h('section', { class: classes.filter(Boolean).join(' '), dataset: { jour }, 'aria-label': libelleJour(jour, ctx.langue) }, construireTete(ctx, jour, true));
  if (!cartes.length) boite.append(h('div', { class: 'cal-cartes-note' }, ctx.t('cal.rienDePrevu')));
  for (const evenement of cartes) boite.append(construireCarte(ctx, evenement, jour, boite));
  if (ctx.peutAjouter()) boite.append(boutonAjouter(ctx, jour));
  accepterSurLaColonne(ctx, boite, jour);
  return boite;
}

export function construireMoisEnCartes(ctx, jours) {
  const cases = casesDuMois(ctx.modele.evenements, jours, ctx.aujourdhui());
  if (!cases.length) return h('div', { class: 'cal-cartes-grille cal-cartes-vide' }, h('p', { class: 'cal-cartes-note' }, ctx.t('cal.rienCeMois')));
  return h('div', { class: 'cal-cartes-grille' }, cases.map(c => caseDuJour(ctx, c)));
}

function caseDuMois(ctx, { mois, cartes }) {
  const courant = mois.slice(0, 7) === ctx.aujourdhui().slice(0, 7);
  const tete = h('button', { type: 'button', class: 'cal-cartes-tete', title: ctx.t('cal.ouvrirMois', { mois: titreDuMois(mois, ctx.langue) }), on: { click: () => ctx.allerVers('mois', mois) } },
    h('span', { class: 'cal-cartes-nom' }, cartes.length ? ctx.t('cal.nEvenements', { n: cartes.length }) : ''), h('span', { class: 'cal-cartes-date' }, majuscule(nomDuMois(mois, ctx.langue))));
  const boite = h('section', { class: `cal-cartes-case${courant ? ' cal-aujourdhui-col' : ''}${cartes.length ? '' : ' cal-cartes-case-vide'}`, dataset: { mois: mois.slice(0, 7) }, 'aria-label': titreDuMois(mois, ctx.langue) }, tete);
  if (!cartes.length) boite.append(h('div', { class: 'cal-cartes-note' }, ctx.t('cal.rienDePrevu')));
  for (const { evenement, jour } of cartes) boite.append(construireCarte(ctx, evenement, jour, boite, { avecDate: true }));
  return boite;
}

export function construireAnneeEnCartes(ctx) {
  const cases = casesDeLAnnee(ctx.modele.evenements, Number(ctx.etat.jour.slice(0, 4)));
  return h('div', { class: 'cal-cartes-grille cal-cartes-annee' }, cases.map(c => caseDuMois(ctx, c)));
}
