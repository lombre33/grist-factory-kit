// Le mode « Événements » des vues Semaine et Jour (options.modeSemaine : 'evenements', maquette v4.1, l'agenda PUI) : une colonne de cartes par jour. L'en-tête de la colonne dit le jour
// (bleu en semaine, gris le week-end, « Aujourd'hui ») et l'ouvre en vue Jour ; chaque carte dit l'heure, la catégorie, le titre et le lieu, s'ouvre au clic et se glisse sur un autre jour ;
// « Ajouter » crée ce jour-là. Un jour vide se réduit à une colonne mince. Dans un cadre étroit, la feuille montre les jours en onglets et la seule colonne du jour courant.
import { h } from '../lien-kit.js';
import { colonnesDeCartes, heureDeLaCarte, ongletVoisin } from '../noyau/cartes.js';
import { estWeekEnd } from '../noyau/dates.js';
import { jourMoisCourt, libelleJour, nomCourt, nomLong, numeroDuJour } from '../noyau/format.js';
import { accepterLeDepot, rendreGlissable } from './glisser.js';
import { demanderCreation } from './saisie.js';

const surTouche = action => touche => {
  if (touche.key === 'Enter' || touche.key === ' ') { touche.preventDefault(); action(); }
};

// L'heure écrite sur la carte : « 9 h – 9 h 30 », « 9 h », « 9 h → » (finit un autre jour), « jusqu'à 11 h » (a commencé avant), « Journée ».
export function texteDeLHeure(ctx, evenement, jour) {
  const { sorte, debut, fin } = heureDeLaCarte(evenement, jour);
  if (sorte === 'journee') return ctx.t('cal.journee');
  if (sorte === 'debut') return ctx.t('cal.depuis', { heure: ctx.ecrireHeure(debut) });
  if (sorte === 'fin') return ctx.t('cal.jusqua', { heure: ctx.ecrireHeure(fin) });
  return fin === null ? ctx.ecrireHeure(debut) : `${ctx.ecrireHeure(debut)} – ${ctx.ecrireHeure(fin)}`;
}

export const iconeDuLieu = () => h('span', { class: 'cal-icone-lieu', 'aria-hidden': 'true' });

// `avecDate` : la carte dit aussi son jour (« 4 déc. · 9 h »), dans les cases de l'Année.
export function construireCarte(ctx, evenement, jour, colonne, { avecDate = false } = {}) {
  const modifiable = !ctx.lectureSeule && evenement.modifiable;
  const ouvrir = () => ctx.ouvrir(evenement.id, carte);
  const titre = evenement.titre || ctx.t('cal.sansTitre');
  const carte = h('div', {
    class: `cal-carte${modifiable ? '' : ' cal-grise'}`, role: 'button', tabindex: '0', dataset: { id: String(evenement.id) },
    title: modifiable ? titre : `${titre} · ${ctx.t(ctx.lectureSeule ? 'cal.lectureSeule' : 'cal.nonModifiable')}`, on: { click: ouvrir, keydown: surTouche(ouvrir) },
  },
  h('div', { class: 'cal-carte-haut' }, h('span', { class: 'cal-carte-heure' }, avecDate ? `${jourMoisCourt(jour, ctx.langue)} · ${texteDeLHeure(ctx, evenement, jour)}` : texteDeLHeure(ctx, evenement, jour)), evenement.categorie ? h('span', { class: 'cal-carte-type' }, evenement.categorie) : null),
  h('div', { class: 'cal-carte-titre' }, titre),
  evenement.lieu ? h('div', { class: 'cal-carte-lieu' }, iconeDuLieu(), h('span', {}, evenement.lieu)) : null,
  evenement.responsables.length ? h('div', { class: 'cal-carte-qui' }, evenement.responsables.join(', ')) : null);
  if (modifiable) rendreGlissable(carte, { id: evenement.id, jours: [jour], zone: colonne, glisse: ctx.glisse });
  ctx.appliquerCouleur(carte, evenement);
  return carte;
}

// L'en-tête d'une colonne : le nom du jour et sa date en toutes lettres, ou en court quand la colonne est mince (la feuille choisit) ; un bouton en Semaine, qui ouvre le jour en vue Jour.
export function construireTete(ctx, jour, cliquable) {
  const contenu = [
    h('span', { class: 'cal-cartes-nom' }, h('span', { class: 'cal-long' }, nomLong(jour, ctx.langue)), h('span', { class: 'cal-court' }, nomCourt(jour, ctx.langue))),
    h('span', { class: 'cal-cartes-date' }, h('span', { class: 'cal-long' }, jourMoisCourt(jour, ctx.langue)), h('span', { class: 'cal-court' }, numeroDuJour(jour))),
    jour === ctx.aujourdhui() ? h('span', { class: 'cal-cartes-aujourdhui' }, ctx.t('cal.aujourdhui')) : null,
  ];
  if (!cliquable) return h('div', { class: 'cal-cartes-tete' }, contenu);
  return h('button', { type: 'button', class: 'cal-cartes-tete', title: ctx.t('cal.ouvrirJour', { jour: libelleJour(jour, ctx.langue) }), on: { click: () => ctx.allerVers('jour', jour) } }, contenu);
}

// Une colonne accepte qu'on y dépose une carte (d'un autre jour) ou une puce du plateau « Sans date » : le module calcule les dates, l'hôte écrit.
export function accepterSurLaColonne(ctx, colonne, jour) {
  colonne.addEventListener('dragover', glisser => { if (!ctx.glisse.courant) return; accepterLeDepot(glisser); colonne.classList.add('cal-survol'); });
  colonne.addEventListener('dragleave', glisser => { if (!colonne.contains(glisser.relatedTarget)) colonne.classList.remove('cal-survol'); });
  colonne.addEventListener('drop', glisser => {
    if (!ctx.glisse.courant) return;
    glisser.preventDefault();
    colonne.classList.remove('cal-survol');
    ctx.deposer(jour);
  });
}

function construireColonne(ctx, { jour, cartes, mince }, { cliquable, courant }) {
  const classes = ['cal-cartes-col', mince ? 'cal-mince' : '', estWeekEnd(jour) ? 'cal-we' : '', jour === ctx.aujourdhui() ? 'cal-aujourdhui-col' : '', jour === courant ? 'cal-courant' : ''];
  const colonne = h('section', { class: classes.filter(Boolean).join(' '), dataset: { jour }, 'aria-label': libelleJour(jour, ctx.langue) }, construireTete(ctx, jour, cliquable));
  if (!cartes.length) colonne.append(h('div', { class: 'cal-cartes-note' }, ctx.t(estWeekEnd(jour) ? 'cal.weekEnd' : 'cal.rienDePrevu')));
  for (const evenement of cartes) colonne.append(construireCarte(ctx, evenement, jour, colonne));
  if (ctx.peutAjouter()) {
    const bouton = h('button', {
      type: 'button', class: 'cal-cartes-ajouter', dataset: { jour }, title: ctx.t('cal.creerLe', { jour: libelleJour(jour, ctx.langue) }),
      on: { click: () => demanderCreation(ctx, { jour, cellule: bouton, decalage: 0 }) },
    }, h('span', { class: 'cal-icone-plus', 'aria-hidden': 'true' }), ctx.t('cal.ajouter'));
    colonne.append(bouton);
  }
  accepterSurLaColonne(ctx, colonne, jour);
  return colonne;
}

// Les onglets des jours, pour un cadre étroit (la feuille ne les montre que là) : le jour court, son numéro et le nombre de ses événements ; un clic en fait le jour courant.
// Au clavier, le motif des onglets de l'ARIA : seul l'onglet courant est sur le chemin de Tab, les flèches, Début et Fin choisissent un autre jour (le focus le suit, index.js).
function construireOnglets(ctx, colonnes, courant) {
  const jours = colonnes.map(colonne => colonne.jour);
  const touche = evenement => {
    const jour = ongletVoisin(jours, courant, evenement.key);
    if (!jour || evenement.altKey || evenement.ctrlKey || evenement.metaKey || evenement.shiftKey) return;
    evenement.preventDefault();
    ctx.aller(jour);
  };
  return h('div', { class: 'cal-cartes-onglets', role: 'tablist', on: { keydown: touche } }, colonnes.map(({ jour, cartes }) => h('button', {
    type: 'button', class: 'cal-onglet', role: 'tab', dataset: { jour }, 'aria-selected': String(jour === courant), tabindex: jour === courant ? '0' : '-1',
    title: libelleJour(jour, ctx.langue), on: { click: () => ctx.aller(jour) },
  }, h('span', { class: 'cal-onglet-nom' }, nomCourt(jour, ctx.langue)), h('b', {}, numeroDuJour(jour)), cartes.length ? h('span', { class: 'cal-onglet-compte' }, String(cartes.length)) : null)));
}

export function construireCartes(ctx, jours) {
  const colonnes = colonnesDeCartes(ctx.modele.evenements, jours);
  const semaine = jours.length > 1;
  // Le jour courant peut manquer à une Semaine sans les week-ends (un samedi) : le premier jour montré le remplace.
  const courant = jours.includes(ctx.etat.jour) ? ctx.etat.jour : jours[0];
  return [
    semaine ? construireOnglets(ctx, colonnes, courant) : null,
    h('div', { class: `cal-cartes${semaine ? '' : ' cal-cartes-un-jour'}` }, colonnes.map(colonne => construireColonne(ctx, colonne, { cliquable: semaine, courant }))),
  ].filter(Boolean);
}
