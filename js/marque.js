// La marque blanche posée sur la page de l'app (décision du porteur de GFS, 04/12 : « tout disparaît, sauf la licence, rien n'est mis à la place »). `whiteLabel` (js/host.js) lit `marque=0`
// dans l'adresse ; `Marque` en fait la pose, pour une app qui a le lien du kit comme pour une app seule (le paramètre est dans l'adresse de son cadre, aucun message de GFS) :
//   const blanche = Marque.start();   // une fois, au démarrage de l'app, avant d'afficher ; deux appels rendent la même réponse
//   Marque.on                         // la même réponse, pour ce que l'app dessine plus tard (ses Crédits : sans l'auteur, le site ni la bio ; la ligne de licence reste)
// Ce que la pose fait, sans rien mettre à la place : `data-marque="blanche"` sur <html> (une feuille d'app peut s'en servir pour reprendre la place d'un logo), retire chaque élément qui porte
// `data-sans-marque` (le logo, l'icône d'onglet, une ligne de Crédits écrite dans la page), retire de `document.title` le suffixe « · Grist Factory ». Les textes que l'app écrit par script,
// les noms de ses thèmes et ce qu'elle signe dans ses fichiers exportés sont à elle : elle regarde `Marque.on`. Sans le paramètre, rien ne change.
import { once } from './once.js';
import { whiteLabel } from './host.js';

once('marque', import.meta.url);

// La marque que porte un élément à retirer, et celle que la pose met sur <html>.
export const REMOVABLE = '[data-sans-marque]';
export const ROOT_MARK = 'data-marque';
// « Publipostage+ · Grist Factory » devient « Publipostage+ » (un tiret ou une barre se lisent comme la puce médiane).
const TITLE_SUFFIX = /\s*[·|–—-]\s*Grist Factory\s*$/;

// La pose sur la page `doc` pour l'adresse `search` : vrai quand la marque est retirée. Sans état.
export function applyWhiteLabel({ search, doc }) {
  if (!whiteLabel(search)) return false;
  doc.documentElement.setAttribute(ROOT_MARK, 'blanche');
  for (const node of Array.from(doc.querySelectorAll(REMOVABLE))) node.remove();
  if (typeof doc.title === 'string') doc.title = doc.title.replace(TITLE_SUFFIX, '');
  return true;
}

let state = null;

// La marque blanche de la page : celle que démarre l'app.
export const Marque = Object.freeze({
  start({ search = globalThis.location && globalThis.location.search, doc = globalThis.document } = {}) {
    if (state === null) state = Boolean(doc) && applyWhiteLabel({ search, doc });
    return state;
  },
  get on() { return state === true; },
});
