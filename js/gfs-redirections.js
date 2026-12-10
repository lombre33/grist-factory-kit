// Les boutons « jamais d'impasse » du lien avec GFS (contrats de GFS 5.4, points 23 à 28 ; règle 17 du guide des apps) : une phrase de l'app qui renvoie la
// personne vers GFS (« changez la langue dans GFS », « déplacez le document depuis la liste », « ouvrez Calendrier+ dans ce document », « rechargez la
// page ») a son bouton, et ce bouton appelle l'un de ces gestes. Sorti de js/gfs-link.js (sous les 600 lignes de l'outil d'audit) : `createGfsLink` le
// monte avec ses propres outils (`call`, `shared`, `failure`), ce module n'ouvre aucun message lui-même. Les réponses sont lues avec méfiance (normalizeClosed,
// normalizeShown, normalizeOpened), comme celles de `js/person-message.js`.
//
//   GfsLink.openSettings({ section })   // `langue` ou `theme` : la fenêtre « Langue » ou « Thème » de GFS s'ouvre par-dessus l'app, qui reste en place ; rend `true` à sa fermeture
//   GfsLink.openApps()                  // la fenêtre « Apps et extensions » de GFS, sans ligne choisie ; rend `true` à sa fermeture (quand `install` est refusé : `GFS_REFUSE`, `GFS_INCONNU`)
//   GfsLink.openApp(id)                 // l'app du catalogue s'ouvre dans ce document, sans fichier ; l'app d'avant s'enregistre et part (comme `openFile`) : la promesse ne se règle pas
//                                       // quand elle est remplacée ; `false` : la personne a annulé dans l'app ; `GFS_ANNULE` : elle n'a pas débloqué l'app ; `GFS_INTROUVABLE`
//   GfsLink.showFile({ app, id, type }) // l'explorateur de GFS s'ouvre sur le dossier du fichier, sa ligne choisie ; l'app reste en place derrière lui ; rend `true`
//   GfsLink.reload()                    // GFS refait le cadre de l'app : elle s'enregistre d'abord (`onClose`, raison `rechargement`), puis revient ; `false` quand la personne reste
//   GfsLink.createPlaces()              // le document n'a aucune table de lieux : GFS ouvre « Créer la table des lieux » par-dessus l'app ; { cree: true } ou { cree: false, raison }
// Un GFS d'avant rejette chacun par `GFS_INCONNU` : l'app garde son bouton grisé avec sa raison. Seule, sans GFS, chacun rejette `Error('GFS absent')`.
import { once } from './once.js';
import { normalizeCreated } from './person-message.js';

once('gfs-redirections', import.meta.url);

export const SETTINGS_SECTIONS = Object.freeze(['langue', 'theme']);
const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const APP_ID = /^[A-Za-z0-9_~-]{1,64}$/;

// `{ ferme: true }` : la fenêtre de GFS s'est fermée ; rien d'autre n'est une réponse.
export const normalizeClosed = raw => isObject(raw) && raw.ferme === true;
// `{ montre: true }`, `{ ouvert: true | false }`, `{ recharge: true | false }` : le seul booléen de la réponse, faux pour tout le reste.
export const normalizeShown = raw => isObject(raw) && raw.montre === true;
export const normalizeOpened = raw => isObject(raw) && raw.ouvert === true;
export const normalizeReloaded = raw => isObject(raw) && raw.recharge === true;

// tools : { call(link, nom, args), shared(link, clé, départ), failure(message, code), normalizeKey(clé) } (js/gfs-link.js)
export function createRedirections(link, { call, shared, failure, normalizeKey }) {
  const hosted = run => (link.hosted ? run() : Promise.reject(new Error('GFS absent')));
  const ask = (name, args, read) => shared(link, `${name}:${JSON.stringify(args)}`, () => call(link, name, args).then(read));
  return {
    openSettings: request => hosted(() => {
      const section = isObject(request) ? request.section : undefined;
      if (!SETTINGS_SECTIONS.includes(section)) return failure(`openSettings : { section: ${SETTINGS_SECTIONS.map(name => `'${name}'`).join(' | ')} } est attendu`, 'GFS_REFUSE');
      return ask('reglages', { section }, normalizeClosed);
    }),
    openApps: () => hosted(() => ask('ouvrirApps', {}, normalizeClosed)),
    openApp: id => hosted(() => (typeof id === 'string' && APP_ID.test(id) ? ask('ouvrirApp', { app: id }, normalizeOpened) :
      failure('openApp : l\'identifiant d\'une app est attendu', 'GFS_REFUSE'))),
    showFile: target => hosted(() => {
      const key = normalizeKey(target);
      if (!key) return failure('showFile : { app, id, type } est attendu', 'GFS_REFUSE');
      return ask('montrer', { app: key.app, fichier: { id: key.id, type: key.type } }, normalizeShown);
    }),
    reload: () => hosted(() => ask('recharger', {}, normalizeReloaded)),
    createPlaces: () => hosted(() => ask('creerLieux', {}, normalizeCreated)),
  };
}
