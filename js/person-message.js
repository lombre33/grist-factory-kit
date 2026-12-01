// Une personne de l'annuaire et le rôle de la personne, lus avec méfiance (contrats de GFS 5.4, point 16 ; 5.2, point 8). Ce module n'importe que `once` : une app qui a son propre lien avec GFS
// (Publipostage+) s'en sert dans son lien, comme de `normalizeAmbiance` (js/ambiance-message.js).
import { once } from './once.js';

once('person-message', import.meta.url);

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const text = value => (typeof value === 'string' ? value : '');

// Une personne de l'annuaire (5.4, point 16), la même dans les deux sens : { nom, email, titre, telephone, annuaire }, des textes (vides quand l'annuaire ne les dit pas), jamais un autre champ de la
// fiche. null quand ce n'est pas un objet ou qu'elle n'a ni nom ni adresse : l'app ne reçoit pas une personne sans rien dedans.
export function normalizePerson(raw) {
  if (!isObject(raw)) return null;
  const person = { nom: text(raw.nom).trim(), email: text(raw.email).trim(), titre: text(raw.titre).trim(), telephone: text(raw.telephone).trim(), annuaire: text(raw.annuaire).trim() };
  return person.nom || person.email ? person : null;
}
// `role` du contexte (5.2, point 8) : { proprietaire, responsableDe }. `proprietaire` vaut true ou false quand GFS l'a prouvé, null sinon (GFS d'avant, preuve en cours, pas de réponse) ; `responsableDe` :
// les clés d'espace (des textes). L'app s'en sert pour griser, jamais pour décider.
export function normalizeRole(raw) {
  const given = isObject(raw) ? raw : {};
  return { proprietaire: typeof given.proprietaire === 'boolean' ? given.proprietaire : null, responsableDe: Array.isArray(given.responsableDe) ? given.responsableDe.filter(key => typeof key === 'string' && key !== '') : [] };
}
