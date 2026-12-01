// La saisie rapide : un champ de titre ouvert sur place dans un jour. Entrée envoie, Échap annule, un titre vide n'envoie rien. Avec options.saisie : 'hote', le module ne l'ouvre pas :
// il demande la création à l'hôte (onCreer), qui ouvre sa propre bulle près de l'ancre.
import { h } from '../lien-kit.js';
import { libelleJour } from '../noyau/format.js';
import { poserPres } from './flottant.js';

// `debut` : le moment envoyé (le jour par défaut, ou jour + heure dans la grille horaire) ; `decalage` : où poser le champ sous le haut de `cellule` (le bas de la cellule par défaut).
export function ouvrirSaisie(ctx, { jour, cellule, debut = jour, decalage }) {
  const couche = ctx.flottant;
  fermerSaisie(couche);
  let envoi = false;
  const champ = h('input', { type: 'text', class: 'cal-saisie-champ', 'aria-label': ctx.t('cal.ajouterAria', { jour: libelleJour(jour, ctx.langue) }), placeholder: ctx.t('cal.ajouterChamp'), title: ctx.t('cal.ajouterAide'), maxlength: '200', autocomplete: 'off' });
  const boite = h('div', { class: 'cal-saisie', dataset: { jour } }, champ);
  // Chrome envoie `blur` pendant le retrait d'un champ qui a le focus : sans garde, `fermer` s'y rappellerait et le retrait en cours lèverait « The node to be removed is no longer a child ».
  let fermee = false;
  const fermer = () => { if (fermee) return; fermee = true; boite.remove(); };
  const valider = async () => {
    const titre = champ.value.trim();
    if (!titre || envoi) return;
    envoi = true;
    champ.setAttribute('aria-busy', 'true');
    try {
      await ctx.ajouter({ debut, titre });
      fermer();
    } catch (erreur) {
      champ.removeAttribute('aria-busy');
      champ.setAttribute('aria-invalid', 'true');
      envoi = false;
    }
  };
  champ.addEventListener('keydown', touche => {
    if (touche.key === 'Enter') { touche.preventDefault(); valider(); }
    else if (touche.key === 'Escape') { touche.stopPropagation(); fermer(); }
  });
  champ.addEventListener('blur', () => { if (!envoi) queueMicrotask(fermer); });
  poserPres(boite, couche, cellule, { decalage: decalage === undefined ? Math.max(0, cellule.getBoundingClientRect().height - 32) : decalage, largeurMin: 150 });
  champ.focus();
}

// Créer à un jour (ou à une heure, `debut` et `fin` donnés par la grille horaire) : la saisie rapide du module, ou la demande à l'hôte. Tant que la promesse rendue par onCreer n'est pas
// tenue, l'ancre reste marquée : la case du jour, ou le bloc fantôme que `fantome()` pose dans la grille horaire (retiré ensuite). Une nouvelle demande efface la marque de la précédente.
export function demanderCreation(ctx, { jour, cellule, debut = jour, fin = jour, decalage, fantome }) {
  if (!ctx.parHote) { ouvrirSaisie(ctx, { jour, cellule, debut, decalage }); return; }
  fermerSaisie(ctx.flottant);
  if (ctx.creation.finir) ctx.creation.finir();
  const ancre = fantome ? fantome() : cellule;
  ancre.classList.add('cal-en-creation');
  let finie = false;
  const finir = () => {
    if (finie) return;
    finie = true;
    if (ctx.creation.finir === finir) ctx.creation.finir = null;
    if (fantome) ancre.remove(); else ancre.classList.remove('cal-en-creation');
  };
  ctx.creation.finir = finir;
  let reponse = null;
  try { reponse = ctx.creer({ debut, fin, ancre }); } catch (erreur) { reponse = null; }
  Promise.resolve(reponse).then(finir, finir);
}

export function fermerSaisie(couche) {
  couche.querySelectorAll('.cal-saisie').forEach(boite => boite.remove());
}
