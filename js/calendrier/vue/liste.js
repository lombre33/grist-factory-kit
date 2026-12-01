// La vue Liste (maquette v4.1) : tout ce qui n'est pas fini avant le premier jour de la semaine courante, à la suite. « Grouper par » : la Date (un jour à gauche, ses cartes à droite :
// une affiche teintée de la couleur de la catégorie, l'heure en grand, puis le titre et le lieu), ou la Catégorie (une section par catégorie, une ligne par événement). Les premiers
// seulement : « Afficher la suite » en ajoute. Un clic sur un jour y crée ; une carte ou une ligne s'ouvre au clic.
import { h } from '../lien-kit.js';
import { debutDeSemaine } from '../noyau/dates.js';
import { jourMoisCourt, libelleJour, moisAnneeCourt, nomCourt, numeroDuJour } from '../noyau/format.js';
import { enMinutes } from '../noyau/horaire.js';
import { listeAPartirDe, motifDe, PAR_PAGE } from '../noyau/liste.js';
import { iconeDuLieu } from './cartes.js';
import { demanderCreation } from './saisie.js';

const surTouche = action => touche => {
  if (touche.key === 'Enter' || touche.key === ' ') { touche.preventDefault(); action(); }
};

// L'heure de l'affiche, au jour de début : { grand: « 9 h » ou « Journée », petit: « jusqu'à 9 h 30 », « jusqu'au 25 nov. » ou rien }.
function heureDeLAffiche(ctx, e) {
  const grand = e.avecHeure && e.heureDebut ? ctx.ecrireHeure(enMinutes(e.heureDebut)) : ctx.t('cal.journee');
  if (e.fin !== e.debut) return { grand, petit: ctx.t('cal.jusquAu', { jour: jourMoisCourt(e.fin, ctx.langue) }) };
  const fin = e.avecHeure && e.heureFin && e.heureDebut && e.heureFin > e.heureDebut ? ctx.t('cal.jusqua', { heure: ctx.ecrireHeure(enMinutes(e.heureFin)) }) : null;
  return { grand, petit: fin };
}

function ouvrable(ctx, element, id) {
  const ouvrir = () => ctx.ouvrir(id, element);
  element.addEventListener('click', ouvrir);
  element.addEventListener('keydown', surTouche(ouvrir));
  return element;
}

function carteDeListe(ctx, e) {
  const { grand, petit } = heureDeLAffiche(ctx, e);
  const carte = h('div', { class: 'cal-agenda-carte', role: 'button', tabindex: '0', dataset: { id: String(e.id) } },
    h('div', { class: `cal-affiche cal-motif-${motifDe(e.categorie || e.titre)}` },
      h('span', { class: 'cal-affiche-type' }, e.categorie || ''), h('span', { class: 'cal-affiche-heure' }, grand, petit ? h('small', {}, petit) : null)),
    h('div', { class: 'cal-agenda-texte' },
      h('div', { class: 'cal-agenda-titre' }, e.titre || ctx.t('cal.sansTitre')),
      e.lieu ? h('div', { class: 'cal-agenda-lieu' }, iconeDuLieu(), h('span', {}, e.lieu)) : null,
      e.responsables.length ? h('div', { class: 'cal-agenda-qui' }, e.responsables.join(', ')) : null,
      e.statut ? h('span', { class: 'cal-agenda-statut' }, e.statut) : null));
  ctx.appliquerCouleur(carte, e);
  return ouvrable(ctx, carte, e.id);
}

// Le jour à gauche de ses cartes : « LUN. 23 nov. 2026 » ; un bouton qui crée ce jour-là quand on peut créer.
function dateDuGroupe(ctx, jour) {
  const contenu = [h('small', {}, nomCourt(jour, ctx.langue)), h('b', {}, numeroDuJour(jour)), h('span', {}, moisAnneeCourt(jour, ctx.langue))];
  if (!ctx.peutAjouter()) return h('div', { class: 'cal-agenda-date', dataset: { jour } }, contenu);
  const bouton = h('button', {
    type: 'button', class: 'cal-agenda-date', dataset: { jour }, title: ctx.t('cal.creerLe', { jour: libelleJour(jour, ctx.langue) }),
    on: { click: () => demanderCreation(ctx, { jour, cellule: bouton, decalage: 0 }) },
  }, contenu);
  return bouton;
}

const groupeParDate = (ctx, { cle, evenements }) => h('div', { class: 'cal-agenda-jour', dataset: { jour: cle } },
  dateDuGroupe(ctx, cle), h('div', { class: 'cal-agenda-cartes' }, evenements.map(e => carteDeListe(ctx, e))));

function ligneDeGroupe(ctx, e) {
  const { grand } = heureDeLAffiche(ctx, e);
  const ligne = h('div', { class: 'cal-agenda-ligne', role: 'button', tabindex: '0', dataset: { id: String(e.id) } },
    h('div', { class: 'cal-agenda-mini' }, h('b', {}, numeroDuJour(e.debut)), h('span', {}, moisAnneeCourt(e.debut, ctx.langue))),
    h('div', { class: 'cal-agenda-ligne-texte' }, h('b', {}, e.titre || ctx.t('cal.sansTitre')), h('span', {}, [grand, e.lieu].filter(Boolean).join(' · '))),
    e.statut ? h('span', { class: 'cal-agenda-statut' }, e.statut) : null);
  ctx.appliquerCouleur(ligne, e);
  return ouvrable(ctx, ligne, e.id);
}

const groupeParCategorie = (ctx, { cle, evenements }) => h('section', { class: 'cal-agenda-groupe' },
  h('h3', { class: 'cal-agenda-groupe-titre' }, `${cle || ctx.t('cal.sansCategorie')} · ${evenements.length}`), evenements.map(e => ligneDeGroupe(ctx, e)));

function choixDuGroupe(ctx, groupe, avecCategories) {
  const bouton = (nom, texte, desactive) => h('button', {
    type: 'button', class: 'cal-agenda-choix', 'aria-pressed': String(groupe === nom), 'aria-disabled': desactive ? 'true' : undefined, title: desactive ? ctx.t('cal.aucuneCategorie') : undefined,
    dataset: { groupe: nom }, on: { click: () => { if (!desactive) ctx.grouper(nom); } },
  }, texte);
  return h('div', { class: 'cal-agenda-choix-groupe', role: 'group', 'aria-label': ctx.t('cal.grouperPar') }, bouton('date', ctx.t('cal.parDate'), false), bouton('categorie', ctx.t('cal.parCategorie'), !avecCategories));
}

export function construireListe(ctx) {
  const avecCategories = ctx.modele.evenements.some(e => e.categorie);
  const groupe = avecCategories && ctx.etat.groupe === 'categorie' ? 'categorie' : 'date';
  const debut = debutDeSemaine(ctx.etat.jour, ctx.premierJour());
  const { groupes, total, montres } = listeAPartirDe(ctx.modele.evenements, debut, { groupe, max: ctx.etat.listeMax });
  const entete = h('div', { class: 'cal-agenda-entete' },
    h('span', { class: 'cal-agenda-grouper' }, ctx.t('cal.grouperPar')), choixDuGroupe(ctx, groupe, avecCategories),
    h('span', { class: 'cal-agenda-note' }, total > montres ? ctx.t('cal.listePremiers', { n: montres, total }) : ctx.t('cal.listeContinue')));
  const vide = h('div', { class: 'cal-agenda-vide' }, h('b', {}, ctx.t('cal.listeVide')), h('span', {}, ctx.t('cal.listeVideAide')));
  const suite = total > montres ? h('button', { type: 'button', class: 'cal-agenda-suite', on: { click: () => ctx.voirPlus() } }, ctx.t('cal.listeSuite', { n: Math.min(PAR_PAGE, total - montres) })) : null;
  const contenu = total ? groupes.map(g => (groupe === 'date' ? groupeParDate(ctx, g) : groupeParCategorie(ctx, g))) : vide;
  return [entete, h('div', { class: 'cal-agenda-corps' }, contenu, suite)];
}
