// Une fabrication de fichier d'une app pour une autre (contrats de GFS 5.4, point 20), lue avec méfiance dans les deux sens : l'appel que l'app qui demande envoie (`fabricationArgs`), celui que GFS
// fait à l'app qui fabrique (`normalizeFabrication`), la réponse de cette dernière (`fabricationReply`) et ce que GFS rend à la première (`normalizeFabricated`). Ce module n'importe que `once` :
// une app qui a son propre lien avec GFS s'en sert dans son lien, comme de `normalizePerson` (js/person-message.js).
import { once } from './once.js';

once('fabrication-message', import.meta.url);

export const FABRICATION_FORMATS = new Set(['png', 'pdf']);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const APP_ID = /^[A-Za-z0-9_~-]{1,64}$/;
const LINES_MAX = 5000;

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const isBlob = value => typeof Blob !== 'undefined' && value instanceof Blob;
const textOf = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');
const isLine = line => Number.isInteger(line) && line >= 1;

// Le fichier de l'app qui fabrique que le modèle a servi : `{ app, id, type }` (l'identifiant en texte), ou null.
export function normalizeMadeFrom(raw) {
  if (!isObject(raw) || typeof raw.app !== 'string' || typeof raw.type !== 'string' || raw.app === '' || raw.type === '') return null;
  if ((typeof raw.id !== 'string' && typeof raw.id !== 'number') || String(raw.id).trim() === '') return null;
  return { app: raw.app.slice(0, 64), id: String(raw.id).trim().slice(0, 64), type: raw.type.slice(0, 80) };
}

// La période d'une fabrication : deux jours `AAAA-MM-JJ` et un libellé, ou null.
export function normalizePeriod(raw) {
  if (!isObject(raw) || !DAY.test(String(raw.du)) || !DAY.test(String(raw.au)) || typeof raw.libelle !== 'string' || raw.libelle.trim() === '') return null;
  return { du: raw.du, au: raw.au, libelle: raw.libelle.slice(0, 120) };
}

// L'appel de GFS à l'app qui fabrique : la demande, telle que l'app qui demandait l'a écrite, nettoyée.
export function normalizeFabrication(raw) {
  const given = isObject(raw) ? raw : {};
  const from = isObject(given.de) ? textOf(given.de.app, 64) : '';
  const lines = Array.isArray(given.lignes) ? given.lignes.filter(isLine).slice(0, LINES_MAX) : [];
  const request = { de: { app: from }, modele: textOf(given.modele, 200), format: textOf(given.format, 8), table: textOf(given.table, 100), lignes: lines };
  const period = normalizePeriod(given.periode);
  if (period) request.periode = period;
  if (typeof given.nom === 'string' && given.nom.trim() !== '') request.nom = given.nom.slice(0, 120);
  return request;
}

// La réponse de l'abonné de `onFabriquer` : `{ fichier, nom?, modele? }` ; un `fichier` qui n'est ni un File ni un Blob n'est pas envoyé (GFS le dit : `GFS_ECHEC`).
export function fabricationReply(outcome) {
  const given = isObject(outcome) ? outcome : {};
  const reply = {};
  if (isBlob(given.fichier)) reply.fichier = given.fichier;
  if (typeof given.nom === 'string' && given.nom.trim() !== '') reply.nom = given.nom.slice(0, 200);
  const model = normalizeMadeFrom(given.modele);
  if (model) reply.modele = model;
  return reply;
}

// La demande de l'app qui demande un fichier, vérifiée avant de partir : la forme que GFS exige. Rend les arguments à envoyer, ou null.
export function fabricationArgs(asked) {
  const given = isObject(asked) ? asked : {};
  const short = (value, max) => typeof value === 'string' && value.trim() !== '' && value.length <= max;
  if (typeof given.app !== 'string' || !APP_ID.test(given.app) || !short(given.modele, 200) || !FABRICATION_FORMATS.has(given.format) || !short(given.table, 100)) return null;
  if (!Array.isArray(given.lignes) || given.lignes.length > LINES_MAX || !given.lignes.every(isLine)) return null;
  const args = { app: given.app, modele: given.modele, format: given.format, table: given.table, lignes: given.lignes.slice() };
  if (given.periode !== undefined) {
    const period = normalizePeriod(given.periode);
    if (!period) return null;
    args.periode = period;
  }
  if (given.nom !== undefined) {
    if (!short(given.nom, 120)) return null;
    args.nom = given.nom;
  }
  return args;
}

// Ce que GFS rend à l'app qui demande : `{ fichier, nom, type, modele }`, `fichier` null quand GFS n'en a pas rendu (un GFS plus récent que ce kit : l'app le dit).
export function normalizeFabricated(raw) {
  const data = isObject(raw) ? raw : {};
  return { fichier: isBlob(data.fichier) ? data.fichier : null, nom: textOf(data.nom, 200), type: textOf(data.type, 8), modele: normalizeMadeFrom(data.modele) };
}
