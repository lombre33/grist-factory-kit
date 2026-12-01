// L'en-tête des vues Semaine et Jour (maquette v4.1) : au-dessus de chaque colonne, le jour en abrégé puis son numéro en grand, aujourd'hui dans un rond de la couleur d'accent, le week-end en
// gris ; dans le coin, le fuseau que l'hôte donne (options.fuseau, « UTC+1 »). Le numéro de semaine passe dans le titre que l'hôte écrit ; sans barre de l'hôte, le coin le garde. En Semaine,
// un clic sur un jour l'ouvre en vue Jour.
import { h } from '../lien-kit.js';
import { estWeekEnd, semaineDeLaLigne } from '../noyau/dates.js';
import { libelleJour, nomCourt, numeroDuJour } from '../noyau/format.js';

// Le texte du coin : le fuseau s'il est donné ; sinon le numéro de semaine, seulement quand le module dessine sa barre (sinon il est dans le titre de l'hôte).
function texteDuCoin(ctx, jours) {
  const { fuseau, barre, numerosSemaine } = ctx.options;
  if (typeof fuseau === 'string' && fuseau.trim()) return fuseau.trim().slice(0, 16);
  if (ctx.etat.vue !== 'semaine' || barre === false || numerosSemaine === false) return '';
  return ctx.t('cal.semaineNumero', { n: semaineDeLaLigne(jours) });
}

function teteDuJour(ctx, jour, cliquable) {
  const aujourdhui = jour === ctx.aujourdhui();
  const classes = ['cal-tete-jour', aujourdhui ? 'cal-tete-aujourdhui' : '', estWeekEnd(jour) ? 'cal-tete-we' : ''].filter(Boolean).join(' ');
  const contenu = [h('span', { class: 'cal-tete-nom' }, nomCourt(jour, ctx.langue)), h('span', { class: 'cal-tete-num' }, numeroDuJour(jour))];
  if (!cliquable) return h('div', { class: classes, role: 'columnheader', 'aria-current': aujourdhui ? 'date' : undefined, dataset: { jour } }, contenu);
  return h('button', {
    type: 'button', class: classes, role: 'columnheader', dataset: { jour }, 'aria-current': aujourdhui ? 'date' : undefined,
    title: ctx.t('cal.ouvrirJour', { jour: libelleJour(jour, ctx.langue) }), on: { click: () => ctx.allerVers('jour', jour) },
  }, contenu);
}

export function construireEntete(ctx, jours) {
  const cliquable = ctx.etat.vue === 'semaine';
  return h('div', { class: 'cal-ligne cal-tete', role: 'row' },
    h('div', { class: 'cal-sem cal-coin' }, texteDuCoin(ctx, jours)),
    h('div', { class: 'cal-tetes', vars: { '--cal-n': jours.length } }, jours.map(jour => teteDuJour(ctx, jour, cliquable))));
}
