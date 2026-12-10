// La vue Gantt (idée du porteur de Calendrier+ du 02/12/2026) : à gauche le titre de chaque événement, à droite les jours du mois en colonnes et sa barre du début à la fin ; les
// événements groupés par catégorie. Une barre s'ouvre au clic ou à Entrée, se glisse sur un autre jour de sa ligne, ou se décale d'un jour au clavier (Alt + ← / →) ; ses deux poignées
// (et Maj + ← / →, Maj + Alt + ← / →) changent la fin ou le début (gantt-bords.js) ; un titre trop long pour la barre se pose à côté d'elle (gantt-etiquette.js). Le calcul est celui du
// noyau (deplacement.js), refusé par l'hôte elle revient. Aucun rôle de tableau : chaque ligne est un groupe, chaque barre un bouton qui dit ses dates.
import { h } from '../lien-kit.js';
import { ajouterJours, estWeekEnd } from '../noyau/dates.js';
import { libelleJour, nomCourt, numeroDuJour } from '../noyau/format.js';
import { joursDuGantt, lignesDuGantt } from '../noyau/gantt.js';
import { ajouterPoignees, bordAuClavier } from './gantt-bords.js';
import { accepterDepots, rendreGlissable } from './glisser.js';

const classesDuJour = (ctx, jour) => [estWeekEnd(jour) ? 'cal-gantt-we' : '', jour === ctx.aujourdhui() ? 'cal-gantt-aujourdhui' : ''].filter(Boolean).join(' ');

function entete(ctx, jours) {
  const cases = jours.map(jour => h('div', { class: `cal-gantt-jour ${classesDuJour(ctx, jour)}`.trim(), title: libelleJour(jour, ctx.langue), dataset: { jour } },
    h('span', { class: 'cal-gantt-initiale' }, nomCourt(jour, ctx.langue).slice(0, 1)), h('span', { class: 'cal-gantt-numero' }, numeroDuJour(jour))));
  // Caché des lecteurs d'écran : chaque barre dit ses dates entières. Placé après le corps dans la page pour se dessiner par-dessus en défilant (aucun z-index en dur).
  return h('div', { class: 'cal-gantt-entete', 'aria-hidden': 'true' }, h('div', { class: 'cal-gantt-coin' }, ctx.t('cal.ganttEvenement')), h('div', { class: 'cal-gantt-jours' }, cases));
}

// Alt + ← / → : un jour plus tôt ou plus tard, par le même chemin qu'un glisser (le jour saisi est le début, le dépôt le jour d'à côté). Avec Maj en plus, c'est le début qui change
// (gantt-bords.js).
function decalerAuClavier(ctx, evenement, touche) {
  if (!touche.altKey || touche.shiftKey || (touche.key !== 'ArrowLeft' && touche.key !== 'ArrowRight')) return;
  touche.preventDefault();
  ctx.glisse.courant = { id: evenement.id, jourSaisi: evenement.debut };
  ctx.deposer(ajouterJours(evenement.debut, touche.key === 'ArrowLeft' ? -1 : 1));
  ctx.glisse.courant = null;
}

function barre(ctx, ligne, jours, piste) {
  const { evenement } = ligne;
  const modifiable = !ctx.lectureSeule && evenement.modifiable;
  const dates = evenement.debut === evenement.fin ? libelleJour(evenement.debut, ctx.langue) : `${libelleJour(evenement.debut, ctx.langue)} → ${libelleJour(evenement.fin, ctx.langue)}`;
  const classes = ['cal-gantt-barre', ligne.avant ? 'cal-evt-avant' : '', ligne.apres ? 'cal-evt-apres' : '', modifiable ? '' : 'cal-grise'].filter(Boolean).join(' ');
  const element = h('div', {
    class: classes, role: 'button', tabindex: '0', dataset: { id: String(evenement.id) },
    'aria-label': `${evenement.titre || ctx.t('cal.sansTitre')} · ${dates}`,
    title: modifiable ? `${evenement.titre} · ${ctx.t('cal.ganttDecaler')}` : `${evenement.titre} · ${ctx.t(ctx.lectureSeule ? 'cal.lectureSeule' : 'cal.nonModifiable')}`,
    vars: { '--cal-col': ligne.colDebut + 1, '--cal-span': ligne.colFin - ligne.colDebut + 1 },
    on: {
      click: () => ctx.ouvrir(evenement.id, element),
      keydown: touche => {
        if (touche.key === 'Enter' || touche.key === ' ') { touche.preventDefault(); ctx.ouvrir(evenement.id, element); return; }
        if (modifiable && !bordAuClavier(ctx, evenement, touche)) decalerAuClavier(ctx, evenement, touche);
      },
    },
  }, evenement.titre || ctx.t('cal.sansTitre'));
  if (modifiable) {
    ajouterPoignees(ctx, element, { ligne, jours, piste });   // avant le glisser : son écouteur de dragstart passe le premier
    rendreGlissable(element, { id: evenement.id, jours, zone: piste, glisse: ctx.glisse });
  }
  ctx.appliquerCouleur(element, evenement);
  return element;
}

function ligneDuGantt(ctx, ligne, jours) {
  const { evenement } = ligne;
  const cases = jours.map((jour, i) => h('div', { class: `cal-gantt-case ${classesDuJour(ctx, jour)}`.trim(), 'aria-hidden': 'true', dataset: { jour }, vars: { '--cal-col': i + 1 } }));
  const piste = h('div', { class: 'cal-gantt-piste', vars: { '--cal-debut': ligne.colDebut, '--cal-fin': ligne.colFin } }, cases);
  const element = barre(ctx, ligne, jours, piste);
  // Le titre en entier, à côté de la barre quand elle est trop courte pour le porter (la feuille le cache, et gantt-etiquette.js le montre après la mesure) ; la barre le dit déjà aux
  // lecteurs d'écran.
  const etiquette = h('span', { class: 'cal-gantt-etiquette', 'aria-hidden': 'true', on: { click: () => ctx.ouvrir(evenement.id, element) } }, evenement.titre || ctx.t('cal.sansTitre'));
  piste.append(element, etiquette);
  accepterDepots(piste, jours, ctx.glisse, {
    survol: jour => cases.forEach(c => c.classList.toggle('cal-survol', c.dataset.jour === jour)),
    depose: jour => ctx.deposer(jour),
  });
  const nom = h('div', { class: 'cal-gantt-nom', title: evenement.titre }, evenement.titre || ctx.t('cal.sansTitre'));
  return h('div', { class: 'cal-gantt-ligne', role: 'group', 'aria-label': evenement.titre || ctx.t('cal.sansTitre'), dataset: { id: String(evenement.id) } }, nom, piste);
}

export function construireGantt(ctx) {
  const jours = joursDuGantt(ctx.etat.jour);
  const { groupes, total } = lignesDuGantt(ctx.modele.evenements, jours);
  const avecGroupes = groupes.some(g => g.cle !== '');
  const corps = groupes.flatMap(groupe => [
    avecGroupes ? h('div', { class: 'cal-gantt-groupe' }, h('span', null, groupe.cle || ctx.t('cal.sansCategorie')), h('span', { class: 'cal-gantt-compte' }, String(groupe.lignes.length))) : null,
    ...groupe.lignes.map(ligne => ligneDuGantt(ctx, ligne, jours)),
  ]).filter(Boolean);
  const vide = total ? null : h('p', { class: 'cal-gantt-vide' }, ctx.t('cal.ganttVide'));
  return h('div', { class: 'cal-gantt', vars: { '--cal-n': jours.length } }, h('div', { class: 'cal-gantt-corps' }, corps), vide, entete(ctx, jours));
}
