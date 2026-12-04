// Ce que GFS rend à l'app qui lui a confié un fichier fabriqué, lu avec méfiance : `ranger` (le dépôt d'un export, contrats de GFS 5.4, point 9) et `joindre` (sa jointure à la cellule « Pièces jointes » de sa
// ligne, point 12). Ce module n'importe que `once` : une app qui a son propre lien avec GFS s'en sert dans son lien, comme de `normalizePerson` (js/person-message.js).
import { once } from './once.js';

once('deposit-message', import.meta.url);

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const text = value => (typeof value === 'string' ? value : '');

// `ranger` rend { statut, id, nom } (5.4, point 9) : `id` est celui du fichier chez GFS (en texte), `nom` son nom chez GFS ; l'un et l'autre null quand la personne n'en a pas voulu (`ignore`).
// Un statut d'un GFS plus récent que ce kit est rendu tel quel : l'app l'ignore plutôt que de le prendre pour un autre.
export function normalizeDeposit(raw) {
  const data = isObject(raw) ? raw : {};
  return { statut: text(data.statut), id: data.id == null || String(data.id).trim() === '' ? null : String(data.id).trim(), nom: typeof data.nom === 'string' && data.nom !== '' ? data.nom : null };
}

// `joindre` rend { colonne, probleme, joints, echecs } (5.4, point 12). Un mot d'un GFS plus récent que ce kit est rendu tel quel : l'app l'ignore plutôt que de le prendre pour un autre.
export function normalizeAttach(raw) {
  const data = isObject(raw) ? raw : {};
  const entries = value => (Array.isArray(value) ? value : []).filter(each => isObject(each) && Number.isInteger(each.index));
  return {
    colonne: text(data.colonne),
    probleme: typeof data.probleme === 'string' && data.probleme !== '' ? data.probleme : null,
    joints: entries(data.joints).map(each => ({ index: each.index, remplace: each.remplace === true })),
    echecs: entries(data.echecs).map(each => ({ index: each.index, raison: text(each.raison) })),
  };
}
