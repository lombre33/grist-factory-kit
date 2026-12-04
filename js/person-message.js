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
// La personne que rend `choosePerson` (5.4, points 16 et 17) : la même, plus `table` (le nom de la table du document où l'annuaire la range) et `ligne` (son numéro de ligne, un entier positif), que GFS dit à une app qui
// déclare `actions.personnes.reference` quand la personne vient d'un annuaire principal que l'app lit. `table` et `ligne` valent `null` sinon (GFS d'avant, app sans la déclaration, copie d'un sous-annuaire) : l'app s'en
// sert pour poser une Référence vers l'annuaire, jamais pour deviner une ligne.
export function normalizeChosenPerson(raw) {
  const person = normalizePerson(raw);
  if (!person) return null;
  const table = text(raw.table).trim();
  const known = table !== '' && Number.isInteger(raw.ligne) && raw.ligne > 0;
  return { ...person, table: known ? table : null, ligne: known ? raw.ligne : null };
}
// Les annuaires du document que GFS dit à l'app (5.4, point 17) : [{ nom, table, colonneNom }]. `table` : le nom de la table, qu'une colonne Référence vise ; `colonneNom` : la colonne qui porte le nom de la
// personne quand c'est une colonne simple de cette table (celle de la colonne d'aide `$colonne.colonne`), `null` sinon. Une entrée sans table n'est pas gardée ; ce qui n'est pas une liste vaut [].
export function normalizeDirectories(raw) {
  return (Array.isArray(raw) ? raw : []).filter(entry => isObject(entry) && text(entry.table).trim() !== '').map(entry => ({ nom: text(entry.nom).trim(), table: text(entry.table).trim(),
    colonneNom: text(entry.colonneNom).trim() || null }));
}
// La réponse de `creerAnnuaire` (5.4, point 19) : `{ cree: true }`, ou `{ cree: false, raison }` ; `raison` est fermée : `acces`, `existe`, `ecriture`, `annule` ou `inconnue` (tout le reste, y compris une réponse qui
// n'est pas un objet). L'app lit `cree` et, au besoin, `raison` ; jamais autre chose de la fenêtre de GFS.
export const CREATE_REASONS = ['acces', 'existe', 'ecriture', 'annule', 'inconnue'];
export function normalizeCreated(raw) {
  if (isObject(raw) && raw.cree === true) return { cree: true };
  return { cree: false, raison: isObject(raw) && CREATE_REASONS.includes(raw.raison) ? raw.raison : 'inconnue' };
}
// Les tables de lieux du document que GFS dit à l'app (5.4, point 21) : [{ nom, table, colonneNom, colonneUsage, colonneCapacite }]. `table` : le nom de la table, qu'une colonne Référence vise ; les trois colonnes
// sont celles que la table a (`Name`, `Use`, `Capacity` pour la table des lieux de GFS), `null` pour celle qu'elle n'a pas. Une entrée sans table n'est pas gardée ; ce qui n'est pas une liste vaut [].
export function normalizePlaces(raw) {
  const column = value => text(value).trim() || null;
  return (Array.isArray(raw) ? raw : []).filter(entry => isObject(entry) && text(entry.table).trim() !== '').map(entry => ({ nom: text(entry.nom).trim(), table: text(entry.table).trim(),
    colonneNom: column(entry.colonneNom), colonneUsage: column(entry.colonneUsage), colonneCapacite: column(entry.colonneCapacite) }));
}
// `role` du contexte (5.2, point 8) : { proprietaire, responsableDe }. `proprietaire` vaut true ou false quand GFS l'a prouvé, null sinon (GFS d'avant, preuve en cours, pas de réponse) ; `responsableDe` :
// les clés d'espace (des textes). L'app s'en sert pour griser, jamais pour décider.
export function normalizeRole(raw) {
  const given = isObject(raw) ? raw : {};
  return { proprietaire: typeof given.proprietaire === 'boolean' ? given.proprietaire : null, responsableDe: Array.isArray(given.responsableDe) ? given.responsableDe.filter(key => typeof key === 'string' && key !== '') : [] };
}
