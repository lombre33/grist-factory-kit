// La vue Année (maquette v4.1) : douze petits mois. L'en-tête d'un mois dit son nombre d'événements et l'ouvre en vue Mois ; chaque jour est teinté selon ce qu'il porte, aujourd'hui
// est cerclé, le mois en cours encadré ; un clic sur un jour y crée (la saisie rapide ou la bulle de l'hôte), ou l'ouvre en vue Jour quand on ne peut pas créer. Une puce du plateau
// « Sans date » se dépose sur un jour. La légende dit les teintes.
import { h } from '../lien-kit.js';
import { moisDeLAnnee } from '../noyau/annee.js';
import { libelleJour, majuscule, nomDuMois, numeroDuJour, titreDuMois } from '../noyau/format.js';
import { accepterLeDepot } from './glisser.js';
import { demanderCreation } from './saisie.js';

function accepterSurLeJour(ctx, bouton, jour) {
  bouton.addEventListener('dragover', glisser => { if (!ctx.glisse.courant) return; accepterLeDepot(glisser); bouton.classList.add('cal-survol'); });
  bouton.addEventListener('dragleave', () => bouton.classList.remove('cal-survol'));
  bouton.addEventListener('drop', glisser => {
    if (!ctx.glisse.courant) return;
    glisser.preventDefault();
    bouton.classList.remove('cal-survol');
    ctx.deposer(jour);
  });
}

function caseDuJour(ctx, { jour, nombre, niveau }, peutAjouter) {
  const aujourdhui = jour === ctx.aujourdhui();
  const libelle = libelleJour(jour, ctx.langue);
  const agir = () => (peutAjouter ? demanderCreation(ctx, { jour, cellule: bouton, decalage: 0 }) : ctx.allerVers('jour', jour));
  const bouton = h('button', {
    type: 'button', class: `cal-an-jour cal-an-n${niveau}${aujourdhui ? ' cal-an-aujourdhui' : ''}`, dataset: { jour }, 'aria-current': aujourdhui ? 'date' : undefined,
    title: nombre ? `${libelle} · ${nombre}` : libelle, 'aria-label': peutAjouter ? ctx.t('cal.creerLe', { jour: libelle }) : ctx.t('cal.ouvrirJour', { jour: libelle }), on: { click: agir },
  }, numeroDuJour(jour));
  accepterSurLeJour(ctx, bouton, jour);
  return bouton;
}

function petitMois(ctx, { mois, nombre, cases }, peutAjouter) {
  const courant = mois.slice(0, 7) === ctx.aujourdhui().slice(0, 7);
  const tete = h('button', { type: 'button', class: 'cal-an-tete', title: ctx.t('cal.ouvrirMois', { mois: titreDuMois(mois, ctx.langue) }), on: { click: () => ctx.allerVers('mois', mois) } },
    h('span', { class: 'cal-an-nom' }, majuscule(nomDuMois(mois, ctx.langue))), h('span', { class: 'cal-an-nombre' }, nombre ? String(nombre) : ''));
  const jours = cases.map(c => (c.jour ? caseDuJour(ctx, c, peutAjouter) : h('span', { class: 'cal-an-vide', 'aria-hidden': 'true' })));
  return h('section', { class: `cal-an-mois${courant ? ' cal-an-courant' : ''}`, dataset: { mois: mois.slice(0, 7) }, 'aria-label': titreDuMois(mois, ctx.langue) }, tete, h('div', { class: 'cal-an-jours' }, jours));
}

export function construireAnnee(ctx) {
  const peutAjouter = ctx.peutAjouter();
  const mois = moisDeLAnnee(ctx.modele.evenements, Number(ctx.etat.jour.slice(0, 4)), ctx.premierJour());
  const legende = h('div', { class: 'cal-an-legende' },
    h('span', {}, ctx.t('cal.moins')), [1, 2, 3].map(n => h('span', { class: `cal-an-teinte cal-an-n${n}`, 'aria-hidden': 'true' })), h('span', {}, ctx.t('cal.davantage')),
    h('span', {}, `· ${ctx.t(peutAjouter ? 'cal.legendeCreer' : 'cal.legendeOuvrir')}`));
  return [h('div', { class: 'cal-annee' }, mois.map(m => petitMois(ctx, m, peutAjouter))), legende];
}
