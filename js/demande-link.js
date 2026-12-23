// `demander` et `onDemande` : demander à une autre app d'écrire chez elle (contrats de GFS 5.4, point 30), du côté de l'app qui demande et du côté de celle qui reçoit. Sorti de `gfs-link.js` pour
// qu'il reste sous les seuils de l'outil d'audit, comme `gfs-redirections.js` : le lien lui donne ses outils (`call`, `failure`, `deliver`, `post`) et garde l'objet rendu dans `link.demande`.
import { demandArgs, demandReply, normalizeDemand, normalizeDemanded } from './demande-message.js';
import { once } from './once.js';

once('demande-link', import.meta.url);

export function createDemande(link, { call, failure, deliver, post }) {
  let handler = null;
  const early = []; // les demandes arrivées avant l'abonné
  // `demande`, de l'autre côté : l'abonné écrit chez lui, avec son propre manifeste, et dit pour chaque chose demandée si elle est créée ou refusée.
  const deliverOne = ({ id, args }) => deliver(link, id, () => handler(args), demandReply, 'écriture');
  return {
    // Demande à une autre app d'écrire chez elle : `{ app, action ('evenement.creer'), valeurs }` est attendu (`valeurs` : `{ evenements: [{ titre, debut, fin?, agenda?, lieu?, note? }] }`, de 1 à 200
    // événements). GFS refuse une forme hors contrat, une app qui ne l'a pas déclarée, une app absente (`GFS_REFUSE`, `GFS_INTROUVABLE`) ; l'app qui reçoit est démarrée cachée.
    // Rend { crees: [{ index, id, agenda? }], refuses: [{ index, code, raison }] }.
    ask(asked) {
      if (!link.hosted) return Promise.reject(new Error('GFS absent'));
      const args = demandArgs(asked);
      if (!args) return failure('demander : { app, action (evenement.creer), valeurs: { evenements: [{ titre, debut, fin?, agenda?, lieu?, note? }] } } est attendu', 'GFS_REFUSE');
      return call(link, 'demander', args).then(normalizeDemanded);
    },
    // L'abonné de `onDemande` ; la demande arrivée avant lui lui est remise à l'abonnement. Un seul abonné : le dernier remplace l'autre.
    on(fn) {
      handler = fn;
      for (const request of early.splice(0)) deliverOne(request);
      return () => { if (handler === fn) handler = null; };
    },
    // L'appel de GFS : lu avec méfiance (une forme hors contrat est rejetée par `GFS_REFUSE`), puis remis à l'abonné, ou gardé jusqu'à son abonnement.
    receive(id, raw) {
      const args = normalizeDemand(raw);
      if (!args) { if (id !== null) post(link, { type: 'erreur', id, code: 'GFS_REFUSE', message: 'Demande mal formée' }); return; }
      if (handler) deliverOne({ id, args }); else early.push({ id, args });
    },
  };
}
