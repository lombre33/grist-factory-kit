// Une action qu'une app demande à une autre d'écrire chez elle (contrats de GFS 5.4, point 30 ; première action : `evenement.creer`, Board+ demande à Calendar+ de créer des événements), lue avec
// méfiance dans les deux sens : l'appel que l'app qui demande envoie (`demandArgs`), celui que GFS fait à l'app qui reçoit (`normalizeDemand`), la réponse de cette dernière (`demandReply`) et ce que GFS
// rend à la première (`normalizeDemanded`). Ce module n'importe que `once` : une app qui a son propre lien avec GFS s'en sert dans son lien, comme de `fabrication-message.js`.
import { once } from './once.js';

once('demande-message', import.meta.url);

export const DEMAND_ACTIONS = new Set(['evenement.creer']);
export const EVENTS_MAX = 200;
const APP_ID = /^[A-Za-z0-9_~-]{1,64}$/;
const CODE = /^GFS_[A-Z_]{1,40}$/;
const WHEN = /^(\d{4}-\d{2}-\d{2})(?:T([01]\d|2[0-3]):([0-5]\d))?$/;
const LIMITS = { titre: 200, agenda: 120, lieu: 200, note: 2000 };
const ID_MAX = 64;
const REASON_MAX = 300;

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const short = (value, max) => typeof value === 'string' && value.trim() !== '' && value.length <= max;

// Un jour `AAAA-MM-JJ` qui existe, ou un jour et une heure `AAAA-MM-JJTHH:MM` (heure de la personne, sans fuseau) : `{ day, timed }`, ou null.
function moment(value) {
  const found = typeof value === 'string' ? WHEN.exec(value) : null;
  const date = found ? new Date(`${found[1]}T00:00:00Z`) : null;
  if (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== found[1]) return null;
  return { timed: found[2] !== undefined };
}

// Un événement tel que le contrat le dit : `{ titre, debut, fin?, agenda?, lieu?, note? }`, sans autre clé. `debut` et `fin` ont la même forme, `fin` n'est pas avant `debut` (une journée entière :
// le dernier jour compris). Rend l'événement dans un objet neuf, ou null.
function oneEvent(raw) {
  if (!isObject(raw) || Object.keys(raw).some(key => key !== 'debut' && key !== 'fin' && !Object.hasOwn(LIMITS, key))) return null;
  const start = moment(raw.debut);
  const end = raw.fin === undefined ? start : moment(raw.fin);
  if (!start || !end || start.timed !== end.timed || (raw.fin !== undefined && raw.fin < raw.debut) || !short(raw.titre, LIMITS.titre)) return null;
  const event = { titre: raw.titre, debut: raw.debut };
  if (raw.fin !== undefined) event.fin = raw.fin;
  for (const key of ['agenda', 'lieu', 'note']) {
    if (raw[key] === undefined) continue;
    if (!short(raw[key], LIMITS[key])) return null;
    event[key] = raw[key];
  }
  return event;
}

// `valeurs` de `evenement.creer` : `{ evenements: [ … ] }`, de 1 à 200 événements, tous bien formés ; sinon null.
function eventValues(raw) {
  if (!isObject(raw) || Object.keys(raw).some(key => key !== 'evenements') || !Array.isArray(raw.evenements) || raw.evenements.length < 1 || raw.evenements.length > EVENTS_MAX) return null;
  const events = raw.evenements.map(oneEvent);
  return events.includes(null) ? null : { evenements: events };
}

const READERS = { 'evenement.creer': eventValues };

// La demande de l'app qui demande, vérifiée avant de partir : la forme que GFS exige. Rend les arguments à envoyer (`{ app, action, valeurs }`), ou null.
export function demandArgs(asked) {
  const given = isObject(asked) ? asked : {};
  if (typeof given.app !== 'string' || !APP_ID.test(given.app) || !DEMAND_ACTIONS.has(given.action)) return null;
  const values = READERS[given.action](given.valeurs);
  return values ? { app: given.app, action: given.action, valeurs: values } : null;
}

// L'appel de GFS à l'app qui reçoit : `{ de: { app }, action, valeurs }`, ou null quand il n'a pas la forme du contrat (GFS la vérifie avant d'envoyer : un null est un GFS plus récent, ou une erreur).
export function normalizeDemand(raw) {
  const given = isObject(raw) ? raw : {};
  if (!isObject(given.de) || typeof given.de.app !== 'string' || !APP_ID.test(given.de.app) || !DEMAND_ACTIONS.has(given.action)) return null;
  const values = READERS[given.action](given.valeurs);
  return values ? { de: { app: given.de.app }, action: given.action, valeurs: values } : null;
}

// Les éléments d'une réponse : `{ index, … }`, index un entier de 0 à 199 qui n'a pas déjà répondu. `read` rend l'élément nettoyé, ou null (l'élément est alors écarté).
function entries(list, read) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).slice(0, EVENTS_MAX).map(item => {
    if (!isObject(item) || !Number.isInteger(item.index) || item.index < 0 || item.index >= EVENTS_MAX || seen.has(item.index)) return null;
    const made = read(item);
    if (made) seen.add(item.index);
    return made;
  }).filter(Boolean);
}

const created = item => {
  const id = typeof item.id === 'string' || typeof item.id === 'number' ? String(item.id).trim() : '';
  return id && id.length <= ID_MAX ? { index: item.index, id, ...(short(item.agenda, LIMITS.agenda) ? { agenda: item.agenda } : {}) } : null;
};
const refused = item => (typeof item.raison === 'string' && item.raison.trim() !== ''
  ? { index: item.index, code: typeof item.code === 'string' && CODE.test(item.code) ? item.code : 'GFS_ECHEC', raison: item.raison.slice(0, REASON_MAX) } : null);

// La réponse de l'abonné de `onDemande` : `{ crees: [ { index, id, agenda? } ], refuses: [ { index, code, raison } ] }`, un élément par événement demandé ; ce qui est mal formé n'est pas envoyé.
export function demandReply(outcome) {
  const given = isObject(outcome) ? outcome : {};
  return { crees: entries(given.crees, created), refuses: entries(given.refuses, refused) };
}

// Ce que GFS rend à l'app qui demande : `{ crees, refuses }` (un élément par événement demandé, ceux que l'app n'a pas nommés dits refusés par GFS).
export function normalizeDemanded(raw) {
  const given = isObject(raw) ? raw : {};
  return demandReply(given);
}
